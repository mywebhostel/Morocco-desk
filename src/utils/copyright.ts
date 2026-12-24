import { normalizeDomain } from './verification';
import type {
  CopyrightChecklistState,
  GeneratedArticle,
  NewsCategory,
  SourceSnapshot,
  StoryItem,
  TrustedSource,
  VisualRightsMode,
} from '../types/news';

export interface OverlappingPhrase {
  phrase: string;
  wordCount: number;
  sourceLabel: string;
}

export interface AuditRuleBreakdown {
  key: 'originality' | 'sources' | 'visuals' | 'attribution' | 'checklist';
  label: string;
  earned: number;
  max: number;
  passed: boolean;
  note: string;
}

export type CopyrightGrade = 'compliant' | 'review' | 'blocked';

export interface CopyrightAuditResult {
  score: number;
  grade: CopyrightGrade;
  headlineSimilarityPct: number;
  overlappingPhrases: OverlappingPhrase[];
  hasHighRiskOverlap: boolean;
  checklistCompletedCount: number;
  allChecklistComplete: boolean;
  uniqueSourceDomains: number;
  breakdown: AuditRuleBreakdown[];
}

export interface CategoryStats {
  category: NewsCategory;
  storyCount: number;
  articleCount: number;
  avgCopyrightScore: number;
  avgRelevanceScore: number;
  flaggedOverlaps: number;
}

export interface AdminDashboardSummary {
  totalStories: number;
  totalArticles: number;
  publishedArticles: number;
  unverifiedStories: number;
  avgCopyrightScore: number;
  avgRelevanceScore: number;
  compliantCount: number;
  reviewCount: number;
  blockedCount: number;
  rightsSafeVisualCount: number;
  rightsSafeVisualPct: number;
  zeroOverlapCount: number;
  zeroOverlapPct: number;
  enabledSourcesCount: number;
  categoryStats: CategoryStats[];
  articleAudits: Array<{
    article: GeneratedArticle;
    audit: CopyrightAuditResult;
    relevanceScore: number;
    linkedStory?: StoryItem;
  }>;
  ruleAverages: Array<{
    key: AuditRuleBreakdown['key'];
    label: string;
    avgPct: number;
  }>;
}

const MOROCCO_RELEVANCE_TERMS = new Set([
  'casablanca', 'casa', 'morocco', 'maroc', 'rabat', 'marrakech', 'tanger', 'tangier',
  'fes', 'fez', 'agadir', 'darija', 'dirham', 'dirhams', 'mad', 'botola', 'atlas',
  'lions', 'raja', 'wydad', '2030', 'tramway', 'oncf', 'tgv', 'youcan', 'cod',
  'ecommerce', 'commerce', 'heritage', 'patrimoine', 'art', 'deco', 'cinema',
  'football', 'stadium', 'stade', 'ai', 'ia', 'tech', 'startup', 'digital',
  'numeric', 'numerique', 'createurs', 'creators', 'social', 'facebook', 'reels',
  'economie', 'economy', 'marocain', 'marocaine', 'moroccan', 'moroccans',
]);

export const DEFAULT_CHECKLIST: CopyrightChecklistState = {
  originalWording: false,
  multiSourceVerified: false,
  rightsSafeVisual: false,
  shortQuotesAndLinks: false,
};

function tokenizeWords(text: string): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
}

/**
 * Finds verbatim consecutive phrase overlaps (>= minWords) between draft text and source snapshots.
 */
