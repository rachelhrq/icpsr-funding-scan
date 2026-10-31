#!/usr/bin/env node
// Standalone scan (no n8n): npm run scan
// Optional: SAM_KEY=<key> npm run scan   (SAM.gov contracts; the key has a small daily request quota)
const fs = require('node:fs');
const path = require('node:path');

const { scoreOpportunity } = require('./src/scoring');
const { normalizeGrantsGov } = require('./src/normalize-grantsgov');
const { normalizeSam } = require('./src/normalize-sam');
const { orspDeadlines, isPastOrspDeadline, shouldHide } = require('./src/deadlines');
const { parseNsfAwards, parseNihReporter, nsfAwardQuery } = require('./src/grantees');
const { matchIcpsrProjects } = require('./src/brief');
const { checkGrantsGovResponse, checkSamResponse } = require('./src/source-check');
const { parseNsfPage, enrichWithPage, classifyState } = require('./src/program-page');
const { parseNihGuidePage, enrichWithNihPage, linkSeries, describeSeries, nihGuideUrl, inheritFromPredecessor } = require('./src/nih-guide');
const { classifyAudience } = require('./src/audience');
const { buildRecord } = require('./src/snapshot');
const { renderPage } = require('./src/render');
const { searchTerms } = require('./src/search-terms');
const { sweepCodes } = require('./src/agency-sweep');
const federalAgencies = require('./config/federal-agencies.json');
const { classifyFetch, analyzeWatchPage } = require('./src/watch');
const { searchPhrases, summarizeNamed } = require('./src/named');

const kw = require('./config/keywords.json');
const config = { keywords: kw.keywords, weights: kw.weights, funders: require('./config/funders.json') };
const rules = require('./config/orsp-rules.json');
const audienceCfg = require('./config/audience.json');
const directorates = require('./config/directorates.json');
const icpsrProjects = require('./config/icpsr-projects.json').projects;

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Detroit' });
const UA = { 'User-Agent': 'Mozilla/5.0 (ICPSR opportunity scan)' };
const log = [];

const GG_TERMS = searchTerms(kw.keywords); // every phrase in config/keywords.json, priority terms first
const SAM_TERMS = ['data archive', 'data repository'];

async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}
const getJson = (url, opts) => fetch(url, { signal: AbortSignal.timeout(45000), ...opts }).then((r) => r.json()).catch(() => null);
const getText = (url) => fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(45000) }).then(async (r) => ({ text: await r.text(), url: r.url, status: r.status })).catch(() => null);
const post = (url, body) => getJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

async function grantsGov() {
  const hits = new Map();
  for (const k of GG_TERMS) {
    const j = await post('https://api.grants.gov/v1/api/search2', { keyword: k, oppStatuses: 'forecasted|posted', rows: 25 });
    const c = checkGrantsGovResponse(j, 'search');
    if (!c.ok) { log.push(`Grants.gov "${k}": ${c.error}`); continue; }
    for (const h of j.data.oppHits) hits.set(h.id, h);
  }
  // Sweep every open opportunity from the named non-NSF/NIH agencies, then let scoring decide relevance.
  const facet = await post('https://api.grants.gov/v1/api/search2', { keyword: '', oppStatuses: 'forecasted|posted', rows: 1 });
  const codes = checkGrantsGovResponse(facet, 'search').ok ? sweepCodes(facet.data.agencies, federalAgencies.include) : [];
  let swept = 0;
  for (const code of codes) {
    const j = await post('https://api.grants.gov/v1/api/search2', { keyword: '', agencies: code, oppStatuses: 'forecasted|posted', rows: 100 });
    if (!checkGrantsGovResponse(j, 'search').ok) { log.push(`Grants.gov agency ${code}: no usable response`); continue; }
    for (const h of j.data.oppHits) { if (!hits.has(h.id)) swept++; hits.set(h.id, h); }
  }
  console.log(`Agency sweep: ${codes.length} agency codes, ${swept} additional opportunities`);
  console.log(`Grants.gov: ${hits.size} unique opportunities, reading details...`);
  const opps = await pool([...hits.values()], 5, async (h) => {
    const d = await post('https://api.grants.gov/v1/api/fetchOpportunity', { opportunityId: Number(h.id) });
    const c = checkGrantsGovResponse(d, 'detail');
    if (!c.ok) { log.push(`${h.number}: ${c.error}`); return null; }
    return normalizeGrantsGov(h, d.data);
  });
  return opps.filter(Boolean);
}

async function sam() {
  const key = process.env.SAM_KEY;
  if (!key) { log.push('SAM.gov contracts skipped (no SAM_KEY set)'); return []; }
  const us = (d) => d.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const from = us(new Date(Date.now() - 90 * 864e5)); const to = us(new Date());
  const recs = new Map();
  for (const k of SAM_TERMS) {
    const j = await getJson(`https://api.sam.gov/opportunities/v2/search?api_key=${key}&postedFrom=${from}&postedTo=${to}&limit=25&title=${encodeURIComponent(k)}`);
    const c = checkSamResponse(j);
    if (!c.ok) { log.push(`SAM.gov "${k}": ${c.error.split(key).join('***')} (the key may be over its daily limit)`); break; }
    for (const r of j.opportunitiesData) recs.set(r.noticeId, r);
  }
  return [...recs.values()].map(normalizeSam);
}

