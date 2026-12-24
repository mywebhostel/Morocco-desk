import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  PenSquare,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { EditorialImage } from './EditorialImage';
import { ClaimStatusLabel, StoryStageLabel } from './VerificationBadge';
import { buildInitialFactSheet } from '../utils/copyright';
import { buildStoryReviewPoints } from '../utils/reviewPoints';
import {
  canGenerateArticle,
  formatVerificationRatio,
  isSafeHttpUrl,
} from '../utils/verification';
import type { StoryItem, VerificationReport } from '../types/news';

interface StoryInspectorProps {
  story: StoryItem;
  onBack: () => void;
  onUpdateStory: (updated: StoryItem) => void;
  onOpenStudio: (story: StoryItem) => void;
  onDeleteStory: (storyId: string) => void;
}

export function StoryInspector({
  story,
  onBack,
  onUpdateStory,
  onOpenStudio,
  onDeleteStory,
}: StoryInspectorProps) {
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newFact, setNewFact] = useState('');

  const cleared = canGenerateArticle(story);
  const report = story.verification;
  const factSheet = buildInitialFactSheet(story);
  const storyReviewPoints = buildStoryReviewPoints(story);

  const updateFactSheet = (nextFacts: string[]) => {
    onUpdateStory({
      ...story,
      bareFactSheet: nextFacts,
    });
  };

  const handleAddFact = () => {
    const trimmed = newFact.trim();
    if (!trimmed) return;
    updateFactSheet([...factSheet, trimmed]);
    setNewFact('');
  };

  const handleUpdateFact = (index: number, value: string) => {
    const next = [...factSheet];
    next[index] = value;
    updateFactSheet(next);
  };

  const handleRemoveFact = (index: number) => {
    const next = factSheet.filter((_, i) => i !== index);
    updateFactSheet(next);
  };

  const handleResetFactSheet = () => {
    const derived = (story.verification?.claims ?? [])
      .filter((c) => c.status === 'confirmed')
      .map((c) => c.statement.trim())
      .filter(Boolean);
    updateFactSheet(derived.length > 0 ? derived : [story.title.trim()].filter(Boolean));
  };

  const handleRunVerification = async () => {
    setError(null);
    setVerifying(true);
    try {
      const response = await fetch('/api/news/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: story.title,
          summary: story.summary,
          sourceUrl: story.sourceUrl,
          publisher: story.publisher,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Verification check failed. Please try again.');
        return;
      }

      const nextReport = data.report as VerificationReport;
      onUpdateStory({
        ...story,
        verification: nextReport,
        stage:
          nextReport.verdict === 'verified'
            ? 'verified'
            : nextReport.verdict === 'disputed'
              ? 'disputed'
              : 'review',
        reviewerApprovedOverride: false,
      });
    } catch {
      setError('Network error while verifying claims against web sources.');
    } finally {
      setVerifying(false);
    }
  };

  const handleToggleOverride = (checked: boolean) => {
    onUpdateStory({
      ...story,
      reviewerApprovedOverride: checked,
    });
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#524E48] hover:text-[#1A1918] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Desk
        </button>

        <button
          type="button"
          onClick={() => onDeleteStory(story.id)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B655D] hover:text-[#991B1B] transition-colors cursor-pointer"
          aria-label={`Remove story "${story.title}"`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Remove
        </button>
      </div>

      {/* Main Story Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-[#121212] pb-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] uppercase tracking-[0.09em] text-[#66635E]">
            <span className="font-semibold text-[#A8442C]">{story.category}</span>
            <span aria-hidden="true">·</span>
            <StoryStageLabel stage={story.stage} />
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums normal-case tracking-normal">{story.publishedAt}</span>
          </div>

          <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.12] tracking-[-0.015em] text-[#121212]">
            {story.title}
          </h1>

          <p className="font-serif-display text-[17px] leading-[1.6] text-[#3A3A3A] max-w-2xl">
            {story.summary}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[#524E48]">
            <span>
              Primary source: <strong className="text-[#1A1918]">{story.publisher}</strong>
            </span>
            {isSafeHttpUrl(story.sourceUrl) && (
              <a
                href={story.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#1D3E6E] hover:underline"
              >
                Read original
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="aspect-[4/3] w-full overflow-hidden border border-[#E4DED4] bg-[#F2EEE7]">
            <EditorialImage
              src={story.imageUrl}
              alt={story.imageCaption || story.title}
              category={story.category}
              className="w-full h-full"
            />
          </div>
          {story.imageCaption && (
            <p className="mt-2 text-xs text-[#6B655D] italic">{story.imageCaption}</p>
          )}
        </div>
      </div>

      {/* Verification Gate Action Bar */}
      <div className="bg-white border border-[#E4DED4] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif-display text-2xl text-[#1A1918]">
              Fact Verification Gate
            </h2>
            <p className="text-sm text-[#524E48]">
              {report
                ? formatVerificationRatio(report)
                : 'Claims must be cross-checked against independent web sources before article drafting unlocks.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRunVerification}
              disabled={verifying}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#1D3E6E] text-[#1D3E6E] hover:bg-[#1D3E6E]/5 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
            >
              {verifying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Checking sources...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  {report ? 'Re-verify Facts' : 'Verify Facts'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenStudio(story)}
              disabled={!cleared}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap min-h-[42px] ${
                cleared
                  ? 'bg-[#1D3E6E] text-white hover:bg-[#152E52] cursor-pointer'
                  : 'bg-[#F2EEE7] text-[#6B655D] border border-[#E4DED4] cursor-not-allowed'
              }`}
              aria-describedby={!cleared ? 'gate-lock-reason' : undefined}
            >
              {cleared ? <PenSquare className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              Create Article
            </button>
          </div>
        </div>

        {!cleared && (
          <p id="gate-lock-reason" className="text-xs text-[#6B655D] pt-2 border-t border-[#E4DED4]">
            Article generation is locked until independent sources confirm this story’s claims.
            {report && report.verdict !== 'verified' && ' Check the flagged claims below or explicitly acknowledge editor review to continue.'}
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 border border-[#991B1B]/30 bg-[#991B1B]/5 text-sm text-[#991B1B]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* What to Review Before Drafting */}
      {storyReviewPoints.length > 0 && (
        <section aria-label="Points to review before drafting" className="bg-white border border-[#E4DED4]">
          <div className="px-6 py-3.5 border-b border-[#E4DED4] bg-[#FAF8F4] flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#1A1918]">
              Points to Review Before Drafting
            </h2>
            <span className="font-mono text-xs text-[#6B655D] tabular-nums">
              {storyReviewPoints.length} item{storyReviewPoints.length === 1 ? '' : 's'}
            </span>
          </div>
          <ul className="divide-y divide-[#E4DED4]">
            {storyReviewPoints.map((pt) => (
              <li key={pt.id} className="px-6 py-3.5 flex items-start gap-3">
                {pt.priority === 'required' ? (
                  <AlertCircle className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5" />
                ) : pt.priority === 'recommended' ? (
                  <AlertTriangle className="w-4 h-4 text-[#92400E] shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 text-[#1D3E6E] shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-[#1A1918]">{pt.title}</p>
                  <p className="text-xs text-[#524E48] leading-relaxed">{pt.guidance}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Verification Evidence Breakdown */}
      {report && (
        <section aria-label="Claim verification report" className="space-y-5">
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-[#1A1918]">Editorial Verification Summary</h3>
            <p className="text-sm text-[#524E48] leading-relaxed max-w-3xl">
              {report.summary}
            </p>
            <p className="text-xs font-mono text-[#6B655D] tabular-nums">
              Checked {report.checkedAt.slice(0, 16).replace('T', ' ')} UTC · {report.confirmedCount} confirmed · {report.conflictingCount} conflicting · {report.unverifiedCount} unverified
            </p>
          </div>

          <div className="overflow-x-auto border border-[#E4DED4] bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4DED4] bg-[#FAF8F4] text-xs font-medium text-[#524E48]">
                  <th className="py-3 px-4 w-[130px]">Status</th>
                  <th className="py-3 px-4">Claim Checked</th>
                  <th className="py-3 px-4">Evidence &amp; Sources</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DED4] text-sm">
                {report.claims.map((claim) => (
                  <tr key={claim.id} className="align-top">
                    <td className="py-4 px-4 whitespace-nowrap">
                      <ClaimStatusLabel status={claim.status} />
                    </td>
                    <td className="py-4 px-4 font-medium text-[#1A1918] min-w-[220px]">
                      {claim.statement}
                    </td>
                    <td className="py-4 px-4 text-[#524E48] min-w-[240px] space-y-2">
                      <p className="leading-relaxed">{claim.explanation}</p>
                      {claim.sources.length > 0 && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                          {claim.sources.map((src) =>
                            isSafeHttpUrl(src.url) ? (
                              <a
                                key={src.url}
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#1D3E6E] hover:underline font-mono"
                              >
                                {src.domain}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : null
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Explicit Human Review Override for Review/Disputed Stories */}
          {report.verdict !== 'verified' && (
            <label className="flex items-start gap-3 p-4 border border-[#92400E]/30 bg-[#92400E]/5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(story.reviewerApprovedOverride)}
                onChange={(e) => handleToggleOverride(e.target.checked)}
                className="mt-1 accent-[#1D3E6E] w-4 h-4 cursor-pointer"
              />
              <span className="text-sm text-[#1A1918] leading-relaxed">
                <strong>I reviewed the evidence above.</strong> Unlock drafting using only the confirmed facts while flagging uncertainties clearly for readers.
              </span>
            </label>
          )}
        </section>
      )}

      {/* Clean-Room Bare Fact Sheet */}
      <section aria-label="Clean-room bare fact sheet" className="bg-white border border-[#E4DED4] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-serif-display text-xl text-[#1A1918]">
              Clean-Room Bare Fact Sheet
            </h2>
            <p className="text-sm text-[#524E48] max-w-2xl">
              List only neutral, verifiable facts (who, what, when, where, numbers). Original prose, headlines, and adjectives are stripped before Article Studio drafts from this list.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetFactSheet}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#524E48] hover:text-[#1A1918] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset from confirmed claims
          </button>
        </div>

        <div className="space-y-2.5">
          {factSheet.length === 0 ? (
            <p className="text-sm text-[#6B655D] italic py-2">
              No bare facts recorded yet. Add at least one neutral fact below before drafting.
            </p>
          ) : (
            factSheet.map((fact, idx) => (
              <div key={idx} className="flex items-start gap-2.5">
                <span className="font-mono text-xs text-[#6B655D] tabular-nums pt-2.5 w-6 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <input
                  type="text"
                  value={fact}
                  onChange={(e) => handleUpdateFact(idx, e.target.value)}
                  aria-label={`Bare fact ${idx + 1}`}
                  className="flex-1 px-3 py-2 text-sm bg-[#FAF8F4] border border-[#E4DED4] rounded-md text-[#1A1918]"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveFact(idx)}
                  aria-label={`Remove fact ${idx + 1}`}
                  className="inline-flex items-center justify-center w-9 h-9 text-[#6B655D] hover:text-[#991B1B] rounded-md transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-[#E4DED4]">
          <input
            type="text"
            value={newFact}
            onChange={(e) => setNewFact(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddFact();
              }
            }}
            placeholder="Add a neutral fact (e.g., Transit corridor upgrade covers 12 km across Casablanca)"
            className="flex-1 px-3 py-2 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918]"
          />
          <button
            type="button"
            onClick={handleAddFact}
            disabled={!newFact.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#1D3E6E] text-[#1D3E6E] hover:bg-[#1D3E6E]/5 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Fact
          </button>
        </div>
      </section>
    </div>
  );
}