export function findOverlappingPhrases(
  draftText: string,
  sources: SourceSnapshot[],
  minWords = 6
): OverlappingPhrase[] {
  const draftTokens = tokenizeWords(draftText);
  if (draftTokens.length < minWords || sources.length === 0) return [];

  const matches = new Map<string, OverlappingPhrase>();

  for (const src of sources) {
    const srcLabel = src.publisher?.trim() || 'Source';
    const srcCombined = `${src.title || ''} ${src.summary || ''}`.trim();
    const srcTokens = tokenizeWords(srcCombined);
    if (srcTokens.length < minWords) continue;

    // Build index of minWords-grams in source text
    const srcPositions = new Map<string, number[]>();
    for (let j = 0; j <= srcTokens.length - minWords; j++) {
      const key = srcTokens.slice(j, j + minWords).join(' ');
      const list = srcPositions.get(key) ?? [];
      list.push(j);
      srcPositions.set(key, list);
    }

    let i = 0;
    while (i <= draftTokens.length - minWords) {
      const gram = draftTokens.slice(i, i + minWords).join(' ');
      const positions = srcPositions.get(gram);
      if (!positions) {
        i++;
        continue;
      }

      // Expand to longest consecutive match
      let bestLen = minWords;
      for (const startPos of positions) {
        let len = minWords;
        while (
          i + len < draftTokens.length &&
          startPos + len < srcTokens.length &&
          draftTokens[i + len] === srcTokens[startPos + len]
        ) {
          len++;
        }
        if (len > bestLen) bestLen = len;
      }

      const phrase = draftTokens.slice(i, i + bestLen).join(' ');
      const existing = matches.get(phrase);
      if (!existing || bestLen > existing.wordCount) {
        matches.set(phrase, {
          phrase,
          wordCount: bestLen,
          sourceLabel: srcLabel,
        });
      }
      i += bestLen;
    }
  }

  return Array.from(matches.values())
    .sort((a, b) => b.wordCount - a.wordCount)
    .slice(0, 8);
}

/**
 * Computes Jaccard similarity percentage (0-100) between draft headline and closest source headline.
 */
export function computeHeadlineSimilarityPct(
  draftHeadline: string,
  sourceHeadlines: string[]
): number {
  const draftSet = new Set(tokenizeWords(draftHeadline).filter((w) => w.length >= 3));
  if (draftSet.size === 0 || sourceHeadlines.length === 0) return 0;

  let maxSim = 0;
  for (const srcTitle of sourceHeadlines) {
    const srcSet = new Set(tokenizeWords(srcTitle).filter((w) => w.length >= 3));
    if (srcSet.size === 0) continue;
    let intersection = 0;
    for (const word of draftSet) {
      if (srcSet.has(word)) intersection++;
    }
    const union = new Set([...draftSet, ...srcSet]).size;
    const sim = union > 0 ? Math.round((intersection / union) * 100) : 0;
    if (sim > maxSim) maxSim = sim;
  }
  return maxSim;
}

/**
 * Builds an initial clean-room bare fact sheet strictly from confirmed claims.
 */
export function buildInitialFactSheet(story: StoryItem): string[] {
  if (Array.isArray(story.bareFactSheet) && story.bareFactSheet.length > 0) {
    return story.bareFactSheet;
  }
  const confirmed = (story.verification?.claims ?? [])
    .filter((c) => c.status === 'confirmed')
    .map((c) => c.statement.trim())
    .filter(Boolean);

  if (confirmed.length > 0) return confirmed;
  return [story.title.trim()].filter(Boolean);
}

/**
 * Returns true if the visual rights mode is considered copyright-safe.
 */
export function isVisualModeSafe(mode: VisualRightsMode | undefined): boolean {
  return mode === 'graphic' || mode === 'original' || mode === 'licensed';
}

/**
 * Computes a transparent 0-100 Copyright Respected Score based on 5 explainable editorial checks.
 */
