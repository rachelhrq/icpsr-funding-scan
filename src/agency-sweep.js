function sweepCodes(facet, includePatterns) {
  const res = includePatterns.map((p) => new RegExp(p));
  const wanted = (code) => res.some((re) => re.test(code));
  const out = new Set();
  for (const parent of facet || []) {
    const subs = parent.subAgencyOptions || [];
    const codes = subs.length ? subs.map((s) => s.value) : [parent.value];
    codes.filter(wanted).forEach((c) => out.add(c));
  }
  return [...out];
}

module.exports = { sweepCodes };
