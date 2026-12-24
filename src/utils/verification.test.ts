import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canGenerateArticle,
  computeVerificationVerdict,
  deduplicateSources,
  extractJsonFromText,
  formatVerificationRatio,
  isSafeHttpUrl,
  normalizeDomain,
  validateExternalFetchUrl,
} from './verification';
import type { ClaimCheck, StoryItem } from '../types/news';

test('isSafeHttpUrl allows http/https and rejects javascript/data schemes', () => {
  assert.equal(isSafeHttpUrl('https://hespress.com/article-1'), true);
  assert.equal(isSafeHttpUrl('http://mapnews.ma/en'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<h1>x</h1>'), false);
  assert.equal(isSafeHttpUrl(''), false);
});

test('validateExternalFetchUrl blocks SSRF private/loopback addresses and accepts public URLs', () => {
  assert.equal(validateExternalFetchUrl('').valid, false);
  assert.equal(validateExternalFetchUrl('ftp://example.com/feed').valid, false);
  assert.equal(validateExternalFetchUrl('http://localhost:3000/api').valid, false);
  assert.equal(validateExternalFetchUrl('http://127.0.0.1/secret').valid, false);
  assert.equal(validateExternalFetchUrl('http://169.254.169.254/latest/meta-data').valid, false);
  assert.equal(validateExternalFetchUrl('http://10.0.0.5/internal').valid, false);
  assert.equal(validateExternalFetchUrl('http://192.168.1.10/router').valid, false);
  assert.equal(validateExternalFetchUrl('https://user:pass@example.com/a').valid, false);

  const ok = validateExternalFetchUrl('https://telquel.ma/2026/news');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalizedUrl, 'https://telquel.ma/2026/news');
});

test('normalizeDomain strips protocol and www prefix', () => {
  assert.equal(normalizeDomain('https://www.medias24.com/economie/'), 'medias24.com');
  assert.equal(normalizeDomain('www.LeMatin.ma'), 'lematin.ma');
});

test('deduplicateSources removes duplicates and unsafe URLs', () => {
  const list = deduplicateSources([
    { url: 'https://www.hespress.com/a', title: 'Hespress' },
    { url: 'https://www.hespress.com/a', title: 'Duplicate' },
    { url: 'javascript:void(0)', title: 'Bad' },
    { url: 'https://medias24.com/b' },
  ]);
  assert.equal(list.length, 2);
  assert.equal(list[0].domain, 'hespress.com');
  assert.equal(list[1].title, 'medias24.com');
});

test('computeVerificationVerdict marks verified only when all claims confirmed across 2+ domains', () => {
  const verifiedClaims: ClaimCheck[] = [
    {
      id: 'c1',
      statement: 'Claim 1',
      status: 'confirmed',
      explanation: 'Confirmed by MAP',
      sources: [{ url: 'https://mapnews.ma/1', title: 'MAP', domain: 'mapnews.ma' }],
    },
    {
      id: 'c2',
      statement: 'Claim 2',
      status: 'confirmed',
      explanation: 'Confirmed by Le Matin',
      sources: [{ url: 'https://lematin.ma/2', title: 'Le Matin', domain: 'lematin.ma' }],
    },
  ];
  const report = computeVerificationVerdict(verifiedClaims);
  assert.equal(report.verdict, 'verified');
  assert.equal(report.confirmedCount, 2);
  assert.equal(report.uniqueSourceCount, 2);

  // Single domain only -> review
  const singleDomain = computeVerificationVerdict([
    {
      id: 'c1',
      statement: 'Only one domain',
      status: 'confirmed',
      explanation: 'Single publisher',
      sources: [{ url: 'https://example.com/1', title: 'Example', domain: 'example.com' }],
    },
  ]);
  assert.equal(singleDomain.verdict, 'review');

  // Any conflicting claim -> disputed
  const disputed = computeVerificationVerdict([
    ...verifiedClaims,
    {
      id: 'c3',
      statement: 'Conflicting date',
      status: 'conflicting',
      explanation: 'Sources disagree',
      sources: [{ url: 'https://other.ma/3', title: 'Other', domain: 'other.ma' }],
    },
  ]);
  assert.equal(disputed.verdict, 'disputed');
  assert.equal(disputed.conflictingCount, 1);
});

test('canGenerateArticle enforces verification gate', () => {
  const base: StoryItem = {
    id: 's1',
    title: 'Test',
    summary: 'Summary',
    publisher: 'Hespress',
    publishedAt: '2026-12-24',
    crawledAt: '2026-12-24T08:00:00Z',
    category: 'Morocco Brief',
    stage: 'crawled',
    sourceUrl: 'https://hespress.com/1',
    discoveredSources: [],
  };

  assert.equal(canGenerateArticle(base), false);
  assert.equal(canGenerateArticle({ ...base, stage: 'verified' }), true);
  assert.equal(canGenerateArticle({ ...base, stage: 'published' }), true);

  const reviewWithOverride: StoryItem = {
    ...base,
    stage: 'review',
    reviewerApprovedOverride: true,
    verification: {
      verdict: 'review',
      summary: 'Partial',
      checkedAt: '2026-12-24T08:05:00Z',
      confirmedCount: 1,
      conflictingCount: 0,
      unverifiedCount: 1,
      uniqueSourceCount: 1,
      claims: [],
      citations: [],
    },
  };
  assert.equal(canGenerateArticle(reviewWithOverride), true);
  assert.equal(formatVerificationRatio(reviewWithOverride.verification), 'Not yet verified');
});

test('extractJsonFromText parses direct, fenced, and embedded JSON', () => {
  assert.deepEqual(extractJsonFromText('{"a": 1}'), { a: 1 });
  assert.deepEqual(extractJsonFromText('Here is the result:\n```json\n[{"x": "ok"}]\n```'), [{ x: 'ok' }]);
  assert.equal(extractJsonFromText('no json here'), null);
});
