const test = require('node:test');
const assert = require('node:assert');
const { normalizeGrantsGov } = require('../src/normalize-grantsgov');

const search = require('./fixtures/grantsgov-search.json').data.oppHits;
const detail = require('./fixtures/grantsgov-detail.json').data;

test('posted opportunity maps fields and converts MM/DD/YYYY to ISO', () => {
  const o = normalizeGrantsGov(search[0], detail);
  assert.strictEqual(o.id, 'grants.gov:356888');
  assert.strictEqual(o.source, 'grants.gov');
  assert.strictEqual(o.closeDate, '2027-04-15');
  assert.strictEqual(o.openDate, '2024-10-29');
  assert.strictEqual(o.awardCeiling, 250000);
  assert.strictEqual(o.officer.email, 'grantsinfo@nih.gov');
  assert.strictEqual(o.url, 'https://www.grants.gov/search-results-detail/356888');
});

test('missing award count is null with a "Not stated, see NOFO" note', () => {
  const o = normalizeGrantsGov(search[0], detail);
  assert.strictEqual(o.awardCount, null);
  assert.ok(o.sourceNotes.includes('Award count: Not stated, see NOFO'));
});

test('forecasted opportunity with blank closeDate and no detail has null deadline, ceiling and officer', () => {
  const o = normalizeGrantsGov(search[1], null);
  assert.strictEqual(o.closeDate, null);
  assert.strictEqual(o.awardCeiling, null);
  assert.deepStrictEqual(o.officer, { name: null, email: null, phone: null });
  assert.ok(o.sourceNotes.includes('Award ceiling: Not stated, see NOFO'));
  assert.ok(o.sourceNotes.includes('Program officer: Not stated, see NOFO'));
});

test('awardFloor "none" yields no tiers; numeric floor yields a range tier', () => {
  assert.deepStrictEqual(normalizeGrantsGov(search[0], detail).tiers, []);
  const withFloor = structuredClone(detail);
  withFloor.synopsis.awardFloor = '50000';
  assert.deepStrictEqual(normalizeGrantsGov(search[0], withFloor).tiers, ['$50,000 to $250,000 per award']);
});

test('status and programLink are carried through', () => {
  const o = normalizeGrantsGov(search[0], detail);
  assert.strictEqual(o.status, 'posted');
  assert.strictEqual(o.programLink, detail.synopsis.fundingDescLinkUrl);
  const f = normalizeGrantsGov(search[1], null);
  assert.strictEqual(f.status, 'forecasted');
  assert.strictEqual(f.programLink, null);
});

test('applicantTypes are listed and HTML entities in titles are decoded', () => {
  const o = normalizeGrantsGov(search[0], detail);
  assert.ok(o.applicantTypes.includes('Public and State controlled institutions of higher education'));
  assert.deepStrictEqual(normalizeGrantsGov(search[1], null).applicantTypes, []);
  assert.strictEqual(normalizeGrantsGov({ ...search[0], title: 'Alzheimer&rsquo;s Data' }, detail).title, 'Alzheimer’s Data');
});

test('opportunity number is carried through', () => {
  assert.strictEqual(normalizeGrantsGov(search[0], detail).number, 'PAR-25-131');
});

test('announcementUrl points at the HTML full announcement attachment when Grants.gov has one', () => {
  const withAtt = structuredClone(detail);
  withAtt.synopsisAttachmentFolders = [{ folderType: 'Full Announcement', synopsisAttachments: [
    { id: 111, fileName: 'notes.pdf', mimeType: 'application/pdf' },
    { id: 354912, fileName: 'RFA-AG-27-010-Full-Announcement.html', mimeType: 'text/html;charset=UTF-8' }] }];
  assert.strictEqual(normalizeGrantsGov(search[0], withAtt).announcementUrl, 'https://www.grants.gov/grantsws/rest/opportunity/att/download/354912');
  const none = structuredClone(detail);
  none.synopsisAttachmentFolders = [];
  assert.strictEqual(normalizeGrantsGov(search[0], none).announcementUrl, null);
  assert.strictEqual(normalizeGrantsGov(search[1], null).announcementUrl, null);
});

test('eligibilityText is the cleaned applicantEligibilityDesc', () => {
  const o = normalizeGrantsGov(search[0], detail);
  assert.ok(o.eligibilityText.includes('Alaska Native and Native Hawaiian Serving Institutions'));
  assert.strictEqual(normalizeGrantsGov(search[1], null).eligibilityText, '');
});
