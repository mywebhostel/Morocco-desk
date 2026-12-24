import {
  DEFAULT_CHECKLIST,
  buildInitialFactSheet,
  findOverlappingPhrases,
  type CopyrightAuditResult,
} from './copyright';
import { isSafeHttpUrl, normalizeDomain } from './verification';
import type { GeneratedArticle, StoryItem, VisualRightsMode } from '../types/news';

export type ReviewPointPriority = 'required' | 'recommended' | 'tip';

export type ReviewTargetTab = 'article' | 'facebook' | 'reel' | 'card';

export interface ArticleReviewPoint {
  id: string;
  priority: ReviewPointPriority;
  category: 'Originality' | 'Sources' | 'Visuals' | 'Attribution' | 'Editorial' | 'Relevance';
  title: string;
  guidance: string;
  targetTab?: ReviewTargetTab;
  targetLabel?: string;
}

export interface StoryReviewPoint {
  id: string;
  priority: ReviewPointPriority;
  title: string;
  guidance: string;
}

export interface EditorialPrompt {
  id: string;
  label: string;
  guidance: string;
}

export const EDITORIAL_REVIEW_PROMPTS: EditorialPrompt[] = [
  {
    id: 'prompt-facts-numbers',
    label: 'Verify names, dates, numbers, and titles',
    guidance: 'Confirm every figure, date, institution name, and location matches the confirmed source facts exactly.',
  },
  {
    id: 'prompt-neutral-tone',
    label: 'Check tone for neutrality and fairness',
    guidance: 'Remove sensational adjectives or clickbait framing. Separate confirmed facts from analysis or opinion.',
  },
  {
    id: 'prompt-headline-promise',
    label: 'Confirm the headline matches the body',
    guidance: 'Ensure the headline does not overpromise or imply certainty about claims still awaiting confirmation.',
  },
  {
    id: 'prompt-local-clarity',
    label: 'Read aloud for Moroccan audience clarity',
    guidance: 'Check that French, Darija, or English phrasing sounds natural on mobile and explains any technical terms simply.',
  },
];

/**
 * Generates prioritized, article-specific points that should be reviewed before publishing.
 */
