import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { EditorialImage } from './EditorialImage';
import { StoryStageLabel } from './VerificationBadge';
import { formatVerificationRatio } from '../utils/verification';
import {
  getMenuSection,
  getTrendingTopic,
  matchesMenuSection,
  matchesTrendingTopic,
  type MenuSectionId,
} from '../utils/navigation';
import type { NewsCategory, StoryItem } from '../types/news';

interface DeskViewProps {
  stories: StoryItem[];
  articleCount: number;
  activeSection: MenuSectionId;
  activeTopicId: string | null;
  onSelectStory: (storyId: string) => void;
  onOpenCrawl: () => void;
  onClearSectionFilter: () => void;
  onCrawlTopic: (query: string, category: NewsCategory) => void;
}

type FilterOption = 'all' | 'crawled' | 'verified' | 'flagged' | 'published';

const FILTER_TABS: Array<{ id: FilterOption; label: string }> = [
  { id: 'all', label: 'All stories' },
  { id: 'crawled', label: 'Unverified' },
  { id: 'verified', label: 'Verified' },
  { id: 'flagged', label: 'Flagged' },
  { id: 'published', label: 'Published' },
];

export function DeskView({
  stories,
  articleCount,
  activeSection,
  activeTopicId,
  onSelectStory,
  onOpenCrawl,
  onClearSectionFilter,
  onCrawlTopic,
}: DeskViewProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const activeTopic = useMemo(() => getTrendingTopic(activeTopicId), [activeTopicId]);
  const currentSection = useMemo(() => getMenuSection(activeSection), [activeSection]);
  const isSectionFiltered = Boolean(activeTopic) || activeSection !== 'front-page';

  const sectionStories = useMemo(() => {
    if (activeTopic) {
      return stories.filter((s) => matchesTrendingTopic(s, activeTopic));
    }
    return stories.filter((s) => matchesMenuSection(s, activeSection));
  }, [stories, activeSection, activeTopic]);

  const counts = useMemo(() => {
    let crawled = 0;
    let verified = 0;
    let flagged = 0;
    let published = 0;
    for (const s of stories) {
      if (s.stage === 'crawled') crawled++;
      else if (s.stage === 'verified') verified++;
      else if (s.stage === 'disputed' || s.stage === 'review') flagged++;
      else if (s.stage === 'published') published++;
    }
    return { crawled, verified, flagged, published };
  }, [stories]);

  const leadStory = useMemo(() => {
    if (isSectionFiltered) return null;
    return stories.find((s) => s.isLead) ?? stories[0] ?? null;
  }, [stories, isSectionFiltered]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectionStories.filter((s) => {
      if (filter === 'crawled' && s.stage !== 'crawled') return false;
      if (filter === 'verified' && s.stage !== 'verified') return false;
      if (filter === 'flagged' && s.stage !== 'disputed' && s.stage !== 'review') return false;
      if (filter === 'published' && s.stage !== 'published') return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.publisher.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [sectionStories, filter, searchQuery]);

  const secondaryStories = useMemo(() => {
    if (!leadStory || filter !== 'all' || searchQuery.trim()) return filteredStories;
    return filteredStories.filter((s) => s.id !== leadStory.id);
  }, [filteredStories, leadStory, filter, searchQuery]);

  const deskBriefs = useMemo(() => {
    if (!leadStory) return [];
    return stories.filter((s) => s.id !== leadStory.id).slice(0, 3);
  }, [stories, leadStory]);

  const sectionLabel = activeTopic ? activeTopic.label : currentSection.label;
  const sectionArabic = activeTopic ? activeTopic.arabicLabel : currentSection.arabicLabel;
  const sectionDescription = activeTopic
    ? `Live curated coverage and cross-checked briefs tracking ${activeTopic.label}.`
    : currentSection.description;
  const sectionCrawlQuery = activeTopic ? activeTopic.crawlQuery : currentSection.crawlQuery;
  const sectionCrawlCategory = activeTopic ? activeTopic.category : currentSection.defaultCategory;

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-7 md:py-9 space-y-11">
      {/* Focused Section / Trending Topic Front Header */}
      {isSectionFiltered && (
        <section
          aria-label={`${sectionLabel} section`}
          className="border-b border-[#121212] pb-7 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClearSectionFilter}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#66635E] hover:text-[#121212] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Front Page
            </button>
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#A8442C]">
              {activeTopic
                ? activeTopic.kind === 'trending'
                  ? 'Trending Beat'
                  : 'Actual Category'
                : 'Editorial Section'}
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-baseline gap-4">
                <h1 className="font-serif-display text-[36px] md:text-[44px] font-semibold leading-[1.06] tracking-[-0.02em] text-[#121212]">
                  {sectionLabel}
                </h1>
                <span
                  dir="rtl"
                  lang="ar"
                  className="font-arabic-masthead text-[24px] md:text-[28px] text-[#A8442C] leading-none"
                >
                  {sectionArabic}
                </span>
              </div>
              <p className="font-serif-display text-[17px] leading-[1.5] text-[#3A3A3A]">
                {sectionDescription}
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <span className="text-[11px] font-mono tabular-nums text-[#66635E]">
                {sectionStories.length} {sectionStories.length === 1 ? 'story' : 'stories'} in queue
              </span>
              <button
                type="button"
                onClick={() => onCrawlTopic(sectionCrawlQuery, sectionCrawlCategory)}
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-[0.02em] text-white bg-[#163A63] hover:bg-[#0F2A49] rounded-sm transition-colors whitespace-nowrap cursor-pointer min-h-[38px]"
              >
                Crawl live {sectionLabel}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* NYT-Inspired Asymmetric Broadsheet Front Page */}
      {leadStory && (
        <section
          aria-label="Lead story"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-0 items-stretch border-b border-[#121212] pb-9"
        >
          {/* Left Column: Commanding Lead Headline & Deck */}
          <div className="lg:col-span-4 lg:pr-7 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] uppercase tracking-[0.09em]">
                <span className="font-semibold text-[#A8442C]">{leadStory.category}</span>
                <span className="text-[#C9C1B4]" aria-hidden="true">·</span>
                <StoryStageLabel stage={leadStory.stage} />
              </div>

              <button
                type="button"
                onClick={() => onSelectStory(leadStory.id)}
                className="text-left group cursor-pointer"
              >
                <h1 className="font-serif-display text-[32px] sm:text-[38px] lg:text-[40px] font-semibold leading-[1.09] tracking-[-0.018em] text-[#121212] group-hover:text-[#163A63] transition-colors">
                  {leadStory.title}
                </h1>
              </button>

              <p className="font-serif-display text-[17px] leading-[1.52] text-[#3A3A3A]">
                {leadStory.summary}
              </p>

              <div className="text-[11px] text-[#66635E] font-mono tabular-nums pt-1 space-y-0.5">
                <p>{leadStory.publisher} · {leadStory.publishedAt}</p>
                <p>{formatVerificationRatio(leadStory.verification)}</p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E2DDD5] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onSelectStory(leadStory.id)}
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#163A63] hover:text-[#A8442C] transition-colors cursor-pointer"
              >
                Inspect &amp; Verify Lead
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <span className="font-arabic text-xs text-[#66635E]" aria-hidden="true">
                الصفحة الأولى
              </span>
            </div>
          </div>

          {/* Center Column: Dominant Broadsheet Photograph + Caption */}
          <div className="lg:col-span-5 lg:px-7 lg:border-l lg:border-[#E2DDD5] flex flex-col">
            <button
              type="button"
              onClick={() => onSelectStory(leadStory.id)}
              className="text-left group cursor-pointer flex-1 flex flex-col"
              aria-label={`Open lead story: ${leadStory.title}`}
            >
              <div className="w-full aspect-[4/3] lg:aspect-auto lg:flex-1 lg:min-h-[340px] overflow-hidden bg-[#F5F2EC]">
                <EditorialImage
                  src={leadStory.imageUrl}
                  alt={leadStory.imageCaption || leadStory.title}
                  category={leadStory.category}
                  className="w-full h-full transition-transform duration-500 group-hover:scale-[1.015]"
                />
              </div>
              <p className="mt-2.5 text-[11px] leading-snug text-[#66635E]">
                {leadStory.imageCaption || `Field image accompanying ${leadStory.category} dispatch.`}{' '}
                <span className="uppercase tracking-[0.04em] text-[#857F76]">
                  {leadStory.publisher}
                </span>
              </p>
            </button>
          </div>

          {/* Right Rail: Classic NYT Daily Briefing & Desk Metrics */}
          <aside className="lg:col-span-3 lg:pl-7 lg:border-l lg:border-[#E2DDD5] flex flex-col justify-between gap-6">
            <div>
              <h2 className="text-[11px] font-sans font-bold uppercase tracking-[0.12em] text-[#121212] pb-2.5 border-b border-[#121212] mb-4">
                At the Desk
              </h2>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-4 pb-5 border-b border-[#E2DDD5]">
                <div>
                  <dt className="text-[11px] text-[#66635E]">Awaiting Verify</dt>
                  <dd className="font-serif-display text-2xl font-semibold text-[#121212] tabular-nums leading-tight mt-0.5">
                    {counts.crawled}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#66635E]">Verified</dt>
                  <dd className="font-serif-display text-2xl font-semibold text-[#1E563A] tabular-nums leading-tight mt-0.5">
                    {counts.verified}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#66635E]">Flagged</dt>
                  <dd className="font-serif-display text-2xl font-semibold text-[#991B1B] tabular-nums leading-tight mt-0.5">
                    {counts.flagged}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#66635E]">Articles</dt>
                  <dd className="font-serif-display text-2xl font-semibold text-[#163A63] tabular-nums leading-tight mt-0.5">
                    {articleCount}
                  </dd>
                </div>
              </dl>

              {deskBriefs.length > 0 && (
                <div className="pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#A8442C] mb-2">
                    In the Queue
                  </p>
                  <ul className="divide-y divide-[#E2DDD5]">
                    {deskBriefs.map((brief) => (
                      <li key={brief.id} className="py-3 first:pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectStory(brief.id)}
                          className="text-left group cursor-pointer w-full space-y-1"
                        >
                          <div className="flex items-center gap-2 text-[11px] text-[#66635E]">
                            <span className="truncate">{brief.publisher}</span>
                            <span aria-hidden="true">·</span>
                            <StoryStageLabel stage={brief.stage} />
                          </div>
                          <p className="font-serif-display text-[15px] font-medium leading-[1.28] text-[#121212] group-hover:text-[#163A63] transition-colors line-clamp-2">
                            {brief.title}
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenCrawl}
              className="w-full py-2.5 px-4 text-xs font-semibold tracking-[0.03em] border border-[#121212] text-[#121212] hover:bg-[#121212] hover:text-white transition-colors cursor-pointer"
            >
              Crawl Fresh Dispatches
            </button>
          </aside>
        </section>
      )}

      {/* Below-the-Fold Broadsheet Dispatches Grid */}
      <section aria-label="Story verification queue" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DDD5] pb-3">
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#A8442C]">
              Moroccan &amp; Global Dispatches
            </p>
            <div className="flex items-center gap-6 overflow-x-auto max-w-full">
              {FILTER_TABS.map((tab) => {
                const isActive = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`relative pb-1 text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isActive
                        ? 'text-[#121212] font-semibold'
                        : 'text-[#66635E] hover:text-[#121212]'
                    }`}
                  >
                    {tab.label}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 right-0 -bottom-[13px] h-[2px] bg-[#121212]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative w-full md:w-64">
            <Search
              className="w-3.5 h-3.5 text-[#66635E] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="desk-search" className="sr-only">
              Search crawled stories
            </label>
            <input
              id="desk-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search headlines, sources..."
              className="w-full pl-6 pr-2 py-1.5 text-sm bg-transparent border-b border-[#C9C1B4] focus:border-[#121212] focus:outline-none text-[#121212] placeholder:text-[#66635E]"
            />
          </div>
        </div>

        {secondaryStories.length === 0 ? (
          <div className="border border-[#E2DDD5] bg-white p-10 text-center space-y-3">
            <h2 className="font-serif-display text-xl text-[#121212]">
              {isSectionFiltered && filter === 'all' && !searchQuery
                ? `No ${sectionLabel} dispatches in the queue yet`
                : 'No stories match this filter'}
            </h2>
            <p className="text-sm text-[#3A3A3A] max-w-md mx-auto">
              {isSectionFiltered && filter === 'all' && !searchQuery
                ? `Run a live crawl to pull verified reporting on ${sectionLabel} directly into the newsroom.`
                : 'Clear your search filter or run a live web crawl to bring in fresh verified news stories.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              {isSectionFiltered ? (
                <button
                  type="button"
                  onClick={() => onCrawlTopic(sectionCrawlQuery, sectionCrawlCategory)}
                  className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#163A63] hover:bg-[#0F2A49] rounded-sm transition-colors cursor-pointer"
                >
                  Crawl live {sectionLabel}
                </button>
              ) : null}
              <button
                type="button"
                onClick={
                  filter === 'all' && !searchQuery && !isSectionFiltered
                    ? onOpenCrawl
                    : () => {
                        setFilter('all');
                        setSearchQuery('');
                        if (isSectionFiltered) onClearSectionFilter();
                      }
                }
                className={`inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-sm transition-colors cursor-pointer ${
                  isSectionFiltered
                    ? 'border border-[#C9C1B4] text-[#121212] hover:border-[#121212]'
                    : 'text-white bg-[#163A63] hover:bg-[#0F2A49]'
                }`}
              >
                {filter === 'all' && !searchQuery && !isSectionFiltered
                  ? 'Crawl Fresh Stories'
                  : isSectionFiltered && filter === 'all' && !searchQuery
                    ? 'Back to Front Page'
                    : 'Reset Filters'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {secondaryStories.map((story) => (
              <article
                key={story.id}
                className="flex flex-col pb-6 border-b border-[#E2DDD5]"
              >
                <button
                  type="button"
                  onClick={() => onSelectStory(story.id)}
                  className="text-left flex flex-col flex-1 group cursor-pointer"
                >
                  <div className="aspect-[3/2] w-full overflow-hidden bg-[#F5F2EC] mb-4">
                    <EditorialImage
                      src={story.imageUrl}
                      alt={story.imageCaption || story.title}
                      category={story.category}
                      className="w-full h-full transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] uppercase tracking-[0.07em] mb-2">
                    <span className="font-semibold text-[#A8442C]">{story.category}</span>
                    <span className="text-[#C9C1B4]" aria-hidden="true">·</span>
                    <StoryStageLabel stage={story.stage} />
                  </div>

                  <h2 className="font-serif-display text-[21px] font-semibold leading-[1.22] tracking-[-0.01em] text-[#121212] group-hover:text-[#163A63] transition-colors mb-2">
                    {story.title}
                  </h2>

                  <p className="text-[14px] leading-[1.58] text-[#3A3A3A] line-clamp-3 mb-4">
                    {story.summary}
                  </p>

                  <div className="mt-auto pt-2 flex items-center justify-between gap-2 text-[11px] text-[#66635E]">
                    <span className="truncate font-semibold uppercase tracking-[0.04em] text-[#3A3A3A]">
                      {story.publisher}
                    </span>
                    <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                      {story.publishedAt}
                    </span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
