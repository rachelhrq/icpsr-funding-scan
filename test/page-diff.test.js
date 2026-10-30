const test = require('node:test');
const assert = require('node:assert');
const { detectChange } = require('../src/page-diff');

test('first sight stores a hash and reports no change', () => {
  const r = detectChange(null, 'Funding opportunities: none');
  assert.strictEqual(r.changed, false);
  assert.ok(typeof r.hash === "string" && r.hash.length > 0);
});

test('identical text reports no change', () => {
  const first = detectChange(null, 'Open call: A');
  assert.strictEqual(detectChange(first.hash, 'Open call: A').changed, false);
});

test('changed text reports a change with a new hash', () => {
  const first = detectChange(null, 'Open call: A');
  const second = detectChange(first.hash, 'Open call: A and B');
  assert.strictEqual(second.changed, true);
  assert.notStrictEqual(second.hash, first.hash);
});

test('whitespace-only differences are not a change', () => {
  const first = detectChange(null, 'Open   call:\n A');
  assert.strictEqual(detectChange(first.hash, 'Open call: A').changed, false);
});
