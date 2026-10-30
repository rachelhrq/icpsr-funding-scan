const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { parseNsfPage, enrichWithPage, classifyState } = require('../src/program-page');
const { scoreOpportunity } = require('../src/scoring');

const fx = (n) => fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8');
const awaiting = parseNsfPage(fx('nsf-program-awaiting.html'));
const active = parseNsfPage(fx('nsf-program-active.html'));
const config = { keywords: require('../config/keywords.json').keywords, weights: require('../config/keywords.json').weights, funders: [] };
const TODAY = '2026-11-01';
const base = { id: 'g:1', title: 'T', agency: 'NSF', status: 'posted', closeDate: '2027-04-14', description: '', officer: { name: 'NSF', email: 'grantsgovsupport@nsf.gov', phone: null }, awardCount: null, sourceNotes: [] };

test('program page awaiting publication: kind, flags, contacts, synopsis', () => {
  assert.strictEqual(awaiting.kind, 'program');
  assert.strictEqual(awaiting.awaitingPublication, true);
  assert.strictEqual(awaiting.noUpcomingDueDates, true);
  assert.deepStrictEqual(awaiting.contacts.map((c) => c.name), ['Thomas S. Woodson', 'Wenda Bauchspies']);
  assert.strictEqual(awaiting.contacts[0].email, 'sosdci@nsf.gov');
  assert.ok(awaiting.synopsis.includes('public value of scientific activity'));
});

test('solicitation page with a deadline: contacts, deadline, funding and award counts', () => {
  assert.strictEqual(active.kind, 'solicitation');
  assert.strictEqual(active.awaitingPublication, false);
  assert.strictEqual(active.noUpcomingDueDates, false);
  assert.strictEqual(active.contacts[0].name, 'Plato Smith');
  assert.strictEqual(active.contacts[0].phone, '(703) 292-4278');
  assert.strictEqual(active.contacts[0].email, 'FAIROSQueries@nsf.gov');
  assert.ok(active.deadlineText.includes('April 09, 2025'));
  assert.ok(active.fundingText.includes('$2,400,000 to $6,000,000'));
  assert.strictEqual(active.awardsText, '4 to 10');
});

test('unrecognized HTML gives kind "unknown" and empty fields, never throws', () => {
  const p = parseNsfPage('<html><body>hello</body></html>');
  assert.strictEqual(p.kind, 'unknown');
  assert.deepStrictEqual(p.contacts, []);
  assert.strictEqual(p.synopsis, '');
});

test('enrichWithPage adds synopsis to description, program contacts as officer, and url, without mutating', () => {
  const e = enrichWithPage(base, awaiting, 'https://www.nsf.gov/x');
  assert.ok(e.description.includes('public value of scientific activity'));
  assert.strictEqual(e.officer.email, 'sosdci@nsf.gov');
  assert.strictEqual(e.officer.name, 'Thomas S. Woodson');
  assert.strictEqual(e.programUrl, 'https://www.nsf.gov/x');
  assert.strictEqual(base.officer.email, 'grantsgovsupport@nsf.gov');
  assert.strictEqual(base.description, '');
});

test('enrichWithPage fills a missing award count from the page text', () => {
  assert.strictEqual(enrichWithPage(base, active, 'u').awardCount, '4 to 10');
});

test('program page text feeds relevance score', () => {
  const before = scoreOpportunity({ ...base, title: 'Science of Science: Discovery, Communication and Impact' }, config);
  const after = scoreOpportunity(enrichWithPage({ ...base, title: 'Science of Science: Discovery, Communication and Impact' }, awaiting, 'u'), config);
  assert.strictEqual(before.matchedTerms.length, 0);
  assert.ok(after.matchedTerms.includes('data management plan'));
  assert.ok(after.matchedTerms.includes('evidence-based policy'));
});

