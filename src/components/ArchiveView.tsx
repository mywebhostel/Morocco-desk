import React, { useMemo, useState } from 'react';
import { PenSquare, Search, Trash2 } from 'lucide-react';
import type { GeneratedArticle } from '../types/news';

interface ArchiveViewProps {
  articles: GeneratedArticle[];
  onOpenArticle: (article: GeneratedArticle) => void;
  onDeleteArticle: (articleId: string) => void;
  onToggleStatus: (articleId: string) => void;
  onGoToDesk: () => void;
}

export function ArchiveView({
  articles,
  onOpenArticle,
  onDeleteArticle,
  onToggleStatus,
  onGoToDesk,
}: ArchiveViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'published'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.headline.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.language.toLowerCase().includes(q)
      );
    });
  }, [articles, statusFilter, search]);

  return (
    <div className="max-w-[1160px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-8">
      <div className="border-b border-[#E4DED4] pb-6 space-y-2">
        <h1 className="font-serif-display text-3xl md:text-4xl font-medium text-[#1A1918]">
          Saved Articles
        </h1>
        <p className="text-sm text-[#524E48]">
          Drafted and published editorial packages grounded in verified stories.
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-[#F2EEE7] rounded-md border border-[#E4DED4] gap-1 self-start">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'draft', label: 'Drafts' },
              { id: 'published', label: 'Published' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-sm cursor-pointer whitespace-nowrap min-h-[34px] ${
                statusFilter === tab.id ? 'bg-white text-[#1A1918]' : 'text-[#524E48] hover:text-[#1A1918]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#6B655D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <label htmlFor="archive-search" className="sr-only">
            Search saved articles
          </label>
          <input
            id="archive-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved headlines..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#CFC7BA] rounded-md text-[#1A1918] placeholder:text-[#6B655D]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E4DED4] p-10 text-center space-y-3">
          <h2 className="font-serif-display text-xl text-[#1A1918]">
            No saved articles here yet
          </h2>
          <p className="text-sm text-[#524E48] max-w-md mx-auto">
            Verify a crawled story on the Desk to unlock the Article Studio and save drafts to your archive.
          </p>
          <button
            type="button"
            onClick={onGoToDesk}
            className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] rounded-md cursor-pointer"
          >
            Go to Desk
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#E4DED4] border border-[#E4DED4] bg-white">
          {filtered.map((article) => (
            <article key={article.id} className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6B655D]">
                  <span className="font-medium text-[#1D3E6E]">{article.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{article.language}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-medium capitalize ${article.status === 'published' ? 'text-[#166534]' : 'text-[#524E48]'}`}>
                    {article.status}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{article.updatedAt.slice(0, 10)}</span>
                </div>

                <h2 className="font-serif-display text-xl font-medium text-[#1A1918] leading-snug">
                  {article.headline}
                </h2>
                <p className="text-sm text-[#524E48] line-clamp-2 max-w-2xl">
                  {article.deck}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleStatus(article.id)}
                  className="px-3 py-2 text-xs font-medium border border-[#E4DED4] text-[#524E48] hover:border-[#CFC7BA] hover:text-[#1A1918] rounded-md cursor-pointer whitespace-nowrap min-h-[36px]"
                >
                  {article.status === 'published' ? 'Move to Draft' : 'Mark Published'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenArticle(article)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] rounded-md cursor-pointer whitespace-nowrap min-h-[36px]"
                >
                  <PenSquare className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteArticle(article.id)}
                  className="p-2 text-[#6B655D] hover:text-[#991B1B] rounded-md cursor-pointer"
                  aria-label={`Delete article "${article.headline}"`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