// A due date is only worth showing if ORSP's Full Review cutoff for it has not passed.
const orspFeasible = (due) => rules.hideAfter !== 'fullReview' || !isPastOrspDeadline(orspDeadlines(due, rules, [], today), today);

async function enrich(o) {
  if (o.announcementUrl || /nih\.gov/.test(o.programLink || '')) {
    const url = o.announcementUrl || nihGuideUrl(o.number || '') || o.programLink;
    const res = await getText(url);
    const page = res && parseNihGuidePage(res.text);
    if (page && page.kind === 'nih-guide') return { opp: enrichWithNihPage(o, page, url, today, orspFeasible), page: null };
    return { opp: { ...o, programUrl: o.programLink || '' }, page: null };
  }
  if (/nsf\.gov/.test(o.programLink || '')) {
    const res = await getText(o.programLink);
    if (res && res.status === 200) {
      const page = parseNsfPage(res.text);
      return { opp: enrichWithPage(o, page, res.url), page };
    }
    log.push(`${o.number || o.id}: NSF program page could not be read`);
  }
  return { opp: { ...o, programUrl: o.programLink || '' }, page: null };
}

async function previousGrantees(o) {
  if (/science foundation/i.test(o.agency)) {
    const j = await getJson(`https://api.nsf.gov/services/v1/awards.json?keyword=${encodeURIComponent(nsfAwardQuery(o.title))}&printFields=id,title,awardeeName,piFirstName,piLastName,date&rpp=15`);
    return parseNsfAwards(j);
  }
  if (/institutes of health/i.test(o.agency) && o.number) {
    const j = await post('https://api.reporter.nih.gov/v2/projects/search', { criteria: { foa: [o.number] }, limit: 5 });
    return parseNihReporter(j);
  }
  return [];
}

async function seriesInfo(o) {
  const none = { note: '', pred: null };
  if (!/institutes of health/i.test(o.agency) || !o.number) return none;
  const j = await post('https://api.grants.gov/v1/api/search2', { keyword: o.title.replace(/\([^)]*\)/g, ' '), oppStatuses: 'forecasted|posted|closed|archived', rows: 10 });
  if (!checkGrantsGovResponse(j, 'search').ok) return none;
  const related = j.data.oppHits.map((h) => normalizeGrantsGov(h, null)).filter((r) => r.number && r.id !== o.id);
  const link = linkSeries([o, ...related]).get(o.id);
  for (const p of link.predecessors) {
    const u = nihGuideUrl(p.number);
    const res = u && await getText(u);
    if (res && res.status === 200) p.page = parseNihGuidePage(res.text);
  }
  const pred = [...link.predecessors].reverse().find((p) => p.page && p.page.kind === 'nih-guide') || null;
  return { note: describeSeries(link), pred };
}

