const test = require('node:test');
const assert = require('node:assert');
const { checkGrantsGovResponse, checkSamResponse } = require('../src/source-check');

const search = require('./fixtures/grantsgov-search.json');
const detail = require('./fixtures/grantsgov-detail.json');
const sam = require('./fixtures/sam-search.json');

test('good Grants.gov search and detail responses are ok', () => {
  assert.strictEqual(checkGrantsGovResponse(search, 'search').ok, true);
  assert.strictEqual(checkGrantsGovResponse(detail, 'detail').ok, true);
});

test('null, error-coded, or shapeless Grants.gov responses are not ok and carry a message', () => {
  for (const bad of [null, {}, { errorcode: 1, msg: 'boom' }, { errorcode: 0, data: {} }]) {
    for (const kind of ['search', 'detail']) {
      const r = checkGrantsGovResponse(bad, kind);
      assert.strictEqual(r.ok, false);
      assert.ok(r.error.length > 0);
    }
  }
});

test('SAM response ok when opportunitiesData is an array; not ok on null or error body', () => {
  assert.strictEqual(checkSamResponse(sam).ok, true);
  assert.strictEqual(checkSamResponse({ opportunitiesData: [], totalRecords: 0 }).ok, true);
  assert.strictEqual(checkSamResponse(null).ok, false);
  assert.strictEqual(checkSamResponse({ error: { message: 'bad key' } }).ok, false);
});
