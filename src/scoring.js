function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mostlyUpper(s) {
  const letters = s.replace(/[^A-Za-z]/g, '');
  return letters.length > 0 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7;
}

function hasPhrase(text, phrase, caseSensitive = false) {
  const body = /y$/i.test(phrase)
    ? escapeRegExp(phrase.slice(0, -1)) + '(?:y|ies)'
    : escapeRegExp(phrase) + '(?:s|es)?';
  const re = new RegExp('(?<![\\w])' + body + '(?![\\w])', caseSensitive ? 'g' : 'i');
  if (!caseSensitive) return re.test(text);
  for (const m of text.matchAll(re)) {
    if (!mostlyUpper(text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30))) return true;
  }
  return false;
}

function asTerm(t) {
  return typeof t === 'string' ? { term: t, caseSensitive: false, titleOnly: false } : { term: t.term, caseSensitive: t.caseSensitive === true, titleOnly: t.titleOnly === true };
}

function normalizeFunder(name) {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/^u\.s\.\s+/, '')
    .replace(/&/g, ' and ')
    .replace(/\bdept\b/g, 'department')
    .replace(/([a-z ]+?),\s*department of/g, 'department of $1')
    .replace(/[.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreOpportunity(opp, config) {
  const text = `${opp.title || ''} ${opp.description || ''}`;
  const matchedTerms = [];
  let score = 0;

  for (const category of Object.keys(config.keywords)) {
    for (const entry of config.keywords[category]) {
      if (entry.anyOf) {
        const hit = entry.anyOf.map(asTerm).find((t) => hasPhrase(t.titleOnly ? opp.title || '' : text, t.term, t.caseSensitive));
        if (hit) {
          matchedTerms.push(hit.term);
          score += config.weights[category];
        }
        continue;
      }
      const parts = typeof entry === 'string' ? [entry] : entry.allOf || [entry.term];
      const cs = typeof entry === 'object' && entry.caseSensitive === true;
      if (parts.every((p) => hasPhrase(text, p, cs))) {
        matchedTerms.push(parts.join(' AND '));
        score += config.weights[category];
      }
    }
  }

  const agency = normalizeFunder(opp.agency || '');
  const haystack = text.toLowerCase();
  const funderMatch = config.funders.some((f) => {
    const n = normalizeFunder(f);
    return (agency && agency.includes(n)) || haystack.includes(n);
  });
  if (funderMatch) score += config.weights.funder;

  return { score, matchedTerms, funderMatch };
}

module.exports = { scoreOpportunity, hasPhrase };
