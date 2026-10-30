const HTML_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—' };

function decodeEntities(s) {
  return String(s)
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&([a-z]+);/gi, (m, n) => HTML_ENTITIES[n.toLowerCase()] ?? m);
}

function formatUsd(v) {
  if (typeof v === 'number' || (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()))) {
    return '$' + Number(v).toLocaleString('en-US');
  }
  return v;
}

function formatDate(iso) {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
}

function shortTitle(title, max = 60) {
  if (title.length <= max) return title;
  const cut = title.slice(0, max);
  const atWord = cut.slice(0, Math.max(cut.lastIndexOf(' '), 1));
  return atWord.replace(/[\s:;,\-–]+$/, '') + '…';
}

function stripHtml(s) {
  return decodeEntities(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

module.exports = { decodeEntities, formatUsd, formatDate, shortTitle, stripHtml };
