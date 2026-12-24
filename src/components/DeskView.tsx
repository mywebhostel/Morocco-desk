import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { EditorialImage } from './EditorialImage';
import { StoryStageLabel } from './VerificationBadge';
import { formatVerificationRatio } from '../utils/verification';
import type { StoryItem, StoryStage } from '../types/news';

interface DeskViewProps {
  stories: StoryItem[];
  articleCount: number;
  onSelectStory: (storyId: string) => void;
  onOpenCrawl: () => void;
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
  onSelectStory,
  onOpenCrawl,
}: DeskViewProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [searchQuery, setSearchQuery] = useState('');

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
    return stories.find((s) => s.isLead) ?? stories[0] ?? null;
  }, [stories]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((s) => {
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
  }, [stories, filter, searchQuery]);

  const secondaryStories = useMemo(() => {
    if (!leadStory || filter !== 'all' || searchQuery.trim()) return filteredStories;
    return filteredStories.filter((s) => s.id !== leadStory.id);
  }, [filteredStories, leadStory, filter, searchQuery]);

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-10">
      {/* Editorial Hero Lead Split */}
      {leadStory && (
        <section aria-label="Lead story" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#524E48]">
                <span className="font-medium text-[#1D3E6E]">{leadStory.category}</span>
                <span aria-hidden="true">·</span>
                <StoryStageLabel stage={leadStory.stage} />
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{leadStory.publishedAt}</span>
              </div>

              <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-[42px] font-medium leading-[1.12] tracking-[-0.015em] text-[#1A1918] max-w-2xl">
                {leadStory.title}
              </h1>

              <p className="text-[15px] leading-[1.65] text-[#524E48] max-w-xl">
                {leadStory.summary}
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E4DED4] flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-[#524E48] font-mono tabular-nums">
                {leadStory.publisher} · {formatVerificationRatio(leadStory.verification)}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectStory(leadStory.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
                >
                  Inspect &amp; Draft
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectStory(leadStory.id)}
            className="lg:col-span-5 text-left group cursor-pointer focus-visible:outline-2"
            aria-label={`Open lead story: ${leadStory.title}`}
          >
            <div className="w-full h-full min-h-[240px] lg:min-h-[320px] overflow-hidden border border-[#E4DED4] bg-[#F2EEE7]">
              <EditorialImage
                src={leadStory.imageUrl}
                alt={leadStory.imageCaption || leadStory.title}
                category={leadStory.category}
                className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
          </button>
        </section>
      )}

      {/* Full-width Pipeline Summary Strip below Hero */}
      <section
        aria-label="Editorial pipeline summary"
        className="grid grid-cols-2 md:grid-cols-4 border-y border-[#E4DED4] divide-y md:divide-y-0 md:divide-x divide-[#E4DED4]"
      >
        <div className="py-4 pr-4 md:px-6 md:first:pl-0">
          <div className="text-xs text-[#6B655D] mb-1">Awaiting Verification</div>
          <div className="font-mono text-2xl font-medium text-[#1A1918] tabular-nums">{counts.crawled}</div>
        </div>
        <div className="py-4 pl-4 md:px-6">
          <div className="text-xs text-[#6B655D] mb-1">Verified &amp; Cleared</div>
          <div className="font-mono text-2xl font-medium text-[#166534] tabular-nums">{counts.verified}</div>
        </div>
        <div className="py-4 pr-4 md:px-6">
          <div className="text-xs text-[#6B655D] mb-1">Flagged / Disputed</div>
          <div className="font-mono text-2xl font-medium text-[#991B1B] tabular-nums">{counts.flagged}</div>
        </div>
        <div className="py-4 pl-4 md:px-6 md:last:pr-0">
          <div className="text-xs text-[#6B655D] mb-1">Saved Articles</div>
          <div className="font-mono text-2xl font-medium text-[#1D3E6E] tabular-nums">{articleCount}</div>
        </div>
      </section>

      {/* Story Queue Section */}
      <section aria-label="Story verification queue" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#F2EEE7] rounded-md border border-[#E4DED4] overflow-x-auto max-w-full">
            {FILTER_TABS.map((tab) => {
              const isActive = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                    isActive
                      ? 'bg-white text-[#1A1918]'
                      : 'text-[#524E48] hover:text-[#1A1918]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-[#6B655D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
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
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918] placeholder:text-[#6B655D]"
            />
          </div>
        </div>

        {secondaryStories.length === 0 ? (
          <div className="border border-[#E4DED4] bg-white p-10 text-center space-y-3">
            <h2 className="font-serif-display text-xl text-[#1A1918]">
              No stories match this filter
            </h2>
            <p className="text-sm text-[#524E48] max-w-md mx-auto">
              Clear your search filter or run a live web crawl to bring in fresh verified news stories.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={filter === 'all' && !searchQuery ? onOpenCrawl : () => { setFilter('all'); setSearchQuery(''); }}
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] rounded-md transition-colors cursor-pointer"
              >
                {filter === 'all' && !searchQuery ? 'Crawl Fresh Stories' : 'Reset Filters'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {secondaryStories.map((story) => (
              <article
                key={story.id}
                className="flex flex-col bg-white border border-[#E4DED4] transition-colors hover:border-[#CFC7BA]"
              >
                <button
                  type="button"
                  onClick={() => onSelectStory(story.id)}
                  className="text-left flex flex-col flex-1 cursor-pointer focus-visible:outline-2"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E4DED4] bg-[#F2EEE7]">
                    <EditorialImage
                      src={story.imageUrl}
                      alt={story.imageCaption || story.title}
                      category={story.category}
                      className="w-full h-full"
                    />
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B655D] mb-2.5">
                      <span>{story.category}</span>
                      <span aria-hidden="true">·</span>
                      <StoryStageLabel stage={story.stage} />
                    </div>

                    <h2 className="font-serif-display text-lg font-medium leading-[1.3] text-[#1A1918] mb-2">
                      {story.title}
                    </h2>

                    <p className="text-sm leading-relaxed text-[#524E48] line-clamp-3 mb-4">
                      {story.summary}
                    </p>

                    <div className="mt-auto pt-3 border-t border-[#E4DED4] flex items-center justify-between gap-2 text-xs text-[#6B655D]">
                      <span className="truncate font-medium text-[#524E48]">{story.publisher}</span>
                      <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                        {story.publishedAt}
                      </span>
                    </div>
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
