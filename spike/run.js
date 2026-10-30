// THROWAWAY SPIKE: not tested, not the real build. Runs the pipeline locally against live APIs.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const { scoreOpportunity } = require(`${root}/src/scoring`);
const { normalizeGrantsGov } = require(`${root}/src/normalize-grantsgov`);
const { normalizeSam } = require(`${root}/src/normalize-sam`);
const { orspDeadlines } = require(`${root}/src/deadlines`);
const { parseNsfAwards, parseNihReporter, nsfAwardQuery } = require(`${root}/src/grantees`);
const { buildBrief } = require(`${root}/src/brief`);
const { parseNsfPage, enrichWithPage, classifyState } = require(`${root}/src/program-page`);
const { parseNihGuidePage, enrichWithNihPage, linkSeries, describeSeries, nihGuideUrl } = require(`${root}/src/nih-guide`);
const { classifyAudience } = require(`${root}/src/audience`);
const audienceCfg = require(`${root}/config/audience.json`);
const { checkGrantsGovResponse, checkSamResponse } = require(`${root}/src/source-check`);

const kw = require(`${root}/config/keywords.json`);
const config = { keywords: kw.keywords, weights: kw.weights, funders: require(`${root}/config/funders.json`) };
const rules = require(`${root}/config/orsp-rules.json`);
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Detroit' });

const GG_TERMS = ['data curation', 'data archiving', 'data repository', 'FAIR data', 'data infrastructure', 'restricted data access',
  'data sharing', 'cyberinfrastructure', 'social science research', 'longitudinal studies', 'computational social science', 'AI-enabled curation'];
const SAM_TERMS = ['data archive', 'data repository', 'data curation', 'social science data'];
const log = [];

async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => null);

async function grantsGov() {
  const hits = new Map();
  for (const k of GG_TERMS) {
    const j = await post('https://api.grants.gov/v1/api/search2', { keyword: k, oppStatuses: 'forecasted|posted', rows: 25 });
    const c = checkGrantsGovResponse(j, 'search');
    if (!c.ok) { log.push(`${k}: ${c.error}`); continue; }
    for (const h of j.data.oppHits) hits.set(h.id, h);
  }
  console.log(`Grants.gov: ${hits.size} unique hits, fetching details...`);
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
  if (!key) { log.push('SAM skipped: no SAM_KEY'); return []; }
  const us = (d) => d.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const from = us(new Date(Date.now() - 90 * 864e5)), to = us(new Date());
  const recs = new Map();
  for (const k of SAM_TERMS) {
    const u = `https://api.sam.gov/opportunities/v2/search?api_key=${key}&postedFrom=${from}&postedTo=${to}&limit=25&title=${encodeURIComponent(k)}`;
    const j = await fetch(u).then((r) => r.json()).catch(() => null);
    const c = checkSamResponse(j);
    if (!c.ok) { log.push(`SAM ${k}: ${c.error.replace(key, '***')}`); continue; }
    for (const r of j.opportunitiesData) recs.set(r.noticeId, r);
  }
  return [...recs.values()].map(normalizeSam);
}

