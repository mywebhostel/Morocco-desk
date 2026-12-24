import React, { useEffect, useState } from 'react';
import { AlertCircle, ExternalLink, Globe, Link2, Loader2, ShieldCheck } from 'lucide-react';
import { NICHE_PRESETS } from '../data/seedData';
import { ALL_NEWS_CATEGORIES } from '../utils/navigation';
import { isSafeHttpUrl, validateExternalFetchUrl } from '../utils/verification';
import type { NewsCategory, StoryItem, TrustedSource } from '../types/news';

interface CrawlViewProps {
  trustedSources: TrustedSource[];
  onAddStories: (newStories: StoryItem[], openStoryId?: string) => void;
  initialQuery?: string;
  initialCategory?: NewsCategory;
}

type CrawlMode = 'search' | 'url';
type CrawlScope = 'all' | 'morocco' | 'international';

const CATEGORIES: NewsCategory[] = ALL_NEWS_CATEGORIES;

export function CrawlView({
  trustedSources,
  onAddStories,
  initialQuery,
  initialCategory,
}: CrawlViewProps) {
  const [mode, setMode] = useState<CrawlMode>('search');
  const [scope, setScope] = useState<CrawlScope>('all');
  const [query, setQuery] = useState(initialQuery || NICHE_PRESETS[0].query);
  const [category, setCategory] = useState<NewsCategory>(initialCategory || 'Casablanca & Heritage');
  const [articleUrl, setArticleUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<StoryItem[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
    if (initialCategory) {
      setCategory(initialCategory);
      if (initialCategory === 'World') setScope('international');
    }
  }, [initialQuery, initialCategory]);

  const enabledSources = trustedSources.filter((s) => s.enabled);
  const enabledDomains = enabledSources
    .filter((s) => {
      if (scope === 'all') return true;
      const srcScope = s.scope ?? (s.domain.endsWith('.ma') ? 'morocco' : 'international');
      return srcScope === scope;
    })
    .map((s) => s.domain);

  const handleSearchCrawl = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!query.trim()) {
      setError('Enter a topic or search query before crawling.');
      return;
    }

    setLoading(true);
    setResults([]);
    try {
      const response = await fetch('/api/news/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query.trim(),
          category,
          scope,
          preferredDomains: enabledDomains,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not crawl news right now. Please try again.');
        return;
      }
      setResults(Array.isArray(data?.stories) ? data.stories : []);
    } catch {
      setError('Network error while connecting to the crawl service.');
    } finally {
      setLoading(false);
    }
  };

  const handleUrlImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = validateExternalFetchUrl(articleUrl);
    if (!validation.valid || !validation.normalizedUrl) {
      setError(validation.error || 'Enter a valid public article URL.');
      return;
    }

    setLoading(true);
    setResults([]);
    try {
      const response = await fetch('/api/news/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: validation.normalizedUrl,
          category,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not extract article content from that URL.');
        return;
      }
      if (data?.story) {
        setResults([data.story]);
      }
    } catch {
      setError('Network error while fetching the article URL.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOne = (story: StoryItem, openImmediately: boolean) => {
    onAddStories([story], openImmediately ? story.id : undefined);
    setSavedIds((prev) => new Set(prev).add(story.id));
  };

  const handleSaveAll = () => {
    const unsaved = results.filter((r) => !savedIds.has(r.id));
    if (unsaved.length === 0) return;
    onAddStories(unsaved);
    setSavedIds((prev) => {
      const next = new Set(prev);
      for (const s of unsaved) next.add(s.id);
      return next;
    });
  };

  return (
    <div className="max-w-[1040px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-8">
      <div className="space-y-2 border-b border-[#E4DED4] pb-6">
        <h1 className="font-serif-display text-3xl md:text-4xl font-medium text-[#1A1918]">
          Crawl &amp; Import Stories
        </h1>
        <p className="text-sm md:text-[15px] text-[#524E48] max-w-2xl">
          Pull fresh articles from reputable web sources or import a public news link directly. Every story enters the Desk as <strong>Unverified</strong> until its claims pass cross-source fact-checking.
        </p>
      </div>

      {/* Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-[#F2EEE7] rounded-md border border-[#E4DED4] gap-1">
          <button
            type="button"
            onClick={() => { setMode('search'); setError(null); }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap min-h-[38px] ${
              mode === 'search' ? 'bg-white text-[#1A1918]' : 'text-[#524E48] hover:text-[#1A1918]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Search Web
          </button>
          <button
            type="button"
            onClick={() => { setMode('url'); setError(null); }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap min-h-[38px] ${
              mode === 'url' ? 'bg-white text-[#1A1918]' : 'text-[#524E48] hover:text-[#1A1918]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            Import URL
          </button>
        </div>

        <div className="text-xs text-[#6B655D] font-mono tabular-nums">
          Prioritizing {enabledDomains.length} trusted source{enabledDomains.length === 1 ? '' : 's'}
        </div>
      </div>

      {/* Form Panel */}
      <div className="bg-white border border-[#E4DED4] p-6 space-y-5">
        {mode === 'search' ? (
          <form onSubmit={handleSearchCrawl} className="space-y-5">
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#524E48]">Newspaper Scope</span>
              <div className="inline-flex flex-wrap gap-1 p-1 bg-[#F5F2EC] border border-[#E2DDD5]">
                {(
                  [
                    { id: 'all', label: 'All (Moroccan + International)' },
                    { id: 'morocco', label: 'Moroccan' },
                    { id: 'international', label: 'International' },
                  ] as Array<{ id: CrawlScope; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setScope(opt.id);
                      setError(null);
                    }}
                    className={`px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[34px] ${
                      scope === opt.id
                        ? 'bg-white text-[#121212] font-semibold'
                        : 'text-[#524E48] hover:text-[#121212]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#524E48]">Quick Niche Presets</span>
              <div className="flex flex-wrap gap-2">
                {NICHE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setQuery(preset.query);
                      setCategory(preset.category);
                      if (preset.category === 'World') setScope('international');
                      setError(null);
                    }}
                    className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer whitespace-nowrap min-h-[34px] ${
                      category === preset.category && query === preset.query
                        ? 'border-[#163A63] text-[#163A63] bg-[#163A63]/5 font-semibold'
                        : 'border-[#E2DDD5] text-[#524E48] hover:border-[#C9C1B4] hover:text-[#121212]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8">
                <label htmlFor="crawl-query" className="block text-xs font-medium text-[#524E48] mb-1.5">
                  Topic or Keywords
                </label>
                <input
                  id="crawl-query"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. Casablanca tramway updates or Morocco AI startups"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918] placeholder:text-[#6B655D]"
                />
              </div>

              <div className="md:col-span-4">
                <label htmlFor="crawl-category" className="block text-xs font-medium text-[#524E48] mb-1.5">
                  Editorial Beat
                </label>
                <select
                  id="crawl-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NewsCategory)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] disabled:opacity-60 rounded-md transition-colors cursor-pointer min-h-[42px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Crawling live sources...
                  </>
                ) : (
                  'Run Live Crawl'
                )}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleUrlImport} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8">
                <label htmlFor="import-url" className="block text-xs font-medium text-[#524E48] mb-1.5">
                  Public Article URL
                </label>
                <input
                  id="import-url"
                  type="url"
                  value={articleUrl}
                  onChange={(e) => setArticleUrl(e.target.value)}
                  placeholder="https://medias24.com/..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918] placeholder:text-[#6B655D] font-mono"
                />
              </div>

              <div className="md:col-span-4">
                <label htmlFor="url-category" className="block text-xs font-medium text-[#524E48] mb-1.5">
                  Editorial Beat
                </label>
                <select
                  id="url-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NewsCategory)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <p className="text-xs text-[#6B655D]">
                Only public <code className="font-mono">http://</code> and <code className="font-mono">https://</code> news links are accepted.
              </p>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] disabled:opacity-60 rounded-md transition-colors cursor-pointer shrink-0 min-h-[42px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Reading article...
                  </>
                ) : (
                  'Fetch Article'
                )}
              </button>
            </div>
          </form>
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

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3" aria-live="polite" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="bg-white border border-[#E4DED4] p-5 space-y-2.5 animate-pulse">
              <div className="h-3 w-40 bg-[#F2EEE7]" />
              <div className="h-5 w-3/4 bg-[#F2EEE7]" />
              <div className="h-4 w-full bg-[#F2EEE7]" />
            </div>
          ))}
        </div>
      )}

      {/* Results list */}
      {!loading && results.length > 0 && (
        <section aria-label="Crawled candidates" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif-display text-2xl text-[#1A1918]">
              Crawled Candidates ({results.length})
            </h2>
            {results.length > 1 && (
              <button
                type="button"
                onClick={handleSaveAll}
                className="px-3.5 py-1.5 text-xs font-medium border border-[#1D3E6E] text-[#1D3E6E] hover:bg-[#1D3E6E]/5 rounded-md transition-colors cursor-pointer"
              >
                Add All to Desk
              </button>
            )}
          </div>

          <div className="divide-y divide-[#E4DED4] border border-[#E4DED4] bg-white">
            {results.map((story) => {
              const isSaved = savedIds.has(story.id);
              return (
                <article key={story.id} className="p-5 md:p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B655D]">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium text-[#1A1918]">{story.publisher}</span>
                      <span aria-hidden="true">·</span>
                      <span>{story.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{story.publishedAt}</span>
                    </div>
                    {isSafeHttpUrl(story.sourceUrl) && (
                      <a
                        href={story.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D3E6E] hover:underline"
                      >
                        Open source
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <h3 className="font-serif-display text-xl font-medium text-[#1A1918] leading-snug">
                    {story.title}
                  </h3>

                  <p className="text-sm text-[#524E48] leading-relaxed max-w-3xl">
                    {story.summary}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleSaveOne(story, true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] rounded-md transition-colors cursor-pointer min-h-[36px]"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Save &amp; Verify Facts
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveOne(story, false)}
                      disabled={isSaved}
                      className="px-4 py-2 text-xs font-medium border border-[#CFC7BA] text-[#1A1918] hover:bg-[#F2EEE7] disabled:opacity-60 rounded-md transition-colors cursor-pointer min-h-[36px]"
                    >
                      {isSaved ? 'Added to Desk' : 'Save to Desk'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
