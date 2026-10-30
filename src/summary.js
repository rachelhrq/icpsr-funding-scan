const { stripHtml, shortTitle } = require('./format');

function summarize(text, max = 420) {
  const clean = stripHtml(text);
  if (clean.length <= max) return clean;
  const sentences = clean.split(/(?<=[.!?])\s+/);
  let out = '';
  for (const s of sentences) {
    const next = out ? `${out} ${s}` : s;
    if (next.length > max) break;
    out = next;
  }
  return out || shortTitle(clean, max);
}

function eligibilitySummary(opp) {
  const types = opp.applicantTypes || [];
  const text = stripHtml(opp.eligibilityText || '');
  if (/limited competition/i.test(text) || /\bonly\b[^.]{0,120}\beligible to apply/i.test(text)) {
    return `Limited competition: ${summarize(text, 220)}`;
  }
  if (types.some((t) => /public.*higher education/i.test(t))) return 'U-M (a public university) can apply.';
  if (/institutions of higher education|universities and colleges/i.test(text)) return 'U-M (a public university) can apply (institutions of higher education are eligible).';
  if (types.length) return 'U-M’s applicant type is not listed (check the eligibility text in the announcement).';
  return 'Eligibility not stated; check the announcement.';
}

function fieldsNote(codes, lookup) {
  const all = { ...lookup.NSF, ...lookup.NIH };
  const bases = [...new Set((codes || []).map((c) => c.split('/')[0]))].filter((b) => all[b]);
  if (!bases.length) return '';
  const shown = bases.slice(0, 5);
  const perDirectorate = shown.map((b) => `${b}: ${all[b].fields.join(', ')}`).join(' · ') + (bases.length > 5 ? ' · …' : '');
  const direct = bases.some((b) => all[b].socialScience);
  const history = bases.filter((b) => all[b].icpsrAwards);
  return [
    `Typical fields — ${perDirectorate}.`,
    direct ? 'Direct fit for ICPSR’s social-science field.' : 'Probably needs a partner PI from these fields.',
    history.length ? `ICPSR has held NIH awards from ${history.join(', ')}.` : '',
  ].filter(Boolean).join(' ');
}

module.exports = { summarize, eligibilitySummary, fieldsNote };
