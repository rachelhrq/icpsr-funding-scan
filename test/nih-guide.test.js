const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { parseNihGuidePage, nextDueDate, enrichWithNihPage, seriesKey, linkSeries } = require('../src/nih-guide');

const html = fs.readFileSync(path.join(__dirname, 'fixtures/nih-guide-par-23-237.html'), 'utf8');
const page = parseNihGuidePage(html);

test('identity: number, title, expired flag, activity code, companion', () => {
  assert.strictEqual(page.kind, 'nih-guide');
  assert.strictEqual(page.number, 'PAR-23-237');
  assert.strictEqual(page.title, 'Enhancement and Management of Established Biomedical Data Repositories and Knowledgebases (U24 Clinical Trial Not Allowed)');
  assert.strictEqual(page.expired, true);
  assert.strictEqual(page.activityCode, 'U24');
  assert.strictEqual(page.companion, 'PAR-23-236');
});

test('participating institutes are listed with names and abbreviations', () => {
  assert.ok(page.institutes.length >= 15);
  assert.ok(page.institutes.some((i) => i.abbr === 'NIA' && i.name === 'National Institute on Aging'));
  assert.ok(page.institutes.some((i) => i.abbr === 'ODSS'));
  assert.ok(page.institutes.some((i) => i.abbr === 'NIGMS'));
});

test('key dates: posted, open, expiration, letter-of-intent lead time, and the due-date table', () => {
  assert.strictEqual(page.postedDate, '2023-08-30');
  assert.strictEqual(page.openDate, '2023-09-30');
  assert.strictEqual(page.expirationDate, '2026-01-26');
  assert.strictEqual(page.loiLeadDays, 60);
  const dues = page.dueRows.map((r) => r.due);
  assert.deepStrictEqual(dues, ['2023-10-30', '2024-01-25', '2024-09-25', '2025-01-25', '2025-09-25', '2026-01-25']);
  assert.strictEqual(page.dueRows[1].standard, true);
  assert.strictEqual(page.dueRows[0].standard, false);
});

test('award terms and eligibility', () => {
  assert.ok(page.projectPeriodText.includes('up to five (5) years'));
  assert.ok(/not limited/i.test(page.budgetText));
  assert.ok(page.orgTypes.includes('Public/State Controlled Institutions of Higher Education'));
  assert.ok(page.individualsText.startsWith('Any individual(s) with the skills'));
});

test('synopsis and contact emails are extracted', () => {
  assert.ok(/repositor/i.test(page.synopsis));
  assert.ok(page.contacts.length > 0);
  assert.ok(page.contacts.every((c) => /@/.test(c.email)));
});

test('unrecognized HTML gives kind "unknown" and never throws', () => {
  const p = parseNihGuidePage('<html>hello</html>');
  assert.strictEqual(p.kind, 'unknown');
  assert.deepStrictEqual(p.dueRows, []);
  assert.deepStrictEqual(p.institutes, []);
});

test('nextDueDate: next standard date with letter-of-intent date 60 days before', () => {
  assert.deepStrictEqual(nextDueDate(page, '2025-11-01'), { due: '2026-01-25', loiDue: '2025-11-26' });
  assert.deepStrictEqual(nextDueDate(page, '2024-02-01'), { due: '2024-09-25', loiDue: '2024-07-27' });
});
test('nextDueDate: null once past the last date, and null for an expired notice even with later dates', () => {
  assert.strictEqual(nextDueDate(page, '2026-02-01'), null);
  assert.strictEqual(nextDueDate({ ...page, expirationDate: '2025-01-01' }, '2025-11-01'), null);
});

