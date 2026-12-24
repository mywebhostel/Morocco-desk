import {
  computeVerificationVerdict,
  deduplicateSources,
  isSafeHttpUrl,
  normalizeDomain,
} from './verification';
import type { ClaimCheck, SourceLink, VerificationReport } from '../types/news';

export interface RssArticle {
  title: string;
  summary: string;
  publisher: string;
  publishedAt: string;
  sourceUrl: string;
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'have', 'has', 'had', 'are', 'was',
  'were', 'been', 'will', 'would', 'about', 'after', 'before', 'into', 'over', 'under',
  'more', 'than', 'their', 'they', 'them', 'also', 'amid', 'new', 'news', 'says', 'said',
  'les', 'des', 'une', 'est', 'dans', 'pour', 'par', 'sur', 'avec', 'plus', 'son', 'ses',
  'ces', 'cette', 'mais', 'aux', 'qui', 'que', 'ont', 'sont', 'pas', 'entre', 'vers',
  'chez', 'comme', 'tout', 'tous', 'sans', 'depuis', 'apres', 'après', 'selon', 'sous',
]);

/**
 * Decodes basic XML/HTML entities and strips HTML markup into clean plain text.
 */
export function stripHtmlAndDecode(input: string): string {
  if (!input) return '';
  let text = input
    // Unwrap CDATA sections
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1')
    // Decode entities first so encoded tags like &lt;a href=...&gt; and double-encoded &amp;nbsp; get cleaned safely
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n >= 32 && n <= 126 ? String.fromCharCode(n) : ' ';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) && n >= 32 && n <= 126 ? String.fromCharCode(n) : ' ';
    })
    .replace(/&nbsp;/gi, ' ');

  // Remove HTML tags and collapse whitespace
  text = text.replace(/<script[\s\S]*?<\/script>/gi, ' ');
  text = text.replace(/<style[\s\S]*?<\/style>/gi, ' ');
  text = text.replace(/<[^>]+>/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}

function getTagContent(block: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match?.[1]?.trim() ?? '';
}

function getSourceTag(block: string): { name: string; url: string } {
  const match = block.match(/<source(?:\s+[^>]*url=["']([^"']+)["'][^>]*)?>([\s\S]*?)<\/source>/i);
  if (!match) return { name: '', url: '' };
  return {
    url: match[1]?.trim() ?? '',
    name: stripHtmlAndDecode(match[2] ?? ''),
  };
}

function parseDateIso(rawDate: string): string {
  if (!rawDate) return new Date().toISOString().slice(0, 10);
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate.slice(0, 10);
  return parsed.toISOString().slice(0, 10);
}

/**
 * Cleans Google News style headlines that append " - Publisher Name".
 */
function splitHeadlinePublisher(title: string, fallbackPublisher: string): {
  title: string;
  publisher: string;
} {
  if (fallbackPublisher) {
    const suffix = ` - ${fallbackPublisher}`;
    if (title.endsWith(suffix)) {
      return { title: title.slice(0, -suffix.length).trim(), publisher: fallbackPublisher };
    }
    return { title, publisher: fallbackPublisher };
  }
  const idx = title.lastIndexOf(' - ');
  if (idx > 20 && title.length - idx <= 50) {
    return {
      title: title.slice(0, idx).trim(),
      publisher: title.slice(idx + 3).trim(),
    };
  }
  return { title, publisher: '' };
}

/**
 * Parses an RSS 2.0 or Atom XML feed into normalized safe article items.
 */
