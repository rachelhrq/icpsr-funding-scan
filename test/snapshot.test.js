const test = require('node:test');
const assert = require('node:assert');
const { buildRecord } = require('../src/snapshot');
const { orspDeadlines } = require('../src/deadlines');
const rules = require('../config/orsp-rules.json');
const dirs = require('../config/directorates.json');

const opp = {
  id: 'grants.gov:1', source: 'grants.gov', number: 'PD-1', title: 'FAIROS', agency: 'U.S. National Science Foundation',
  url: 'https://www.grants.gov/x', programUrl: 'https://www.nsf.gov/p', closeDate: '2027-04-14', awardCeiling: null, awardCount: null,
  tiers: [], applicantTypes: ['Public and State controlled institutions of higher education'], eligibilityText: '', directorate: 'CISE/OAC, GEO/AGS',
  description: 'Long grants.gov text.', programSummary: 'The FAIROS program supports open science infrastructure. It funds research and cyberinfrastructure.',
  officer: { name: 'Plato Smith', email: 'FAIROSQueries@nsf.gov', phone: '(703) 292-4278' },
  contacts: [{ name: 'Plato Smith', title: 'CISE/OAC Program Director', email: 'FAIROSQueries@nsf.gov', phone: '(703) 292-4278' }],
  sourceNotes: ['Award ceiling: Not stated, see NOFO'],
};
const score = { score: 19, matchedTerms: ['data curation', 'FAIR'], funderMatch: true };
const deadlines = orspDeadlines('2027-04-14', rules, [], '2026-11-01');
const state = { state: 'Active', reasons: [], effectiveCloseDate: '2027-04-14' };
const grantees = [{ awardee: 'Howard University', pi: 'A', year: 2026, title: 'Conference: Advancing Community Collaborations in Open Research Practices Everywhere', url: 'https://nsf/1' }];
const matches = [{ project: 'ICPSR general repository services', contact: '(staff to fill in)' }];
const build = (o = {}, extra = {}) => buildRecord({ opp: { ...opp, ...o }, score, state, deadlines, grantees, icpsrMatches: matches, directorates: dirs, ...extra });

test('Active record: readable sponsor deadline and the first internal (Full Review) deadline', () => {
  const r = build();
  assert.strictEqual(r.deadline.sponsor, 'Wed, Apr 14, 2027');
  assert.ok(r.deadline.firstInternal.label.includes('Full Review'));
  assert.strictEqual(r.deadline.firstInternal.date, 'Thu, Apr 8, 2027');
  assert.strictEqual(r.deadline.limited.date, 'Tue, Apr 13, 2027');
  assert.strictEqual(r.deadline.loi, null);
});
test('Awaiting posting record has no dates and says so', () => {
  const r = buildRecord({ opp: { ...opp, closeDate: null }, score, state: { state: 'Awaiting posting', reasons: ['No deadline posted'], effectiveCloseDate: null },
    deadlines: orspDeadlines(null, rules, [], '2026-11-01'), grantees: [], icpsrMatches: [], directorates: dirs });
  assert.strictEqual(r.deadline.sponsor, 'No deadline posted');
  assert.strictEqual(r.deadline.firstInternal, null);
  assert.deepStrictEqual(r.stateReasons, ['No deadline posted']);
});
test('NIH letter-of-intent date is shown readably', () => {
  assert.strictEqual(build({ loiDue: '2025-11-26' }).deadline.loi, 'Wed, Nov 26, 2025');
});

test('money: per-award ceiling, total-program text, counts, period and tiers', () => {
  const a = build({ awardCeiling: 250000, awardCount: 1, fundingPeriod: 'up to 5 years', tiersText: 'Each proposal up to $250,000.' });
  assert.strictEqual(a.money.amount, 'Up to $250,000 per award');
  assert.strictEqual(a.money.awards, '1 award');
  assert.strictEqual(a.money.period, 'up to 5 years');
  assert.strictEqual(a.money.tiers, 'Each proposal up to $250,000.');
  const b = build({ awardCeiling: 'Total program funding: $2,400,000 to $6,000,000', awardCount: '4 to 10' });
  assert.strictEqual(b.money.amount, 'Total program funding: $2,400,000 to $6,000,000');
  assert.strictEqual(b.money.awards, '4 to 10 awards');
  const c = build();
  assert.strictEqual(c.money.amount, 'Not stated, see announcement');
  assert.strictEqual(c.money.awards, 'Not stated');
  assert.strictEqual(c.money.period, 'Not stated');
  assert.strictEqual(c.money.tiers, 'No tiers stated');
});

