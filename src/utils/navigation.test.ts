import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMenuSection,
  getTrendingTopic,
  matchesMenuSection,
  matchesTrendingTopic,
  MENU_SECTIONS,
  TRENDING_TOPICS,
} from './navigation';
import type { StoryItem } from '../types/news';

const makeStory = (overrides: Partial<StoryItem>): StoryItem => ({
  id: 's1',
  title: 'Headline',
  summary: 'Summary text',
  publisher: 'Médias24',
  publishedAt: '2026-12-24',
  crawledAt: '2026-12-24T00:00:00Z',
  category: 'Morocco Brief',
  stage: 'crawled',
  sourceUrl: 'https://medias24.com/',
  discoveredSources: [],
  ...overrides,
});

test('front-page section matches every story category', () => {
  assert.equal(matchesMenuSection(makeStory({ category: 'Tech & AI' }), 'front-page'), true);
  assert.equal(matchesMenuSection(makeStory({ category: 'World' }), 'front-page'), true);
  assert.equal(matchesMenuSection(makeStory({ category: 'Climate & Energy' }), 'front-page'), true);
});

test('specific sections match their mapped categories cleanly', () => {
  const heritageStory = makeStory({ category: 'Casablanca & Heritage' });
  const techStory = makeStory({ category: 'Tech & AI' });
  const sportStory = makeStory({ category: 'Football & 2030' });

  assert.equal(matchesMenuSection(heritageStory, 'morocco'), true);
  assert.equal(matchesMenuSection(heritageStory, 'culture'), true);
  assert.equal(matchesMenuSection(heritageStory, 'sport'), false);

  assert.equal(matchesMenuSection(techStory, 'tech'), true);
  assert.equal(matchesMenuSection(techStory, 'economy'), false);

  assert.equal(matchesMenuSection(sportStory, 'sport'), true);
  assert.equal(matchesMenuSection(sportStory, 'morocco'), false);
});

test('trending topics match by exact category or story keywords with word boundary for short tokens', () => {
  const aiTopic = getTrendingTopic('ai-creators');
  assert.ok(aiTopic);

  const exactCat = makeStory({ category: 'Tech & AI', title: 'New software launch' });
  const keywordHit = makeStory({
    category: 'Business & E-Commerce',
    title: 'Moroccan AI tools help shops write product copy',
  });
  const falseSubstring = makeStory({
    category: 'Morocco Brief',
    title: 'Daily rain expected along the main coast',
  });

  assert.equal(matchesTrendingTopic(exactCat, aiTopic), true);
  assert.equal(matchesTrendingTopic(keywordHit, aiTopic), true);
  assert.equal(matchesTrendingTopic(falseSubstring, aiTopic), false);
});

test('every menu section and trending topic provides a non-empty crawl query and Arabic label', () => {
  for (const section of MENU_SECTIONS) {
    assert.ok(section.label.length > 0);
    assert.ok(section.arabicLabel.length > 0);
    assert.ok(section.crawlQuery.trim().length > 10);
  }
  for (const topic of TRENDING_TOPICS) {
    assert.ok(topic.label.length > 0);
    assert.ok(topic.arabicLabel.length > 0);
    assert.ok(topic.crawlQuery.trim().length > 10);
  }
  assert.equal(getMenuSection('world').id, 'world');
});