async function watchList() {
  const dataDir = path.join(__dirname, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const stateFile = path.join(dataDir, 'watch-state.json');
  const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
  const sources = require('./config/watchlist.json').sources;
  const items = await pool(sources, 4, async (s) => {
    const res = await getText(s.url);
    const status = classifyFetch(res ? res.status : null, res ? res.text : '');
    if (status !== 'Readable') return { ...s, status, title: '', matches: [], score: 0, highlights: [], changed: false };
    return { ...s, status, ...analyzeWatchPage(res.text, state[s.url] ?? null, { keywords: kw.keywords, weights: kw.weights, funders: [] }) };
  });
  for (const w of items) if (w.hash) state[w.url] = w.hash;
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
  return items.sort((a, b) => Number(b.changed) - Number(a.changed) || b.score - a.score);
}

async function namedWatch() {
  const entries = require('./config/named-watch.json').proposals;
  return pool(entries, 2, async (e) => {
    const hits = new Map(); let failed = 0;
    for (const phrase of searchPhrases(e)) {
      const j = await post('https://api.grants.gov/v1/api/search2', { keyword: phrase, oppStatuses: 'forecasted|posted|closed|archived', rows: 25 });
      const c = checkGrantsGovResponse(j, 'search');
      if (!c.ok) { failed++; log.push(`Named proposal "${e.name.slice(0, 50)}": ${c.error}`); continue; }
      for (const h of j.data.oppHits) hits.set(h.id, h);
    }
    return { ...summarizeNamed(e, [...hits.values()], today), checkFailed: failed > 0 && hits.size === 0 };
  });
}

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

(async () => {
  const outDir = path.join(__dirname, 'output');
  fs.mkdirSync(outDir, { recursive: true });
  const vettingFile = path.join(__dirname, 'data', 'vetting.json');
  const vetting = fs.existsSync(vettingFile) ? JSON.parse(fs.readFileSync(vettingFile, 'utf8')) : {};

  console.log(`Searching Grants.gov (all federal agencies) for ${GG_TERMS.length} phrases...`);
  const fetched = [...(await grantsGov()), ...(await sam())];
  console.log(`${fetched.length} opportunities fetched; reading program pages...`);
  const enriched = await pool(fetched, 5, enrich);

  const scored = enriched
    .map(({ opp, page }) => ({ opp, score: scoreOpportunity(opp, config), state: classifyState(opp, page, today), audience: classifyAudience(opp, audienceCfg) }))
    .filter((x) => x.score.matchedTerms.length && x.state.state !== 'Closed');
  const individual = scored.filter((x) => x.audience.audience !== 'Organization');
  const audienceOk = scored.filter((x) => x.audience.audience === 'Organization');
  const withDeadlines = audienceOk.map((x) => ({ ...x, deadlines: orspDeadlines(x.state.effectiveCloseDate, rules, [], today) }));
  const pastOrsp = withDeadlines.filter((x) => shouldHide(x.deadlines, rules, today));
  const keep = withDeadlines.filter((x) => !shouldHide(x.deadlines, rules, today));
  const orspWarned = keep.filter((x) => isPastOrspDeadline(x.deadlines, today));
  console.log(`${scored.length} relevant; ${individual.length} dropped (individual awards, identity-group or place-based)`);
  individual.forEach((x) => console.log(`  dropped (${x.audience.audience}): ${x.opp.title.slice(0, 74)}`));
  console.log(`${pastOrsp.length} hidden because the ORSP Full Review deadline has passed (setting: ${rules.hideAfter})`);
  console.log(`${orspWarned.length} still open to the sponsor but past the ORSP Full Review cutoff (listed with a warning)`);
  orspWarned.forEach((x) => console.log(`  ORSP cutoff passed, proposal due ${x.state.effectiveCloseDate}: ${x.opp.title.slice(0, 64)}`));
  pastOrsp.forEach((x) => console.log(`  past ORSP deadline: ${x.opp.title.slice(0, 66)} (sponsor ${x.state.effectiveCloseDate}, ORSP ${x.deadlines.internal[0].date})`));

  console.log('Looking up previous grantees and earlier versions...');
  const records = await pool(keep, 4, async (x) => {
    const [grantees, series] = await Promise.all([previousGrantees(x.opp), seriesInfo(x.opp)]);
    let opp = { ...x.opp, seriesNote: series.note };
    if (series.pred) opp = inheritFromPredecessor(opp, series.pred.number, series.pred.page);
    const deadlines = x.deadlines;
    return buildRecord({ opp, score: x.score, state: x.state, deadlines, grantees, icpsrMatches: matchIcpsrProjects(opp, icpsrProjects), directorates });
  });
  const rank = { Active: 0, 'Awaiting posting': 1 };
  records.sort((a, b) => rank[a.state] - rank[b.state] || b.score - a.score);

  console.log('Checking the watch list (foundations and State of Michigan)...');
  const watch = await watchList();
  console.log('Checking named proposals...');
  const named = await namedWatch();
  named.forEach((n) => console.log(`  named: ${n.state.padEnd(15)} ${n.name.slice(0, 70)}${n.current ? '  ' + n.current.number : n.last ? '  (last cycle ' + n.last.number + ')' : ''}`));
  fs.writeFileSync(path.join(outDir, 'opportunities.html'), renderPage(records, { generatedAt: today, vetting, watch, named }));
  fs.writeFileSync(path.join(outDir, 'artifact.html'), renderPage(records, { generatedAt: today, vetting, watch, named }, { fragment: true })); // for publishing as a private claude.ai page
  fs.writeFileSync(path.join(outDir, 'opportunities.json'), JSON.stringify(records, null, 2));
  const cols = [['State', (r) => r.state], ['Opportunity', (r) => r.title], ['Funder', (r) => r.funder], ['Directorate / institutes', (r) => r.directorate],
    ['Proposal deadline', (r) => r.deadline.sponsor], 
    ['Amount', (r) => r.money.amount], ['Awards', (r) => r.money.awards], ['Period', (r) => r.money.period], ['Tiers', (r) => r.money.tiers],
    ['Who can apply', (r) => r.eligibility], ['Typical fields', (r) => r.fieldsNote], ['Summary', (r) => r.summary], ['Why it fits', (r) => r.whyFit.terms.join('; ')],
    ['Score', (r) => r.score], ['Program page', (r) => r.programUrl], ['Announcement', (r) => r.url]];
  fs.writeFileSync(path.join(outDir, 'opportunities.csv'), [cols.map((c) => csvCell(c[0])).join(','), ...records.map((r) => cols.map((c) => csvCell(c[1](r))).join(','))].join('\n'));

  watch.forEach((w) => console.log(`  watch: ${w.status.padEnd(38)} ${w.name}${w.matches.length ? '  [' + w.matches.slice(0, 3).join(', ') + ']' : ''}`));
  console.log(`\nWrote ${records.length} opportunities to output/opportunities.html (also .csv and .json)`);
  if (log.length) console.log('Notes:\n  ' + log.join('\n  '));
})();
