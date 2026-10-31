const test = require('node:test');
const assert = require('node:assert');
const { renderPage, safeUrl } = require('../src/render');

const rec = (o = {}) => ({
  id: 'g:1', title: 'FAIROS', funder: 'NSF', url: 'https://www.grants.gov/x', programUrl: 'https://www.nsf.gov/p', directorate: 'CISE/OAC',
  fieldsNote: 'Typical fields: computer science. Probably needs a partner PI from these fields.', state: 'Active', stateReasons: [],
  deadline: { sponsor: 'Wed, Apr 14, 2027', loi: null, firstInternal: { label: 'ORSP Full Review: send final proposal + PAF by', date: 'Thu, Apr 8, 2027' }, limited: { label: 'ORSP Limited Review cutoff (9AM ET)', date: 'Tue, Apr 13, 2027' }, warnings: [] },
  money: { amount: 'Up to $250,000 per award', awards: '4 to 10 awards', period: 'up to three years', tiers: 'Each proposal up to $600,000.' },
  summary: 'A program summary.', eligibility: 'U-M (a public university) can apply.', whyFit: { terms: ['data curation'], projects: [{ project: 'ICPSR general repository services', contact: 'x' }] },
  score: 19, officer: { name: 'Plato Smith', email: 'p@nsf.gov', phone: null }, contacts: [{ name: 'Plato Smith', title: 'CISE/OAC Program Director', email: 'p@nsf.gov', phone: null }],
  grantees: [{ awardee: 'Howard University', year: 2026, title: 'Conference: Open', url: 'https://nsf/1' }], seriesNote: '', sources: ['https://www.grants.gov/x'], warnings: [], notes: [], ...o,
});
const page = (records) => renderPage(records, { generatedAt: '2026-10-30', vetting: {} });

