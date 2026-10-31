const { decodeEntities } = require('./format');

const norm = (s) => decodeEntities(String(s || '')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const stripParens = (s) => String(s || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
const hasPhrase = (title, phrase) => ` ${norm(title)} `.includes(` ${norm(phrase)} `);

function isoFromUs(d) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d || '');
  return m ? `${m[3]}-${m[1]}-${m[2]}` : null;
}

function fmtDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '';
}

function searchPhrases(entry) {
  return entry.search && entry.search.length ? entry.search : [stripParens(entry.name)];
}

function toItem(h) {
  return {
    id: h.id, number: h.number || '', title: decodeEntities(h.title || ''), status: h.oppStatus || '',
    openIso: isoFromUs(h.openDate), closeIso: isoFromUs(h.closeDate), url: `https://www.grants.gov/search-results-detail/${h.id}`,
  };
}

const newestFirst = (a, b) => String(b.openIso || '').localeCompare(String(a.openIso || ''));

// Sorts Grants.gov hits for one named proposal into: the current (posted, not yet due, or forecasted) version,
// the last past cycle, and related programs that share the name but not the required mechanism word (e.g. R24 vs U24).
function summarizeNamed(entry, hits, today) {
  const phrases = [...searchPhrases(entry), ...(entry.aliases || [])];
  const must = entry.mustInclude || [];
  const matched = []; const related = [];
  for (const h of hits) {
    if (!phrases.some((p) => hasPhrase(h.title, p))) continue;
    (must.every((w) => hasPhrase(h.title, w)) ? matched : related).push(toItem(h));
  }
  const isCurrent = (i) => i.status === 'forecasted' || (i.status === 'posted' && (!i.closeIso || i.closeIso >= today));
  const current = matched.filter(isCurrent).sort((a, b) => (a.status === 'posted' ? 0 : 1) - (b.status === 'posted' ? 0 : 1) || newestFirst(a, b));
  const past = matched.filter((i) => !isCurrent(i)).sort(newestFirst);
  const state = current[0] ? (current[0].status === 'posted' ? 'Open now' : 'Forecasted') : 'Not posted yet';
  return {
    name: entry.name, funder: entry.funder || '', notes: entry.notes || '', state,
    current: current[0] || null, last: past[0] || null,
    related: related.filter(isCurrent).sort(newestFirst).slice(0, 3),
  };
}

module.exports = { searchPhrases, summarizeNamed, fmtDate };
