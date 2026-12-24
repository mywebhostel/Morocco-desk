import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAdminSummary,
  computeCopyrightCompliance,
  computeHeadlineSimilarityPct,
  computeRelevanceScore,
  findOverlappingPhrases,
} from './copyright';
import type { GeneratedArticle, StoryItem, TrustedSource } from '../types/news';

test('findOverlappingPhrases detects exact 6+ word verbatim runs against source text', () => {
  const sources = [
    {
      title: 'Casablanca coastal urban corridor opens new parks',
      summary: 'City officials announced an investment of nearly 500 million dirhams for coastal infrastructure upgrades.',
      publisher: 'TelQuel',
    },
  ];

  const cleanDraft = 'Casablanca plans fresh public green spaces and upgraded Atlantic transit routes for daily residents.';
  assert.equal(findOverlappingPhrases(cleanDraft, sources, 6).length, 0);

  const copiedDraft = 'Local news reports an investment of nearly 500 million dirhams for coastal infrastructure upgrades across town.';
  const overlaps = findOverlappingPhrases(copiedDraft, sources, 6);
  assert.equal(overlaps.length, 1);
  assert.equal(overlaps[0].wordCount >= 7, true);
});

test('computeHeadlineSimilarityPct scores identical headlines high and original headlines low', () => {
  const src = ['Casablanca launches new coastal tramway expansion'];
  assert.equal(computeHeadlineSimilarityPct('Casablanca launches new coastal tramway expansion', src), 100);
  assert.equal(computeHeadlineSimilarityPct('What commuters gain from Casa’s updated rail line', src) < 40, true);
});

test('computeCopyrightCompliance returns compliant for clean original drafts and blocked for copied/unverified drafts', () => {
  const cleanArticle: GeneratedArticle = {
    id: 'a1',
    storyId: 's1',
    language: 'french',
    headline: 'Ce que change la nouvelle réserve d’eau à l’ouest de Casa',
    deck: 'Une capacité supplémentaire pensée pour sécuriser les quartiers en pleine croissance.',
    body: 'La métropole renforce progressivement son réseau hydrique pour répondre à la demande croissante dans les quartiers périphériques.',
    facebookPost: 'Nouveau point confirmé à Casablanca sur la sécurité hydrique. Quel quartier attendez-vous en priorité ?',
    reelScript: '[0-5s Hook] Bonne nouvelle pour l’ouest de Casablanca...',
    disclosureNote: 'Faits croisés à partir des sources citées. Brouillon assisté par IA et relu.',
    sources: [
      { url: 'https://medias24.com/a', title: 'Médias24', domain: 'medias24.com' },
      { url: 'https://mapnews.ma/b', title: 'MAP News', domain: 'mapnews.ma' },
    ],
    status: 'draft',
    updatedAt: '2026-12-24T05:00:00Z',
    category: 'Casablanca & Heritage',
    visualMode: 'graphic',
    copyrightChecklist: {
      originalWording: true,
      multiSourceVerified: true,
      rightsSafeVisual: true,
      shortQuotesAndLinks: true,
    },
    sourceSnapshots: [
      {
        title: 'Eau potable: un nouveau réservoir inauguré à Errahma',
        summary: 'La société régionale a livré une infrastructure stratégique visant à renforcer le stockage dans la zone ouest.',
        publisher: 'TelQuel',
      },
    ],
  };

  const cleanResult = computeCopyrightCompliance(cleanArticle);
  assert.equal(cleanResult.grade, 'compliant');
  assert.equal(cleanResult.score, 100);
  assert.equal(cleanResult.allChecklistComplete, true);

  const riskyArticle: GeneratedArticle = {
    ...cleanArticle,
    id: 'a2',
    headline: 'Eau potable: un nouveau réservoir inauguré à Errahma',
    body: 'La société régionale a livré une infrastructure stratégique visant à renforcer le stockage dans la zone ouest.',
    visualMode: 'unverified',
    sources: [{ url: 'https://telquel.ma/a', title: 'TelQuel', domain: 'telquel.ma' }],
    copyrightChecklist: {
      originalWording: false,
      multiSourceVerified: false,
      rightsSafeVisual: false,
      shortQuotesAndLinks: false,
    },
  };

  const riskyResult = computeCopyrightCompliance(riskyArticle);
  assert.equal(riskyResult.grade, 'blocked');
  assert.equal(riskyResult.hasHighRiskOverlap, true);
  assert.equal(riskyResult.score < 50, true);
});

