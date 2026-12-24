import type {
  ClaimCheck,
  SourceLink,
  StoryItem,
  VerificationReport,
} from '../types/news';

/**
 * Checks whether a URL uses an allowed web scheme (http/https) for safe rendering.
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Normalizes a hostname by lowercasing and stripping leading "www.".
 */
export function normalizeDomain(rawUrlOrDomain: string): string {
  const value = rawUrlOrDomain.trim().toLowerCase();
  if (!value) return '';
  try {
    const withScheme = value.includes('://') ? value : `https://${value}`;
    const parsed = new URL(withScheme);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return value.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] ?? '';
  }
}

/**
 * Validates that a user-submitted URL is safe for server-side fetching
 * (blocks non-HTTP schemes, credentials, loopback, link-local, and private IP ranges).
 */
export function validateExternalFetchUrl(rawUrl: string): {
  valid: boolean;
  normalizedUrl?: string;
  error?: string;
} {
  if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, error: 'Enter a valid article URL starting with https://' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, error: 'That does not look like a valid URL. Include https://' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only http:// and https:// article URLs are allowed.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: 'URLs containing login credentials are not allowed.' };
  }

  const host = parsed.hostname.toLowerCase();

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]'
  ) {
    return { valid: false, error: 'Local or internal addresses cannot be crawled.' };
  }

  // Block private IPv4 ranges and cloud metadata IP
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map((n) => Number(n));
    const [a, b] = octets;
    if (octets.some((o) => o > 255)) {
      return { valid: false, error: 'Invalid IP address.' };
    }
    const isPrivate =
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168);
    if (isPrivate) {
      return { valid: false, error: 'Private network addresses cannot be crawled.' };
    }
  }

  // Block bracketed IPv6 private/link-local addresses
  if (host.startsWith('[') && (host.startsWith('[fc') || host.startsWith('[fd') || host.startsWith('[fe80:'))) {
    return { valid: false, error: 'Private IPv6 addresses cannot be crawled.' };
  }

  return { valid: true, normalizedUrl: parsed.toString() };
}

/**
 * Deduplicates citations by canonical URL and filters out unsafe schemes.
 */
export function deduplicateSources(sources: Array<{ url: string; title?: string }>): SourceLink[] {
  const seen = new Set<string>();
  const result: SourceLink[] = [];

  for (const item of sources) {
    if (!item?.url || !isSafeHttpUrl(item.url)) continue;
    const cleanUrl = item.url.trim();
    if (seen.has(cleanUrl)) continue;
    seen.add(cleanUrl);
    const domain = normalizeDomain(cleanUrl);
    result.push({
      url: cleanUrl,
      domain,
      title: (item.title && item.title.trim()) || domain || 'Source',
    });
  }

  return result;
}

/**
 * Computes a transparent verification verdict strictly from individual claim checks
 * and unique independent source domains.
 */
export function computeVerificationVerdict(
  claims: ClaimCheck[],
  extraCitations: SourceLink[] = []
): Omit<VerificationReport, 'summary' | 'checkedAt'> {
  const confirmedCount = claims.filter((c) => c.status === 'confirmed').length;
  const conflictingCount = claims.filter((c) => c.status === 'conflicting').length;
  const unverifiedCount = claims.filter((c) => c.status === 'unverified').length;

  const allSources = deduplicateSources([
    ...extraCitations,
    ...claims.flatMap((c) => c.sources),
  ]);

  const uniqueDomains = new Set(allSources.map((s) => s.domain).filter(Boolean));
  const uniqueSourceCount = uniqueDomains.size;

  let verdict: 'verified' | 'review' | 'disputed' = 'review';
  if (claims.length === 0) {
    verdict = 'review';
  } else if (conflictingCount > 0) {
    verdict = 'disputed';
  } else if (confirmedCount === claims.length && uniqueSourceCount >= 2) {
    verdict = 'verified';
  } else if (confirmedCount >= Math.ceil(claims.length * 0.75) && unverifiedCount <= 1 && uniqueSourceCount >= 1) {
    verdict = 'review';
  } else {
    verdict = 'review';
  }

  return {
    verdict,
    confirmedCount,
    conflictingCount,
    unverifiedCount,
    uniqueSourceCount,
    claims,
    citations: allSources,
  };
}

/**
 * Gate check: determines whether a story is cleared for article generation.
 */
export function canGenerateArticle(story: StoryItem | null | undefined): boolean {
  if (!story) return false;
  if (story.stage === 'verified' || story.stage === 'published') return true;
  if (story.verification?.verdict === 'verified') return true;
  if (story.verification && story.reviewerApprovedOverride === true) return true;
  return false;
}

/**
 * Returns a clean human label for claim ratio without invented arbitrary percentages.
 */
export function formatVerificationRatio(report: VerificationReport | undefined): string {
  if (!report || report.claims.length === 0) {
    return 'Not yet verified';
  }
  const sourceLabel = report.uniqueSourceCount === 1 ? '1 source' : `${report.uniqueSourceCount} sources`;
  return `${report.confirmedCount} of ${report.claims.length} claims confirmed · ${sourceLabel}`;
}

/**
 * Safely extracts a JSON object or array from model output that may wrap JSON in markdown fences.
 */
export function extractJsonFromText<T>(rawText: string): T | null {
  if (!rawText || typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();

  // Direct parse attempt
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // Continue to fence extraction
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim()) as T;
    } catch {
      // Continue to bracket search
    }
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1)) as T;
    } catch {
      // Continue
    }
  }

  const firstBracket = trimmed.indexOf('[');
  const lastBracket = trimmed.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    try {
      return JSON.parse(trimmed.slice(firstBracket, lastBracket + 1)) as T;
    } catch {
      return null;
    }
  }

  return null;
}
