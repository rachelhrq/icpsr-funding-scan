const test = require('node:test');
const assert = require('node:assert');
const { orspDeadlines } = require('../src/deadlines');
const rules = require('../config/orsp-rules.json');

const TODAY = '2026-11-01';

test('Monday sponsor deadline: full review 4 business days before, limited review 1 business day before', () => {
  const r = orspDeadlines('2026-12-07', rules, [], TODAY);
  assert.strictEqual(r.sponsor, '2026-12-07');
  assert.deepStrictEqual(r.internal.map((i) => i.date), ['2026-12-01', '2026-12-04']);
  assert.deepStrictEqual(r.warnings, []);
});

test('a holiday is skipped when counting business days', () => {
  const r = orspDeadlines('2026-12-07', rules, ['2026-12-03'], TODAY);
  assert.strictEqual(r.internal[0].date, '2026-11-30');
});

test('internal dates never land on a weekend, even for a weekend sponsor deadline (with a warning)', () => {
  const r = orspDeadlines('2026-12-05', rules, [], TODAY); // Saturday
  for (const i of r.internal) {
    const day = new Date(i.date + 'T00:00:00Z').getUTCDay();
    assert.ok(day !== 0 && day !== 6, `${i.date} is a weekend`);
  }
  assert.ok(r.warnings.includes('Sponsor deadline falls on a weekend'));
});

test('an internal date already in the past adds an ORSP warning', () => {
  const r = orspDeadlines('2026-11-03', rules, [], TODAY);
  assert.ok(r.warnings.includes('ORSP deadline passed / contact ORSP'));
});

test('null sponsor deadline gives no internal dates and a warning', () => {
  const r = orspDeadlines(null, rules, [], TODAY);
  assert.strictEqual(r.sponsor, null);
  assert.deepStrictEqual(r.internal, []);
  assert.deepStrictEqual(r.warnings, ['No deadline posted']);
});

const { isPastOrspDeadline } = require('../src/deadlines');

test('isPastOrspDeadline: true once the Full Review cutoff date is before today; false on the cutoff day itself', () => {
  const d = orspDeadlines('2026-12-07', rules, [], TODAY); // Full Review Tue 2026-12-01
  assert.strictEqual(isPastOrspDeadline(d, '2026-12-02'), true);
  assert.strictEqual(isPastOrspDeadline(d, '2026-12-01'), false);
  assert.strictEqual(isPastOrspDeadline(d, '2026-11-15'), false);
});
test('isPastOrspDeadline: opportunities with no dates are never "past"', () => {
  assert.strictEqual(isPastOrspDeadline(orspDeadlines(null, rules, [], TODAY), '2026-12-02'), false);
});

const { shouldHide } = require('../src/deadlines');

test('shouldHide: by default only the sponsor deadline hides a call, so a passed ORSP cutoff does not', () => {
  const d = orspDeadlines('2026-12-07', rules, [], TODAY); // ORSP Full Review 2026-12-01
  assert.strictEqual(shouldHide(d, { hideAfter: 'sponsorDeadline' }, '2026-12-03'), false);
  assert.strictEqual(shouldHide(d, {}, '2026-12-03'), false);
});
test('shouldHide: with hideAfter "fullReview" a passed ORSP Full Review cutoff hides the call', () => {
  const d = orspDeadlines('2026-12-07', rules, [], TODAY);
  assert.strictEqual(shouldHide(d, { hideAfter: 'fullReview' }, '2026-12-03'), true);
  assert.strictEqual(shouldHide(d, { hideAfter: 'fullReview' }, '2026-12-01'), false);
});
test('the shipped config shows calls until the actual proposal deadline passes', () => {
  assert.strictEqual(rules.hideAfter, 'sponsorDeadline');
});
