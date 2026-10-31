// Runs the generated page in a real headless Chrome (skipped when Chrome is not installed).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { renderPage } = require('../src/render');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const rec = (id, o = {}) => ({
  id, title: `Opportunity ${id}`, funder: 'NSF', url: 'https://www.grants.gov/x', programUrl: '', directorate: '', fieldsNote: '', state: 'Active', stateReasons: [],
  deadline: { sponsor: 'x', sponsorIso: '2027-01-01', warnings: [] },
  money: { amount: 'a', amountValue: 100, awards: '1', period: 'p', tiers: 't' }, summary: `summary ${id}`, eligibility: 'e', piEligibility: '', inherited: '',
  whyFit: { terms: [], projects: [] }, score: 1, officer: {}, contacts: [], grantees: [], seriesNote: '', sources: [], warnings: [], notes: [], ...o,
});
const named = [{ name: 'Named One', funder: 'NSF', state: 'Open now', current: { id: '1', number: 'N-1', title: 'Named One', status: 'posted', openIso: '2026-01-01', closeIso: '2099-02-01', url: 'https://www.grants.gov/x' }, last: null, related: [] }, { name: 'Named Two', state: 'Not posted yet', current: null, last: null, related: [] }];
const watch = [{ name: 'A source', type: 'Foundation', url: 'https://example.org', note: '', status: 'Readable', title: '', matches: [], score: 0, highlights: [], changed: false }];

