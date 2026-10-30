const { formatDate, formatUsd, shortTitle, decodeEntities } = require('./format');
const { summarize, eligibilitySummary, fieldsNote } = require('./summary');

function amountText(v) {
  if (v === null || v === undefined || v === '' || v === 0) return 'Not stated, see announcement';
  return typeof v === 'number' ? `Up to ${formatUsd(v)} per award` : v;
}

function awardsText(v) {
  if (v === null || v === undefined || v === '') return 'Not stated';
  return typeof v === 'number' ? `${v} award${v === 1 ? '' : 's'}` : `${v} awards`;
}

function dollars(text) {
  return [...String(text || '').matchAll(/\$\s?([\d,]+(?:\.\d+)?)\s*(million|M)?/gi)]
    .map((m) => Number(m[1].replace(/,/g, '')) * (m[2] ? 1e6 : 1))
    .filter((n) => Number.isFinite(n) && n > 0);
}

function amountValue(opp) {
  if (typeof opp.awardCeiling === 'number') return opp.awardCeiling > 0 ? opp.awardCeiling : null;
  const upTo = [...String(opp.tiersText || '').matchAll(/up to \$\s?([\d,]+)/gi)].map((m) => Number(m[1].replace(/,/g, '')));
  if (upTo.length) return Math.max(...upTo);
  const any = dollars(opp.awardCeiling);
  return any.length ? Math.max(...any) : null;
}

function dated(item) {
  return item ? { label: item.label, date: formatDate(item.date) } : null;
}

function buildRecord({ opp, score, state, deadlines, grantees, icpsrMatches, directorates }) {
  const directorate = opp.directorate || '';
  const codes = directorate.split(',').map((c) => c.trim()).filter(Boolean);
  const urls = [opp.url, opp.programUrl, ...grantees.map((g) => g.url)].filter(Boolean);
  return {
    id: opp.id,
    number: opp.number || null,
    title: decodeEntities(opp.title),
    funder: decodeEntities(opp.agency || ''),
    url: opp.url,
    programUrl: opp.programUrl || '',
    directorate,
    fieldsNote: fieldsNote(codes, directorates),
    state: state.state,
    stateReasons: state.reasons,
    deadline: {
      sponsor: deadlines.sponsor ? formatDate(deadlines.sponsor) : 'No deadline posted',
      sponsorIso: deadlines.sponsor || null,
      loi: opp.loiDue ? formatDate(opp.loiDue) : null,
      firstInternal: dated(deadlines.internal[0]),
      limited: dated(deadlines.internal[1]),
      warnings: deadlines.warnings,
    },
    money: {
      amount: amountText(opp.awardCeiling),
      amountValue: amountValue(opp),
      awards: awardsText(opp.awardCount),
      period: opp.fundingPeriod || 'Not stated',
      tiers: opp.tiersText || (opp.tiers || []).join('; ') || 'No tiers stated',
    },
    summary: summarize(opp.programSummary || opp.description || '', 420),
    eligibility: eligibilitySummary(opp),
    piEligibility: opp.piText || '',
    inherited: opp.inheritedFrom ? `Terms below come from the earlier version ${opp.inheritedFrom}; the new notice may differ.` : '',
    whyFit: { terms: score.matchedTerms, projects: icpsrMatches },
    score: score.score,
    officer: opp.officer,
    contacts: opp.contacts || [],
    grantees: grantees.map((g) => ({ awardee: g.awardee, pi: g.pi, year: g.year, title: shortTitle(g.title), url: g.url })),
    seriesNote: opp.seriesNote || '',
    sources: [...new Set(urls)],
    warnings: deadlines.warnings,
    notes: opp.sourceNotes || [],
  };
}

module.exports = { buildRecord };
