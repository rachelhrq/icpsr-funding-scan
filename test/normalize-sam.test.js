const test = require('node:test');
const assert = require('node:assert');
const { normalizeSam } = require('../src/normalize-sam');

const records = require('./fixtures/sam-search.json').opportunitiesData;

test('recorded record maps id, deadline to ISO, agency, url and contact', () => {
  const r = records[0];
  const o = normalizeSam(r);
  assert.strictEqual(o.id, `sam.gov:${r.noticeId}`);
  assert.strictEqual(o.source, 'sam.gov');
  assert.strictEqual(o.closeDate, r.responseDeadLine.slice(0, 10));
  assert.strictEqual(o.openDate, r.postedDate);
  assert.strictEqual(o.agency, r.fullParentPathName);
  assert.strictEqual(o.url, r.uiLink);
  assert.strictEqual(o.officer.email, r.pointOfContact[0].email);
});

test('award amount is read when present', () => {
  const r = { ...records[0], award: { amount: '1500000' } };
  assert.strictEqual(normalizeSam(r).awardCeiling, 1500000);
});

test('null deadline, award and contact become null with "Not stated, see NOFO" notes', () => {
  const o = normalizeSam({ ...records[0], responseDeadLine: null, award: null, pointOfContact: null });
  assert.strictEqual(o.closeDate, null);
  assert.strictEqual(o.awardCeiling, null);
  assert.deepStrictEqual(o.officer, { name: null, email: null, phone: null });
  assert.ok(o.sourceNotes.includes('Award ceiling: Not stated, see NOFO'));
  assert.ok(o.sourceNotes.includes('Program officer: Not stated, see NOFO'));
});
