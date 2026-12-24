import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  Lock,
  Save,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { NewsCardCanvas } from './NewsCardCanvas';
import {
  DEFAULT_CHECKLIST,
  buildInitialFactSheet,
  computeCopyrightCompliance,
  computeRelevanceScore,
} from '../utils/copyright';
import {
  EDITORIAL_REVIEW_PROMPTS,
  buildArticleReviewPoints,
  type ReviewPointPriority,
} from '../utils/reviewPoints';
import { isSafeHttpUrl } from '../utils/verification';
import type {
  ContentLanguage,
  CopyrightChecklistState,
  GeneratedArticle,
  StoryItem,
  TrustedSource,
  VisualRightsMode,
} from '../types/news';

interface ArticleStudioProps {
  story: StoryItem;
  existingArticle?: GeneratedArticle;
  trustedSources?: TrustedSource[];
  onBack: () => void;
  onSaveArticle: (article: GeneratedArticle) => void;
}

type StudioTab = 'article' | 'facebook' | 'reel' | 'card' | 'review';

const LANGUAGE_OPTIONS: Array<{ id: ContentLanguage; label: string }> = [
  { id: 'french', label: 'French' },
  { id: 'darija', label: 'Darija' },
  { id: 'english', label: 'English' },
];

const VISUAL_MODE_OPTIONS: Array<{ id: VisualRightsMode; label: string; hint: string }> = [
  { id: 'graphic', label: 'Text-Only Graphic', hint: 'Zero photo copyright risk' },
  { id: 'original', label: 'Original Photo', hint: 'Taken or created by you' },
  { id: 'licensed', label: 'Licensed / CC0', hint: 'Commercial license verified' },
  { id: 'unverified', label: 'Unverified Image', hint: 'Blocks publishing until replaced' },
];

const CHECKLIST_ITEMS: Array<{ key: keyof CopyrightChecklistState; label: string }> = [
  { key: 'originalWording', label: 'Wording rewritten strictly from bare facts (no copied phrasing)' },
  { key: 'multiSourceVerified', label: 'Key claims confirmed across 2+ independent sources' },
  { key: 'rightsSafeVisual', label: 'Visual is text-only graphic, original, or properly licensed' },
  { key: 'shortQuotesAndLinks', label: 'Any quote is brief and original sources are credited & linked' },
];

