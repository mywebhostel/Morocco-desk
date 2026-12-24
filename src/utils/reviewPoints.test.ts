import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCopyrightCompliance } from './copyright';
import {
  EDITORIAL_REVIEW_PROMPTS,
  buildArticleReviewPoints,
  buildStoryReviewPoints,
} from './reviewPoints';
import type { GeneratedArticle, StoryItem } from '../types/news';

test('buildArticleReviewPoints flags high-risk overlap, unverified visuals, single source, and missing checklist items', () => {
  const article: GeneratedArticle = {
    id: 'art-risk',
    storyId: 's-1',
    language: 'french',
    headline: 'Casablanca coastal urban corridor launches major modernization project',
    deck: 'Short summary',
    body: 'Officials announced that Casablanca coastal urban corridor launches major modernization project ahead of upcoming events.',
    facebookPost: 'Short post',
    reelScript: 'Short',
    disclosureNote: '',
    sources: [{ url: 'https://telquel.ma/a', title: 'TelQuel', domain: 'telquel.ma' }],
    status: 'draft',
    updatedAt: '2026-12-24T05:00:00Z',
    category: 'Casablanca & Heritage',
    visualMode: 'unverified',
    copyrightChecklist: {
      originalWording: false,
      multiSourceVerified: true,
      rightsSafeVisual: false,
      shortQuotesAndLinks: false,
    },
    sourceSnapshots: [
      {
        title: 'Casablanca coastal urban corridor launches major modernization project',
        summary: 'A major update for the city.',
        publisher: 'TelQuel',
      },
    ],
  };

  const story: StoryItem = {
    id: 's-1',
    title: 'Casablanca coastal urban corridor launches major modernization project',
    summary: 'A major update for the city.',
    publisher: 'TelQuel',
    publishedAt: '2026-12-24',
    crawledAt: '2026-12-24T04:00:00Z',
    category: 'Casablanca & Heritage',
    stage: 'review',
    sourceUrl: 'https://telquel.ma/a',
    discoveredSources: [{ url: 'https://telquel.ma/a', title: 'TelQuel', domain: 'telquel.ma' }],
    verification: {
      verdict: 'review',
      summary: 'Mixed signals',
      checkedAt: '2026-12-24T04:30:00Z',
      confirmedCount: 1,
      conflictingCount: 1,
      unverifiedCount: 0,
      uniqueSourceCount: 1,
      claims: [],
      citations: [],
    },
  };

  const audit = computeCopyrightCompliance(article, story);
  const points = buildArticleReviewPoints(article, audit, story, 55);
  const ids = new Set(points.map((p) => p.id));

  assert.equal(ids.has('overlap-high'), true);
  assert.equal(ids.has('headline-high'), true);
  assert.equal(ids.has('visual-unverified'), true);
  assert.equal(ids.has('sources-single'), true);
  assert.equal(ids.has('claims-conflicting'), true);
  assert.equal(ids.has('disclosure-missing'), true);
  assert.equal(ids.has('checklist-incomplete'), true);
  assert.equal(ids.has('facebook-short'), true);
  assert.equal(ids.has('reel-short'), true);
  assert.equal(ids.has('relevance-low'), true);

  // Required points must be sorted before recommended and tip points
  assert.equal(points[0].priority, 'required');
  assert.equal(points[points.length - 1].priority, 'tip');
  assert.equal(EDITORIAL_REVIEW_PROMPTS.length >= 4, true);
});

test('buildArticleReviewPoints returns zero required items for a clean compliant article', () => {
  const clean: GeneratedArticle = {
    id: 'art-ok',
    storyId: 's-2',
    language: 'french',
    headline: 'Ce que change le nouveau busway pour les habitants d’Errahma',
    deck: 'Une liaison pensée pour fluidifier les trajets quotidiens vers le centre de Casablanca.',
    body: 'Les nouveaux aménagements visent à raccourcir les temps de parcours matinaux pour des milliers de voyageurs.',
    facebookPost: 'Bonne nouvelle pour la mobilité à Casa : des trajets plus fluides arrivent bientôt. Vous empruntez cette ligne tous les jours ?',
    reelScript: '[0-5s Hook] Tu prends le bus vers le centre de Casa chaque matin ? Voici ce qui change concrètement pour tes trajets dès cette année.',
    disclosureNote: 'Faits croisés à partir des sources citées et relus avant publication.',
    sources: [
      { url: 'https://medias24.com/1', title: 'Médias24', domain: 'medias24.com' },
      { url: 'https://mapnews.ma/2', title: 'MAP News', domain: 'mapnews.ma' },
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
        title: 'Casablanca expands regional transit corridor',
        summary: 'Public authority announces new urban mobility milestones.',
        publisher: 'MAP News',
      },
    ],
  };

  const audit = computeCopyrightCompliance(clean);
  const points = buildArticleReviewPoints(clean, audit, undefined, 90);
  const required = points.filter((p) => p.priority === 'required');
  assert.equal(required.length, 0);
});

test('buildStoryReviewPoints catches conflicting claims, missing verification, and bare fact sheet overlaps', () => {
  const story: StoryItem = {
    id: 's-disputed',
    title: 'Coastal stadium shuttle timeline sparks major debate across social networks',
    summary: 'Outlets cite competing completion quarters for fan rail connections.',
    publisher: 'Hespress',
    publishedAt: '2026-12-24',
    crawledAt: '2026-12-24T04:00:00Z',
    category: 'Football & 2030',
    stage: 'disputed',
    sourceUrl: 'https://hespress.com/1',
    discoveredSources: [{ url: 'https://hespress.com/1', title: 'Hespress', domain: 'hespress.com' }],
    bareFactSheet: ['Coastal stadium shuttle timeline sparks major debate across social networks'],
    verification: {
      verdict: 'disputed',
      summary: 'Conflicting dates',
      checkedAt: '2026-12-24T04:10:00Z',
      confirmedCount: 1,
      conflictingCount: 1,
      unverifiedCount: 1,
      uniqueSourceCount: 1,
      claims: [],
      citations: [],
    },
  };

  const points = buildStoryReviewPoints(story);
  const ids = new Set(points.map((p) => p.id));
  assert.equal(ids.has('story-conflicts'), true);
  assert.equal(ids.has('story-unverified-claims'), true);
  assert.equal(ids.has('story-single-source'), true);
  assert.equal(ids.has('factsheet-overlap'), true);
});
