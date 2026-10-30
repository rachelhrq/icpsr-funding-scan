const test = require('node:test');
const assert = require('node:assert');
const { sweepCodes } = require('../src/agency-sweep');

const facet = [
  { value: 'ED', label: 'Department of Education', count: 2, subAgencyOptions: [] },
  { value: 'USDOJ', label: 'Department of Justice', count: 41, subAgencyOptions: [
    { value: 'USDOJ-OJP-NIJ', label: 'National Institute of Justice', count: 9 }, { value: 'USDOJ-OJP-BJA', label: 'Bureau of Justice Assistance', count: 6 }] },
  { value: 'HHS', label: 'Department of Health and Human Services', count: 400, subAgencyOptions: [
    { value: 'HHS-ACF', label: 'Administration for Children and Families', count: 2 }, { value: 'HHS-NIH11', label: 'National Institutes of Health', count: 300 },
    { value: 'HHS-CDC-NCIPC', label: 'CDC injury center', count: 2 }, { value: 'HHS-CDC-HHSCDCERA', label: 'CDC', count: 14 }] },
  { value: 'DOD', label: 'Department of Defense', count: 80, subAgencyOptions: [{ value: 'DOD-AFOSR', label: 'AFOSR', count: 3 }] },
  { value: 'NEH', label: 'NEH', count: 4, subAgencyOptions: [] },
  { value: 'NASA', label: 'NASA', count: 5, subAgencyOptions: [] },
];
const include = ['^USDOJ-', '^ED($|-)', '^HHS-ACF', '^HHS-CDC', '^NEH$'];

test('sweepCodes picks sub-agency codes (or the parent when there are none) that match the include patterns, once each', () => {
  assert.deepStrictEqual(sweepCodes(facet, include).sort(), ['ED', 'HHS-ACF', 'HHS-CDC-HHSCDCERA', 'HHS-CDC-NCIPC', 'NEH', 'USDOJ-OJP-BJA', 'USDOJ-OJP-NIJ']);
});
test('sweepCodes skips NIH, DoD and anything not listed, and tolerates an empty or missing facet', () => {
  const codes = sweepCodes(facet, include);
  assert.ok(!codes.includes('HHS-NIH11') && !codes.includes('DOD-AFOSR') && !codes.includes('NASA'));
  assert.deepStrictEqual(sweepCodes([], include), []);
  assert.deepStrictEqual(sweepCodes(undefined, include), []);
});