export function parseRssFeed(xml: string, defaultPublisher = ''): RssArticle[] {
  if (!xml || typeof xml !== 'string') return [];

  const itemBlocks = xml.match(/<item\b[\s\S]*?<\/item>/gi)
    ?? xml.match(/<entry\b[\s\S]*?<\/entry>/gi)
    ?? [];

  const articles: RssArticle[] = [];

  for (const block of itemBlocks) {
    const rawTitle = stripHtmlAndDecode(getTagContent(block, 'title'));
    if (!rawTitle) continue;

    // Extract link from <link>text</link> or Atom <link href="..." />
    let rawLink = stripHtmlAndDecode(getTagContent(block, 'link'));
    if (!rawLink) {
      const atomLink = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i);
      rawLink = atomLink?.[1]?.trim() ?? '';
    }
    if (!isSafeHttpUrl(rawLink)) continue;

    const sourceInfo = getSourceTag(block);
    const publisherHint = sourceInfo.name || defaultPublisher || normalizeDomain(rawLink);
    const cleaned = splitHeadlinePublisher(rawTitle, publisherHint);

    const rawDesc =
      getTagContent(block, 'description') ||
      getTagContent(block, 'summary') ||
      getTagContent(block, 'content:encoded') ||
      getTagContent(block, 'content');

    let summary = stripHtmlAndDecode(rawDesc);
    const normalizedSummary = summary.toLowerCase();
    const normalizedTitle = cleaned.title.toLowerCase();
    const echoesHeadlineOnly =
      !summary ||
      summary.length < 25 ||
      summary === rawTitle ||
      (normalizedSummary.startsWith(normalizedTitle) && summary.length <= cleaned.title.length + cleaned.publisher.length + 12);

    if (echoesHeadlineOnly) {
      summary = `Reported by ${cleaned.publisher || normalizeDomain(rawLink)}. Open the source link or verify claims against independent newsrooms before drafting.`;
    } else if (summary.length > 420) {
      summary = `${summary.slice(0, 417).trim()}...`;
    }

    const rawDate =
      getTagContent(block, 'pubDate') ||
      getTagContent(block, 'dc:date') ||
      getTagContent(block, 'published') ||
      getTagContent(block, 'updated');

    articles.push({
      title: cleaned.title.slice(0, 220),
      summary,
      publisher: (cleaned.publisher || normalizeDomain(rawLink)).slice(0, 80),
      publishedAt: parseDateIso(rawDate),
      sourceUrl: rawLink,
    });
  }

  return articles;
}

/**
 * Extracts readable metadata (title, description, publisher, date) from public HTML.
 */
export function extractHtmlMetadata(html: string, pageUrl: string): {
  title: string;
  summary: string;
  publisher: string;
  publishedAt: string;
} {
  const getMeta = (attr: 'property' | 'name', value: string): string => {
    const pattern1 = new RegExp(
      `<meta[^>]+${attr}=["']${value}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      'i'
    );
    const pattern2 = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+${attr}=["']${value}["'][^>]*>`,
      'i'
    );
    const match = html.match(pattern1) || html.match(pattern2);
    return match?.[1] ? stripHtmlAndDecode(match[1]) : '';
  };

  const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const titleTag = titleTagMatch?.[1] ? stripHtmlAndDecode(titleTagMatch[1]) : '';

  const title = getMeta('property', 'og:title') || getMeta('name', 'twitter:title') || titleTag;
  const summary =
    getMeta('property', 'og:description') ||
    getMeta('name', 'description') ||
    getMeta('name', 'twitter:description');
  const publisher = getMeta('property', 'og:site_name') || normalizeDomain(pageUrl);
  const rawDate =
    getMeta('property', 'article:published_time') ||
    getMeta('name', 'pubdate') ||
    getMeta('name', 'date');

  return {
    title: title.slice(0, 220),
    summary: summary.slice(0, 700),
    publisher: publisher.slice(0, 80),
    publishedAt: parseDateIso(rawDate),
  };
}

/**
 * Extracts meaningful lowercase keywords and numbers for cross-source comparison.
 */
export function extractKeywords(text: string): string[] {
  if (!text) return [];
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff\s]/g, ' ');

  const seen = new Set<string>();
  const tokens: string[] = [];

  for (const raw of normalized.split(/\s+/)) {
    const token = raw.trim();
    if (!token) continue;
    if (STOPWORDS.has(token)) continue;
    const isNumber = /^\d{2,}$/.test(token);
    if (!isNumber && token.length < 4) continue;
    if (!seen.has(token)) {
      seen.add(token);
      tokens.push(token);
    }
  }
  return tokens;
}

/**
 * Splits a headline + summary into concise testable statements for cross-source checking.
 */