test('classifyState: real future deadline is Active', () => {
  assert.strictEqual(classifyState(base, null, TODAY).state, 'Active');
});
test('classifyState: placeholder 2076 deadline is Awaiting posting', () => {
  const r = classifyState({ ...base, closeDate: '2076-10-15' }, null, TODAY);
  assert.strictEqual(r.state, 'Awaiting posting');
  assert.ok(r.reasons.some((x) => x.includes('Placeholder')));
});
test('classifyState: forecasted is Awaiting posting', () => {
  assert.strictEqual(classifyState({ ...base, status: 'forecasted', closeDate: null }, null, TODAY).state, 'Awaiting posting');
});
test('classifyState: posted with no deadline is Awaiting posting with a reason', () => {
  const r = classifyState({ ...base, closeDate: null }, null, TODAY);
  assert.strictEqual(r.state, 'Awaiting posting');
  assert.ok(r.reasons.includes('No deadline posted'));
});
test('classifyState: past deadline is Closed', () => {
  assert.strictEqual(classifyState({ ...base, closeDate: '2026-10-01' }, null, TODAY).state, 'Closed');
});
test('classifyState: program page says no due dates but a real deadline exists -> Active with verify note', () => {
  const r = classifyState(base, awaiting, TODAY);
  assert.strictEqual(r.state, 'Active');
  assert.ok(r.reasons.some((x) => x.includes('verify')));
});
test('classifyState: placeholder plus page awaiting publication -> Awaiting with the page reason', () => {
  const r = classifyState({ ...base, closeDate: '2076-10-15' }, awaiting, TODAY);
  assert.strictEqual(r.state, 'Awaiting posting');
  assert.ok(r.reasons.includes('Program page: waiting for a new publication'));
});

test('with no per-award ceiling, the program page total funding is shown as program funding', () => {
  const e = enrichWithPage({ ...base, awardCeiling: null }, active, 'u');
  assert.strictEqual(e.awardCeiling, 'Total program funding: $2,400,000 to $6,000,000');
  assert.strictEqual(enrichWithPage({ ...base, awardCeiling: 250000 }, active, 'u').awardCeiling, 250000);
});

test('classifyState gives effectiveCloseDate: the real date when Active, null when Awaiting posting', () => {
  assert.strictEqual(classifyState(base, null, TODAY).effectiveCloseDate, '2027-04-14');
  assert.strictEqual(classifyState({ ...base, closeDate: '2076-10-15' }, null, TODAY).effectiveCloseDate, null);
  assert.strictEqual(classifyState({ ...base, closeDate: null }, null, TODAY).effectiveCloseDate, null);
});

test('directorates come from the Organization(s) block or the contacts\' titles', () => {
  assert.deepStrictEqual(awaiting.directorates, ['SBE']);
  assert.ok(active.directorates.includes('CISE/OAC'));
  assert.ok(active.directorates.includes('GEO/AGS'));
});
test('funding period and tier text are read from the award information', () => {
  assert.strictEqual(active.fundingPeriod, 'up to three years');
  assert.ok(active.tiersText.includes('$600,000'));
  assert.strictEqual(awaiting.fundingPeriod, '');
});

test('enrichWithPage carries program summary, contacts, directorate, funding period and tiers for the snapshot', () => {
  const e = enrichWithPage(base, active, 'u');
  assert.ok(e.programSummary.includes('FAIROS'));
  assert.strictEqual(e.contacts[0].name, 'Plato Smith');
  assert.ok(e.directorate.includes('CISE/OAC') && e.directorate.includes('GEO/AGS'));
  assert.strictEqual(e.fundingPeriod, 'up to three years');
  assert.ok(e.tiersText.includes('$600,000'));
  assert.strictEqual(enrichWithPage(base, awaiting, 'u').directorate, 'SBE');
});

test('who-may-apply text, PI rule and clean tier text come from the NSF solicitation', () => {
  assert.ok(active.eligibilityText.includes('Institutions of Higher Education'));
  assert.strictEqual(active.piText, 'There are no restrictions or limits.');
  assert.ok(active.tiersText.includes('Each Research proposal can have a budget up to $600,000'));
  assert.ok(active.tiersText.includes('not exceeding $200,000 per year'));
  assert.ok(!active.tiersText.includes('$2,400,000'));
  assert.strictEqual(enrichWithPage(base, active, 'u').eligibilityText, active.eligibilityText);
});

test('tiers keep the whole award-information block, not a shortened excerpt', () => {
  assert.ok(active.tiersText.length > 300);
  assert.ok(active.tiersText.includes('subject to the availability of funds'));
});
