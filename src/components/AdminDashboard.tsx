import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Download,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { computeAdminSummary, type CopyrightGrade } from '../utils/copyright';
import { buildArticleReviewPoints } from '../utils/reviewPoints';
import type { GeneratedArticle, StoryItem, TrustedSource } from '../types/news';

interface AdminDashboardProps {
  stories: StoryItem[];
  articles: GeneratedArticle[];
  sources: TrustedSource[];
  onOpenArticle: (article: GeneratedArticle) => void;
  onGoToSources: () => void;
}

type GradeFilter = 'all' | CopyrightGrade;

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function GradeLabel({ grade }: { grade: CopyrightGrade }) {
  if (grade === 'compliant') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534] whitespace-nowrap">
        <ShieldCheck className="w-3.5 h-3.5" />
        Compliant
      </span>
    );
  }
  if (grade === 'blocked') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#991B1B] whitespace-nowrap">
        <ShieldAlert className="w-3.5 h-3.5" />
        Blocked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#92400E] whitespace-nowrap">
      <AlertTriangle className="w-3.5 h-3.5" />
      Needs Review
    </span>
  );
}

function formatVisualMode(mode: GeneratedArticle['visualMode'], hasImage?: boolean): string {
  const effective = mode ?? (hasImage ? 'original' : 'graphic');
  if (effective === 'graphic') return 'Text-only graphic';
  if (effective === 'original') return 'Original photo';
  if (effective === 'licensed') return 'Licensed / CC0';
  return 'Unverified';
}

