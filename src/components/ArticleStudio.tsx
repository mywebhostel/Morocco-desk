import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  Save,
} from 'lucide-react';
import { NewsCardCanvas } from './NewsCardCanvas';
import { isSafeHttpUrl } from '../utils/verification';
import type { ContentLanguage, GeneratedArticle, StoryItem } from '../types/news';

interface ArticleStudioProps {
  story: StoryItem;
  existingArticle?: GeneratedArticle;
  onBack: () => void;
  onSaveArticle: (article: GeneratedArticle) => void;
}

type StudioTab = 'article' | 'facebook' | 'reel' | 'card';

const LANGUAGE_OPTIONS: Array<{ id: ContentLanguage; label: string }> = [
  { id: 'french', label: 'French' },
  { id: 'darija', label: 'Darija' },
  { id: 'english', label: 'English' },
];

export function ArticleStudio({
  story,
  existingArticle,
  onBack,
  onSaveArticle,
}: ArticleStudioProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('article');
  const [language, setLanguage] = useState<ContentLanguage>(existingArticle?.language ?? 'french');
  const [draft, setDraft] = useState<GeneratedArticle>(
    existingArticle ?? {
      id: `art-${Date.now()}`,
      storyId: story.id,
      language: 'french',
      headline: story.title,
      deck: story.summary,
      body: (story.verification?.claims ?? [])
        .filter((c) => c.status === 'confirmed')
        .map((c) => `${c.statement} ${c.explanation}`)
        .join('\n\n') || story.summary,
      facebookPost: `${story.title}\n\n${story.summary}\n\nVerified sources: ${
        (story.verification?.citations ?? story.discoveredSources)
          .slice(0, 3)
          .map((s) => s.domain)
          .join(', ')
      }`,
      reelScript: `[0-5s Hook] ${story.title}\n\n[5-20s Context] ${story.summary}\n\n[20-45s Verified Facts]\n${(
        story.verification?.claims ?? []
      )
        .filter((c) => c.status === 'confirmed')
        .map((c) => `- ${c.statement}`)
        .join('\n')}\n\n[45-60s Question] What do you think about this update?`,
      disclosureNote:
        'Facts cross-checked against listed sources. AI-assisted editorial draft reviewed before publication.',
      sources: story.verification?.citations ?? story.discoveredSources,
      status: 'draft',
      updatedAt: new Date().toISOString(),
      imageUrl: story.imageUrl,
      category: story.category,
    }
  );
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const response = await fetch('/api/news/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story, language }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not generate the article package.');
        return;
      }
      if (data?.article) {
        setDraft(data.article as GeneratedArticle);
      }
    } catch {
      setError('Network error while generating the article draft.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = (nextStatus: 'draft' | 'published') => {
    const updated: GeneratedArticle = {
      ...draft,
      language,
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
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D3E6E] hover:bg-[#152E52] rounded-md transition-colors cursor-pointer min-h-[38px]"
          >
            Mark Published
          </button>
        </div>
      </div>

      {/* Header & Generator Controls */}
      <div className="bg-white border border-[#E4DED4] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6B655D]">
            <span className="font-medium text-[#1D3E6E]">{story.category}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{draft.status}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{draft.sources.length} source{draft.sources.length === 1 ? '' : 's'} linked</span>
          </div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-medium text-[#1A1918]">
            Article &amp; Social Studio
          </h1>
          <p className="text-sm text-[#524E48]">
            Drafted strictly from verified claims. Review and personalize before posting to Facebook.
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
          ] as Array<{ id: StudioTab; label: string }>
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative pb-3 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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

          <aside className="lg:col-span-4 space-y-6">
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

      {activeTab === 'card' && <NewsCardCanvas article={draft} />}
    </div>
  );
}