test('enrichWithNihPage sets next deadline, institutes as directorate, period, link, contacts', () => {
  const opp = { id: 'g:1', title: 'T', agency: 'NIH', status: 'posted', closeDate: '2026-01-25', description: '', officer: { name: null, email: null, phone: null }, sourceNotes: [] };
  const e = enrichWithNihPage(opp, page, 'https://grants.nih.gov/x', '2025-11-01');
  assert.strictEqual(e.closeDate, '2026-01-25');
  assert.strictEqual(e.loiDue, '2025-11-26');
  assert.ok(e.directorate.includes('NIA') && e.directorate.includes('NIGMS'));
  assert.ok(e.fundingPeriod.includes('five (5) years'));
  assert.strictEqual(e.programUrl, 'https://grants.nih.gov/x');
  assert.ok(e.officer.email.includes('@'));
  assert.strictEqual(opp.closeDate, '2026-01-25');
});

test('seriesKey ignores mechanism parentheses, limited-competition prefix, case and punctuation', () => {
  const a = seriesKey('Enhancement and Management of Established Biomedical Data Repositories and Knowledgebases (U24 Clinical Trial Not Allowed)');
  const b = seriesKey('Enhancement and Management of Established Biomedical Data Repositories and Knowledgebases (R24 Clinical Trial Not Allowed)');
  assert.strictEqual(a, b);
  assert.strictEqual(seriesKey('Limited Competition: Social, Behavioral, &amp; Economic (SBE) Coordinating Center'), seriesKey('Social Behavioral & Economic (SBE) Coordinating Center'));
  assert.notStrictEqual(a, seriesKey('Cyberinfrastructure for Public Access'));
});

test('linkSeries connects earlier and later versions of the same program by title', () => {
  const T = 'Enhancement and Management of Established Biomedical Data Repositories and Knowledgebases';
  const opps = [
    { id: 'b', number: 'PAR-27-103', title: T + ' (U24 Clinical Trial Not Allowed)', openDate: '2026-05-12' },
    { id: 'a', number: 'PAR-23-237', title: T + ' (U24 Clinical Trial Not Allowed)', openDate: '2023-08-30' },
    { id: 'c', number: 'X-1', title: 'Something unrelated', openDate: '2025-01-01' },
  ];
  const links = linkSeries(opps);
  assert.deepStrictEqual(links.get('b').predecessors.map((o) => o.number), ['PAR-23-237']);
  assert.deepStrictEqual(links.get('a').successors.map((o) => o.number), ['PAR-27-103']);
  assert.deepStrictEqual(links.get('c'), { predecessors: [], successors: [] });
});

const { nihGuideUrl, describeSeries } = require('../src/nih-guide');

test('nihGuideUrl builds the Guide page URL from the notice number', () => {
  assert.strictEqual(nihGuideUrl('PAR-23-237'), 'https://grants.nih.gov/grants/guide/pa-files/PAR-23-237.html');
  assert.strictEqual(nihGuideUrl('PA-26-001'), 'https://grants.nih.gov/grants/guide/pa-files/PA-26-001.html');
  assert.strictEqual(nihGuideUrl('RFA-HD-27-005'), 'https://grants.nih.gov/grants/guide/rfa-files/RFA-HD-27-005.html');
  assert.strictEqual(nihGuideUrl('NOT-OD-24-084'), 'https://grants.nih.gov/grants/guide/notice-files/NOT-OD-24-084.html');
  assert.strictEqual(nihGuideUrl('25-533'), null);
});

test('describeSeries summarizes the previous version and its terms', () => {
  const prev = { number: 'PAR-23-237', openDate: '2023-08-30', page };
  const text = describeSeries({ predecessors: [prev], successors: [] });
  assert.ok(text.includes('PAR-23-237'));
  assert.ok(text.includes('up to five (5) years'));
  assert.ok(text.includes('Jan 25, 2026') || text.includes('2026-01-25'));
  assert.strictEqual(describeSeries({ predecessors: [], successors: [] }), '');
});

const page2 = parseNihGuidePage(fs.readFileSync(path.join(__dirname, 'fixtures/nih-guide-rfa-ag-27-010.html'), 'utf8'));

