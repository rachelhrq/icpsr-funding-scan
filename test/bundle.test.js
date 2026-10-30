const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { buildBundle } = require('../scripts/bundle-nodes');

test('bundle has no require/module.exports and exposes every function plus CONFIG', () => {
  const code = buildBundle();
  assert.ok(!/\brequire\(/.test(code));
  assert.ok(!/module\.exports/.test(code));
  const ctx = vm.createContext({});
  vm.runInContext(code + '\nthis.api = { scoreOpportunity, normalizeGrantsGov, normalizeSam, orspDeadlines, mergeCandidates, parseNsfAwards, parseNihReporter, buildBrief, matchIcpsrProjects, detectChange, CONFIG, parseNihGuidePage, nextDueDate, enrichWithNihPage, seriesKey, linkSeries, nihGuideUrl, describeSeries, classifyAudience, searchTerms, classifyFetch, analyzeWatchPage, summarize, eligibilitySummary, fieldsNote, buildRecord, inheritFromPredecessor, parseNsfPage, classifyState, checkSamResponse, formatUsd };', ctx);
  for (const [name, v] of Object.entries(ctx.api)) assert.ok(v, `${name} missing`);
});

test('bundled scoring runs with the bundled CONFIG', () => {
  const ctx = vm.createContext({});
  vm.runInContext(buildBundle() + '\nthis.r = scoreOpportunity({title:"FAIR data and data curation",description:"",agency:"National Science Foundation"}, CONFIG);', ctx);
  assert.ok(ctx.r.score > 0 && ctx.r.funderMatch === true);
});