export function AdminDashboard({
  stories,
  articles,
  sources,
  onOpenArticle,
  onGoToSources,
}: AdminDashboardProps) {
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('all');
  const [query, setQuery] = useState('');

  const summary = useMemo(
    () => computeAdminSummary(stories, articles, sources),
    [stories, articles, sources]
  );

  const filteredAudits = useMemo(() => {
    const q = query.trim().toLowerCase();
    return summary.articleAudits.filter(({ article, audit }) => {
      if (gradeFilter !== 'all' && audit.grade !== gradeFilter) return false;
      if (!q) return true;
      return (
        article.headline.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.language.toLowerCase().includes(q)
      );
    });
  }, [summary.articleAudits, gradeFilter, query]);

  const handleExportCsv = () => {
    const header = [
      'Headline',
      'Beat',
      'Language',
      'Status',
      'Copyright Score',
      'Grade',
      'Relevance Score',
      'Overlapping Phrases',
      'Headline Similarity %',
      'Visual Rights',
      'Unique Sources',
      'Checklist Completed',
    ];
    const rows = summary.articleAudits.map(({ article, audit, relevanceScore }) => [
      article.headline,
      article.category,
      article.language,
      article.status,
      audit.score,
      audit.grade,
      relevanceScore,
      audit.overlappingPhrases.length,
      audit.headlineSimilarityPct,
      formatVisualMode(article.visualMode, Boolean(article.imageUrl)),
      audit.uniqueSourceDomains,
      `${audit.checklistCompletedCount}/4`,
    ]);

    const csv = [header, ...rows]
      .map((line) => line.map(escapeCsvCell).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `casa-desk-copyright-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#121212] pb-6">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#A8442C]">
            Admin Compliance &amp; Editorial Intelligence
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold tracking-[-0.015em] text-[#121212]">
            Copyright &amp; Relevance Audit
          </h1>
          <p className="text-sm text-[#3A3A3A] max-w-2xl">
            Live scoring across your newsroom queue: phrase-overlap checks, source grounding, visual rights safety, and Moroccan audience relevance.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={summary.articleAudits.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#163A63] hover:bg-[#0F2A49] disabled:opacity-50 rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <Download className="w-3.5 h-3.5" />
          Export Audit CSV
        </button>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <section aria-label="Workspace compliance metrics" className="grid grid-cols-2 lg:grid-cols-4 border border-[#E4DED4] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E4DED4]">
        <div className="p-5 md:p-6 space-y-1.5">
          <p className="text-xs font-medium text-[#6B655D]">Avg Copyright Score</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif-display text-3xl sm:text-4xl font-medium text-[#1A1918] tabular-nums">
              {summary.avgCopyrightScore}
            </span>
            <span className="font-mono text-xs text-[#6B655D] tabular-nums">/ 100</span>
          </div>
          <p className="text-xs text-[#524E48] tabular-nums">
            {summary.zeroOverlapPct}% zero-overlap rate
          </p>
        </div>

        <div className="p-5 md:p-6 space-y-1.5 border-l border-[#E4DED4] lg:border-l-0">
          <p className="text-xs font-medium text-[#6B655D]">Avg Audience Relevance</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif-display text-3xl sm:text-4xl font-medium text-[#1A1918] tabular-nums">
              {summary.avgRelevanceScore}
            </span>
            <span className="font-mono text-xs text-[#6B655D] tabular-nums">/ 100</span>
          </div>
          <p className="text-xs text-[#524E48] tabular-nums">
            {summary.enabledSourcesCount} trusted source{summary.enabledSourcesCount === 1 ? '' : 's'} active
          </p>
        </div>

        <div className="p-5 md:p-6 space-y-1.5">
          <p className="text-xs font-medium text-[#6B655D]">Clean-Room Compliant</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif-display text-3xl sm:text-4xl font-medium text-[#166534] tabular-nums">
              {summary.compliantCount}
            </span>
            <span className="font-mono text-xs text-[#6B655D] tabular-nums">
              of {summary.totalArticles}
            </span>
          </div>
          <p className="text-xs text-[#524E48] tabular-nums">
            {summary.reviewCount} review · {summary.blockedCount} blocked
          </p>
        </div>

        <div className="p-5 md:p-6 space-y-1.5 border-l border-[#E4DED4] lg:border-l-0">
          <p className="text-xs font-medium text-[#6B655D]">Rights-Safe Visuals</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif-display text-3xl sm:text-4xl font-medium text-[#1A1918] tabular-nums">
              {summary.rightsSafeVisualPct}%
            </span>
          </div>
          <p className="text-xs text-[#524E48] tabular-nums">
            {summary.rightsSafeVisualCount} of {summary.totalArticles} graphic or cleared
          </p>
        </div>
      </section>

      {/* Secondary Analytics Grid: Beat Performance & Rule Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 bg-white border border-[#E4DED4]">
          <div className="px-6 py-4 border-b border-[#E4DED4] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#1A1918]">Editorial Beat Performance</h2>
              <p className="text-xs text-[#6B655D]">
                Average copyright respect and Moroccan audience relevance by category.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToSources}
              className="text-xs font-medium text-[#1D3E6E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manage Sources
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4DED4] bg-[#FAF8F4] text-xs font-medium text-[#524E48]">
                  <th className="py-3 px-6">Beat</th>
                  <th className="py-3 px-4 text-right">Stories</th>
                  <th className="py-3 px-4 text-right">Drafts</th>
                  <th className="py-3 px-4">Copyright</th>
                  <th className="py-3 px-4">Relevance</th>
                  <th className="py-3 px-6 text-right">Overlaps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DED4] text-sm">
                {summary.categoryStats.map((cat) => (
                  <tr key={cat.category} className="hover:bg-[#FAF8F4]/70">
                    <td className="py-3.5 px-6 font-medium text-[#1A1918] whitespace-nowrap">
                      {cat.category}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#524E48] tabular-nums">
                      {cat.storyCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#524E48] tabular-nums">
                      {cat.articleCount}
                    </td>
                    <td className="py-3.5 px-4 min-w-[130px]">
                      {cat.articleCount > 0 ? (
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-1.5 bg-[#F2EEE7] overflow-hidden">
                            <div
                              className={`h-full ${
                                cat.avgCopyrightScore >= 85
                                  ? 'bg-[#166534]'
                                  : cat.avgCopyrightScore >= 60
                                    ? 'bg-[#92400E]'
                                    : 'bg-[#991B1B]'
                              }`}
                              style={{ width: `${cat.avgCopyrightScore}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs text-[#1A1918] tabular-nums w-7 text-right">
                            {cat.avgCopyrightScore}
                          </span>
                        </div>
                      ) : (
                        <span className="font-mono text-xs text-[#6B655D]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 min-w-[130px]">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-1.5 bg-[#F2EEE7] overflow-hidden">
                          <div
                            className="h-full bg-[#1D3E6E]"
                            style={{ width: `${cat.avgRelevanceScore}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs text-[#1A1918] tabular-nums w-7 text-right">
                          {cat.avgRelevanceScore}
                        </span>
                      </div>
                    </td>
                    <td
                      className={`py-3.5 px-6 text-right font-mono text-xs tabular-nums ${
                        cat.flaggedOverlaps > 0 ? 'text-[#991B1B] font-medium' : 'text-[#6B655D]'
                      }`}
                    >
                      {cat.flaggedOverlaps}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E4DED4] p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#1A1918]">Clean-Room Rule Averages</h2>
            <p className="text-xs text-[#6B655D]">
              See which editorial safeguard passes consistently and where drafts lose points.
            </p>
          </div>
          <div className="space-y-4">
            {summary.ruleAverages.map((rule) => (
              <div key={rule.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1A1918]">{rule.label}</span>
                  <span className="font-mono text-[#524E48] tabular-nums">{rule.avgPct}%</span>
                </div>
                <div className="h-2 bg-[#F2EEE7] overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      rule.avgPct >= 85
                        ? 'bg-[#166534]'
                        : rule.avgPct >= 60
                          ? 'bg-[#1D3E6E]'
                          : 'bg-[#92400E]'
                    }`}
                    style={{ width: `${rule.avgPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="pt-4 border-t border-[#E4DED4] flex items-center justify-between text-xs text-[#6B655D]">
            <span>Pipeline status</span>
            <span className="font-mono tabular-nums">
              {summary.publishedArticles} published · {summary.unverifiedStories} awaiting verify
            </span>
          </div>
        </section>
      </div>

      {/* Article Audit Log Table */}
      <section className="bg-white border border-[#E4DED4]">
        <div className="px-6 py-4 border-b border-[#E4DED4] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5">
            <h2 className="text-base font-semibold text-[#1A1918]">Article Compliance Log</h2>
            <div className="flex items-center gap-4 text-xs" role="tablist" aria-label="Filter articles by copyright status">
              {(
                [
                  { id: 'all', label: `All (${summary.totalArticles})` },
                  { id: 'compliant', label: `Compliant (${summary.compliantCount})` },
                  { id: 'review', label: `Needs Review (${summary.reviewCount})` },
                  { id: 'blocked', label: `Blocked (${summary.blockedCount})` },
                ] as Array<{ id: GradeFilter; label: string }>
              ).map((item) => {
                const active = gradeFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setGradeFilter(item.id)}
                    className={`relative pb-1 font-medium whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
                      active ? 'text-[#1D3E6E]' : 'text-[#6B655D] hover:text-[#1A1918]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#1D3E6E]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-[#6B655D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search headline or beat..."
              aria-label="Search audited articles"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF8F4] border border-[#CFC7BA] rounded-md text-[#1A1918]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4DED4] bg-[#FAF8F4] text-xs font-medium text-[#524E48]">
                <th className="py-3 px-6">Article</th>
                <th className="py-3 px-4">Compliance</th>
                <th className="py-3 px-4 text-right">Copyright</th>
                <th className="py-3 px-4 text-right">Relevance</th>
                <th className="py-3 px-4 text-right">Overlaps</th>
                <th className="py-3 px-4">Visual Rights</th>
                <th className="py-3 px-4 text-right">Checklist</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DED4] text-sm">
              {filteredAudits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 px-6 text-center text-sm text-[#6B655D]">
                    No articles match the current compliance filter.
                  </td>
                </tr>
              ) : (
                filteredAudits.map(({ article, audit, relevanceScore, linkedStory }) => {
                  const topPoint =
                    audit.grade !== 'compliant'
                      ? buildArticleReviewPoints(article, audit, linkedStory, relevanceScore).find(
                          (p) => p.priority === 'required' || p.priority === 'recommended'
                        )
                      : undefined;
                  return (
                  <tr key={article.id} className="hover:bg-[#FAF8F4]/70 align-middle">
                    <td className="py-4 px-6 min-w-[260px] max-w-[380px]">
                      <div className="font-medium text-[#1A1918] line-clamp-2">
                        {article.headline}
                      </div>
                      <div className="mt-1 text-xs text-[#6B655D] flex flex-wrap items-center gap-x-2">
                        <span>{article.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{article.language}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{article.status}</span>
                      </div>
                      {topPoint && (
                        <p className="mt-1.5 text-xs text-[#92400E] leading-snug">
                          Next: {topPoint.title}
                        </p>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <GradeLabel grade={audit.grade} />
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs font-medium text-[#1A1918] tabular-nums whitespace-nowrap">
                      {audit.score} / 100
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs text-[#1D3E6E] tabular-nums whitespace-nowrap">
                      {relevanceScore} / 100
                    </td>
                    <td
                      className={`py-4 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                        audit.overlappingPhrases.length > 0 ? 'text-[#991B1B] font-medium' : 'text-[#524E48]'
                      }`}
                    >
                      {audit.overlappingPhrases.length}
                    </td>
                    <td className="py-4 px-4 text-xs text-[#524E48] whitespace-nowrap">
                      {formatVisualMode(article.visualMode, Boolean(article.imageUrl))}
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs text-[#524E48] tabular-nums whitespace-nowrap">
                      {audit.checklistCompletedCount}/4
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(article)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D3E6E] hover:underline cursor-pointer"
                      >
                        Review in Studio
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