export function extractFactualStatements(title: string, summary: string): string[] {
  const statements: string[] = [];
  const cleanTitle = title.trim();
  if (cleanTitle) statements.push(cleanTitle);

  const sentenceParts = summary
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s !== cleanTitle && !s.startsWith('Reported by '));

  for (const s of sentenceParts.slice(0, 3)) {
    statements.push(s.slice(0, 280));
  }

  return statements.slice(0, 4);
}

/**
 * Corroborates a story's statements against independently retrieved RSS articles.
 */
export function corroborateStoryAcrossArticles(
  story: { title: string; summary: string; publisher: string; sourceUrl: string },
  candidates: RssArticle[]
): VerificationReport {
  const primaryDomain = normalizeDomain(story.sourceUrl);
  const primaryPublisher = story.publisher.trim().toLowerCase();
  const statements = extractFactualStatements(story.title, story.summary);

  // Filter out the exact same publisher / URL so corroboration is truly independent
  const independent = candidates.filter((cand) => {
    const candDomain = normalizeDomain(cand.sourceUrl);
    const candPublisher = cand.publisher.trim().toLowerCase();
    if (cand.sourceUrl === story.sourceUrl) return false;
    if (primaryDomain && candDomain === primaryDomain && candDomain !== 'news.google.com') return false;
    if (primaryPublisher && candPublisher && candPublisher === primaryPublisher) return false;
    return true;
  });

  const claims: ClaimCheck[] = statements.map((statement, idx) => {
    const stmtKeywords = extractKeywords(statement);
    const stmtSet = new Set(stmtKeywords);
    const minOverlap = stmtKeywords.length >= 5 ? 3 : Math.max(1, Math.min(2, stmtKeywords.length));

    const matched: Array<{ article: RssArticle; hits: number }> = [];
    for (const cand of independent) {
      const candTokens = new Set(extractKeywords(`${cand.title} ${cand.summary}`));
      let hits = 0;
      for (const kw of stmtSet) {
        if (candTokens.has(kw)) hits++;
      }
      if (hits >= minOverlap) {
        matched.push({ article: cand, hits });
      }
    }

    matched.sort((a, b) => b.hits - a.hits);
    const uniqueMatchedByPub = new Map<string, RssArticle>();
    for (const m of matched) {
      const pubKey = m.article.publisher.toLowerCase() || normalizeDomain(m.article.sourceUrl);
      if (!uniqueMatchedByPub.has(pubKey)) {
        uniqueMatchedByPub.set(pubKey, m.article);
      }
    }

    const corroborating = Array.from(uniqueMatchedByPub.values()).slice(0, 3);
    const sources: SourceLink[] = deduplicateSources(
      corroborating.map((c) => ({ url: c.sourceUrl, title: c.publisher }))
    );

    if (corroborating.length >= 2) {
      return {
        id: `claim-${Date.now()}-${idx}`,
        statement,
        status: 'confirmed',
        explanation: `Corroborated across ${corroborating.length} independent reports (${corroborating.map((c) => c.publisher).join(', ')}).`,
        sources,
      };
    }

    if (corroborating.length === 1) {
      return {
        id: `claim-${Date.now()}-${idx}`,
        statement,
        status: 'confirmed',
        explanation: `Matched by an additional independent outlet (${corroborating[0].publisher}: "${corroborating[0].title.slice(0, 90)}").`,
        sources,
      };
    }

    return {
      id: `claim-${Date.now()}-${idx}`,
      statement,
      status: 'unverified',
      explanation: 'No independent corroborating headline found in live news feeds yet.',
      sources: [],
    };
  });

  const extraCitations: SourceLink[] = deduplicateSources([
    { url: story.sourceUrl, title: story.publisher },
    ...claims.flatMap((c) => c.sources),
  ]);

  const computed = computeVerificationVerdict(claims, extraCitations);
  const summary =
    computed.verdict === 'verified'
      ? `Corroborated across ${computed.uniqueSourceCount} source domains with matching independent coverage.`
      : computed.confirmedCount > 0
        ? `Partial live match: ${computed.confirmedCount} of ${computed.claims.length} statements matched independent news feeds. Review flagged lines before drafting.`
        : 'No independent newsrooms matched this headline in live RSS feeds yet. Confirm facts manually before drafting.';

  return {
    ...computed,
    summary,
    checkedAt: new Date().toISOString(),
  };
}
