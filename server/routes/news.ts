import express from 'express';
import {
  DEFAULT_MODEL,
  getGeminiClient,
  mapApiError,
  withRetry,
} from '../gemini';
import {
  canGenerateArticle,
  deduplicateSources,
  extractJsonFromText,
  normalizeDomain,
  validateExternalFetchUrl,
} from '../../src/utils/verification';
import {
  corroborateStoryAcrossArticles,
  extractHtmlMetadata,
  extractKeywords,
  parseRssFeed,
  type RssArticle,
} from '../../src/utils/rss';
import { ALL_NEWS_CATEGORIES } from '../../src/utils/navigation';
import type {
  ContentLanguage,
  NewsCategory,
  StoryItem,
} from '../../src/types/news';

export const newsRouter = express.Router();

const ALLOWED_CATEGORIES: NewsCategory[] = ALL_NEWS_CATEGORIES;

const ALLOWED_LANGUAGES: ContentLanguage[] = ['darija', 'french', 'english'];

const MOROCCO_RSS_FEEDS: Array<{ url: string; publisher: string }> = [
  { url: 'https://fr.hespress.com/feed', publisher: 'Hespress FR' },
  { url: 'https://telquel.ma/feed', publisher: 'TelQuel' },
  { url: 'https://www.hespress.com/feed', publisher: 'Hespress' },
];

const INTERNATIONAL_RSS_FEEDS: Array<{ url: string; publisher: string }> = [
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml', publisher: 'The New York Times' },
  { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', publisher: 'BBC News' },
  { url: 'https://www.lemonde.fr/rss/une.xml', publisher: 'Le Monde' },
  { url: 'https://www.france24.com/fr/rss', publisher: 'France 24' },
  { url: 'https://www.france24.com/en/rss', publisher: 'France 24' },
  { url: 'https://www.france24.com/ar/rss', publisher: 'France 24 AR' },
  { url: 'https://www.aljazeera.com/xml/rss/all.xml', publisher: 'Al Jazeera' },
  { url: 'https://www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db769f779/73d0e1b4-532f-45ef-b135-bfdff8b8cab9', publisher: 'Al Jazeera AR' },
  { url: 'https://feeds.elpais.com/mrss-s/pages/ep/site/english.elpais.com/portada', publisher: 'El País' },
  { url: 'https://rss.dw.com/rdf/rss-en-world', publisher: 'Deutsche Welle' },
  { url: 'https://www.africanews.com/feed/', publisher: 'Africanews' },
  { url: 'https://feeds.bbci.co.uk/arabic/rss.xml', publisher: 'BBC Arabic' },
];

const FETCH_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; MoroccanCompassNewsroom/1.0)',
  Accept: 'application/rss+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.8',
};