test('newer NIH announcement layout (Grants.gov attachment): identity, institute, dates', () => {
  assert.strictEqual(page2.kind, 'nih-guide');
  assert.strictEqual(page2.number, 'RFA-AG-27-010');
  assert.ok(page2.title.startsWith("Data Coordinating Center for the Aging and Alzheimer's Disease Mouse Brain Atlas"));
  assert.strictEqual(page2.activityCode, 'U24');
  assert.deepStrictEqual(page2.institutes.map((i) => i.abbr), ['NIA']);
  assert.strictEqual(page2.postedDate, '2026-09-01');
  assert.strictEqual(page2.openDate, '2026-10-10');
  assert.strictEqual(page2.expirationDate, '2026-11-11');
  assert.deepStrictEqual(page2.dueRows.map((r) => r.due), ['2026-11-10']);
  assert.strictEqual(page2.companion, null);
});

test('newer NIH announcement layout: synopsis, award terms, contacts', () => {
  assert.ok(/Data Coordinating Center/.test(page2.synopsis));
  assert.ok(page2.projectPeriodText.length > 0);
  assert.ok(page2.budgetText.length > 0);
  assert.ok(page2.contacts.length > 0 && page2.contacts.every((c) => /@/.test(c.email)));
  assert.deepStrictEqual(nextDueDate(page2, '2026-10-30'), { due: '2026-11-10', loiDue: null });
});

test('"maximum project period is 5 years" wording is recognized as the funding period', () => {
  const opp = { id: 'g:2', title: 'T', agency: 'NIH', status: 'posted', closeDate: '2026-11-10', description: '', officer: { name: null, email: null, phone: null }, sourceNotes: [] };
  assert.strictEqual(enrichWithNihPage(opp, page2, 'https://x', '2026-10-30').fundingPeriod, 'up to 5 years');
  assert.strictEqual(enrichWithNihPage(opp, page, 'https://x', '2025-11-01').fundingPeriod, 'up to five (5) years');
});

test('the word NOFO is not mistaken for an institute abbreviation', () => {
  const html = '<div>Notice of Funding Opportunity (NOFO) Number</div><div>RFA-XX-27-001</div><div>Components of Participating Organizations</div>' +
    '<div>This NOFO ( NOFO ) is supported by the National Institute on Aging ( NIA )</div><div>Funding Opportunity Title</div><div>T</div>';
  assert.deepStrictEqual(parseNihGuidePage(html).institutes.map((i) => i.abbr), ['NIA']);
});

test('enrichWithNihPage carries program summary and contacts', () => {
  const opp = { id: 'g:1', title: 'T', agency: 'NIH', status: 'posted', closeDate: '2026-01-25', description: '', officer: { name: null, email: null, phone: null }, sourceNotes: [] };
  const e = enrichWithNihPage(opp, page, 'https://x', '2025-11-01');
  assert.ok(/repositor/i.test(e.programSummary));
  assert.ok(e.contacts.length > 0 && /@/.test(e.contacts[0].email));
});

const { inheritFromPredecessor } = require('../src/nih-guide');

test('NIH enrichment shows the budget wording as the amount when no ceiling is listed, and the PI rule', () => {
  const opp = { id: 'g:2', title: 'T', agency: 'NIH', status: 'posted', closeDate: '2026-11-10', awardCeiling: null, description: '', officer: { name: null, email: null, phone: null }, sourceNotes: [] };
  const e = enrichWithNihPage(opp, page2, 'https://x', '2026-10-30');
  assert.ok(/budgets are not limited/i.test(e.awardCeiling));
  assert.ok(e.piText.length > 0);
  assert.strictEqual(enrichWithNihPage({ ...opp, awardCeiling: 250000 }, page2, 'https://x', '2026-10-30').awardCeiling, 250000);
});