export function computeCopyrightCompliance(
  article: GeneratedArticle,
  story?: StoryItem
): CopyrightAuditResult {
  const snapshots: SourceSnapshot[] =
    article.sourceSnapshots && article.sourceSnapshots.length > 0
      ? article.sourceSnapshots
      : story
        ? [{ title: story.title, summary: story.summary, publisher: story.publisher }]
        : [];

  const fullDraftText = `${article.headline} ${article.deck} ${article.body} ${article.facebookPost}`;
  const overlappingPhrases = findOverlappingPhrases(fullDraftText, snapshots, 6);
  const hasHighRiskOverlap = overlappingPhrases.some((p) => p.wordCount >= 7);

  const headlineSimilarityPct = computeHeadlineSimilarityPct(
    article.headline,
    snapshots.map((s) => s.title)
  );

  // 1. Originality / zero verbatim overlap (30 pts)
  let originalityPts = 30;
  for (const overlap of overlappingPhrases) {
    originalityPts -= overlap.wordCount >= 7 ? 15 : 8;
  }
  if (headlineSimilarityPct >= 75) {
    originalityPts -= 10;
  } else if (headlineSimilarityPct >= 55) {
    originalityPts -= 5;
  }
  originalityPts = Math.max(0, originalityPts);

  // 2. Multi-source verification (25 pts)
  const uniqueDomains = new Set(
    article.sources.map((s) => normalizeDomain(s.domain || s.url)).filter(Boolean)
  );
  const uniqueSourceDomains = uniqueDomains.size;
  const sourcesPts = uniqueSourceDomains >= 2 ? 25 : uniqueSourceDomains === 1 ? 12 : 0;

  // 3. Rights-safe visuals (20 pts)
  const visualMode: VisualRightsMode = article.visualMode ?? (article.imageUrl ? 'original' : 'graphic');
  const visualsPts = isVisualModeSafe(visualMode) ? 20 : 0;

  // 4. Attribution & transparency disclosure (15 pts)
  const hasSourceLinks = article.sources.length > 0;
  const hasDisclosure = (article.disclosureNote ?? '').trim().length >= 15;
  const attributionPts = (hasSourceLinks ? 10 : 0) + (hasDisclosure ? 5 : 0);

  // 5. Human pre-publish checklist (10 pts)
  const checklist = article.copyrightChecklist ?? DEFAULT_CHECKLIST;
  const checklistCompletedCount = [
    checklist.originalWording,
    checklist.multiSourceVerified,
    checklist.rightsSafeVisual,
    checklist.shortQuotesAndLinks,
  ].filter(Boolean).length;
  const checklistPts = Math.round((checklistCompletedCount / 4) * 10);

  const score = Math.min(
    100,
    Math.max(0, originalityPts + sourcesPts + visualsPts + attributionPts + checklistPts)
  );

  let grade: CopyrightGrade = 'review';
  if (hasHighRiskOverlap || visualMode === 'unverified' || score < 60) {
    grade = 'blocked';
  } else if (score >= 85 && overlappingPhrases.length === 0 && checklistCompletedCount === 4) {
    grade = 'compliant';
  } else {
    grade = 'review';
  }

  const breakdown: AuditRuleBreakdown[] = [
    {
      key: 'originality',
      label: 'Original wording & zero overlap',
      earned: originalityPts,
      max: 30,
      passed: originalityPts >= 25 && overlappingPhrases.length === 0,
      note:
        overlappingPhrases.length === 0
          ? `0 matching runs (6+ words) · ${headlineSimilarityPct}% headline overlap`
          : `${overlappingPhrases.length} phrase overlap(s) flagged · ${headlineSimilarityPct}% headline overlap`,
    },
    {
      key: 'sources',
      label: 'Independent multi-source grounding',
      earned: sourcesPts,
      max: 25,
      passed: uniqueSourceDomains >= 2,
      note: `${uniqueSourceDomains} unique domain${uniqueSourceDomains === 1 ? '' : 's'} linked`,
    },
    {
      key: 'visuals',
      label: 'Rights-safe visual media',
      earned: visualsPts,
      max: 20,
      passed: isVisualModeSafe(visualMode),
      note:
        visualMode === 'graphic'
          ? 'Text-only graphic card (zero photo risk)'
          : visualMode === 'original'
            ? 'Original creator photo'
            : visualMode === 'licensed'
              ? 'Licensed / CC0 stock'
              : 'Unverified visual — replace before publishing',
    },
    {
      key: 'attribution',
      label: 'Source attribution & disclosure',
      earned: attributionPts,
      max: 15,
      passed: attributionPts === 15,
      note:
        hasSourceLinks && hasDisclosure
          ? 'Links and transparency note included'
          : !hasSourceLinks
            ? 'Add at least one source citation link'
            : 'Add a short editorial disclosure note',
    },
    {
      key: 'checklist',
      label: 'Editor copyright sign-off',
      earned: checklistPts,
      max: 10,
      passed: checklistCompletedCount === 4,
      note: `${checklistCompletedCount} of 4 checklist items confirmed`,
    },
  ];

  return {
    score,
    grade,
    headlineSimilarityPct,
    overlappingPhrases,
    hasHighRiskOverlap,
    checklistCompletedCount,
    allChecklistComplete: checklistCompletedCount === 4,
    uniqueSourceDomains,
    breakdown,
  };
}

