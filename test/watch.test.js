const test = require('node:test');
const assert = require('node:assert');
const { classifyFetch, analyzeWatchPage } = require('../src/watch');
const { searchTerms } = require('../src/search-terms');
const kw = require('../config/keywords.json');

const config = { keywords: kw.keywords, weights: kw.weights, funders: [] };
const long = 'Some page text about our work and values. '.repeat(30);

test('classifyFetch separates readable, blocked, moved, script-only and unreachable pages', () => {
  assert.strictEqual(classifyFetch(200, long), 'Readable');
  assert.strictEqual(classifyFetch(403, 'Just a moment...'), 'Blocked to automated checks');
  assert.strictEqual(classifyFetch(200, '<html><title>Just a moment...</title></html>'), 'Blocked to automated checks');
  assert.strictEqual(classifyFetch(404, long), 'Moved or missing');
  assert.strictEqual(classifyFetch(500, long), 'Moved or missing');
  assert.strictEqual(classifyFetch(200, 'This page requires JavaScript to be enabled to function. ' + long), 'Needs a browser (script-driven page)');
  assert.strictEqual(classifyFetch(200, 'tiny'), 'Needs a browser (script-driven page)');
  assert.strictEqual(classifyFetch(null, ''), 'Unreachable');
});

const html = '<html><head><title>Open Calls | Example Foundation</title></head><body><nav>Menu</nav>' +
  '<h1>Open calls</h1><p>We support data curation and FAIR data stewardship for research repositories.</p>' +
  '<p>Application deadline: March 3, 2027 at 5pm ET.</p><p>Letter of intent due January 12, 2027.</p>' +
  '<p>Our history and values go back many decades and we care deeply about our mission.</p></body></html>';

test('analyzeWatchPage finds the title, keyword matches, deadline-style lines and a hash', () => {
  const r = analyzeWatchPage(html, null, config);
  assert.strictEqual(r.title, 'Open Calls | Example Foundation');
  assert.ok(r.matches.includes('data curation'));
  assert.ok(r.score > 0);
  assert.ok(r.highlights.some((h) => h.includes('March 3, 2027')));
  assert.ok(r.highlights.some((h) => h.includes('January 12, 2027')));
  assert.ok(!r.highlights.some((h) => h.includes('history and values')));
  assert.strictEqual(r.changed, false);
  assert.ok(r.hash.length > 0);
});
test('analyzeWatchPage reports a change only when the text really changed', () => {
  const first = analyzeWatchPage(html, null, config);
  assert.strictEqual(analyzeWatchPage(html, first.hash, config).changed, false);
  assert.strictEqual(analyzeWatchPage(html.replace('March 3, 2027', 'April 7, 2027'), first.hash, config).changed, true);
  assert.strictEqual(analyzeWatchPage(html.replace(/<p>/g, '\n<p>  '), first.hash, config).changed, false);
});
test('highlights are unique and capped at six', () => {
  const many = '<html><body>' + Array.from({ length: 12 }, (_, i) => `<p>Application deadline: March ${i + 1}, 2027 for round ${i}.</p>`).join('') + '<p>Application deadline: March 1, 2027 for round 0.</p></body></html>';
  const r = analyzeWatchPage(many, null, config);
  assert.strictEqual(r.highlights.length, 6);
  assert.strictEqual(new Set(r.highlights).size, 6);
});
test('analyzeWatchPage never throws on empty or odd input', () => {
  const r = analyzeWatchPage('', null, config);
  assert.deepStrictEqual(r.matches, []);
  assert.strictEqual(r.title, '');
});

test('searchTerms builds the plain search phrases from the keyword config, once each, skipping fragments and acronym-only entries', () => {
  const t = searchTerms(kw.keywords);
  assert.ok(t.includes('data curation') && t.includes('data preservation') && t.includes('metadata'));
  assert.ok(t.includes('findable, accessible, interoperable'));
  assert.ok(!t.includes('FAIR') && !t.includes('AI'));
  assert.strictEqual(new Set(t.map((x) => x.toLowerCase())).size, t.length);
  assert.ok(t.length >= 30);
  assert.ok(t.every((x) => x.length >= 4));
  assert.ok(!t.some((x) => /AND/.test(x) && x.includes(' AND ')));
});

test('highlights put lines with a date ahead of undated ones', () => {
  const h = '<html><body><p>Open Request for Proposals are listed below on this page.</p><p>Rolling applications are always welcome here.</p>' +
    '<p>Application deadline: June 5, 2027 for the main round.</p></body></html>';
  const r = analyzeWatchPage(h, null, config);
  assert.ok(r.highlights[0].includes('June 5, 2027'));
  assert.strictEqual(r.highlights.length, 3);
});
