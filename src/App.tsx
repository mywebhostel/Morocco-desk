/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { TopBar, type ActiveTab } from './components/TopBar';
import { DeskView } from './components/DeskView';
import { CrawlView } from './components/CrawlView';
import { StoryInspector } from './components/StoryInspector';
import { ArticleStudio } from './components/ArticleStudio';
import { ArchiveView } from './components/ArchiveView';
import { SourcesView } from './components/SourcesView';
import { SEED_ARTICLES, SEED_SOURCES, SEED_STORIES } from './data/seedData';
import type { GeneratedArticle, StoryItem, TrustedSource } from './types/news';

const STORAGE_KEYS = {
  stories: 'casadesk_stories_v1',
  articles: 'casadesk_articles_v1',
  sources: 'casadesk_sources_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('desk');
  const [stories, setStories] = useState<StoryItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.stories, SEED_STORIES)
  );
  const [articles, setArticles] = useState<GeneratedArticle[]>(() =>
    loadFromStorage(STORAGE_KEYS.articles, SEED_ARTICLES)
  );
  const [sources, setSources] = useState<TrustedSource[]>(() =>
    loadFromStorage(STORAGE_KEYS.sources, SEED_SOURCES)
  );

  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);
  const [studioStoryId, setStudioStoryId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.stories, JSON.stringify(stories));
    } catch {
      // Ignore storage quota errors
    }
  }, [stories]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.articles, JSON.stringify(articles));
    } catch {
      // Ignore storage quota errors
    }
  }, [articles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.sources, JSON.stringify(sources));
    } catch {
      // Ignore storage quota errors
    }
  }, [sources]);

  const navigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSelectedStoryId(null);
    setStudioStoryId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleAddStories = (newStories: StoryItem[], openStoryId?: string) => {
    setStories((prev) => {
      const existingUrls = new Set(prev.map((s) => s.sourceUrl));
      const unique = newStories.filter((s) => !existingUrls.has(s.sourceUrl));
      return [...unique, ...prev];
    });
    if (openStoryId) {
      setSelectedStoryId(openStoryId);
      setStudioStoryId(null);
      setActiveTab('desk');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleUpdateStory = (updated: StoryItem) => {
    setStories((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDeleteStory = (storyId: string) => {
    setStories((prev) => prev.filter((s) => s.id !== storyId));
    setSelectedStoryId(null);
    setStudioStoryId(null);
  };

  const handleSaveArticle = (article: GeneratedArticle) => {
    setArticles((prev) => {
      const exists = prev.some((a) => a.id === article.id || a.storyId === article.storyId);
      if (exists) {
        return prev.map((a) => (a.id === article.id || a.storyId === article.storyId ? article : a));
      }
      return [article, ...prev];
    });

    if (article.status === 'published') {
      setStories((prev) =>
        prev.map((s) => (s.id === article.storyId ? { ...s, stage: 'published' } : s))
      );
    }
  };

  const handleDeleteArticle = (articleId: string) => {
    setArticles((prev) => prev.filter((a) => a.id !== articleId));
  };

  const handleToggleArticleStatus = (articleId: string) => {
    setArticles((prev) =>
      prev.map((a) =>
        a.id === articleId
          ? {
              ...a,
              status: a.status === 'published' ? 'draft' : 'published',
              updatedAt: new Date().toISOString(),
            }
          : a
      )
    );
  };

  const selectedStory = selectedStoryId
    ? stories.find((s) => s.id === selectedStoryId) ?? null
    : null;

  const studioStory = studioStoryId
    ? stories.find((s) => s.id === studioStoryId) ?? null
    : null;

  const studioExistingArticle = studioStory
    ? articles.find((a) => a.storyId === studioStory.id)
    : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1A1918]">
      <TopBar
        activeTab={activeTab}
        onNavigate={navigate}
        onPrimaryAction={() => navigate('crawl')}
      />

      <main className="flex-1">
        {studioStory ? (
          <ArticleStudio
            story={studioStory}
            existingArticle={studioExistingArticle}
            onBack={() => {
              setSelectedStoryId(studioStory.id);
              setStudioStoryId(null);
            }}
            onSaveArticle={handleSaveArticle}
          />
        ) : selectedStory ? (
          <StoryInspector
            story={selectedStory}
            onBack={() => setSelectedStoryId(null)}
            onUpdateStory={handleUpdateStory}
            onOpenStudio={(s) => setStudioStoryId(s.id)}
            onDeleteStory={handleDeleteStory}
          />
        ) : activeTab === 'crawl' ? (
          <CrawlView trustedSources={sources} onAddStories={handleAddStories} />
        ) : activeTab === 'archive' ? (
          <ArchiveView
            articles={articles}
            onOpenArticle={(article) => {
              const linkedStory = stories.find((s) => s.id === article.storyId);
              if (linkedStory) {
                setStudioStoryId(linkedStory.id);
              }
            }}
            onDeleteArticle={handleDeleteArticle}
            onToggleStatus={handleToggleArticleStatus}
            onGoToDesk={() => navigate('desk')}
          />
        ) : activeTab === 'sources' ? (
          <SourcesView
            sources={sources}
            onAddSource={(src) => setSources((prev) => [src, ...prev])}
            onToggleSource={(id) =>
              setSources((prev) =>
                prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
              )
            }
            onDeleteSource={(id) => setSources((prev) => prev.filter((s) => s.id !== id))}
          />
        ) : (
          <DeskView
            stories={stories}
            articleCount={articles.length}
            onSelectStory={(id) => {
              setSelectedStoryId(id);
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            onOpenCrawl={() => navigate('crawl')}
          />
        )}
      </main>

      <footer className="border-t border-[#E4DED4] mt-16">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#6B655D]">
          <span>Casa Desk · Editorial verification workflow for Moroccan creators</span>
          <span>Every draft requires cross-source verification and human review</span>
        </div>
      </footer>
    </div>
  );
}