for (const mode of ['standalone', 'claude.ai page']) test(`${mode}: page script runs without errors; sort, filters, search and staff review work in a real browser`, { skip: !fs.existsSync(CHROME) && 'Chrome not installed' }, () => {
  const records = [
    rec('a', { score: 3, money: { amount: 'a', amountValue: 500, awards: '1', period: 'p', tiers: 't' }, deadline: { sponsor: 'x', sponsorIso: '2099-03-01', warnings: [] } }),
    rec('b', { score: 9, money: { amount: 'b', amountValue: 9000, awards: '1', period: 'p', tiers: 't' }, deadline: { sponsor: 'x', sponsorIso: '2099-01-01', warnings: [] } }),
    rec('c', { score: 6, state: 'Awaiting posting', title: 'FAIR curation call', money: { amount: 'c', amountValue: null, awards: '1', period: 'p', tiers: 't' }, deadline: { sponsor: 'No deadline posted', sponsorIso: null, warnings: [] } }),
  ];
  const fragment = mode !== 'standalone';
  const rendered = renderPage(records, { generatedAt: 'today', vetting: {}, watch, named }, { fragment });
  const html = fragment ? `<!doctype html><html><head><meta charset="utf-8"></head><body>${rendered}</body></html>` : rendered;
  const harness = `<script>(function(){
    window.__errs=[];window.onerror=function(m){window.__errs.push(m)};
  })()</script>`;
  const driver = `<script>setTimeout(function(){
    var out={errs:window.__errs};
    var ids=function(){return [].slice.call(document.querySelectorAll('.card[data-id]')).map(function(c){return c.dataset.id})};
    var s=document.getElementById('sort');
    s.value='amount';s.dispatchEvent(new Event('change'));out.byAmount=ids();
    s.value='deadline';s.dispatchEvent(new Event('change'));out.byDeadline=ids();
    s.value='score';s.dispatchEvent(new Event('change'));out.byScore=ids();
    var first=document.querySelector('.card[data-id="a"]');var sel=first.querySelector('.status');sel.value='match';sel.dispatchEvent(new Event('change'));
    document.querySelector('[data-filter="review:match"]').click();out.approved=document.getElementById('shown').textContent;
    document.querySelector('[data-filter="review:all"]').click();
    document.querySelector('[data-filter="state:Awaiting posting"]').click();out.awaiting=document.getElementById('shown').textContent;
    document.querySelector('[data-filter="state:all"]').click();
    var q=document.getElementById('q');q.value='fair';q.dispatchEvent(new Event('input'));out.search=document.getElementById('shown').textContent;
    var sb=document.querySelector('.card[data-id="b"] .status');sb.value='strong';sb.dispatchEvent(new Event('change'));
    var nb=document.querySelector('.card[data-id="b"] .notes');nb.value='=cmd';nb.dispatchEvent(new Event('change'));
    var sc=document.querySelector('.card[data-id="c"] .status');sc.value='maybe';sc.dispatchEvent(new Event('change'));
    document.getElementById('leadbtn').click();
    out.leadOpen=!document.getElementById('lead').hidden;out.leadRows=document.querySelectorAll('#leadrows tr').length;out.leadFirst=document.querySelector('#leadrows tr td').textContent;
    var mb=document.getElementById('leadmaybe');mb.checked=true;mb.dispatchEvent(new Event('change'));out.leadRowsMaybe=document.querySelectorAll('#leadrows tr').length;
    document.getElementById('leadcopy').click();out.leadText=document.getElementById('leadbox').value.slice(0,40);
    var li=document.querySelectorAll('#schedbody li');out.sched=[].slice.call(li).map(function(x){return x.textContent});
    var tabsBefore=[].slice.call(document.querySelectorAll('.tabpanel')).map(function(p){return p.hidden});
    document.querySelector('[data-tab="named-proposals"]').click();
    out.tabNamed=[].slice.call(document.querySelectorAll('.tabpanel')).map(function(p){return p.hidden});out.tabsBefore=tabsBefore;
    document.querySelector('[data-tab="watch-list"]').click();out.tabWatch=[].slice.call(document.querySelectorAll('.tabpanel')).map(function(p){return p.hidden});
    document.querySelector('#schedbody a').click();out.afterGo=[].slice.call(document.querySelectorAll('.tabpanel')).map(function(p){return p.hidden});
    document.title='RESULT '+JSON.stringify(out);
  },300)</script>`;
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'icpsr-page-')), 'page.html');
  fs.writeFileSync(file, html.replace('<head>', '<head>' + harness).replace('</body>', driver + '</body>'));
  const run = spawnSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=4000', '--dump-dom', 'file://' + file], { encoding: 'utf8', timeout: 60000 });
  const m = /<title>RESULT (.*?)<\/title>/.exec(run.stdout);
  assert.ok(m, 'page did not report results');
  const r = JSON.parse(m[1]);
  assert.deepStrictEqual(r.errs, []);
  assert.deepStrictEqual(r.byAmount, ['b', 'a', 'c']);
  assert.deepStrictEqual(r.byDeadline, ['b', 'a', 'c']);
  assert.deepStrictEqual(r.byScore, ['b', 'c', 'a']);
  assert.strictEqual(r.approved, '1');
  assert.strictEqual(r.awaiting, '1');
  assert.strictEqual(r.search, '1');
  assert.strictEqual(r.leadOpen, true);
  assert.strictEqual(r.leadRows, 2, 'strong b and match a');
  assert.strictEqual(r.leadFirst, 'Strong match');
  assert.strictEqual(r.leadRowsMaybe, 3);
  assert.ok(r.leadText.startsWith('ICPSR funding opportunities flagged'));
  assert.deepStrictEqual(r.tabsBefore, [false, true, true]);
  assert.deepStrictEqual(r.tabNamed, [true, false, true]);
  assert.deepStrictEqual(r.tabWatch, [true, true, false]);
  assert.deepStrictEqual(r.afterGo, [false, true, true], 'clicking a schedule item jumps to its card');
  assert.strictEqual(r.sched.length, 3, 'strong b, the watched proposal, and match a, soonest first; the Maybe card is not scheduled');
  assert.ok(/Jan 1, 2099/.test(r.sched[0]) && /Opportunity b/.test(r.sched[0]) && /Strong match/.test(r.sched[0]));
  assert.ok(/Feb 1, 2099/.test(r.sched[1]) && /Named One/.test(r.sched[1]) && /Watched/.test(r.sched[1]));
  assert.ok(/Mar 1, 2099/.test(r.sched[2]) && /Opportunity a/.test(r.sched[2]) && /Match/.test(r.sched[2]));
});