async function grantees(opp, terms) {
  const q = encodeURIComponent(nsfAwardQuery(opp.title));
  if (/science foundation/i.test(opp.agency)) {
    const j = await fetch(`https://api.nsf.gov/services/v1/awards.json?keyword=${q}&printFields=id,title,awardeeName,piFirstName,piLastName,date&rpp=15`).then((r) => r.json()).catch(() => null);
    return parseNsfAwards(j);
  }
  if (/institutes of health/i.test(opp.agency)) {
    const j = await post('https://api.reporter.nih.gov/v2/projects/search', { criteria: { foa: [opp.number] }, limit: 5 });
    return parseNihReporter(j);
  }
  return [];
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

(async () => {
  let all = [...(await grantsGov()), ...(await sam())];
  const pages = new Map();
  all = await pool(all, 5, async (o) => {
    if (!o.programLink && !o.announcementUrl) return o;
    if (o.announcementUrl || /nih\.gov/.test(o.programLink)) {
      const guideUrl = o.announcementUrl || nihGuideUrl(o.number || '') || o.programLink;
      try {
        const page = parseNihGuidePage(await (await fetch(guideUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } })).text());
        return page.kind === 'nih-guide' ? enrichWithNihPage(o, page, guideUrl, today) : { ...o, programUrl: o.programLink };
      } catch (e) { log.push(`${o.id}: NIH guide fetch failed`); return { ...o, programUrl: o.programLink }; }
    }
    if (!/nsf\.gov/.test(o.programLink)) return { ...o, programUrl: o.programLink };
    try {
      const r = await fetch(o.programLink, { headers: { 'User-Agent': 'Mozilla/5.0' }, redirect: 'follow' });
      const page = parseNsfPage(await r.text());
      pages.set(o.id, page);
      return enrichWithPage(o, page, r.url);
    } catch (e) { log.push(`${o.id}: program page fetch failed`); return { ...o, programUrl: o.programLink }; }
  });
  const rank = { Active: 0, 'Awaiting posting': 1 };
  const withScores = all.map((o) => ({ o, s: scoreOpportunity(o, config), st: classifyState(o, pages.get(o.id) || null, today), au: classifyAudience(o, audienceCfg) }))
    .filter((x) => x.s.matchedTerms.length && x.st.state !== 'Closed');
  const excluded = withScores.filter((x) => x.au.audience === 'Individual');
  console.log('EXCLUDED as individual awards:\n' + excluded.map((x) => `  - ${x.o.title.slice(0, 80)}  [${x.au.reasons[0]}]`).join('\n'));
  const scored = withScores.filter((x) => x.au.audience === 'Organization')
    .sort((a, b) => rank[a.st.state] - rank[b.st.state] || b.s.score - a.s.score);
  console.log(`${all.length} fetched, ${scored.length} relevant`);
  for (const item of scored) {
    if (!/Institutes of Health/.test(item.o.agency) || !item.o.number) continue;
    const j = await post('https://api.grants.gov/v1/api/search2', { keyword: item.o.title.replace(/\([^)]*\)/g, ' '), oppStatuses: 'forecasted|posted|closed|archived', rows: 10 });
    if (!checkGrantsGovResponse(j, 'search').ok) continue;
    const related = j.data.oppHits.map((h) => normalizeGrantsGov(h, null)).filter((r) => r.number);
    const links = linkSeries([item.o, ...related.filter((r) => r.id !== item.o.id)]);
    const link = links.get(item.o.id);
    for (const p of link.predecessors) {
      const u = nihGuideUrl(p.number);
      if (u) { try { p.page = parseNihGuidePage(await (await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } })).text()); } catch (e) {} }
    }
    const note = describeSeries(link);
    if (note) item.o = { ...item.o, seriesNote: note };
  }
  const briefs = [];
  for (const [i, { o, s, st }] of scored.entries()) {
    const g = i < 15 ? await grantees(o, s.matchedTerms) : [];
    briefs.push(buildBrief({ ...o, closeDate: st.effectiveCloseDate }, s, orspDeadlines(st.effectiveCloseDate, rules, [], today), g, [], st));
  }
  const cols = ['seriesNote', 'directorate', 'fundingPeriod', 'state', 'stateReasons', 'title', 'agency', 'closeDate', 'orspDeadlines', 'awardCeiling', 'awardCount', 'officer', 'previousGrantees', 'whyFit', 'score', 'matchedTerms', 'warnings', 'url', 'programUrl'];
  const csv = [cols.join(','), ...briefs.map((b) => cols.map((c) => `"${String(b[c]).replace(/"/g, '""')}"`).join(','))].join('\n');
  fs.writeFileSync(path.join(__dirname, 'out/candidates.csv'), csv);
  const rows = briefs.map((b) => `<tr><td><b>${esc(b.state)}</b><br><small>${esc(b.stateReasons)}</small></td><td><a href="${esc(b.url)}">${esc(b.title)}</a>${b.programUrl ? ` <a href="${esc(b.programUrl)}">[program page]</a>` : ''}<br><small>${esc(b.agency)}${b.directorate ? ' | ' + esc(b.directorate) : ''}${b.fundingPeriod ? ' | ' + esc(b.fundingPeriod) : ''}</small>${b.seriesNote ? '<br><small><i>' + esc(b.seriesNote) + '</i></small>' : ''}</td><td>${esc(b.closeDate)}</td><td>${esc(b.orspDeadlines).replace(/\n/g, '<br>')}</td><td>${esc(b.awardCeiling)}<br><small>count: ${esc(b.awardCount)}</small></td><td>${esc(b.officer)}</td><td><small>${b.previousGrantees.split('\n').filter(Boolean).map((l) => { const m = /^(.*) \((https?:[^)]+)\)$/.exec(l); return m ? `<a href="${esc(m[2])}">${esc(m[1])}</a>` : esc(l); }).join('<br>')}</small></td><td>${esc(b.score)}<br><small>${esc(b.matchedTerms)}</small></td><td>${esc(b.warnings)}</td></tr>`).join('\n');
  fs.writeFileSync(path.join(__dirname, 'out/candidates.html'), `<!doctype html><meta charset="utf-8"><title>Spike candidates</title><style>body{font:14px system-ui;margin:16px}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:6px;vertical-align:top;max-width:340px}th{background:#f3f3f3;position:sticky;top:0}</style><h2>SPIKE (throwaway): ${briefs.length} candidates, ${today}</h2><table><tr><th>State</th><th>Opportunity</th><th>Deadline</th><th>ORSP internal</th><th>Award</th><th>Officer</th><th>Previous grantees</th><th>Score / terms</th><th>Warnings</th></tr>${rows}</table><p>Errors: ${esc(log.join('; ') || 'none')}</p>`);
  console.log('errors:', log);
  console.log(briefs.slice(0, 40).map((b) => `${b.state.padEnd(16)} | ${String(b.score).padStart(2)} | ${b.closeDate.padEnd(16)} | ${b.agency.slice(0, 22).padEnd(22)} | ${b.title.slice(0, 70)}`).join('\n'));
})();
