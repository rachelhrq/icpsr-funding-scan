function searchTerms(keywords) {
  const seen = new Set();
  const out = [];
  const add = (t) => {
    const key = t.toLowerCase();
    if (t.length >= 4 && !seen.has(key)) { seen.add(key); out.push(t); }
  };
  for (const entries of Object.values(keywords)) {
    for (const e of entries) {
      if (typeof e === 'string') add(e);
      else if (e.anyOf) e.anyOf.filter((x) => typeof x === 'string').forEach(add);
    }
  }
  return out;
}

module.exports = { searchTerms };