/**
 * Computes a 0-100 Audience Relevance Score for a Moroccan Facebook page (Retro Casa / Casablanca).
 */
export function computeRelevanceScore(
  item: {
    title: string;
    body?: string;
    publishedAt?: string;
    sources?: Array<{ domain?: string; url?: string }>;
    hasFullPackage?: boolean;
  },
  enabledSources: TrustedSource[] = [],
  referenceDateMs = Date.now()
): number {
  const tokens = tokenizeWords(`${item.title} ${item.body ?? ''}`);
  const uniqueHits = new Set<string>();
  for (const t of tokens) {
    if (MOROCCO_RELEVANCE_TERMS.has(t)) uniqueHits.add(t);
  }

  // Local relevance hits (up to 40 pts)
  const localPts = Math.min(40, uniqueHits.size * 10);

  // Recency (up to 25 pts)
  let recencyPts = 10;
  if (item.publishedAt) {
    const parsed = new Date(item.publishedAt).getTime();
    if (!Number.isNaN(parsed)) {
      const daysOld = Math.max(0, (referenceDateMs - parsed) / (1000 * 60 * 60 * 24));
      if (daysOld <= 3) recencyPts = 25;
      else if (daysOld <= 7) recencyPts = 20;
      else if (daysOld <= 21) recencyPts = 14;
      else recencyPts = 8;
    }
  }

  // Trusted source authority (up to 20 pts)
  const enabledDomains = new Set(enabledSources.filter((s) => s.enabled).map((s) => s.domain));
  const itemDomains = (item.sources ?? [])
    .map((s) => normalizeDomain(s.domain || s.url || ''))
    .filter(Boolean);
  const matchedTrusted = itemDomains.filter((d) => enabledDomains.has(d)).length;
  const authorityPts = matchedTrusted >= 2 ? 20 : matchedTrusted === 1 ? 12 : itemDomains.length > 0 ? 6 : 0;

  // Multi-format readiness (up to 15 pts)
  const formatPts = item.hasFullPackage ? 15 : 8;

  return Math.min(100, localPts + recencyPts + authorityPts + formatPts);
}

/**
 * Aggregates live workspace KPIs, category metrics, and rule-level compliance scores for the Admin Dashboard.
 */
