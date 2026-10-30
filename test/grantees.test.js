const test = require('node:test');
const assert = require('node:assert');
const { parseNsfAwards, parseNihReporter } = require('../src/grantees');

const nsf = require('./fixtures/nsf-awards.json');
const nih = require('./fixtures/nih-reporter.json');

test('parseNsfAwards returns up to 5 grantees with awardee, pi, title, year, url', () => {
  const g = parseNsfAwards(nsf);
  assert.ok(g.length > 0 && g.length <= 5);
  assert.deepStrictEqual(Object.keys(g[0]).sort(), ['awardee', 'pi', 'title', 'url', 'year']);
  assert.strictEqual(g[0].awardee, 'Montana State University');
  assert.strictEqual(g[0].pi, 'Andrew Felton');
  assert.strictEqual(g[0].year, 2026);
  assert.strictEqual(g[0].url, 'https://www.nsf.gov/awardsearch/showAward?AWD_ID=2624343');
});

test('parseNihReporter uses the contact PI, org name, fiscal year and detail url', () => {
  const g = parseNihReporter(nih);
  assert.ok(g.length > 0 && g.length <= 5);
  assert.strictEqual(g[0].pi, 'Sharon E. Plon');
  assert.strictEqual(g[0].awardee, 'BAYLOR COLLEGE OF MEDICINE');
  assert.strictEqual(g[0].year, 2026);
  assert.strictEqual(g[0].url, 'https://reporter.nih.gov/project-details/11420214');
});

test('empty or missing results give []', () => {
  assert.deepStrictEqual(parseNsfAwards({ response: {} }), []);
  assert.deepStrictEqual(parseNsfAwards({}), []);
  assert.deepStrictEqual(parseNihReporter({ results: [] }), []);
  assert.deepStrictEqual(parseNihReporter({}), []);
});

const { nsfAwardQuery } = require('../src/grantees');

test('nsfAwardQuery quotes the program acronym from the title, else the quoted title', () => {
  assert.strictEqual(nsfAwardQuery('Findable Accessible Interoperable Reusable Open Science (FAIROS)'), '"FAIROS"');
  assert.strictEqual(nsfAwardQuery('Science of Science: Discovery, Communication and Impact (SoS:DCI)'), '"SoS:DCI"');
  assert.strictEqual(nsfAwardQuery('Cyberinfrastructure for Public Access and Open Science'), '"Cyberinfrastructure for Public Access and Open Science"');
});

test('parseNsfAwards collapses collaborative awards that share a title and keeps 5 distinct ones', () => {
  const mk = (id, title, name) => ({ id, title, awardeeName: name, piFirstName: 'A', piLastName: 'B', date: '01/01/2026' });
  const awards = [mk(1, 'Collaborative Research: X', 'U1'), mk(2, 'Collaborative Research: X', 'U2'), mk(3, 'Other', 'U3'),
    mk(4, 'T4', 'U4'), mk(5, 'T5', 'U5'), mk(6, 'T6', 'U6'), mk(7, 'T7', 'U7')];
  const g = parseNsfAwards({ response: { award: awards } });
  assert.deepStrictEqual(g.map((x) => x.title), ['Collaborative Research: X', 'Other', 'T4', 'T5', 'T6']);
});
