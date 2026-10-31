const test = require('node:test');
const assert = require('node:assert');
const { searchPhrases, summarizeNamed, fmtDate } = require('../src/named');

const hit = (id, number, status, title, open, close) => ({ id, number, oppStatus: status, title, openDate: open, closeDate: close || '' });
const msri = { name: 'Mid-scale Research Infrastructure-1 (MSRI-1)', search: ['Mid-scale Research Infrastructure-1'], aliases: ['MSRI-1'] };
const u24 = { name: 'Enhancement and Management of Established Biomedical Data Repositories and Knowledgebases (U24 Clinical Trial Not Allowed)', mustInclude: ['U24'] };

test('search phrases default to the name without parentheses, or use the configured ones', () => {
  assert.deepStrictEqual(searchPhrases(u24), ['Enhancement and Management of Established Biomedical Data Repositories and Knowledgebases']);
  assert.deepStrictEqual(searchPhrases(msri), ['Mid-scale Research Infrastructure-1']);
});
test('a posted program with a future close date is Open now and carries its deadline and link', () => {
  const s = summarizeNamed(msri, [hit('1', '24-598', 'posted', 'Mid-scale Research Infrastructure-1', '08/20/2024', '02/08/2027'), hit('2', '23-589', 'posted', 'Community Infrastructure for Research', '06/06/2025', '09/10/2027')], '2026-10-30');
  assert.strictEqual(s.state, 'Open now');
  assert.strictEqual(s.current.closeIso, '2027-02-08');
  assert.strictEqual(s.current.url, 'https://www.grants.gov/search-results-detail/1');
});
test('only a forecast of a different mechanism is related, not a match: the named U24 stays Not posted yet and shows its last cycle', () => {
  const s = summarizeNamed(u24, [
    hit('362355', 'PAR-27-103', 'forecasted', 'Enhancement and Management of Established Biomedical Data Repositories and Knowledgebases (R24 Clinical Trial Not Allowed)', '05/12/2026'),
    hit('350051', 'PAR-23-237', 'archived', 'Enhancement and Management of Established Biomedical Data Repositories and Knowledgebases (U24 Clinical Trial Not Allowed)', '08/30/2023', '01/25/2026'),
  ], '2026-10-30');
  assert.strictEqual(s.state, 'Not posted yet');
  assert.strictEqual(s.current, null);
  assert.strictEqual(s.last.number, 'PAR-23-237');
  assert.strictEqual(s.last.closeIso, '2026-01-25');
  assert.strictEqual(s.related.length, 1);
  assert.strictEqual(s.related[0].number, 'PAR-27-103');
});
test('a forecast of the named program is Forecasted; a posted entry already past its close date counts as past', () => {
  const f = summarizeNamed(u24, [hit('9', 'PAR-28-1', 'forecasted', 'Enhancement and Management of Established Biomedical Data Repositories and Knowledgebases (U24 Clinical Trial Not Allowed)', '02/01/2027')], '2026-10-30');
  assert.strictEqual(f.state, 'Forecasted');
  assert.strictEqual(f.current.openIso, '2027-02-01');
  const p = summarizeNamed(msri, [hit('1', 'x', 'posted', 'Mid-scale Research Infrastructure-1', '01/01/2024', '03/01/2025')], '2026-10-30');
  assert.strictEqual(p.state, 'Not posted yet');
  assert.strictEqual(p.last.closeIso, '2025-03-01');
});
test('no hits at all is Not posted yet with nothing attached; titles with HTML entities are decoded', () => {
  const s = summarizeNamed(msri, [], '2026-10-30');
  assert.deepStrictEqual([s.state, s.current, s.last, s.related], ['Not posted yet', null, null, []]);
  const d = summarizeNamed({ name: 'Data & Tools' }, [hit('3', 'n', 'posted', 'Data &amp; Tools', '01/01/2026', '12/31/2026')], '2026-10-30');
  assert.strictEqual(d.current.title, 'Data & Tools');
});
test('fmtDate writes a readable date and tolerates empty input', () => {
  assert.strictEqual(fmtDate('2027-02-08'), 'Feb 8, 2027');
  assert.strictEqual(fmtDate(null), '');
});