export function computeAdminSummary(
  stories: StoryItem[],
  articles: GeneratedArticle[],
  sources: TrustedSource[]
): AdminDashboardSummary {
  const storyById = new Map(stories.map((s) => [s.id, s]));

  const articleAudits = articles.map((article) => {
    const linkedStory = storyById.get(article.storyId);
    const audit = computeCopyrightCompliance(article, linkedStory);
    const relevanceScore = computeRelevanceScore(
      {
        title: article.headline,
        body: `${article.deck} ${article.body}`,
        publishedAt: linkedStory?.publishedAt ?? article.updatedAt,
        sources: article.sources,
        hasFullPackage:
          article.body.trim().length > 40 &&
          article.facebookPost.trim().length > 20 &&
          article.reelScript.trim().length > 20,
      },
      sources
    );
    return { article, audit, relevanceScore, linkedStory };
  });

  const totalArticles = articleAudits.length;
  const avgCopyrightScore =
    totalArticles > 0
      ? Math.round(articleAudits.reduce((sum, x) => sum + x.audit.score, 0) / totalArticles)
      : 0;

  const avgRelevanceScore =
    totalArticles > 0
      ? Math.round(articleAudits.reduce((sum, x) => sum + x.relevanceScore, 0) / totalArticles)
      : stories.length > 0
        ? Math.round(
            stories.reduce(
              (sum, s) =>
                sum +
                computeRelevanceScore(
                  {
                    title: s.title,
                    body: s.summary,
                    publishedAt: s.publishedAt,
                    sources: s.discoveredSources,
                    hasFullPackage: false,
                  },
                  sources
                ),
              0
            ) / stories.length
          )
        : 0;

  const compliantCount = articleAudits.filter((x) => x.audit.grade === 'compliant').length;
  const reviewCount = articleAudits.filter((x) => x.audit.grade === 'review').length;
  const blockedCount = articleAudits.filter((x) => x.audit.grade === 'blocked').length;

  const rightsSafeVisualCount = articleAudits.filter((x) =>
    isVisualModeSafe(x.article.visualMode ?? (x.article.imageUrl ? 'original' : 'graphic'))
  ).length;
  const rightsSafeVisualPct =
    totalArticles > 0 ? Math.round((rightsSafeVisualCount / totalArticles) * 100) : 0;

  const zeroOverlapCount = articleAudits.filter((x) => x.audit.overlappingPhrases.length === 0).length;
  const zeroOverlapPct =
    totalArticles > 0 ? Math.round((zeroOverlapCount / totalArticles) * 100) : 0;

  const categorySet = new Set<NewsCategory>([
    'Casablanca & Heritage',
    'Tech & AI',
    'Football & 2030',
    'Morocco Brief',
    'Business & E-Commerce',
  ]);
  for (const s of stories) categorySet.add(s.category);

  const categoryStats: CategoryStats[] = Array.from(categorySet)
    .map((category) => {
      const catStories = stories.filter((s) => s.category === category);
      const catAudits = articleAudits.filter((x) => x.article.category === category);
      const catCopyright =
        catAudits.length > 0
          ? Math.round(catAudits.reduce((sum, x) => sum + x.audit.score, 0) / catAudits.length)
          : 0;
      const catRelevance =
        catAudits.length > 0
          ? Math.round(catAudits.reduce((sum, x) => sum + x.relevanceScore, 0) / catAudits.length)
          : catStories.length > 0
            ? Math.round(
                catStories.reduce(
                  (sum, s) =>
                    sum +
                    computeRelevanceScore(
                      {
                        title: s.title,
                        body: s.summary,
                        publishedAt: s.publishedAt,
                        sources: s.discoveredSources,
                      },
                      sources
                    ),
                  0
                ) / catStories.length
              )
            : 0;
      const flaggedOverlaps = catAudits.reduce(
        (sum, x) => sum + x.audit.overlappingPhrases.length,
        0
      );
      return {
        category,
        storyCount: catStories.length,
        articleCount: catAudits.length,
        avgCopyrightScore: catCopyright,
        avgRelevanceScore: catRelevance,
        flaggedOverlaps,
      };
    })
    .filter((c) => c.storyCount > 0 || c.articleCount > 0);

  const ruleKeys: Array<{ key: AuditRuleBreakdown['key']; label: string }> = [
    { key: 'originality', label: 'Original wording & zero overlap' },
    { key: 'sources', label: 'Independent multi-source grounding' },
    { key: 'visuals', label: 'Rights-safe visual media' },
    { key: 'attribution', label: 'Source attribution & disclosure' },
    { key: 'checklist', label: 'Editor copyright sign-off' },
  ];

  const ruleAverages = ruleKeys.map((r) => {
    if (totalArticles === 0) return { ...r, avgPct: 0 };
    const totalPct = articleAudits.reduce((sum, item) => {
      const rule = item.audit.breakdown.find((b) => b.key === r.key);
      return sum + (rule ? (rule.earned / rule.max) * 100 : 0);
    }, 0);
    return { ...r, avgPct: Math.round(totalPct / totalArticles) };
  });

  return {
    totalStories: stories.length,
    totalArticles,
    publishedArticles: articles.filter((a) => a.status === 'published').length,
    unverifiedStories: stories.filter((s) => s.stage === 'crawled').length,
    avgCopyrightScore,
    avgRelevanceScore,
    compliantCount,
    reviewCount,
    blockedCount,
    rightsSafeVisualCount,
    rightsSafeVisualPct,
    zeroOverlapCount,
    zeroOverlapPct,
    enabledSourcesCount: sources.filter((s) => s.enabled).length,
    categoryStats,
    articleAudits: articleAudits.sort((a, b) => a.audit.score - b.audit.score),
    ruleAverages,
  };
}