test('snapshot shows name, state, deadlines, first internal deadline, money, period, tiers, eligibility, fit and summary', () => {
  const h = page([rec()]);
  for (const s of ['FAIROS', 'Active', 'Wed, Apr 14, 2027', 'Up to $250,000 per award', '4 to 10 awards', 'up to three years',
    'Each proposal up to $600,000.', 'U-M (a public university) can apply.', 'data curation', 'A program summary.', 'CISE/OAC', 'partner PI']) {
    assert.ok(h.includes(s), `missing: ${s}`);
  }
});
test('details include contacts and previous grantees as links', () => {
  const h = page([rec()]);
  assert.ok(h.includes('Plato Smith') && h.includes('p@nsf.gov'));
  assert.ok(h.includes('<a href="https://nsf/1"'));
  assert.ok(h.includes('Howard University'));
});
test('funder-written text is escaped and cannot inject markup or script', () => {
  const h = page([rec({ title: '<script>alert(1)</script>', summary: '<img src=x onerror=alert(1)>' })]);
  assert.ok(!h.includes('<script>alert(1)'));
  assert.ok(!h.includes('<img src=x'));
  assert.ok(h.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});
test('only http(s) links are rendered as links', () => {
  assert.strictEqual(safeUrl('javascript:alert(1)'), '');
  assert.strictEqual(safeUrl('https://a.gov/x'), 'https://a.gov/x');
  assert.ok(!page([rec({ programUrl: 'javascript:alert(1)' })]).includes('javascript:'));
});
test('embedded data cannot close the script tag', () => {
  const h = page([rec({ title: 'x</script><b>' })]);
  const embedded = /<script id="data"[^>]*>([\s\S]*?)<\/script>/.exec(h)[1];
  assert.ok(!embedded.includes('</script'));
  assert.ok(JSON.parse(embedded)[0].title === 'x</script><b>');
});
test('page header counts opportunities by state', () => {
  const h = page([rec(), rec({ id: 'g:2', state: 'Awaiting posting' }), rec({ id: 'g:3', state: 'Active' })]);
  assert.ok(h.includes('2 Active') && h.includes('1 Awaiting posting'));
});
test('awaiting posting card shows its reasons', () => {
  const h = page([rec({ state: 'Awaiting posting', stateReasons: ['Placeholder deadline (more than 2 years out)'], deadline: { sponsor: 'No deadline posted', loi: null, firstInternal: null, limited: null, warnings: [] } })]);
  assert.ok(h.includes('Placeholder deadline (more than 2 years out)'));
  assert.ok(h.includes('No deadline posted'));
});

test('inherited-terms note and PI eligibility are shown', () => {
  const h = page([rec({ inherited: 'Terms below come from the earlier version PAR-23-237; the new notice may differ.', piEligibility: 'There are no restrictions or limits.' })]);
  assert.ok(h.includes('earlier version PAR-23-237'));
  assert.ok(h.includes('There are no restrictions or limits.'));
});

test('funding tiers are shown in full in their own section', () => {
  const long = 'Tier sentence number one is here. '.repeat(40).trim();
  const h = page([rec({ money: { amount: 'x', awards: 'y', period: 'z', tiers: long } })]);
  assert.ok(h.includes('Funding tiers and terms'));
  assert.ok(h.includes(long));
});
test('"Faculty expertise" replaces "Who can apply" in the snapshot; institutional eligibility moves to the details', () => {
  const h = page([rec()]);
  assert.ok(h.includes('Faculty expertise'));
  assert.ok(!h.includes('Who can apply'));
  assert.ok(h.indexOf('U-M (a public university) can apply.') > h.indexOf('<details>'));
  assert.ok(h.indexOf('Typical fields') < h.indexOf('<details>'));
});

test('watch list section shows each source, its status, keyword matches, highlights and a change flag, all escaped', () => {
  const watch = [
    { name: 'Spencer <b>Foundation</b>', type: 'Foundation', url: 'https://www.spencer.org/application-deadlines', note: 'Mostly closed cycles.', status: 'Readable', title: 'Deadlines', matches: ['data sharing'], score: 3, highlights: ['Application deadline: March 3, 2027'], changed: true },
    { name: 'MDOT Research', type: 'State of Michigan', url: 'javascript:alert(1)', note: '', status: 'Blocked to automated checks', title: '', matches: [], score: 0, highlights: [], changed: false },
  ];
  const h = renderPage([rec()], { generatedAt: '2026-10-30', vetting: {}, watch });
  assert.ok(h.includes('Watch list'));
  assert.ok(h.includes('Application deadline: March 3, 2027'));
  assert.ok(h.includes('Changed since last scan'));
  assert.ok(h.includes('Blocked to automated checks'));
  assert.ok(h.includes('data sharing'));
  assert.ok(!h.includes('<b>Foundation</b>'));
  assert.ok(!h.includes('javascript:'));
  assert.ok(renderPage([rec()], { generatedAt: 'x', vetting: {} }).includes('<h1>'));
});

test('the deadlines section lists only the proposal (sponsor) deadline: no ORSP dates, letter-of-intent date or ORSP warnings', () => {
  const h = page([rec({ deadline: { sponsor: 'Wed, Nov 4, 2026', loi: 'Wed, Oct 7, 2026',
    firstInternal: { label: 'ORSP Full Review: send final proposal + PAF by', date: 'Thu, Oct 29, 2026' }, limited: { label: 'ORSP Limited Review cutoff (9AM ET)', date: 'Tue, Nov 3, 2026' },
    warnings: ['ORSP deadline passed / contact ORSP', 'Sponsor deadline falls on a weekend'] } })]);
  assert.ok(h.includes('Proposal deadline') && h.includes('Wed, Nov 4, 2026'));
  for (const s of ['ORSP', 'Thu, Oct 29, 2026', 'Tue, Nov 3, 2026', 'Letter of intent', 'Wed, Oct 7, 2026']) assert.ok(!h.includes(s), `should not show: ${s}`);
  assert.ok(h.includes('Sponsor deadline falls on a weekend'));
});

test('funding is a headline fact: large amount, awards and period near the top, tiers box right under it, before the summary', () => {
  const h = page([rec()]);
  assert.ok(/<div class="amount">Up to \$250,000 per award<\/div>/.test(h));
  const iAmount = h.indexOf('class="amount"');
  const iTiers = h.indexOf('Funding tiers and terms');
  const iSummary = h.indexOf('class="summary"');
  const iExpertise = h.indexOf('Faculty expertise');
  assert.ok(iAmount > 0 && iAmount < iTiers && iTiers < iSummary && iSummary < iExpertise);
});
test('cards carry sortable data and the page has a sort control', () => {
  const h = page([rec({ money: { amount: 'Up to $250,000 per award', amountValue: 250000, awards: '1', period: 'p', tiers: 't' }, deadline: { sponsor: 'Wed, Apr 14, 2027', sponsorIso: '2027-04-14', warnings: [] } })]);
  assert.ok(h.includes('data-amount="250000"'));
  assert.ok(h.includes('data-deadline="2027-04-14"'));
  assert.ok(h.includes('id="sort"'));
  for (const label of ['Relevance', 'Proposal deadline (soonest first)', 'Funding amount (largest first)']) assert.ok(h.includes(label), label);
  const none = page([rec({ money: { amount: 'Not stated, see announcement', amountValue: null, awards: 'x', period: 'p', tiers: 't' }, deadline: { sponsor: 'No deadline posted', sponsorIso: null, warnings: [] } })]);
  assert.ok(none.includes('data-amount=""') && none.includes('data-deadline=""'));
});

test('long budget wording is not shown as the headline amount; a short figure or plain wording is, with the full text below', () => {
  const long = 'Application budgets are limited to approximately $3M per year in direct cost but need to reflect the actual needs of the proposed project.';
  const h1 = page([rec({ money: { amount: long, amountValue: 3000000, awards: '1 award', period: 'up to 5 years', tiers: 't' } })]);
  assert.ok(/<div class="amount">\$3,000,000 mentioned \(see terms below\)<\/div>/.test(h1));
  assert.ok(h1.includes(long));
  const h2 = page([rec({ money: { amount: 'Application budgets are not limited but need to reflect the actual needs of the proposed project.', amountValue: null, awards: 'x', period: 'p', tiers: 't' } })]);
  assert.ok(/<div class="amount">No budget cap stated \(see terms below\)<\/div>/.test(h2));
  const h3 = page([rec({ money: { amount: 'Some long unstructured statement about funding that goes on and on without any dollar figure at all in it.', amountValue: null, awards: 'x', period: 'p', tiers: 't' } })]);
  assert.ok(/<div class="amount">See funding terms below<\/div>/.test(h3));
  const short = page([rec({ money: { amount: 'Up to $250,000 per award', amountValue: 250000, awards: 'x', period: 'p', tiers: 't' } })]);
  assert.ok(/<div class="amount">Up to \$250,000 per award<\/div>/.test(short));
});

test('claude.ai page version: a fragment with its own title, theme tokens in the required shape, side gutters and a copy button instead of a download', () => {
  const h = renderPage([rec()], { generatedAt: '2026-10-30', vetting: {} }, { fragment: true });
  assert.ok(!/<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(h));
  assert.ok(h.startsWith('<title>ICPSR Funding Opportunities</title>'));
  assert.ok(h.includes('<meta name="claude:viewport-fit-sides" content="cover">'));
  assert.ok(h.includes(':root:not([data-theme="light"])') && h.includes(':root[data-theme="dark"]'));
  assert.ok(h.includes('padding-left:max(16px,env(safe-area-inset-left,0px))') && h.includes('padding-right:max(16px,env(safe-area-inset-right,0px))'));
  assert.ok(/body\{[^}]*background:var\(--bg\)/.test(h));
  assert.ok(h.includes('Copy staff review'));
  assert.ok(!h.includes('download='));
  assert.ok(!h.includes('window.print'));
});
test('standalone page keeps its download button and is a full document', () => {
  const h = renderPage([rec()], { generatedAt: '2026-10-30', vetting: {} });
  assert.ok(/^<!doctype html>/i.test(h));
  assert.ok(h.includes('Export staff review (JSON)'));
});

test('funding tiers and amounts are bullet points, one per sentence or line', () => {
  const h = page([rec({ money: { amount: 'Up to $250,000 per award', awards: '4 to 10 awards', period: 'up to three years', tiers: 'Track A: up to $100,000. Track B: up to $600,000; Track C: planning grants.\nSecond line' } })]);
  for (const s of ['<li>Track A: up to $100,000.</li>', '<li>Track B: up to $600,000</li>', '<li>Track C: planning grants.</li>', '<li>Second line</li>', '<li>4 to 10 awards</li>']) assert.ok(h.includes(s), `missing ${s}`);
});
test('staff review choices are Strong match, Match, Maybe / TBD and Not relevant', () => {
  const h = page([rec()]);
  for (const s of ['Strong match', 'Match', 'Maybe / TBD', 'Not relevant']) assert.ok(h.includes(`>${s}<`), s);
  assert.ok(!h.includes('>Approved<') && !h.includes('>Rejected<'));
});
test('text size buttons are present', () => {
  const h = page([rec()]);
  assert.ok(h.includes('id="fsp"') && h.includes('id="fsm"'));
});

test('leadership summary: a button and a panel with copy and CSV actions, hidden until opened', () => {
  const h = page([rec()]);
  assert.ok(h.includes('id="leadbtn"') && h.includes('id="lead"') && /id="lead"[^>]*hidden/.test(h));
  assert.ok(h.includes('id="leadcopy"') && h.includes('id="leadcsv"') && h.includes('Include Maybe / TBD'));
});

test('named proposals tab shows state, deadline, last cycle and related programs; watch list moved to its own tab; schedule sidebar present', () => {
  const named = [
    { name: 'MSRI-1 test', funder: 'NSF', state: 'Open now', current: { number: '24-598', title: 'Mid-scale', status: 'posted', openIso: '2024-08-20', closeIso: '2027-02-08', url: 'https://www.grants.gov/search-results-detail/1' }, last: null, related: [] },
    { name: 'U24 test', state: 'Not posted yet', current: null, last: { number: 'PAR-23-237', title: 't', closeIso: '2026-01-25', url: 'https://www.grants.gov/search-results-detail/2' }, related: [{ number: 'PAR-27-103', title: 'R24 version', status: 'forecasted', openIso: '2026-05-12', url: 'https://www.grants.gov/search-results-detail/3' }] },
  ];
  const h = renderPage([rec()], { generatedAt: '2026-10-30', vetting: {}, named, watch: [{ name: 'A source', type: 'Foundation', url: 'https://example.org', note: '', status: 'Readable', title: '', matches: [], score: 0, highlights: [], changed: false }] });
  const tab = (id) => h.slice(h.indexOf(`id="tab-${id}"`), h.indexOf('</section>\n', h.indexOf(`id="tab-${id}"`)));
  assert.ok(/data-tab="named-proposals"/.test(h) && /data-tab="watch-list"/.test(h) && /id="sched"/.test(h));
  assert.ok(tab('named-proposals').includes('Feb 8, 2027') && tab('named-proposals').includes('24-598'));
  assert.ok(tab('named-proposals').includes('Not posted yet') && tab('named-proposals').includes('PAR-23-237') && tab('named-proposals').includes('Jan 25, 2026'));
  assert.ok(tab('named-proposals').includes('Related program') && tab('named-proposals').includes('PAR-27-103'));
  assert.ok(tab('watch-list').includes('A source') && !tab('opportunities').includes('A source'));
  assert.ok(h.includes('id="reqform"'));
});
test('named proposal text from funders is escaped', () => {
  const h = renderPage([], { generatedAt: 'x', vetting: {}, named: [{ name: '<img src=x onerror=1>', state: 'Not posted yet', current: null, last: null, related: [] }] });
  assert.ok(!h.includes('<img src=x'));
});
