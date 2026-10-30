const test = require('node:test');
const assert = require('node:assert');
const { scoreOpportunity } = require('../src/scoring');

const config = {
  keywords: {
    infrastructure: ['data curation', 'FAIR data', 'data infrastructure', { allOf: ['data infrastructure', 'social science'] }],
    domain: ['social science research', 'aging data'],
    emerging: ['AI-enabled curation'],
  },
  funders: ['National Science Foundation (NSF)', 'U.S. Department of Justice', 'National Institute on Aging (NIA)'],
  weights: { infrastructure: 3, domain: 2, emerging: 2, funder: 3 },
};

test('NSF FAIR/curation opportunity scores above 0 with funderMatch', () => {
  const r = scoreOpportunity(
    { title: 'Findable Accessible Interoperable Reusable Open Science', description: 'Supports FAIR data and data curation.', agency: 'U.S. National Science Foundation' },
    config);
  assert.ok(r.score > 0);
  assert.deepStrictEqual(r.matchedTerms.sort(), ['FAIR data', 'data curation']);
  assert.strictEqual(r.funderMatch, true);
});

test('drone infrastructure grant has no matched terms', () => {
  const r = scoreOpportunity(
    { title: 'FY26 US DOT Drone Infrastructure Inspection Grants', description: 'Inspect bridges with drones.', agency: 'Dept of Transportation' },
    config);
  assert.deepStrictEqual(r.matchedTerms, []);
  assert.strictEqual(r.funderMatch, false);
});

test('matching is case-insensitive and whole-phrase', () => {
  const hit = scoreOpportunity({ title: 'DATA CURATION call', description: '', agency: 'X' }, config);
  assert.deepStrictEqual(hit.matchedTerms, ['data curation']);
  const miss = scoreOpportunity({ title: 'Metadata curation of datacuration', description: '', agency: 'X' }, config);
  assert.deepStrictEqual(miss.matchedTerms, []);
});

test('AND-phrase requires both parts', () => {
  const one = scoreOpportunity({ title: 'social science grants', description: '', agency: 'X' }, config);
  assert.deepStrictEqual(one.matchedTerms, []);
  const both = scoreOpportunity({ title: 'data infrastructure for social science', description: '', agency: 'X' }, config);
  assert.ok(both.matchedTerms.includes('data infrastructure AND social science'));
});

test('funder named only in the description still matches (NIH institutes)', () => {
  const r = scoreOpportunity(
    { title: 'Aging data resource', description: 'Sponsored by the National Institute on Aging.', agency: 'National Institutes of Health' },
    config);
  assert.strictEqual(r.funderMatch, true);
});

const realConfig = {
  keywords: require('../config/keywords.json').keywords,
  weights: require('../config/keywords.json').weights,
  funders: require('../config/funders.json'),
};

test('plural and spec-wording variants match', () => {
  for (const t of ['Support for data repositories', 'Required data management plans', 'longitudinal study of aging', 'data harmonization effort']) {
    const r = scoreOpportunity({ title: t, description: '', agency: 'X' }, realConfig);
    assert.ok(r.matchedTerms.length > 0, `${t} should match`);
  }
});

test('funder names match across "&"/"and" and SAM-style agency strings', () => {
  const m = (agency) => scoreOpportunity({ title: 'x', description: '', agency }, realConfig).funderMatch;
  assert.strictEqual(m('Institute of Museum and Library Services'), true);
  assert.strictEqual(m('Centers for Medicare and Medicaid Services'), true);
  assert.strictEqual(m('JUSTICE, DEPARTMENT OF.OFFICE OF JUSTICE PROGRAMS'), true);
  assert.strictEqual(m('DEPT OF DEFENSE.DEPT OF THE NAVY.NAVSUP'), true);
  assert.strictEqual(m('Department of Agriculture'), false);
});

const sc = (title, description = '') => scoreOpportunity({ title, description, agency: 'X' }, realConfig);