test('computeRelevanceScore prioritizes fresh Moroccan stories from trusted sources', () => {
  const sources: TrustedSource[] = [
    {
      id: '1',
      name: 'Médias24',
      domain: 'medias24.com',
      category: 'Tech & AI',
      tier: 'primary',
      language: 'FR',
      enabled: true,
    },
    {
      id: '2',
      name: 'MAP',
      domain: 'mapnews.ma',
      category: 'Morocco Brief',
      tier: 'primary',
      language: 'AR/FR',
      enabled: true,
    },
  ];
  const now = new Date('2026-12-24T12:00:00Z').getTime();

  const relevant = computeRelevanceScore(
    {
      title: 'Casablanca AI startups launch new e-commerce tools in Morocco',
      body: 'Tech creators in Rabat and Casablanca adopt Darija workflows for 2030 digital growth.',
      publishedAt: '2026-12-24',
      sources: [{ domain: 'medias24.com' }, { domain: 'mapnews.ma' }],
      hasFullPackage: true,
    },
    sources,
    now
  );

  const generic = computeRelevanceScore(
    {
      title: 'Local garden club meets on Tuesday',
      body: 'Members discussed pruning roses.',
      publishedAt: '2026-06-01',
      sources: [{ domain: 'unknown.example' }],
      hasFullPackage: false,
    },
    sources,
    now
  );

  assert.equal(relevant >= 80, true);
  assert.equal(relevant > generic, true);
});

test('computeAdminSummary aggregates compliant, review, blocked, and category averages accurately', () => {
  const stories: StoryItem[] = [
    {
      id: 's1',
      title: 'Casablanca heritage news',
      summary: 'Summary text.',
      publisher: 'TelQuel',
      publishedAt: '2026-12-24',
      crawledAt: '2026-12-24T05:00:00Z',
      category: 'Casablanca & Heritage',
      stage: 'verified',
      sourceUrl: 'https://telquel.ma/1',
      discoveredSources: [],
    },
  ];
  const articles: GeneratedArticle[] = [
    {
      id: 'a1',
      storyId: 's1',
      language: 'french',
      headline: 'Pourquoi le patrimoine de Casa attire à nouveau',
      deck: 'Regard sur la préservation urbaine.',
      body: 'Les projets se multiplient pour sauvegarder les façades historiques.',
      facebookPost: 'Patrimoine à Casa : qu’en pensez-vous ?',
      reelScript: 'Hook: Casa garde sa mémoire.',
      disclosureNote: 'Faits croisés et brouillon assisté par IA relu avant publication.',
      sources: [
        { url: 'https://telquel.ma/1', title: 'TelQuel', domain: 'telquel.ma' },
        { url: 'https://mapnews.ma/2', title: 'MAP', domain: 'mapnews.ma' },
      ],
      status: 'published',
      updatedAt: '2026-12-24T05:00:00Z',
      category: 'Casablanca & Heritage',
      visualMode: 'graphic',
      copyrightChecklist: {
        originalWording: true,
        multiSourceVerified: true,
        rightsSafeVisual: true,
        shortQuotesAndLinks: true,
      },
    },
  ];
  const summary = computeAdminSummary(stories, articles, []);
  assert.equal(summary.totalArticles, 1);
  assert.equal(summary.compliantCount, 1);
  assert.equal(summary.avgCopyrightScore, 100);
  assert.equal(summary.rightsSafeVisualPct, 100);
  assert.equal(summary.zeroOverlapPct, 100);
});