export function buildArticleReviewPoints(
  article: GeneratedArticle,
  audit: CopyrightAuditResult,
  story: StoryItem | undefined,
  relevanceScore: number
): ArticleReviewPoint[] {
  const points: ArticleReviewPoint[] = [];
  const visualMode: VisualRightsMode =
    article.visualMode ?? (article.imageUrl ? 'original' : 'graphic');
  const checklist = article.copyrightChecklist ?? DEFAULT_CHECKLIST;

  // 1. Phrase overlaps
  const highRisk = audit.overlappingPhrases.filter((p) => p.wordCount >= 7);
  const minor = audit.overlappingPhrases.filter((p) => p.wordCount === 6);

  if (highRisk.length > 0) {
    const first = highRisk[0];
    points.push({
      id: 'overlap-high',
      priority: 'required',
      category: 'Originality',
      title: `Rewrite ${highRisk.length} high-risk overlapping phrase${highRisk.length === 1 ? '' : 's'} (7+ words)`,
      guidance: `Matched “${first.phrase}” (${first.wordCount} words from ${first.sourceLabel}). Express the underlying fact in fresh structure and wording.`,
      targetTab: 'article',
      targetLabel: 'Edit Article',
    });
  } else if (minor.length > 0) {
    const first = minor[0];
    points.push({
      id: 'overlap-minor',
      priority: 'recommended',
      category: 'Originality',
      title: `Rephrase ${minor.length} close wording match${minor.length === 1 ? '' : 'es'} (6 words)`,
      guidance: `Matched “${first.phrase}” (${first.sourceLabel}). Even brief verbatim runs should be paraphrased unless placed inside quotation marks.`,
      targetTab: 'article',
      targetLabel: 'Edit Article',
    });
  }

  // 2. Headline similarity
  if (audit.headlineSimilarityPct >= 75) {
    points.push({
      id: 'headline-high',
      priority: 'required',
      category: 'Originality',
      title: `Headline is too close to the original (${audit.headlineSimilarityPct}% match)`,
      guidance: 'Write a distinct headline focused on why this matters to your readers instead of mirroring the source title.',
      targetTab: 'article',
      targetLabel: 'Edit Headline',
    });
  } else if (audit.headlineSimilarityPct >= 55) {
    points.push({
      id: 'headline-moderate',
      priority: 'recommended',
      category: 'Originality',
      title: `Consider making the headline more distinct (${audit.headlineSimilarityPct}% overlap)`,
      guidance: 'Try leading with the local impact, takeaway, or practical question rather than repeating the source phrasing.',
      targetTab: 'article',
      targetLabel: 'Edit Headline',
    });
  }

  // 3. Visual rights safety
  if (visualMode === 'unverified') {
    points.push({
      id: 'visual-unverified',
      priority: 'required',
      category: 'Visuals',
      title: 'Replace unverified image before publishing',
      guidance: 'Switch to the Text-Only Graphic news card (zero third-party photo risk) or attach an image you own or licensed.',
      targetTab: 'card',
      targetLabel: 'Open News Card',
    });
  } else if (visualMode === 'licensed' && !(article.licenseNote ?? '').trim()) {
    points.push({
      id: 'visual-license-note',
      priority: 'recommended',
      category: 'Visuals',
      title: 'Record the image license source or credit',
      guidance: 'Add a quick note (e.g., Unsplash CC0, Pexels, or photographer credit) so future audits confirm visual clearance.',
      targetTab: 'article',
      targetLabel: 'Add License Note',
    });
  }

  // 4. Multi-source grounding
  if (audit.uniqueSourceDomains === 0) {
    points.push({
      id: 'sources-none',
      priority: 'required',
      category: 'Sources',
      title: 'Add verifiable source citations',
      guidance: 'No source domain is linked yet. Link at least two independent reporting outlets before publishing.',
    });
  } else if (audit.uniqueSourceDomains === 1) {
    points.push({
      id: 'sources-single',
      priority: 'recommended',
      category: 'Sources',
      title: 'Corroborate with a second independent outlet',
      guidance: 'Only 1 domain is currently cited. Cross-checking another outlet reduces error risk and strengthens trust.',
    });
  }

  // 5. Story claim cautions carried into draft
  const conflictingCount = story?.verification?.conflictingCount ?? 0;
  const unverifiedCount = story?.verification?.unverifiedCount ?? 0;
  if (conflictingCount > 0) {
    points.push({
      id: 'claims-conflicting',
      priority: 'required',
      category: 'Sources',
      title: `Address ${conflictingCount} conflicting claim${conflictingCount === 1 ? '' : 's'} from verification`,
      guidance: 'Clearly state where outlets disagree or omit the disputed detail until official confirmation arrives.',
      targetTab: 'article',
      targetLabel: 'Edit Article',
    });
  } else if (unverifiedCount > 0) {
    points.push({
      id: 'claims-unverified',
      priority: 'recommended',
      category: 'Sources',
      title: `Double-check ${unverifiedCount} unverified claim${unverifiedCount === 1 ? '' : 's'}`,
      guidance: 'Make sure unconfirmed points are either removed or explicitly framed as unverified reports.',
      targetTab: 'article',
      targetLabel: 'Edit Article',
    });
  }

  // 6. Attribution & transparency disclosure
  if ((article.disclosureNote ?? '').trim().length < 15) {
    points.push({
      id: 'disclosure-missing',
      priority: 'recommended',
      category: 'Attribution',
      title: 'Add a short transparency disclosure note',
      guidance: 'Briefly state that facts were cross-checked against linked sources and reviewed by an editor before publication.',
      targetTab: 'article',
      targetLabel: 'Add Disclosure',
    });
  }

  // 7. Checklist items remaining
  const remainingChecklistLabels: string[] = [];
  if (!checklist.originalWording) remainingChecklistLabels.push('original wording');
  if (!checklist.multiSourceVerified) remainingChecklistLabels.push('multi-source verification');
  if (!checklist.rightsSafeVisual) remainingChecklistLabels.push('rights-safe visual');
  if (!checklist.shortQuotesAndLinks) remainingChecklistLabels.push('brief quotes & links');

  if (remainingChecklistLabels.length > 0) {
    points.push({
      id: 'checklist-incomplete',
      priority: 'required',
      category: 'Editorial',
      title: `Complete ${remainingChecklistLabels.length} copyright sign-off item${remainingChecklistLabels.length === 1 ? '' : 's'}`,
      guidance: `Still unchecked: ${remainingChecklistLabels.join(', ')}. Confirm each item once reviewed to unlock publishing.`,
    });
  }

  // 8. Multi-format social & engagement tips
  const fbText = (article.facebookPost ?? '').trim();
  if (fbText.length < 60) {
    points.push({
      id: 'facebook-short',
      priority: 'tip',
      category: 'Editorial',
      title: 'Expand the Facebook caption for better reach',
      guidance: 'Include 2–3 concise bullet takeaways and end with a genuine question readers in Casablanca or Morocco want to answer.',
      targetTab: 'facebook',
      targetLabel: 'Open Facebook Post',
    });
  } else if (!fbText.includes('?')) {
    points.push({
      id: 'facebook-question',
      priority: 'tip',
      category: 'Editorial',
      title: 'Consider adding a closing discussion question',
      guidance: 'Posts ending with a clear local question tend to earn stronger comment threads on Moroccan community pages.',
      targetTab: 'facebook',
      targetLabel: 'Open Facebook Post',
    });
  }

  const reelText = (article.reelScript ?? '').trim();
  if (reelText.length < 80) {
    points.push({
      id: 'reel-short',
      priority: 'tip',
      category: 'Editorial',
      title: 'Tighten the 45–60s Reel script with a clear hook',
      guidance: 'Open with the strongest fact or question in the first 3–5 seconds before summarizing the key points.',
      targetTab: 'reel',
      targetLabel: 'Open Reel Script',
    });
  }

  // 9. Audience relevance coaching
  if (relevanceScore < 70) {
    points.push({
      id: 'relevance-low',
      priority: 'tip',
      category: 'Relevance',
      title: `Strengthen the local Moroccan angle (relevance ${relevanceScore}/100)`,
      guidance: 'Explain briefly how this update affects readers in Casablanca, Moroccan creators, or everyday costs and habits.',
      targetTab: 'article',
      targetLabel: 'Edit Article',
    });
  }

  // Sort: required first, then recommended, then tip
  const order: Record<ReviewPointPriority, number> = {
    required: 0,
    recommended: 1,
    tip: 2,
  };
  return points.sort((a, b) => order[a.priority] - order[b.priority]);
}