export function ArticleStudio({
  story,
  existingArticle,
  trustedSources = [],
  onBack,
  onSaveArticle,
}: ArticleStudioProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('article');
  const [language, setLanguage] = useState<ContentLanguage>(existingArticle?.language ?? 'french');
  const [draft, setDraft] = useState<GeneratedArticle>(() => {
    if (existingArticle) {
      return {
        ...existingArticle,
        visualMode: existingArticle.visualMode ?? (existingArticle.imageUrl ? 'original' : 'graphic'),
        copyrightChecklist: existingArticle.copyrightChecklist ?? { ...DEFAULT_CHECKLIST },
        sourceSnapshots:
          existingArticle.sourceSnapshots && existingArticle.sourceSnapshots.length > 0
            ? existingArticle.sourceSnapshots
            : [{ title: story.title, summary: story.summary, publisher: story.publisher }],
      };
    }

    const factSheet = buildInitialFactSheet(story);
    return {
      id: `art-${Date.now()}`,
      storyId: story.id,
      language: 'french',
      headline: story.title,
      deck: story.summary,
      body: factSheet.join('\n\n'),
      facebookPost: `${story.title}\n\n${factSheet.map((f) => `• ${f}`).join('\n')}\n\nSources: ${
        (story.verification?.citations ?? story.discoveredSources)
          .slice(0, 3)
          .map((s) => s.domain)
          .join(', ')
      }`,
      reelScript: `[0-5s Hook] ${story.title}\n\n[5-20s Context] Key verified points:\n\n[20-45s Verified Facts]\n${factSheet
        .map((f) => `- ${f}`)
        .join('\n')}\n\n[45-60s Question] What do you think about this update?`,
      disclosureNote:
        'Facts cross-checked against listed sources. AI-assisted editorial draft reviewed before publication.',
      sources: story.verification?.citations ?? story.discoveredSources,
      status: 'draft',
      updatedAt: new Date().toISOString(),
      imageUrl: story.imageUrl,
      category: story.category,
      visualMode: 'graphic',
      licenseNote: '',
      copyrightChecklist: { ...DEFAULT_CHECKLIST },
      sourceSnapshots: [{ title: story.title, summary: story.summary, publisher: story.publisher }],
    };
  });
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [checkedPrompts, setCheckedPrompts] = useState<Record<string, boolean>>({});

  const checklist = draft.copyrightChecklist ?? DEFAULT_CHECKLIST;
  const visualMode: VisualRightsMode = draft.visualMode ?? (draft.imageUrl ? 'original' : 'graphic');

  const audit = useMemo(() => computeCopyrightCompliance(draft, story), [draft, story]);
  const relevanceScore = useMemo(
    () =>
      computeRelevanceScore(
        {
          title: draft.headline,
          body: `${draft.deck} ${draft.body}`,
          publishedAt: story.publishedAt ?? draft.updatedAt,
          sources: draft.sources,
          hasFullPackage:
            draft.body.trim().length > 40 &&
            draft.facebookPost.trim().length > 20 &&
            draft.reelScript.trim().length > 20,
        },
        trustedSources
      ),
    [draft, story.publishedAt, trustedSources]
  );

  const reviewPoints = useMemo(
    () => buildArticleReviewPoints(draft, audit, story, relevanceScore),
    [draft, audit, story, relevanceScore]
  );
  const requiredPoints = reviewPoints.filter((p) => p.priority === 'required');
  const recommendedPoints = reviewPoints.filter((p) => p.priority === 'recommended');
  const tipPoints = reviewPoints.filter((p) => p.priority === 'tip');
  const openActionCount = requiredPoints.length + recommendedPoints.length;
  const checkedPromptCount = EDITORIAL_REVIEW_PROMPTS.filter((p) => checkedPrompts[p.id]).length;

  const canPublish = audit.grade !== 'blocked' && audit.allChecklistComplete;
  const publishBlockReason =
    audit.grade === 'blocked'
      ? audit.hasHighRiskOverlap
        ? 'Rewrite the flagged 7+ word overlapping phrase(s) before publishing.'
        : visualMode === 'unverified'
          ? 'Replace the unverified visual with a text-only graphic, original, or licensed image.'
          : 'Copyright score is below 60. Resolve the flagged checks before publishing.'
      : !audit.allChecklistComplete
        ? `Complete all 4 copyright checklist items (${audit.checklistCompletedCount}/4 checked) to unlock publishing.`
        : '';

  const handleVisualModeChange = (nextMode: VisualRightsMode) => {
    setDraft((prev) => ({
      ...prev,
      visualMode: nextMode,
      copyrightChecklist: {
        ...(prev.copyrightChecklist ?? DEFAULT_CHECKLIST),
        rightsSafeVisual: nextMode === 'unverified' ? false : (prev.copyrightChecklist?.rightsSafeVisual ?? false),
      },
    }));
  };

  const handleChecklistToggle = (key: keyof CopyrightChecklistState, checked: boolean) => {
    setDraft((prev) => ({
      ...prev,
      copyrightChecklist: {
        ...(prev.copyrightChecklist ?? DEFAULT_CHECKLIST),
        [key]: checked,
      },
    }));
  };

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const bareFactSheet = buildInitialFactSheet(story);
      const response = await fetch('/api/news/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story, language, bareFactSheet }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not generate the article package.');
        return;
      }
      if (data?.article) {
        const nextArticle = data.article as GeneratedArticle;
        setDraft({
          ...nextArticle,
          visualMode: nextArticle.visualMode ?? 'graphic',
          licenseNote: nextArticle.licenseNote ?? '',
          copyrightChecklist: nextArticle.copyrightChecklist ?? { ...DEFAULT_CHECKLIST },
          sourceSnapshots:
            nextArticle.sourceSnapshots && nextArticle.sourceSnapshots.length > 0
              ? nextArticle.sourceSnapshots
              : [{ title: story.title, summary: story.summary, publisher: story.publisher }],
        });
      }
    } catch {
      setError('Network error while generating the article draft.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = (nextStatus: 'draft' | 'published') => {
    if (nextStatus === 'published' && !canPublish) return;
    const updated: GeneratedArticle = {
      ...draft,
      language,
      visualMode,
      copyrightChecklist: checklist,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    setDraft(updated);
    onSaveArticle(updated);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard fallback ignored safely
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#524E48] hover:text-[#1A1918] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Verification
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleSave('draft')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#CFC7BA] text-[#1A1918] hover:bg-[#F2EEE7] rounded-md transition-colors cursor-pointer min-h-[38px]"
          >
            {savedFeedback ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Save className="w-3.5 h-3.5" />}
            {savedFeedback ? 'Saved' : 'Save Draft'}
          </button>
          <button
            type="button"
            onClick={() => handleSave('published')}
            disabled={!canPublish}
            aria-describedby={!canPublish ? 'publish-gate-reason' : undefined}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md transition-colors min-h-[38px] ${
              canPublish
                ? 'text-white bg-[#1D3E6E] hover:bg-[#152E52] cursor-pointer'
                : 'text-[#6B655D] bg-[#F2EEE7] border border-[#E4DED4] cursor-not-allowed'
            }`}
          >
            {!canPublish && <Lock className="w-3.5 h-3.5" />}
            Mark Published
          </button>
        </div>
      </div>

      {/* Header & Generator Controls */}
      <div className="bg-white border-y border-[#121212] px-1 py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2 text-[11px] uppercase tracking-[0.09em] text-[#66635E]">
            <span className="font-semibold text-[#A8442C]">{story.category}</span>
            <span aria-hidden="true">·</span>
            <span>{draft.status}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums normal-case tracking-normal">{draft.sources.length} source{draft.sources.length === 1 ? '' : 's'} linked</span>
          </div>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold tracking-[-0.015em] text-[#121212]">
            Article &amp; Social Studio
          </h1>
          <p className="text-sm text-[#3A3A3A]">
            Drafted strictly from verified bare facts. Review and personalize before posting to Facebook.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex p-1 bg-[#F2EEE7] rounded-md border border-[#E4DED4] gap-1" role="group" aria-label="Output language">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLanguage(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap min-h-[34px] ${
                  language === opt.id ? 'bg-white text-[#1A1918]' : 'text-[#524E48] hover:text-[#1A1918]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
          >
            {generating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Drafting...
              </>
            ) : (
              <>
                <FileText className="w-3.5 h-3.5" />
                Generate Package
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Copyright & Relevance Score Strip */}
      <div className="bg-white border border-[#E4DED4] px-5 py-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          <div className="inline-flex items-center gap-2 whitespace-nowrap">
            {audit.grade === 'compliant' ? (
              <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0" />
            ) : audit.grade === 'blocked' ? (
              <ShieldAlert className="w-4 h-4 text-[#991B1B] shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#92400E] shrink-0" />
            )}
            <span className="font-semibold text-[#1A1918]">
              Copyright Score: <span className="font-mono tabular-nums">{audit.score}/100</span>
            </span>
            <span
              className={`font-medium ${
                audit.grade === 'compliant'
                  ? 'text-[#166534]'
                  : audit.grade === 'blocked'
                    ? 'text-[#991B1B]'
                    : 'text-[#92400E]'
              }`}
            >
              {audit.grade === 'compliant'
                ? 'Compliant'
                : audit.grade === 'blocked'
                  ? 'Blocked'
                  : 'Needs Review'}
            </span>
          </div>

          <span className="text-[#CFC7BA] hidden sm:inline" aria-hidden="true">·</span>

          <span className="text-[#524E48] font-mono tabular-nums whitespace-nowrap">
            Relevance {relevanceScore}/100
          </span>

          <span className="text-[#524E48] font-mono tabular-nums whitespace-nowrap">
            Headline overlap {audit.headlineSimilarityPct}%
          </span>

          <span
            className={`font-mono tabular-nums whitespace-nowrap ${
              audit.overlappingPhrases.length > 0 ? 'text-[#991B1B] font-medium' : 'text-[#524E48]'
            }`}
          >
            {audit.overlappingPhrases.length} phrase match{audit.overlappingPhrases.length === 1 ? '' : 'es'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 xl:justify-end shrink-0">
          {!canPublish && (
            <p id="publish-gate-reason" className="text-xs text-[#92400E] xl:text-right">
              {publishBlockReason}
            </p>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('review')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D3E6E] hover:underline whitespace-nowrap cursor-pointer"
          >
            {openActionCount > 0
              ? `Open ${openActionCount} review point${openActionCount === 1 ? '' : 's'}`
              : 'Open review guide'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 border border-[#991B1B]/30 bg-[#991B1B]/5 text-sm text-[#991B1B]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Format Tabs */}
      <div className="border-b border-[#E4DED4] flex items-center gap-6 overflow-x-auto">
        {(
          [
            { id: 'article', label: 'Article' },
            { id: 'facebook', label: 'Facebook Post' },
            { id: 'reel', label: 'Reel Script' },
            { id: 'card', label: 'News Card' },
            {
              id: 'review',
              label: openActionCount > 0 ? `Review (${openActionCount})` : 'Review',
            },
          ] as Array<{ id: StudioTab; label: string }>
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative pb-3 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors tabular-nums ${
                isActive ? 'text-[#1A1918]' : 'text-[#6B655D] hover:text-[#1A1918]'
              }`}
            >
              {tab.label}
              {isActive && (
                <span aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#1D3E6E]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Studio Surface */}
      {activeTab === 'article' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-[#E4DED4] p-6 space-y-5">
            <div>
              <label htmlFor="article-headline" className="block text-xs font-medium text-[#524E48] mb-1.5">
                Headline
              </label>
              <input
                id="article-headline"
                type="text"
                value={draft.headline}
                onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                className="w-full px-3.5 py-2.5 font-serif-display text-xl bg-[#FAF8F4] border border-[#E4DED4] rounded-md text-[#1A1918]"
              />
            </div>

            <div>
              <label htmlFor="article-deck" className="block text-xs font-medium text-[#524E48] mb-1.5">
                Standfirst / Deck
              </label>
              <textarea
                id="article-deck"
                rows={2}
                value={draft.deck}
                onChange={(e) => setDraft({ ...draft, deck: e.target.value })}
                className="w-full px-3.5 py-2 text-sm bg-[#FAF8F4] border border-[#E4DED4] rounded-md text-[#524E48]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="article-body" className="text-xs font-medium text-[#524E48]">
                  Article Body
                </label>
                <button
                  type="button"
                  onClick={() => handleCopy('article', `${draft.headline}\n\n${draft.deck}\n\n${draft.body}\n\n${draft.disclosureNote}`)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1D3E6E] hover:underline cursor-pointer"
                >
                  {copiedKey === 'article' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'article' ? 'Copied' : 'Copy Article'}
                </button>
              </div>
              <textarea
                id="article-body"
                rows={12}
                value={draft.body}
                onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                className="w-full px-3.5 py-3 text-[15px] leading-relaxed bg-[#FAF8F4] border border-[#E4DED4] rounded-md text-[#1A1918]"
              />
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-5">
            {/* Live Clean-Room Copyright Gate Panel */}
            <div className="border border-[#E4DED4] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#1A1918]">Pre-Publish Copyright Gate</h2>
                <span className="font-mono text-xs text-[#524E48] tabular-nums">
                  {audit.checklistCompletedCount}/4 checked
                </span>
              </div>

              {audit.overlappingPhrases.length > 0 && (
                <div className="p-3 border border-[#991B1B]/25 bg-[#991B1B]/5 space-y-1.5">
                  <p className="text-xs font-medium text-[#991B1B]">
                    Overlapping phrases detected (6+ words)
                  </p>
                  <ul className="space-y-1.5">
                    {audit.overlappingPhrases.map((overlap, idx) => (
                      <li key={idx} className="text-xs text-[#1A1918] leading-snug">
                        “{overlap.phrase}”{' '}
                        <span className="font-mono text-[11px] text-[#6B655D]">
                          ({overlap.wordCount}w · {overlap.sourceLabel})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="visual-rights-select" className="block text-xs font-medium text-[#524E48]">
                  Visual Rights Status
                </label>
                <select
                  id="visual-rights-select"
                  value={visualMode}
                  onChange={(e) => handleVisualModeChange(e.target.value as VisualRightsMode)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF8F4] border border-[#CFC7BA] rounded-md text-[#1A1918]"
                >
                  {VISUAL_MODE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label} — {opt.hint}
                    </option>
                  ))}
                </select>
                {visualMode === 'licensed' && (
                  <input
                    type="text"
                    value={draft.licenseNote ?? ''}
                    onChange={(e) => setDraft({ ...draft, licenseNote: e.target.value })}
                    placeholder="License source or credit (e.g., Unsplash CC0)"
                    aria-label="Image license note"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-[#CFC7BA] rounded-md text-[#1A1918]"
                  />
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#E4DED4]">
                <p className="text-xs font-medium text-[#524E48]">Required Editor Checklist</p>
                {CHECKLIST_ITEMS.map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start gap-2.5 text-xs text-[#1A1918] leading-snug cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checklist[item.key])}
                      onChange={(e) => handleChecklistToggle(item.key, e.target.checked)}
                      className="mt-0.5 accent-[#1D3E6E] w-3.5 h-3.5 shrink-0 cursor-pointer"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#E4DED4]">
                {audit.breakdown.map((rule) => (
                  <div key={rule.key} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={rule.passed ? 'text-[#524E48]' : 'text-[#92400E]'}>
                      {rule.label}
                    </span>
                    <span className="font-mono text-[#1A1918] tabular-nums shrink-0">
                      {rule.earned}/{rule.max}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-[#E4DED4] bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#1A1918]">Verified Citations</h2>
              <ul className="space-y-2.5 text-xs">
                {draft.sources.map((src) => (
                  <li key={src.url} className="pb-2.5 border-b border-[#E4DED4] last:border-b-0 last:pb-0">
                    <div className="font-medium text-[#1A1918] mb-0.5">{src.title}</div>
                    {isSafeHttpUrl(src.url) && (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D3E6E] hover:underline font-mono break-all"
                      >
                        {src.domain}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-[#E4DED4] bg-[#F2EEE7] p-5 space-y-2">
              <h2 className="text-xs font-semibold text-[#1A1918]">Transparency Disclosure</h2>
              <textarea
                aria-label="Transparency disclosure note"
                rows={3}
                value={draft.disclosureNote}
                onChange={(e) => setDraft({ ...draft, disclosureNote: e.target.value })}
                className="w-full text-xs leading-relaxed bg-white border border-[#E4DED4] rounded-md p-2.5 text-[#524E48]"
              />
            </div>
          </aside>
        </div>
      )}

      {activeTab === 'facebook' && (
        <div className="max-w-3xl bg-white border border-[#E4DED4] p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-[#1A1918]">Facebook Page Post</h2>
            <button
              type="button"
              onClick={() => handleCopy('facebook', `${draft.facebookPost}\n\n${draft.disclosureNote}`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#1D3E6E] text-[#1D3E6E] hover:bg-[#1D3E6E]/5 rounded-md cursor-pointer"
            >
              {copiedKey === 'facebook' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'facebook' ? 'Copied' : 'Copy Post'}
            </button>
          </div>
          <textarea
            aria-label="Facebook post text"
            rows={12}
            value={draft.facebookPost}
            onChange={(e) => setDraft({ ...draft, facebookPost: e.target.value })}
            className="w-full px-4 py-3 text-[15px] leading-relaxed bg-[#FAF8F4] border border-[#E4DED4] rounded-md text-[#1A1918]"
          />
          <p className="text-xs text-[#6B655D]">
            Tip: Post during peak Moroccan engagement hours (12:00–14:00 or 20:00–23:00) and attach the downloaded News Card or record a quick voiceover.
          </p>
        </div>
      )}

      {activeTab === 'reel' && (
        <div className="max-w-3xl bg-white border border-[#E4DED4] p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-[#1A1918]">45–60 Second Reel Script</h2>
            <button
              type="button"
              onClick={() => handleCopy('reel', draft.reelScript)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#1D3E6E] text-[#1D3E6E] hover:bg-[#1D3E6E]/5 rounded-md cursor-pointer"
            >
              {copiedKey === 'reel' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'reel' ? 'Copied' : 'Copy Script'}
            </button>
          </div>
          <textarea
            aria-label="Reel script text"
            rows={12}
            value={draft.reelScript}
            onChange={(e) => setDraft({ ...draft, reelScript: e.target.value })}
            className="w-full px-4 py-3 text-sm leading-relaxed font-mono bg-[#FAF8F4] border border-[#E4DED4] rounded-md text-[#1A1918]"
          />
        </div>
      )}

      {activeTab === 'card' && (
        <NewsCardCanvas
          article={draft}
          visualMode={visualMode}
          onVisualModeChange={handleVisualModeChange}
        />
      )}

      {activeTab === 'review' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-[#E4DED4] p-6 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif-display text-2xl text-[#1A1918]">
                  Editorial Review Points
                </h2>
                <span className="font-mono text-xs text-[#6B655D] tabular-nums">
                  {requiredPoints.length} required · {recommendedPoints.length} recommended · {tipPoints.length} tip{tipPoints.length === 1 ? '' : 's'}
                </span>
              </div>
              <p className="text-sm text-[#524E48]">
                Specific checks detected from your draft, source snapshots, and verification report to help you polish this piece before publishing.
              </p>
            </div>

            {reviewPoints.length === 0 ? (
              <div className="bg-white border border-[#E4DED4] p-6 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1A1918]">
                    All automated review checks look clear
                  </p>
                  <p className="text-xs text-[#524E48] leading-relaxed">
                    Run through the editorial self-review prompts on the right, then publish when satisfied.
                  </p>
                </div>
              </div>
            ) : (
              (
                [
                  {
                    key: 'required' as ReviewPointPriority,
                    heading: 'Required Before Publishing',
                    items: requiredPoints,
                    accent: 'text-[#991B1B]',
                    icon: ShieldAlert,
                  },
                  {
                    key: 'recommended' as ReviewPointPriority,
                    heading: 'Recommended Checks',
                    items: recommendedPoints,
                    accent: 'text-[#92400E]',
                    icon: AlertTriangle,
                  },
                  {
                    key: 'tip' as ReviewPointPriority,
                    heading: 'Audience & Format Tips',
                    items: tipPoints,
                    accent: 'text-[#1D3E6E]',
                    icon: Info,
                  },
                ]
              )
                .filter((group) => group.items.length > 0)
                .map((group) => {
                  const Icon = group.icon;
                  return (
                    <section
                      key={group.key}
                      className="bg-white border border-[#E4DED4] divide-y divide-[#E4DED4]"
                    >
                      <div className="px-6 py-3.5 bg-[#FAF8F4] flex items-center justify-between gap-2">
                        <h3 className={`inline-flex items-center gap-2 text-xs font-semibold ${group.accent}`}>
                          <Icon className="w-4 h-4 shrink-0" />
                          {group.heading}
                        </h3>
                        <span className="font-mono text-xs text-[#6B655D] tabular-nums">
                          {group.items.length}
                        </span>
                      </div>
                      <ul className="divide-y divide-[#E4DED4]">
                        {group.items.map((point) => (
                          <li
                            key={point.id}
                            className="px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                          >
                            <div className="space-y-1 max-w-xl">
                              <div className="text-xs font-medium text-[#6B655D]">
                                {point.category}
                              </div>
                              <p className="text-sm font-medium text-[#1A1918]">
                                {point.title}
                              </p>
                              <p className="text-xs text-[#524E48] leading-relaxed">
                                {point.guidance}
                              </p>
                            </div>
                            {point.targetTab && (
                              <button
                                type="button"
                                onClick={() => setActiveTab(point.targetTab!)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D3E6E] hover:underline whitespace-nowrap shrink-0 cursor-pointer pt-0.5"
                              >
                                {point.targetLabel || 'Open'}
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })
            )}
          </div>

          <aside className="lg:col-span-5 space-y-5">
            {/* Interactive Editor Self-Review Prompts */}
            <div className="bg-white border border-[#E4DED4] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1A1918]">
                  Helpful Review Prompts
                </h3>
                <span className="font-mono text-xs text-[#6B655D] tabular-nums">
                  {checkedPromptCount}/{EDITORIAL_REVIEW_PROMPTS.length} done
                </span>
              </div>
              <p className="text-xs text-[#524E48]">
                Optional editor walkthrough to double-check accuracy, fairness, and readability before signing off.
              </p>
              <div className="space-y-3.5 pt-1">
                {EDITORIAL_REVIEW_PROMPTS.map((prompt) => (
                  <label
                    key={prompt.id}
                    className="flex items-start gap-2.5 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checkedPrompts[prompt.id])}
                      onChange={(e) =>
                        setCheckedPrompts((prev) => ({
                          ...prev,
                          [prompt.id]: e.target.checked,
                        }))
                      }
                      className="mt-0.5 accent-[#1D3E6E] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <span className="space-y-0.5">
                      <span className="block text-xs font-medium text-[#1A1918]">
                        {prompt.label}
                      </span>
                      <span className="block text-xs text-[#6B655D] leading-relaxed">
                        {prompt.guidance}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Mirrored 4-Point Pre-Publish Sign-Off */}
            <div className="bg-white border border-[#E4DED4] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1A1918]">
                  Required Copyright Sign-Off
                </h3>
                <span className="font-mono text-xs text-[#6B655D] tabular-nums">
                  {audit.checklistCompletedCount}/4 checked
                </span>
              </div>
              <div className="space-y-3">
                {CHECKLIST_ITEMS.map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start gap-2.5 text-xs text-[#1A1918] leading-snug cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checklist[item.key])}
                      onChange={(e) => handleChecklistToggle(item.key, e.target.checked)}
                      className="mt-0.5 accent-[#1D3E6E] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={() => handleSave('published')}
                disabled={!canPublish}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-md transition-colors min-h-[40px] ${
                  canPublish
                    ? 'text-white bg-[#1D3E6E] hover:bg-[#152E52] cursor-pointer'
                    : 'text-[#6B655D] bg-[#F2EEE7] border border-[#E4DED4] cursor-not-allowed'
                }`}
              >
                {!canPublish && <Lock className="w-3.5 h-3.5" />}
                {canPublish ? 'Publish Reviewed Article' : 'Complete Required Points to Publish'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
