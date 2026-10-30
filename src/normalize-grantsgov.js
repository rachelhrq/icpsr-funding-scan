const { decodeEntities, stripHtml } = require('./format');

const NOT_STATED = 'Not stated, see NOFO';

function isoFromUs(d) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d || '');
  return m ? `${m[3]}-${m[1]}-${m[2]}` : null;
}

function money(v) {
  const n = Number(v);
  return v !== null && v !== undefined && v !== '' && Number.isFinite(n) ? n : null;
}

function announcementUrl(detail) {
  const files = ((detail && detail.synopsisAttachmentFolders) || []).flatMap((f) => f.synopsisAttachments || []);
  const html = files.find((a) => /full[- ]announcement\.html?$/i.test(a.fileName || ''));
  return html ? `https://www.grants.gov/grantsws/rest/opportunity/att/download/${html.id}` : null;
}

function normalizeGrantsGov(search, detail) {
  const syn = (detail && detail.synopsis) || {};
  const notes = [];

  const awardCeiling = money(syn.awardCeiling);
  if (awardCeiling === null) notes.push(`Award ceiling: ${NOT_STATED}`);
  const awardCount = money(syn.numberOfAwards);
  if (awardCount === null) notes.push(`Award count: ${NOT_STATED}`);

  const officer = {
    name: syn.agencyContactName || null,
    email: syn.agencyContactEmail || null,
    phone: syn.agencyContactPhone || null,
  };
  if (!officer.name && !officer.email && !officer.phone) notes.push(`Program officer: ${NOT_STATED}`);

  const floor = money(syn.awardFloor);
  const tiers = floor !== null && awardCeiling !== null
    ? [`$${floor.toLocaleString('en-US')} to $${awardCeiling.toLocaleString('en-US')} per award`]
    : [];

  return {
    id: `grants.gov:${search.id}`,
    number: search.number || null,
    source: 'grants.gov',
    title: decodeEntities(search.title),
    agency: search.agency,
    url: `https://www.grants.gov/search-results-detail/${search.id}`,
    openDate: isoFromUs(search.openDate),
    closeDate: isoFromUs(search.closeDate),
    awardCeiling,
    awardCount,
    tiers,
    description: syn.synopsisDesc || '',
    officer,
    eligibilityText: stripHtml(syn.applicantEligibilityDesc),
    applicantTypes: (syn.applicantTypes || []).map((a) => a.description),
    status: search.oppStatus || null,
    programLink: syn.fundingDescLinkUrl || null,
    announcementUrl: announcementUrl(detail),
    sourceNotes: notes,
  };
}

module.exports = { normalizeGrantsGov };
