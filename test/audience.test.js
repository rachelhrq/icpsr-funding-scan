const test = require('node:test');
const assert = require('node:assert');
const { classifyAudience } = require('../src/audience');
const cfg = require('../config/audience.json');

const o = (title, applicantTypes = []) => ({ title, applicantTypes });

test('Individuals-only applicant types are Individual', () => {
  assert.strictEqual(classifyAudience(o('Some award', ['Individuals']), cfg).audience, 'Individual');
});
test('a mix of Individuals and organizations is Organization', () => {
  assert.strictEqual(classifyAudience(o('Data resource', ['Individuals', 'Nonprofits having a 501(c)(3) status']), cfg).audience, 'Organization');
});
test('titles for individual awards are Individual even when universities are eligible', () => {
  for (const t of ['Air Force Fiscal Year 2027 Young Investigator Program (YIP)', 'Faculty Early Career Development Program (CAREER)',
    'Postdoctoral Research Fellowships', 'Mentored Career Development Award', 'NSF CAREER: Data curation']) {
    const r = classifyAudience(o(t, ['Public and State controlled institutions of higher education']), cfg);
    assert.strictEqual(r.audience, 'Individual', t);
    assert.ok(r.reasons.length > 0);
  }
});
test('organizational infrastructure programs stay Organization; unknown types default to Organization', () => {
  assert.strictEqual(classifyAudience(o('Findable Accessible Interoperable Reusable Open Science (FAIROS)'), cfg).audience, 'Organization');
  assert.strictEqual(classifyAudience(o('Cyberinfrastructure for Public Access and Open Science', []), cfg).audience, 'Organization');
});
test('"Scholarly" and "Fellowship-free" words do not trip the patterns', () => {
  assert.strictEqual(classifyAudience(o('Scholarly communication data infrastructure'), cfg).audience, 'Organization');
});

const orgOnly = (title, description = '', types = ['Public and State controlled institutions of higher education']) => ({ title, description, applicantTypes: types });

test('identity-group and place-based programs are excluded by title', () => {
  for (const t of ['Museum Grants for African American History and Culture (2027)', 'Native American/Native Hawaiian Museum Services (2027)',
    'Tribal Colleges and Universities Program (TCUP)', 'Rural Health Transformation Program', 'Hispanic-Serving Institutions Education Program',
    'Historically Black Colleges and Universities Research Grants', 'Women in Data Science Initiative', 'Alaska Native Heritage Preservation', 'Appalachian Regional Archives Project (Appalachia)']) {
    const r = classifyAudience(orgOnly(t), cfg);
    assert.strictEqual(r.audience, 'Identity or place-based', t);
    assert.ok(r.reasons.length > 0);
  }
});
test('a program limited to tribes or rural communities in its description is excluded', () => {
  assert.strictEqual(classifyAudience(orgOnly('Community data grants', 'This opportunity is open only to federally recognized tribes.'), cfg).audience, 'Identity or place-based');
  assert.strictEqual(classifyAudience(orgOnly('Community data grants', 'Funding is available exclusively for rural communities.'), cfg).audience, 'Identity or place-based');
});
test('broad programs that merely mention tribes or rural areas as one of many eligible groups stay in', () => {
  assert.strictEqual(classifyAudience(orgOnly('Data Infrastructure Program', 'Applicants include universities, nonprofits and tribal organizations. Work may be in urban or rural settings.', ['Native American tribal organizations', 'Nonprofits', 'Public and State controlled institutions of higher education']), cfg).audience, 'Organization');
  assert.strictEqual(classifyAudience(orgOnly('Preschool Development Grant Birth Through Five (PDG B-5)'), cfg).audience, 'Organization');
  assert.strictEqual(classifyAudience(orgOnly('Environmental influences on Child Health Outcomes (ECHO) Cohort Data'), cfg).audience, 'Organization');
});
test('individual awards stay classed as Individual even when they also name an identity group', () => {
  assert.strictEqual(classifyAudience(orgOnly('Fellowship for Native American scholars'), cfg).audience, 'Individual');
});
