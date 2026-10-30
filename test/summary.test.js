const test = require('node:test');
const assert = require('node:assert');
const { summarize, eligibilitySummary, fieldsNote } = require('../src/summary');
const dirs = require('../config/directorates.json');

test('summarize strips HTML and entities and stops at a sentence boundary under the limit', () => {
  const text = '<p>First sentence about data&nbsp;curation &amp; preservation. Second sentence adds detail.</p> Third sentence goes on and on and on for quite a while so that the total is long. ' + 'x'.repeat(300);
  const s = summarize(text, 120);
  assert.strictEqual(s, 'First sentence about data curation & preservation. Second sentence adds detail.');
});
test('summarize cuts a single very long sentence at a word with an ellipsis, and passes short text through', () => {
  const long = 'word '.repeat(200).trim() + '.';
  const s = summarize(long, 100);
  assert.ok(s.length <= 101 && s.endsWith('…'));
  assert.strictEqual(summarize('Short one.', 100), 'Short one.');
  assert.strictEqual(summarize('', 100), '');
});

test('eligibilitySummary: public universities listed -> U-M eligible', () => {
  assert.ok(eligibilitySummary({ applicantTypes: ['Nonprofits', 'Public and State controlled institutions of higher education'] }).startsWith('U-M (a public university) can apply'));
  assert.ok(eligibilitySummary({ applicantTypes: ['Public/State Controlled Institutions of Higher Education'] }).startsWith('U-M (a public university) can apply'));
});
test('eligibilitySummary: limited competition is called out first', () => {
  const r = eligibilitySummary({ applicantTypes: ['Others'], eligibilityText: 'This is a limited competition funding opportunity. Only award recipients funded under RFA-AG-21-035 are eligible to apply.' });
  assert.ok(r.startsWith('Limited competition:'));
  assert.ok(r.includes('RFA-AG-21-035'));
});
test('eligibilitySummary: unlisted or unknown types tell the reader to check', () => {
  assert.ok(/not listed/i.test(eligibilitySummary({ applicantTypes: ['Small businesses'] })));
  assert.ok(/not stated/i.test(eligibilitySummary({ applicantTypes: [] })));
});

test('fieldsNote: CISE needs a partner, SBE is a direct fit, unknown codes give an empty note', () => {
  const cise = fieldsNote(['CISE/OAC', 'GEO/AGS'], dirs);
  assert.ok(cise.includes('computer science') && cise.includes('earth'));
  assert.ok(/partner/i.test(cise));
  const sbe = fieldsNote(['SBE'], dirs);
  assert.ok(sbe.includes('sociology'));
  assert.ok(/direct fit/i.test(sbe));
  assert.strictEqual(fieldsNote(['ZZZ'], dirs), '');
  assert.strictEqual(fieldsNote([], dirs), '');
});
test('fieldsNote: NIH institutes, mixed list is a direct fit if any institute is social science, and notes ICPSR history', () => {
  const nih = fieldsNote(['NIA', 'NIGMS', 'NEI'], dirs);
  assert.ok(nih.includes('aging research'));
  assert.ok(/direct fit/i.test(nih));
  assert.ok(/ICPSR has held NIH awards from NIA/.test(nih));
});

test('eligibilitySummary reads institutions of higher education from the announcement text', () => {
  const r = eligibilitySummary({ applicantTypes: [], eligibilityText: 'Proposals may only be submitted by the following: Institutions of Higher Education (IHEs): Two- and four-year IHEs accredited in the US.' });
  assert.ok(r.startsWith('U-M (a public university) can apply'));
});
test('fieldsNote lists fields per directorate and stops after five directorates', () => {
  const r = fieldsNote(['CISE/OAC', 'GEO/AGS', 'GEO/EAR', 'OD/OIA', 'MPS/PHY'], dirs);
  assert.ok(r.includes('CISE:') && r.includes('GEO:') && r.includes('MPS:'));
  assert.strictEqual((r.match(/GEO:/g) || []).length, 1);
  const many = fieldsNote(['CISE', 'GEO', 'OD', 'MPS', 'ENG', 'BIO', 'TIP'], dirs);
  assert.ok(many.includes('…') && !many.includes('TIP:'));
});
