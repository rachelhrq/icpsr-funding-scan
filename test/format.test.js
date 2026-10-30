const test = require('node:test');
const assert = require('node:assert');
const { decodeEntities, formatUsd, formatDate, shortTitle } = require('../src/format');

test('formatUsd formats numbers and numeric strings as USD, passes other text through', () => {
  assert.strictEqual(formatUsd(250000), '$250,000');
  assert.strictEqual(formatUsd('1500000'), '$1,500,000');
  assert.strictEqual(formatUsd('Not stated, see NOFO'), 'Not stated, see NOFO');
  assert.strictEqual(formatUsd('$2,400,000 to $6,000,000'), '$2,400,000 to $6,000,000');
});

test('formatDate gives a weekday, month name, day and year', () => {
  assert.strictEqual(formatDate('2027-02-09'), 'Tue, Feb 9, 2027');
  assert.strictEqual(formatDate('2026-12-07'), 'Mon, Dec 7, 2026');
});

test('shortTitle keeps short titles and cuts long ones at a word with an ellipsis', () => {
  assert.strictEqual(shortTitle('Short title'), 'Short title');
  const long = 'EPSCoR Research Fellows: NSF: The role of vegetation phenology in grassland sensitivity to extreme drought';
  const s = shortTitle(long, 60);
  assert.ok(s.length <= 61 && s.endsWith('…'));
  assert.ok(long.startsWith(s.slice(0, -1).trim()));
});

test('decodeEntities fixes &rsquo; &amp; and numeric entities', () => {
  assert.strictEqual(decodeEntities('Alzheimer&rsquo;s &amp; Aging &#8211; Data'), 'Alzheimer’s & Aging – Data');
});
