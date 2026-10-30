const { hasPhrase } = require('./scoring');
const { formatOrsp } = require('./deadlines');
const { formatUsd, shortTitle } = require('./format');

const NOT_STATED = 'Not stated, see NOFO';

function keywordList(k) {
  return Array.isArray(k) ? k : String(k || '').split(',').map((x) => x.trim()).filter(Boolean);
}

function matchIcpsrProjects(opp, projects) {
  const text = `${opp.title || ''} ${opp.description || ''}`;
  return projects
    .filter((p) => keywordList(p.keywords).some((k) => hasPhrase(text, k)))
    .map((p) => ({ project: p.project, contact: p.contact }));
}

function officerText(o) {
  const parts = [o.name, o.email, o.phone].filter(Boolean);
  return parts.length ? parts.join(', ') : NOT_STATED;
}

function buildBrief(opp, score, deadlines, grantees, icpsrMatches, state = { state: 'Unknown', reasons: [] }) {
  const whyFit = icpsrMatches.length
    ? `Matches ICPSR work: ${icpsrMatches.map((m) => `${m.project} (talk to ${m.contact})`).join('; ')}`
    : 'No matching ICPSR project found';
  const sources = [opp.url, opp.programUrl, ...grantees.map((g) => g.url)].filter(Boolean);

  return {
    id: opp.id,
    source: opp.source,
    title: opp.title,
    agency: opp.agency,
    url: opp.url,
    programUrl: opp.programUrl || '',
    directorate: opp.directorate || '',
    fundingPeriod: opp.fundingPeriod || '',
    seriesNote: opp.seriesNote || '',
    state: state.state,
    stateReasons: state.reasons.join('; '),
    closeDate: opp.closeDate || 'No deadline posted',
    orspDeadlines: formatOrsp(deadlines),
    awardCeiling: opp.awardCeiling === null ? NOT_STATED : formatUsd(opp.awardCeiling),
    awardCount: opp.awardCount === null ? NOT_STATED : opp.awardCount,
    tiers: opp.tiers.join('; '),
    officer: officerText(opp.officer),
    previousGrantees: !grantees.length ? 'No awards found by program-name search; check the program page' : grantees.map((g) => `${g.awardee}, ${g.year}: ${shortTitle(g.title)} (${g.url})`).join('\n'),
    whyFit,
    score: score.score,
    matchedTerms: score.matchedTerms.join('; '),
    sources: sources.join(' '),
    warnings: deadlines.warnings.join('; '),
    status: 'New',
    staffNotes: '',
    rejectReason: '',
    deadlineChanged: false,
  };
}

module.exports = { buildBrief, matchIcpsrProjects };
