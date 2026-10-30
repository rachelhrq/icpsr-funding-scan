const { textify } = require('./program-page');
const { scoreOpportunity } = require('./scoring');
const { detectChange } = require('./page-diff');
const { decodeEntities } = require('./format');

const HIGHLIGHT_RE = /(deadline|due (?:date|by|on)|\bcloses?\b|\bopens?\b|open call|rolling|letter of (?:intent|interest)|request for proposals|\bRFPs?\b|apply by|applications? (?:are|is) (?:now )?(?:open|due))/i;

const DATE_RE = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,2}\b|\b20\d\d\b/;

function classifyFetch(status, text) {
  if (status === null || status === undefined) return 'Unreachable';
  const head = String(text || '').slice(0, 3000);
  if (status === 403 || status === 429 || /Just a moment|Attention Required|Access denied/i.test(head)) return 'Blocked to automated checks';
  if (status >= 400) return 'Moved or missing';
  const visible = String(text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (visible.length < 400 || /requires JavaScript|enable JavaScript/i.test(visible)) return 'Needs a browser (script-driven page)';
  return 'Readable';
}

function analyzeWatchPage(html, prevHash, config) {
  const raw = String(html || '');
  const lines = textify(raw);
  const body = lines.join('\n');
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(raw);
  const title = titleMatch ? decodeEntities(titleMatch[1]).replace(/\s+/g, ' ').trim() : '';
  const scored = scoreOpportunity({ title, description: body.slice(0, 60000), agency: '' }, config);
  const candidates = [...new Set(lines.filter((l) => l.length >= 20 && l.length <= 220 && HIGHLIGHT_RE.test(l)))];
  const dated = candidates.filter((l) => DATE_RE.test(l));
  const highlights = [...dated, ...candidates.filter((l) => !DATE_RE.test(l))].slice(0, 6);
  const diff = detectChange(prevHash, body);
  return { title, matches: scored.matchedTerms, score: scored.score, highlights, changed: diff.changed, hash: diff.hash };
}

module.exports = { classifyFetch, analyzeWatchPage };
