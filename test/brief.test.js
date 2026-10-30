const test = require('node:test');
const assert = require('node:assert');
const { buildBrief, matchIcpsrProjects } = require('../src/brief');

const opp = {
  id: 'grants.gov:1', source: 'grants.gov', title: 'Data Curation Call', agency: 'NSF', url: 'https://example.org/1',
  openDate: '2026-10-01', closeDate: '2027-01-15', awardCeiling: 250000, awardCount: null, tiers: [],
  description: 'Supports data curation of social science research data.',
  officer: { name: 'Pat Officer', email: 'pat@nsf.gov', phone: null }, sourceNotes: ['Award count: Not stated, see NOFO'],
};
const score = { score: 8, matchedTerms: ['data curation'], funderMatch: true };
const deadlines = { sponsor: '2027-01-15', internal: [{ label: 'Full Review', date: '2027-01-08' }], warnings: [] };
const grantees = [{ awardee: 'U of X', pi: 'A Person', title: 'T', year: 2025, url: 'https://x' }];

test('matchIcpsrProjects matches on keyword overlap and returns project and contact', () => {
  const projects = [
    { project: 'NACJD', keywords: ['criminal justice', 'social science research'], contact: 'Jo Staff' },
    { project: 'Other', keywords: ['astronomy'], contact: 'Al' },
  ];
  assert.deepStrictEqual(matchIcpsrProjects(opp, projects), [{ project: 'NACJD', contact: 'Jo Staff' }]);
});

test('buildBrief uses "Not stated, see NOFO" for missing award count, officer fields, and a missing deadline', () => {
  const b = buildBrief({ ...opp, awardCount: null, officer: { name: null, email: null, phone: null }, closeDate: null }, score,
    { sponsor: null, internal: [], warnings: ['No deadline posted'] }, [], []);
  assert.strictEqual(b.awardCount, 'Not stated, see NOFO');
  assert.strictEqual(b.officer, 'Not stated, see NOFO');
  assert.strictEqual(b.closeDate, 'No deadline posted');
  assert.strictEqual(b.warnings, 'No deadline posted');
});

test('buildBrief whyFit names matched ICPSR projects and contacts, or says none found', () => {
  const withMatch = buildBrief(opp, score, deadlines, grantees, [{ project: 'NACJD', contact: 'Jo Staff' }]);
  assert.ok(withMatch.whyFit.includes('NACJD') && withMatch.whyFit.includes('Jo Staff'));
  const none = buildBrief(opp, score, deadlines, grantees, []);
  assert.ok(none.whyFit.includes('No matching ICPSR project found'));
});

test('buildBrief fills vetting columns and lists sources', () => {
  const b = buildBrief(opp, score, deadlines, grantees, []);
  assert.strictEqual(b.status, 'New');
  assert.strictEqual(b.staffNotes, '');
  assert.strictEqual(b.rejectReason, '');
  assert.strictEqual(b.deadlineChanged, false);
  assert.ok(b.sources.includes('https://example.org/1'));
  assert.ok(b.previousGrantees.includes('U of X'));
  assert.ok(b.previousGrantees.includes('https://x'));
  assert.ok(b.orspDeadlines.includes('Fri, Jan 8, 2027'));
  assert.ok(b.orspDeadlines.includes('Fri, Jan 15, 2027'));
});

test('matchIcpsrProjects accepts comma-separated keyword strings from the sheet', () => {
  const projects = [{ project: 'NACJD', keywords: 'criminal justice, social science research', contact: 'Jo Staff' }];
  assert.deepStrictEqual(matchIcpsrProjects(opp, projects), [{ project: 'NACJD', contact: 'Jo Staff' }]);
});

test('buildBrief carries state, reasons and program url', () => {
  const b = buildBrief({ ...opp, programUrl: 'https://www.nsf.gov/p' }, score, deadlines, grantees, [], { state: 'Awaiting posting', reasons: ['Placeholder deadline', 'No deadline posted'] });
  assert.strictEqual(b.state, 'Awaiting posting');
  assert.strictEqual(b.stateReasons, 'Placeholder deadline; No deadline posted');
  assert.strictEqual(b.programUrl, 'https://www.nsf.gov/p');
  assert.ok(b.sources.includes('https://www.nsf.gov/p'));
});

test('award ceiling is formatted in USD', () => {
  assert.strictEqual(buildBrief(opp, score, deadlines, grantees, []).awardCeiling, '$250,000');
});

test('previous grantees: one line each with year, short title and link', () => {
  const long = { awardee: 'Montana State University', pi: 'A', year: 2026, url: 'https://nsf/1', title: 'EPSCoR Research Fellows: NSF: The role of vegetation phenology in grassland sensitivity to extreme drought' };
  const b = buildBrief(opp, score, deadlines, [long, grantees[0]], []);
  const lines = b.previousGrantees.split('\n');
  assert.strictEqual(lines.length, 2);
  assert.ok(lines[0].startsWith('Montana State University, 2026: EPSCoR Research Fellows'));
  assert.ok(lines[0].includes('…') && lines[0].endsWith('(https://nsf/1)'));
});

test('no previous grantees says so instead of leaving the cell blank', () => {
  assert.strictEqual(buildBrief(opp, score, deadlines, [], []).previousGrantees, 'No awards found by program-name search; check the program page');
});

test('buildBrief carries the program-series note, directorate and funding period', () => {
  const b = buildBrief({ ...opp, seriesNote: 'Earlier version PAR-23-237', directorate: 'NIA, NIGMS', fundingPeriod: 'up to five (5) years' }, score, deadlines, grantees, []);
  assert.strictEqual(b.seriesNote, 'Earlier version PAR-23-237');
  assert.strictEqual(b.directorate, 'NIA, NIGMS');
  assert.strictEqual(b.fundingPeriod, 'up to five (5) years');
  assert.strictEqual(buildBrief(opp, score, deadlines, grantees, []).directorate, '');
});