test('inheritFromPredecessor fills only empty fields from the earlier version and says so', () => {
  const forecast = { id: 'g:3', number: 'PAR-27-103', title: 'T', awardCeiling: null, applicantTypes: [], sourceNotes: [], officer: { name: null, email: null, phone: null } };
  const e = inheritFromPredecessor(forecast, 'PAR-23-237', page);
  assert.ok(/repositor/i.test(e.programSummary));
  assert.ok(e.directorate.includes('NIGMS'));
  assert.ok(e.applicantTypes.includes('Public/State Controlled Institutions of Higher Education'));
  assert.strictEqual(e.fundingPeriod, 'up to five (5) years');
  assert.ok(/not limited/i.test(e.awardCeiling));
  assert.strictEqual(e.inheritedFrom, 'PAR-23-237');
  assert.deepStrictEqual(e.contacts || [], []);
  const own = inheritFromPredecessor({ ...forecast, programSummary: 'Own summary.', directorate: 'NIA' }, 'PAR-23-237', page);
  assert.strictEqual(own.programSummary, 'Own summary.');
  assert.strictEqual(own.directorate, 'NIA');
  assert.strictEqual(inheritFromPredecessor({ ...forecast, programSummary: 'x', directorate: 'NIA', applicantTypes: ['a'], fundingPeriod: 'p', awardCeiling: 5, piText: 'y', tiersText: 't' }, 'PAR-23-237', page).inheritedFrom, undefined);
});

test('NIH funds-available block is parsed and tiers combine it with budget and project period', () => {
  assert.ok(page.fundsText.includes('NINDS intends to support up to 2 awards'));
  const opp = { id: 'g:5', title: 'T', agency: 'NIH', status: 'posted', closeDate: '2026-01-25', description: '', officer: { name: null, email: null, phone: null }, sourceNotes: [] };
  const t = enrichWithNihPage(opp, page, 'https://x', '2025-11-01').tiersText;
  assert.ok(t.includes('NINDS intends to support up to 2 awards'));
  assert.ok(t.includes('Application budgets are not limited'));
  assert.ok(t.includes('up to five (5) years'));
  const inherited = inheritFromPredecessor({ id: 'g:6', number: 'PAR-27-103', title: 'T', awardCeiling: 5, applicantTypes: ['a'], programSummary: 's', directorate: 'd', fundingPeriod: 'p', piText: 'x', sourceNotes: [] }, 'PAR-23-237', page);
  assert.ok(inherited.tiersText.includes('NINDS intends to support up to 2 awards'));
});

test('nextDueDate can skip due dates that fail a feasibility check (for example the ORSP cutoff has passed)', () => {
  const { orspDeadlines, isPastOrspDeadline } = require('../src/deadlines');
  const rules = require('../config/orsp-rules.json');
  const today = '2024-09-22'; // due 2024-09-25, but its ORSP Full Review cutoff was 2024-09-19
  const feasible = (due) => !isPastOrspDeadline(orspDeadlines(due, rules, [], today), today);
  assert.deepStrictEqual(nextDueDate(page, today), { due: '2024-09-25', loiDue: '2024-07-27' });
  assert.deepStrictEqual(nextDueDate(page, today, feasible), { due: '2025-01-25', loiDue: '2024-11-26' });
  assert.strictEqual(nextDueDate(page, '2026-01-22', (due) => !isPastOrspDeadline(orspDeadlines(due, rules, [], '2026-01-22'), '2026-01-22')), null);
});
test('enrichWithNihPage passes the feasibility check through', () => {
  const opp = { id: 'g:9', title: 'T', agency: 'NIH', status: 'posted', closeDate: '2024-09-25', description: '', officer: { name: null, email: null, phone: null }, sourceNotes: [] };
  const e = enrichWithNihPage(opp, page, 'https://x', '2024-09-22', (due) => due > '2024-09-25');
  assert.strictEqual(e.closeDate, '2025-01-25');
});
