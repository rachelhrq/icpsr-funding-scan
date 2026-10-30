const NOT_STATED = 'Not stated, see NOFO';

function money(v) {
  const n = Number(v);
  return v !== null && v !== undefined && v !== '' && Number.isFinite(n) ? n : null;
}

function normalizeSam(record) {
  const notes = [];
  const awardCeiling = money(record.award && record.award.amount);
  if (awardCeiling === null) notes.push(`Award ceiling: ${NOT_STATED}`);
  const awardCount = null;
  notes.push(`Award count: ${NOT_STATED}`);

  const contacts = record.pointOfContact || [];
  const poc = contacts.find((c) => c.type === 'primary') || contacts[0] || null;
  const officer = {
    name: (poc && poc.fullName) || null,
    email: (poc && poc.email) || null,
    phone: (poc && poc.phone) || null,
  };
  if (!officer.name && !officer.email && !officer.phone) notes.push(`Program officer: ${NOT_STATED}`);

  return {
    id: `sam.gov:${record.noticeId}`,
    source: 'sam.gov',
    title: record.title,
    agency: record.fullParentPathName || '',
    url: record.uiLink,
    openDate: record.postedDate || null,
    closeDate: record.responseDeadLine ? record.responseDeadLine.slice(0, 10) : null,
    awardCeiling,
    awardCount,
    applicantTypes: [],
    tiers: [],
    description: '',
    officer,
    sourceNotes: notes,
  };
}

module.exports = { normalizeSam };