test('data curation and data preservation outrank every other term; FAIR and metadata come next', () => {
  const curation = sc('A call for data curation').score;
  const preservation = sc('Digital preservation of research data').score;
  const fair = sc('Implementing FAIR principles').score;
  const metadata = sc('Better metadata for datasets').score;
  const sharing = sc('Improving data sharing').score;
  assert.ok(curation > fair && curation > metadata);
  assert.ok(preservation > fair && preservation > metadata);
  assert.ok(fair > sharing && metadata > sharing);
});

test('FAIR matches as a capitalized acronym or spelled out, but not the ordinary word "fair"', () => {
  assert.ok(sc('FAIR repositories').matchedTerms.length > 0);
  assert.ok(sc('Findable, accessible, interoperable and reusable research data').matchedTerms.some((t) => /findable/i.test(t)));
  assert.ok(sc('Findable Accessible Interoperable Reusable Open Science').matchedTerms.length > 0);
  assert.deepStrictEqual(sc('A fair and open competition for all applicants').matchedTerms, []);
});

test('a call mentioning curation, preservation, FAIR and metadata scores above one with only other terms', () => {
  const all = sc('Data curation and data preservation with FAIR metadata').score;
  const other = sc('Data sharing, data privacy and data governance for longitudinal studies').score;
  assert.ok(all > other * 2);
});

test('variants of one idea count once: "FAIR principles" is not FAIR twice, studies/study is one match', () => {
  assert.deepStrictEqual(sc('Implementing FAIR principles').matchedTerms.length, 1);
  assert.strictEqual(sc('Longitudinal studies of aging').matchedTerms.filter((t) => /longitudinal/.test(t)).length, 1);
});

test('all-caps titles do not trigger the FAIR acronym (FAIR HOUSING), but real FAIR mentions still do', () => {
  assert.deepStrictEqual(sc('FAIR HOUSING INITIATIVES PROGRAM PRIVATE ENFORCEMENT INITIATIVE').matchedTerms, []);
  assert.ok(sc('Supporting FAIR data stewardship at research repositories').matchedTerms.length > 0);
  assert.ok(sc('An FAIR-aligned repository', 'Descriptions say FAIR in normal sentences.').matchedTerms.length > 0);
});

test('archives and preservation vocabulary matches: collections stewardship, digitization, historical records, oral history, born-digital', () => {
  for (const t of ['Collections Stewardship', 'Digitizing hidden collections', 'Preservation of historical records', 'Oral history projects', 'Born-digital special collections', 'Cultural heritage digitisation']) {
    assert.ok(sc(t).matchedTerms.length > 0, `${t} should match`);
  }
});
test('archive word variants count once', () => {
  assert.strictEqual(sc('Archives and archival practice for archivists').matchedTerms.filter((t) => /archiv/.test(t)).length, 1);
});
test('archives terms rank above generic data terms but below curation and preservation of data', () => {
  const arch = sc('Special collections care').score;
  assert.ok(arch > sc('Improving data sharing').score);
  assert.ok(arch < sc('A call for data curation').score);
});
test('museum exhibition grants with no archives or data wording do not match', () => {
  assert.deepStrictEqual(sc('Museum grants for exhibitions and public programs').matchedTerms, []);
});
test('searchTerms includes the archives phrases', () => {
  const t = require('../src/search-terms').searchTerms(require('../config/keywords.json').keywords);
  assert.ok(t.includes('collections stewardship') && t.includes('digitization') && t.includes('historical records'));
});

test('singular "archive"/"archival" count only in the title; plural "archives" counts anywhere', () => {
  const noise = scoreOpportunity({ title: 'Astronomy and Astrophysics Research Grants', description: 'Projects may use archival data from the telescope archive.', agency: '' }, realConfig);
  assert.deepStrictEqual(noise.matchedTerms, []);
  assert.ok(sc('Archival collections program').matchedTerms.length > 0);
  assert.ok(sc('Libraries', 'Supports libraries, archives and museums across the country.').matchedTerms.length > 0);
});
