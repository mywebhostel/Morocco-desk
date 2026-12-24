import test from 'node:test';
import assert from 'node:assert/strict';
import {
  corroborateStoryAcrossArticles,
  extractHtmlMetadata,
  extractKeywords,
  parseRssFeed,
  stripHtmlAndDecode,
} from './rss';

test('stripHtmlAndDecode removes markup and decodes HTML entities safely', () => {
  const input = '<![CDATA[<p>Casablanca &amp; Rabat <b>update</b> &lt;script&gt;alert(1)&lt;/script&gt;</p>]]>';
  const cleaned = stripHtmlAndDecode(input);
  assert.equal(cleaned.includes('<'), false);
  assert.equal(cleaned.includes('Casablanca & Rabat update'), true);
});

test('parseRssFeed parses RSS 2.0 items including Google News source tags', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0">
    <channel>
      <item>
        <title>Casablanca tramway expands coastal line - Médias24</title>
        <link>https://news.google.com/rss/articles/abc</link>
        <pubDate>Thu, 24 Dec 2026 08:00:00 GMT</pubDate>
        <description>&lt;a href="https://news.google.com"&gt;New tram stations open along the coast.&lt;/a&gt;</description>
        <source url="https://medias24.com">Médias24</source>
      </item>
      <item>
        <title>Unsafe item</title>
        <link>javascript:alert(1)</link>
      </item>
    </channel>
  </rss>`;

  const parsed = parseRssFeed(xml);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].title, 'Casablanca tramway expands coastal line');
  assert.equal(parsed[0].publisher, 'Médias24');
  assert.equal(parsed[0].publishedAt, '2026-12-24');
  assert.equal(parsed[0].summary.includes('<a'), false);
});

test('extractHtmlMetadata reads OpenGraph and meta fallback tags', () => {
  const html = `<!doctype html><html><head>
    <meta property="og:title" content="Morocco AI investment grows" />
    <meta property="og:description" content="New tech hubs launch in Casablanca and Rabat." />
    <meta property="og:site_name" content="TelQuel" />
    <meta property="article:published_time" content="2026-12-23T10:00:00Z" />
  </head></html>`;

  const meta = extractHtmlMetadata(html, 'https://telquel.ma/article-1');
  assert.equal(meta.title, 'Morocco AI investment grows');
  assert.equal(meta.summary, 'New tech hubs launch in Casablanca and Rabat.');
  assert.equal(meta.publisher, 'TelQuel');
  assert.equal(meta.publishedAt, '2026-12-23');
});

test('extractKeywords strips stopwords and keeps meaningful terms', () => {
  const keywords = extractKeywords('The Casablanca stadium expansion for 2030 begins in Morocco');
  assert.equal(keywords.includes('casablanca'), true);
  assert.equal(keywords.includes('2030'), true);
  assert.equal(keywords.includes('the'), false);
});

test('corroborateStoryAcrossArticles verifies matching independent publishers and flags unmatched stories', () => {
  const story = {
    title: 'Casablanca coastal tramway line opens new stations',
    summary: 'City transit authorities opened new coastal tramway stations in Casablanca.',
    publisher: 'Médias24',
    sourceUrl: 'https://medias24.com/tramway',
  };

  const candidates = [
    {
      title: 'New coastal tramway stations inaugurated in Casablanca',
      summary: 'Casablanca transit officials confirmed coastal tramway stations are now open.',
      publisher: 'MAP News',
      publishedAt: '2026-12-24',
      sourceUrl: 'https://mapnews.ma/tramway',
    },
    {
      title: 'Casablanca opens coastal tramway stations for commuters',
      summary: 'Commuters can now ride the new Casablanca coastal tramway stations.',
      publisher: 'Le Matin',
      publishedAt: '2026-12-24',
      sourceUrl: 'https://lematin.ma/tramway',
    },
  ];

  const report = corroborateStoryAcrossArticles(story, candidates);
  assert.equal(report.verdict, 'verified');
  assert.equal(report.uniqueSourceCount >= 2, true);

  const unmatched = corroborateStoryAcrossArticles(
    { ...story, title: 'Unrelated mysterious volcano erupts on Mars', summary: 'No source covers this.' },
    candidates
  );
  assert.notEqual(unmatched.verdict, 'verified');
  assert.equal(unmatched.confirmedCount, 0);
});