function sanitizeCategory(value: unknown): NewsCategory {
  if (typeof value === 'string' && ALLOWED_CATEGORIES.includes(value as NewsCategory)) {
    return value as NewsCategory;
  }
  return 'Morocco Brief';
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function fetchTextWithTimeout(
  url: string,
  timeoutMs = 5000,
  maxBytes = 1_500_000,
  validateEachHop = false
): Promise<string> {
  let currentUrl = url;
  for (let hop = 0; hop <= 3; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(currentUrl, {
        headers: FETCH_HEADERS,
        redirect: validateEachHop ? 'manual' : 'follow',
        signal: controller.signal,
      });
      if (validateEachHop && response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location || hop === 3) {
          throw new Error('Too many or invalid redirects.');
        }
        const nextUrl = new URL(location, currentUrl).toString();
        const check = validateExternalFetchUrl(nextUrl);
        if (!check.valid || !check.normalizedUrl) {
          throw new Error(check.error || 'Redirect target is not allowed.');
        }
        currentUrl = check.normalizedUrl;
        continue;
      }
      if (!response.ok) {
        throw new Error(`Upstream returned HTTP ${response.status}`);
      }
      const text = await response.text();
      return text.length > maxBytes ? text.slice(0, maxBytes) : text;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('Too many redirects.');
}

async function searchGoogleNewsRss(
  query: string,
  lang: 'fr' | 'en' | 'ar' = 'fr',
  region = 'MA'
): Promise<RssArticle[]> {
  const ceid = `${region}:${lang}`;
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=${lang}&gl=${region}&ceid=${encodeURIComponent(ceid)}`;
  const xml = await fetchTextWithTimeout(url, 6000);
  return parseRssFeed(xml);
}

async function fetchFeedsBatch(
  feeds: Array<{ url: string; publisher: string }>,
  limitPerFeed = 12
): Promise<RssArticle[]> {
  const settled = await Promise.allSettled(
    feeds.map(async (feed) => {
      const xml = await fetchTextWithTimeout(feed.url, 4500);
      return parseRssFeed(xml, feed.publisher);
    })
  );

  const items: RssArticle[] = [];
  for (const res of settled) {
    if (res.status === 'fulfilled') {
      items.push(...res.value.slice(0, limitPerFeed));
    }
  }
  return items;
}

async function fetchMoroccanDirectFeeds(): Promise<RssArticle[]> {
  return fetchFeedsBatch(MOROCCO_RSS_FEEDS, 12);
}

async function fetchInternationalDirectFeeds(): Promise<RssArticle[]> {
  return fetchFeedsBatch(INTERNATIONAL_RSS_FEEDS, 10);
}

/**
 * POST /api/news/crawl
 * Crawls real, live news from Moroccan and international newspaper RSS feeds
 * plus Google News RSS editions. Zero AI quota required.
 */
newsRouter.post('/crawl', async (req, res) => {
  try {
    const query = sanitizeText(req.body?.query, 240);
    const category = sanitizeCategory(req.body?.category);
    const rawScope = sanitizeText(req.body?.scope, 20).toLowerCase();
    const scope: 'all' | 'morocco' | 'international' =
      rawScope === 'morocco' || rawScope === 'international' ? rawScope : 'all';

    const preferredDomains: string[] = Array.isArray(req.body?.preferredDomains)
      ? req.body.preferredDomains
          .filter((d: unknown): d is string => typeof d === 'string' && d.trim().length > 2)
          .map((d: string) => normalizeDomain(d))
          .filter(Boolean)
          .slice(0, 20)
      : [];

    if (!query) {
      res.status(400).json({ error: 'Please enter a topic or search query to crawl.' });
      return;
    }

    const includeMorocco = scope === 'all' || scope === 'morocco';
    const includeInternational = scope === 'all' || scope === 'international';

    const tasks: Array<Promise<RssArticle[]>> = [];
    if (includeMorocco) {
      tasks.push(searchGoogleNewsRss(query, 'fr', 'MA'));
      tasks.push(searchGoogleNewsRss(query, 'en', 'MA'));
      tasks.push(fetchMoroccanDirectFeeds());
    }
    if (includeInternational) {
      tasks.push(searchGoogleNewsRss(query, 'en', 'US'));
      tasks.push(fetchInternationalDirectFeeds());
    }

    const settled = await Promise.allSettled(tasks);
    const pool: RssArticle[] = [];
    const directPool: RssArticle[] = [];

    let cursor = 0;
    if (includeMorocco) {
      const fr = settled[cursor++];
      const en = settled[cursor++];
      const directMa = settled[cursor++];
      if (fr.status === 'fulfilled') pool.push(...fr.value.slice(0, 10));
      if (en.status === 'fulfilled') pool.push(...en.value.slice(0, 8));
      if (directMa.status === 'fulfilled') directPool.push(...directMa.value);
    }
    if (includeInternational) {
      const intlGoogle = settled[cursor++];
      const directIntl = settled[cursor++];
      if (intlGoogle.status === 'fulfilled') pool.push(...intlGoogle.value.slice(0, 10));
      if (directIntl.status === 'fulfilled') directPool.push(...directIntl.value);
    }

    // Match direct Moroccan and international newspaper feeds by query keywords (or keep top headlines for broad World queries)
    const queryKeywords = new Set(extractKeywords(query));
    const isBroadWorldQuery =
      scope === 'international' &&
      /\b(world|international|global|headlines|diplomacy|africa|europe)\b/i.test(query);

    const scoredDirect = directPool
      .map((item) => {
        const itemWords = extractKeywords(`${item.title} ${item.summary}`);
        const matches = itemWords.filter((w) => queryKeywords.has(w)).length;
        return { item, matches };
      })
      .filter(({ matches }) => (queryKeywords.size === 0 || isBroadWorldQuery ? true : matches > 0))
      .sort((a, b) => b.matches - a.matches || b.item.publishedAt.localeCompare(a.item.publishedAt));

    // When strictly browsing international newspapers, prioritize direct international outlets first
    const directTake = scope === 'international' ? scoredDirect.slice(0, 16) : scoredDirect.slice(0, 10);
    pool.push(...directTake.map((d) => d.item));

    // Prioritize trusted domains configured by the user and deduplicate by title
    const seenTitles = new Set<string>();
    const preferredSet = new Set(preferredDomains);
    const unique = pool.filter((item) => {
      const key = item.title.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim();
      if (!key || seenTitles.has(key)) return false;
      seenTitles.add(key);
      return true;
    });

    unique.sort((a, b) => {
      const aPreferred =
        preferredSet.has(normalizeDomain(a.sourceUrl)) ||
        preferredDomains.some((d) => a.publisher.toLowerCase().includes(d.split('.')[0]));
      const bPreferred =
        preferredSet.has(normalizeDomain(b.sourceUrl)) ||
        preferredDomains.some((d) => b.publisher.toLowerCase().includes(d.split('.')[0]));
      if (aPreferred !== bPreferred) return aPreferred ? -1 : 1;
      return b.publishedAt.localeCompare(a.publishedAt);
    });

    const nowIso = new Date().toISOString();
    const stories: StoryItem[] = unique.slice(0, 12).map((item, i) => ({
      id: `crawl-${Date.now()}-${i}`,
      title: item.title,
      summary: item.summary,
      publisher: item.publisher,
      publishedAt: item.publishedAt,
      crawledAt: nowIso,
      category,
      stage: 'crawled',
      sourceUrl: item.sourceUrl,
      discoveredSources: deduplicateSources([{ url: item.sourceUrl, title: item.publisher }]),
    }));

    if (stories.length === 0) {
      res.status(422).json({
        error: 'No matching live news items were found for that topic. Try fewer keywords or import an article URL directly.',
      });
      return;
    }

    res.json({ stories, citations: stories.flatMap((s) => s.discoveredSources) });
  } catch (error) {
    const mapped = mapApiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

/**
 * POST /api/news/fetch-url
 * Fetches a public article URL directly (SSRF-validated) and extracts OpenGraph/meta details.
 * Zero AI quota required.
 */
newsRouter.post('/fetch-url', async (req, res) => {
  try {
    const rawUrl = sanitizeText(req.body?.url, 1000);
    const category = sanitizeCategory(req.body?.category);
    const check = validateExternalFetchUrl(rawUrl);

    if (!check.valid || !check.normalizedUrl) {
      res.status(400).json({ error: check.error || 'Invalid URL.' });
      return;
    }

    const targetUrl = check.normalizedUrl;
    let html: string;
    try {
      html = await fetchTextWithTimeout(targetUrl, 6000, 1_500_000, true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach article URL.';
      res.status(422).json({
        error: `Could not fetch that article directly (${msg}). Try another public news URL or search by headline on the Search Web tab.`,
      });
      return;
    }

    const meta = extractHtmlMetadata(html, targetUrl);
    if (!meta.title) {
      res.status(422).json({
        error: 'The page did not expose a readable headline or metadata. Try searching its headline instead.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const story: StoryItem = {
      id: `url-${Date.now()}`,
      title: meta.title,
      summary:
        meta.summary ||
        `Imported from ${meta.publisher}. Run "Verify Facts" to cross-check this headline across independent newsrooms before drafting.`,
      publisher: meta.publisher,
      publishedAt: meta.publishedAt || nowIso.slice(0, 10),
      crawledAt: nowIso,
      category,
      stage: 'crawled',
      sourceUrl: targetUrl,
      discoveredSources: deduplicateSources([{ url: targetUrl, title: meta.publisher }]),
    };

    res.json({ story });
  } catch (error) {
    const mapped = mapApiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

/**
 * POST /api/news/verify
 * Cross-checks a story's statements against live independent RSS news feeds.
 * Zero AI quota required.
 */
newsRouter.post('/verify', async (req, res) => {
  try {
    const title = sanitizeText(req.body?.title, 260);
    const summary = sanitizeText(req.body?.summary, 1200);
    const sourceUrl = sanitizeText(req.body?.sourceUrl, 1000);
    const publisher = sanitizeText(req.body?.publisher, 100);

    if (!title || !summary) {
      res.status(400).json({ error: 'Story title and summary are required to verify facts.' });
      return;
    }

    const keywords = extractKeywords(title).slice(0, 6);
    const searchQuery = keywords.length >= 2 ? keywords.join(' ') : title.slice(0, 80);

    const [frResults, enResults, directResults, intlDirectResults] = await Promise.allSettled([
      searchGoogleNewsRss(searchQuery, 'fr', 'MA'),
      searchGoogleNewsRss(searchQuery, 'en', 'US'),
      fetchMoroccanDirectFeeds(),
      fetchInternationalDirectFeeds(),
    ]);

    const candidates: RssArticle[] = [];
    if (frResults.status === 'fulfilled') candidates.push(...frResults.value);
    if (enResults.status === 'fulfilled') candidates.push(...enResults.value);
    if (directResults.status === 'fulfilled') candidates.push(...directResults.value);
    if (intlDirectResults.status === 'fulfilled') candidates.push(...intlDirectResults.value);

    const report = corroborateStoryAcrossArticles(
      { title, summary, publisher, sourceUrl },
      candidates
    );

    res.json({ report });
  } catch (error) {
    const mapped = mapApiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

/**
 * POST /api/news/generate
 * Generates a verified article, Facebook post, and 60-second Reel script using Gemini.
 * Strictly enforces the verification gate before producing content.
 */
newsRouter.post('/generate', async (req, res) => {
  try {
    const story = req.body?.story as StoryItem | undefined;
    const rawLang = sanitizeText(req.body?.language, 20).toLowerCase();
    const language: ContentLanguage = ALLOWED_LANGUAGES.includes(rawLang as ContentLanguage)
      ? (rawLang as ContentLanguage)
      : 'french';

    if (!story || !story.title || !story.verification) {
      res.status(400).json({ error: 'A verified story with a fact-check report is required.' });
      return;
    }

    if (!canGenerateArticle(story)) {
      res.status(403).json({
        error: 'This story has not passed verification yet. Verify its claims before creating an article.',
      });
      return;
    }

    const rawFactSheet = Array.isArray(req.body?.bareFactSheet)
      ? req.body.bareFactSheet
          .filter((item: unknown): item is string => typeof item === 'string' && item.trim().length > 4)
          .map((item: string) => item.trim().slice(0, 300))
          .slice(0, 8)
      : [];

    const confirmedClaims = story.verification.claims.filter((c) => c.status === 'confirmed');
    if (confirmedClaims.length === 0 && rawFactSheet.length === 0 && !story.reviewerApprovedOverride) {
      res.status(422).json({
        error: 'No confirmed claims found. Cannot draft an article without corroborated facts.',
      });
      return;
    }

    const langInstruction =
      language === 'darija'
        ? 'Write in natural, clear Moroccan Darija (readable Arabic script for Moroccan Facebook readers, keeping brand/place names natural). Keep tone crisp, trustworthy, and engaging without clickbait.'
        : language === 'french'
          ? 'Write in crisp, natural journalistic French suited for Moroccan Facebook readers (Retro Casa / Casablanca community). Clear, trustworthy editorial tone without clickbait.'
          : 'Write in crisp, modern journalistic English suited for a Moroccan lifestyle and news audience. Clear, trustworthy editorial tone without clickbait.';

    const verifiedFactsText =
      rawFactSheet.length > 0
        ? rawFactSheet.map((fact: string, idx: number) => `${idx + 1}. ${fact}`).join('\n')
        : confirmedClaims
            .map((c, idx) => `${idx + 1}. ${c.statement}`)
            .join('\n');

    const citationsText = story.verification.citations
      .slice(0, 6)
      .map((s) => `- ${s.title} (${s.domain}): ${s.url}`)
      .join('\n');

    const ai = getGeminiClient();

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: DEFAULT_MODEL,
        input: `Clean-room drafting task. Use ONLY the bare facts below to write a 100% original publishing package with a fresh headline, structure, and Moroccan reader angle.
NEVER reuse phrases of 6 or more consecutive words from source headlines. Do NOT invent unverified numbers, dates, or quotes.

Editorial category: ${story.category}
Bare Fact Sheet:
${verifiedFactsText}

Sources to credit:
${citationsText}

${langInstruction}`,
        system_instruction:
          'You are the senior editor for a verified Moroccan digital publication (البوصلة المغربية — The Moroccan Compass). Every factual claim in your output must come strictly from the verified claims supplied. Add a short transparent note referencing source verification and AI-assisted drafting.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string', description: 'Crisp editorial headline' },
              deck: { type: 'string', description: 'One-sentence standfirst/subtitle' },
              body: { type: 'string', description: '3 to 4 clean editorial paragraphs separated by blank lines' },
              facebookPost: { type: 'string', description: 'Ready-to-paste Facebook post with hook, key verified facts, discussion prompt, and source attribution' },
              reelScript: { type: 'string', description: '45-60 second vertical Reel script formatted with [0-5s Hook], [5-20s Context], [20-45s Verified Facts], [45-60s Takeaway & Question]' },
              disclosureNote: { type: 'string', description: 'Short 1-sentence transparency note stating facts were cross-checked against listed sources with AI-assisted drafting' },
            },
            required: ['headline', 'deck', 'body', 'facebookPost', 'reelScript', 'disclosureNote'],
          },
        },
        store: false,
      })
    );

    const parsed = extractJsonFromText<{
      headline?: string;
      deck?: string;
      body?: string;
      facebookPost?: string;
      reelScript?: string;
      disclosureNote?: string;
    }>(interaction.output_text ?? '');

    if (!parsed?.headline || !parsed?.body) {
      res.status(502).json({ error: 'Article draft returned incomplete output. Please try again.' });
      return;
    }

    res.json({
      article: {
        id: `art-${Date.now()}`,
        storyId: story.id,
        language,
        headline: sanitizeText(parsed.headline, 220),
        deck: sanitizeText(parsed.deck, 360),
        body: sanitizeText(parsed.body, 8000),
        facebookPost: sanitizeText(parsed.facebookPost, 3000),
        reelScript: sanitizeText(parsed.reelScript, 3000),
        disclosureNote:
          sanitizeText(parsed.disclosureNote, 360) ||
          'Facts cross-checked against linked sources. AI-assisted editorial draft reviewed before publication.',
        sources: story.verification.citations.slice(0, 6),
        status: 'draft',
        updatedAt: new Date().toISOString(),
        imageUrl: story.imageUrl,
        category: story.category,
        visualMode: 'graphic',
        copyrightChecklist: {
          originalWording: false,
          multiSourceVerified: story.verification.uniqueSourceCount >= 2,
          rightsSafeVisual: true,
          shortQuotesAndLinks: story.verification.citations.length > 0,
        },
        sourceSnapshots: [
          {
            title: story.title,
            summary: story.summary,
            publisher: story.publisher,
          },
        ],
      },
    });
  } catch (error) {
    const mapped = mapApiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});
