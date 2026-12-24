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
import { AdminDashboard } from './components/AdminDashboard';
import {
  INTERNATIONAL_SEED_SOURCES,
  SEED_ARTICLES,
  SEED_SOURCES,
  SEED_STORIES,
} from './data/seedData';
import type { MenuSectionId, TrendingTopic } from './utils/navigation';
import type { GeneratedArticle, NewsCategory, StoryItem, TrustedSource } from './types/news';

const STORAGE_KEYS = {
  stories: 'casadesk_stories_v1',
  articles: 'casadesk_articles_v1',
  sources: 'casadesk_sources_v1',
  intlSourcesMigrated: 'moroccan_compass_intl_sources_v1',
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

function loadSourcesWithInternational(): TrustedSource[] {
  const existing = loadFromStorage<TrustedSource[]>(STORAGE_KEYS.sources, SEED_SOURCES);
  try {
    const alreadyMerged = window.localStorage.getItem(STORAGE_KEYS.intlSourcesMigrated) === '1';
    if (!alreadyMerged) {
      const existingDomains = new Set(existing.map((s) => s.domain.toLowerCase()));
      const additions = INTERNATIONAL_SEED_SOURCES.filter(
        (s) => !existingDomains.has(s.domain.toLowerCase())
      );
      window.localStorage.setItem(STORAGE_KEYS.intlSourcesMigrated, '1');
      if (additions.length > 0) {
        return [...existing, ...additions];
      }
    }
  } catch {
    // Ignore storage errors
  }
  return existing;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('desk');
  const [activeSection, setActiveSection] = useState<MenuSectionId>('front-page');
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [crawlPrefill, setCrawlPrefill] = useState<{
    query?: string;
    category?: NewsCategory;
  }>({});
  const [stories, setStories] = useState<StoryItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.stories, SEED_STORIES)
  );
  const [articles, setArticles] = useState<GeneratedArticle[]>(() =>
    loadFromStorage(STORAGE_KEYS.articles, SEED_ARTICLES)
  );
  const [sources, setSources] = useState<TrustedSource[]>(() =>
    loadSourcesWithInternational()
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

  const handleSelectSection = (sectionId: MenuSectionId) => {
    setActiveSection(sectionId);
    setActiveTopicId(null);
    setActiveTab('desk');
    setSelectedStoryId(null);
    setStudioStoryId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectTopic = (topic: TrendingTopic) => {
    setActiveTopicId((prev) => (prev === topic.id && activeTab === 'desk' ? null : topic.id));
    setActiveTab('desk');
    setSelectedStoryId(null);
    setStudioStoryId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleCrawlWithPrefill = (query: string, category: NewsCategory) => {
    setCrawlPrefill({ query, category });
    navigate('crawl');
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
    <div className="min-h-screen flex flex-col bg-[#FDFCFA] text-[#121212]">
      <TopBar
        activeTab={activeTab}
        activeSection={activeSection}
        activeTopicId={activeTopicId}
        onNavigate={navigate}
        onSelectSection={handleSelectSection}
        onSelectTopic={handleSelectTopic}
        onPrimaryAction={() => navigate('crawl')}
      />

      <main className="flex-1">
        {studioStory ? (
          <ArticleStudio
            story={studioStory}
            existingArticle={studioExistingArticle}
            trustedSources={sources}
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
          <CrawlView
            trustedSources={sources}
            onAddStories={handleAddStories}
            initialQuery={crawlPrefill.query}
            initialCategory={crawlPrefill.category}
          />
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
            onGoToDesk={() => handleSelectSection('front-page')}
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
        ) : activeTab === 'admin' ? (
          <AdminDashboard
            stories={stories}
            articles={articles}
            sources={sources}
            onOpenArticle={(article) => {
              const linkedStory = stories.find((s) => s.id === article.storyId);
              if (linkedStory) {
                setStudioStoryId(linkedStory.id);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }
            }}
            onGoToSources={() => navigate('sources')}
          />
        ) : (
          <DeskView
            stories={stories}
            articleCount={articles.length}
            activeSection={activeSection}
            activeTopicId={activeTopicId}
            onSelectStory={(id) => {
              setSelectedStoryId(id);
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            onOpenCrawl={() => navigate('crawl')}
            onClearSectionFilter={() => handleSelectSection('front-page')}
            onCrawlTopic={handleCrawlWithPrefill}
          />
        )}
      </main>

      <footer className="mt-16 bg-[#FDFCFA]">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8">
          <div className="nyt-double-rule" aria-hidden="true" />
          <div className="py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-3">
              <span dir="rtl" lang="ar" className="font-arabic-masthead text-2xl font-bold text-[#121212] leading-none">
                البوصلة المغربية
              </span>
              <span className="text-[11px] uppercase tracking-[0.09em] text-[#A8442C] font-medium">
                The Moroccan Compass · La Boussole Marocaine
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs text-[#66635E]">
              <span>Editorial verification workflow for Moroccan creators</span>
              <span className="hidden sm:inline text-[#C9C1B4]" aria-hidden="true">·</span>
              <span>Clean-room source attribution</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
