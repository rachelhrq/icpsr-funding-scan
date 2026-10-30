const test = require('node:test');
const assert = require('node:assert');
const { mergeCandidates } = require('../src/merge');

const opp = (over = {}) => ({
  id: 'grants.gov:1', source: 'grants.gov', title: 'Data Curation Call', agency: 'National Science Foundation',
  closeDate: '2027-01-15', awardCeiling: 100000, awardCount: null, ...over,
});
const row = (over = {}) => ({
  id: 'grants.gov:1', title: 'Data Curation Call', agency: 'National Science Foundation',
  closeDate: '2027-01-15', awardCeiling: 100000, awardCount: null,
  status: 'New', staffNotes: '', rejectReason: '', ...over,
});

test('unseen id is appended', () => {
  const r = mergeCandidates([], [opp()]);
  assert.strictEqual(r.toAppend.length, 1);
  assert.deepStrictEqual(r.toUpdate, []);
});

test('seen id with changed closeDate updates only source fields, never staff fields', () => {
  const r = mergeCandidates([row({ status: 'Rejected', staffNotes: 'not a fit', rejectReason: 'wrong scope' })], [opp({ closeDate: '2027-02-01' })]);
  assert.deepStrictEqual(r.toAppend, []);
  assert.strictEqual(r.toUpdate.length, 1);
  assert.strictEqual(r.toUpdate[0].fields.closeDate, '2027-02-01');
  for (const k of ['status', 'staffNotes', 'rejectReason']) assert.ok(!(k in r.toUpdate[0].fields), `${k} must not be overwritten`);
});

test('seen id with no changes produces no update', () => {
  const r = mergeCandidates([row()], [opp()]);
  assert.deepStrictEqual(r, { toAppend: [], toUpdate: [] });
});

test('same opportunity from two sources is appended once', () => {
  const r = mergeCandidates([], [opp(), opp({ id: 'sam.gov:9', source: 'sam.gov', title: 'DATA CURATION CALL.', agency: 'national science foundation' })]);
  assert.strictEqual(r.toAppend.length, 1);
});

test('incoming duplicate of an existing row under a different id is not appended', () => {
  const r = mergeCandidates([row()], [opp({ id: 'sam.gov:9', source: 'sam.gov' })]);
  assert.deepStrictEqual(r.toAppend, []);
});

test('Approved row whose deadline changed is flagged deadlineChanged', () => {
  const r = mergeCandidates([row({ status: 'Approved' })], [opp({ closeDate: '2027-03-01' })]);
  assert.strictEqual(r.toUpdate[0].fields.deadlineChanged, true);
});

const rules = require('../config/orsp-rules.json');
const { refreshDeadlineFields } = require('../src/merge');
const ctx = { rules, holidays: [], today: '2026-11-01' };

test('rescan of a row shown as "No deadline posted"/"Not stated" does not blank or flag it', () => {
  const r = mergeCandidates(
    [row({ status: 'Approved', closeDate: 'No deadline posted', awardCeiling: 'Not stated, see NOFO', awardCount: 'Not stated, see NOFO' })],
    [opp({ closeDate: null, awardCeiling: null, awardCount: null })]);
  assert.deepStrictEqual(r.toUpdate, []);
});

test('sheet text values ("250000", "1/15/2027") equal the raw values and cause no update', () => {
  const r = mergeCandidates([row({ awardCeiling: '250000', closeDate: '1/15/2027' })], [opp({ awardCeiling: 250000, closeDate: '2027-01-15' })]);
  assert.deepStrictEqual(r.toUpdate, []);
});

test('changed closeDate with context also recomputes orspDeadlines and warnings', () => {
  const r = mergeCandidates([row({ status: 'Approved' })], [opp({ closeDate: '2027-02-15' })], ctx);
  const f = r.toUpdate[0].fields;
  assert.strictEqual(f.closeDate, '2027-02-15');
  assert.ok(f.orspDeadlines.includes('Tue, Feb 9, 2027'));
  assert.strictEqual(f.warnings, '');
});

test('staff-entered award ceiling is never overwritten; a blank or not-stated one is filled', () => {
  const kept = mergeCandidates([row({ awardCeiling: 500000 })], [opp({ awardCeiling: 100000 })]);
  assert.deepStrictEqual(kept.toUpdate, []);
  const filled = mergeCandidates([row({ awardCeiling: 'Not stated, see NOFO' })], [opp({ awardCeiling: 100000 })]);
  assert.strictEqual(filled.toUpdate[0].fields.awardCeiling, '$100,000');
});

test('a reissue with the same title but a new deadline and id is appended even if the old row was Rejected', () => {
  const r = mergeCandidates([row({ status: 'Rejected', closeDate: '2026-01-15' })], [opp({ id: 'grants.gov:2', closeDate: '2027-01-15' })]);
  assert.strictEqual(r.toAppend.length, 1);
});

test('refreshDeadlineFields updates warnings as dates pass and skips Rejected rows', () => {
  const rows = [
    row({ id: 'a', status: 'Approved', closeDate: '2026-11-03', orspDeadlines: '', warnings: '' }),
    row({ id: 'b', status: 'Rejected', closeDate: '2026-11-03', orspDeadlines: '', warnings: '' }),
  ];
  const u = refreshDeadlineFields(rows, ctx);
  assert.strictEqual(u.length, 1);
  assert.strictEqual(u[0].id, 'a');
  assert.ok(u[0].fields.warnings.includes('ORSP deadline passed / contact ORSP'));
});