test('summary prefers the program page summary and is shortened', () => {
  assert.ok(build().summary.startsWith('The FAIROS program supports open science infrastructure.'));
  assert.strictEqual(build({ programSummary: '' }).summary, 'Long grants.gov text.');
});
test('who can apply: eligibility line plus typical fields and partner note', () => {
  const r = build();
  assert.ok(r.eligibility.startsWith('U-M (a public university) can apply'));
  assert.ok(r.fieldsNote.includes('computer science') && /partner/i.test(r.fieldsNote));
  assert.strictEqual(r.directorate, 'CISE/OAC, GEO/AGS');
});
test('why it fits: matched terms and ICPSR projects', () => {
  const r = build();
  assert.deepStrictEqual(r.whyFit.terms, ['data curation', 'FAIR']);
  assert.deepStrictEqual(r.whyFit.projects, matches);
  assert.strictEqual(r.score, 19);
});
test('details: contacts, previous grantees with short title and link, series note, sources', () => {
  const r = build({ seriesNote: 'Earlier version: PAR-23-237' });
  assert.strictEqual(r.contacts[0].name, 'Plato Smith');
  assert.strictEqual(r.grantees[0].url, 'https://nsf/1');
  assert.ok(r.grantees[0].title.length <= 61 && r.grantees[0].title.endsWith('…'));
  assert.strictEqual(r.seriesNote, 'Earlier version: PAR-23-237');
  assert.deepStrictEqual(r.sources, ['https://www.grants.gov/x', 'https://www.nsf.gov/p', 'https://nsf/1']);
});
test('record is plain JSON (round-trips unchanged)', () => {
  const r = build();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r)), r);
});

test('PI eligibility and a note when terms are inherited from an earlier version', () => {
  const r = build({ piText: 'There are no restrictions or limits.', inheritedFrom: 'PAR-23-237' });
  assert.strictEqual(r.piEligibility, 'There are no restrictions or limits.');
  assert.ok(r.inherited.includes('PAR-23-237') && /may differ/i.test(r.inherited));
  assert.strictEqual(build().inherited, '');
});

test('tiers are carried in full, not shortened', () => {
  const long = 'Tier text. '.repeat(120).trim();
  assert.strictEqual(build({ tiersText: long }).money.tiers, long);
});

test('a zero award ceiling means "not specified", not "up to $0"', () => {
  assert.strictEqual(build({ awardCeiling: 0 }).money.amount, 'Not stated, see announcement');
});

test('amountValue is a number for sorting: per-award ceiling, else the largest "up to $X" in the tiers, else the largest dollar figure', () => {
  assert.strictEqual(build({ awardCeiling: 250000 }).money.amountValue, 250000);
  assert.strictEqual(build({ awardCeiling: 'Total program funding: $2,400,000 to $6,000,000', tiersText: 'Each Research proposal can have a budget up to $600,000 for up to a three-year duration.' }).money.amountValue, 600000);
  assert.strictEqual(build({ awardCeiling: 'Total program funding: $2,400,000 to $6,000,000' }).money.amountValue, 6000000);
  assert.strictEqual(build({ awardCeiling: null }).money.amountValue, null);
  assert.strictEqual(build({ awardCeiling: 0 }).money.amountValue, null);
});
test('the proposal deadline is also kept as an ISO date for sorting', () => {
  assert.strictEqual(build().deadline.sponsorIso, '2027-04-14');
  const none = buildRecord({ opp: { ...opp, closeDate: null }, score, state: { state: 'Awaiting posting', reasons: [], effectiveCloseDate: null }, deadlines: orspDeadlines(null, rules, [], '2026-11-01'), grantees: [], icpsrMatches: [], directorates: dirs });
  assert.strictEqual(none.deadline.sponsorIso, null);
});