/**
 * Generates actionable verification & bare-fact-sheet review points for StoryInspector.
 */
export function buildStoryReviewPoints(story: StoryItem): StoryReviewPoint[] {
  const points: StoryReviewPoint[] = [];
  const report = story.verification;
  const factSheet = buildInitialFactSheet(story);

  if (!report) {
    points.push({
      id: 'story-unverified',
      priority: 'required',
      title: 'Run multi-source fact verification first',
      guidance: 'Click "Verify Facts" to check this headline against independent outlets before unlocking Article Studio.',
    });
  } else {
    if (report.conflictingCount > 0) {
      points.push({
        id: 'story-conflicts',
        priority: 'required',
        title: `Resolve ${report.conflictingCount} conflicting claim${report.conflictingCount === 1 ? '' : 's'}`,
        guidance: 'Do not draft conflicting dates or numbers as settled fact. Check primary ministry or agency updates first.',
      });
    }
    if (report.unverifiedCount > 0) {
      points.push({
        id: 'story-unverified-claims',
        priority: 'recommended',
        title: `Keep ${report.unverifiedCount} unverified claim${report.unverifiedCount === 1 ? '' : 's'} out of the Bare Fact Sheet`,
        guidance: 'Only move claims backed by reliable sources into the drafting brief, or explicitly mark uncertainty.',
      });
    }
    if (report.uniqueSourceCount < 2) {
      points.push({
        id: 'story-single-source',
        priority: 'recommended',
        title: 'Look for a second independent outlet',
        guidance: 'This report currently cites fewer than 2 unique domains. Adding a second source strengthens reliability.',
      });
    }
  }

  // Bare Fact Sheet hygiene checks
  if (factSheet.length === 0) {
    points.push({
      id: 'factsheet-empty',
      priority: 'required',
      title: 'Add at least one neutral fact bullet',
      guidance: 'Write short who/what/when/where bullets below so Article Studio can draft without reading raw source prose.',
    });
  } else {
    const longFacts = factSheet.filter((f) => f.trim().split(/\s+/).length > 26);
    if (longFacts.length > 0) {
      points.push({
        id: 'factsheet-long',
        priority: 'recommended',
        title: `Shorten ${longFacts.length} long bullet${longFacts.length === 1 ? '' : 's'} in the Bare Fact Sheet`,
        guidance: 'Keep bullets concise and stripped of adjectives or commentary so drafted articles stay fully original.',
      });
    }

    const overlaps = findOverlappingPhrases(
      factSheet.join(' '),
      [{ title: story.title, summary: story.summary, publisher: story.publisher }],
      6
    );
    if (overlaps.length > 0) {
      points.push({
        id: 'factsheet-overlap',
        priority: 'recommended',
        title: 'Simplify phrasing inside the Bare Fact Sheet',
        guidance: `Bullet text shares “${overlaps[0].phrase}” with the source snippet. Condense it into bare key terms.`,
      });
    }
  }

  // Source URL sanity check
  const domains = new Set(
    story.discoveredSources.map((s) => normalizeDomain(s.domain || s.url)).filter(Boolean)
  );
  if (!isSafeHttpUrl(story.sourceUrl)) {
    points.push({
      id: 'source-url-missing',
      priority: 'recommended',
      title: 'Confirm original source link',
      guidance: 'Primary article link is missing or invalid; double-check the origin URL before citing it publicly.',
    });
  } else if (domains.size <= 1) {
    points.push({
      id: 'story-diversity-tip',
      priority: 'tip',
      title: 'Review the original article for dates and context',
      guidance: 'Open the linked source briefly to confirm publication date, geography, and whether it is a press release or report.',
    });
  }

  const order: Record<ReviewPointPriority, number> = {
    required: 0,
    recommended: 1,
    tip: 2,
  };
  return points.sort((a, b) => order[a.priority] - order[b.priority]);
}
