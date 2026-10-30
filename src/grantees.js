const MAX = 5;

function parseNsfAwards(json) {
  const awards = (json && json.response && json.response.award) || [];
  const seen = new Set();
  const distinct = awards.filter((a) => !seen.has((a.title || '').toLowerCase()) && seen.add((a.title || '').toLowerCase()));
  return distinct.slice(0, MAX).map((a) => ({
    awardee: a.awardeeName,
    pi: `${a.piFirstName || ''} ${a.piLastName || ''}`.trim(),
    title: a.title,
    year: Number((a.date || '').slice(-4)) || null,
    url: `https://www.nsf.gov/awardsearch/showAward?AWD_ID=${a.id}`,
  }));
}

function parseNihReporter(json) {
  const results = (json && json.results) || [];
  return results.slice(0, MAX).map((p) => {
    const pis = p.principal_investigators || [];
    const contact = pis.find((x) => x.is_contact_pi) || pis[0];
    return {
      awardee: p.organization && p.organization.org_name,
      pi: contact ? contact.full_name : '',
      title: p.project_title,
      year: p.fiscal_year,
      url: p.project_detail_url,
    };
  });
}

function nsfAwardQuery(title) {
  const acronym = /\(([^()]+)\)\s*$/.exec(title);
  return `"${acronym ? acronym[1].trim() : title.trim()}"`;
}

module.exports = { parseNsfAwards, parseNihReporter, nsfAwardQuery };
