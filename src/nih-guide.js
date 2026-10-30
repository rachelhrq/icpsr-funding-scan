const { textify } = require('./program-page');
const { decodeEntities } = require('./format');

const MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
const NUMBER_LABEL = /^(Notice of Funding Opportunity \(NOFO\) Number|Funding Opportunity Number \(FON\))/;
const NOFO_RE = /\b(?:[A-Z]{2,4}-)?[A-Z]{2,4}-\d{2}-\d{3}\b/;

function longDateToIso(text) {
  const m = /([A-Z][a-z]+)\s+(\d{1,2})\s*,\s*(\d{4})/.exec(text || '');
  if (!m || !MONTHS[m[1].toLowerCase()]) return null;
  return `${m[3]}-${String(MONTHS[m[1].toLowerCase()]).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

function decodeCfEmails(html) {
  return html.replace(/(?:<a[^>]*>\s*)?<span[^>]*data-cfemail="([0-9a-f]+)"[^>]*>[\s\S]*?<\/span>(?:\s*<\/a>)?/gi, (_, hex) => {
    const key = parseInt(hex.slice(0, 2), 16);
    let out = '';
    for (let i = 2; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
    return out;
  });
}

const valueAfter = (lines, label, n = 1) => {
  const i = lines.findIndex((l) => l.startsWith(label));
  return i < 0 ? '' : lines.slice(i + 1, i + 1 + n).join(' ').trim();
};

function parseInstitutes(lines) {
  const a = lines.findIndex((l) => l.startsWith('Components of Participating Organizations'));
  const b = lines.findIndex((l, i) => i > a && l.startsWith('Funding Opportunity Title'));
  if (a < 0 || b < 0) return [];
  const text = lines.slice(a + 1, b).join(' ').replace(/>/g, ' ');
  return [...text.matchAll(/([A-Z][A-Za-z ,&'’\-/]+?)\s*\(\s*([A-Z][A-Za-z]{1,8})\s*\)/g)]
    .map((m) => ({ name: m[1].replace(/\s+/g, ' ').trim(), abbr: m[2] }))
    .filter((i) => i.abbr !== 'NOFO');
}

function parseDueRows(lines) {
  const hdr = lines.indexOf('Earliest Start Date');
  if (hdr < 0) return [];
  const rows = [];
  for (let i = hdr + 1; i + 5 < lines.length; i += 6) {
    const first = lines[i];
    const iso = /^[A-Z][a-z]+ \d{1,2}\s*,\s*\d{4}\s*\*?$/.test(first) ? longDateToIso(first) : null;
    if (!iso) break;
    rows.push({ due: iso, standard: first.includes('*'), review: lines[i + 3], council: lines[i + 4], start: lines[i + 5] });
  }
  return rows;
}

function parseContacts(lines) {
  const heading = lines.map((l, i) => (/^Section VII\. Agency Contacts/.test(l) ? i : -1)).filter((i) => i >= 0).pop();
  if (heading === undefined) return [];
  const idx = lines.findIndex((l, i) => i > heading && l.startsWith('Scientific/Research Contact'));
  if (idx < 0) return [];
  const end = lines.findIndex((l, i) => i > idx && l.startsWith('Peer Review Contact'));
  const out = [];
  let name = null;
  for (const l of lines.slice(idx + 1, end < 0 ? idx + 40 : end)) {
    const email = /([\w.+-]+@[\w.-]+\.[a-z]{2,})/i.exec(l);
    if (email) out.push({ name, email: email[1] });
    else if (!/^(Email:|Telephone:|Phone:|\(preferred)/i.test(l)) name = l;
  }
  return out;
}

function blockBetween(lines, startLabel, endLabel) {
  const i = lines.findIndex((l) => l.startsWith(startLabel));
  if (i < 0) return '';
  const j = lines.findIndex((l, k) => k > i && l.startsWith(endLabel));
  return lines.slice(i + 1, j < 0 ? i + 6 : j).join(' ').slice(0, 900);
}

function tiersFrom(page) {
  return [page.fundsText, page.budgetText && `Budget: ${page.budgetText}`, page.projectPeriodText && `Project period: ${page.projectPeriodText}`].filter(Boolean).join(' ');
}

function parseNihGuidePage(rawHtml) {
  const lines = textify(decodeCfEmails(String(rawHtml || '')));
  if (!lines.some((l) => NUMBER_LABEL.test(l))) {
    return { kind: 'unknown', dueRows: [], institutes: [], orgTypes: [], contacts: [], synopsis: '' };
  }
  const act = /^([A-Z]\d\d)\s+(.*)$/.exec(valueAfter(lines, 'Activity Code', 2));
  const loi = /(\d+)\s+days prior/.exec(valueAfter(lines, 'Letter of Intent Due Date(s)', 3));
  const orgStart = lines.findIndex((l) => l === 'Eligible Organizations');
  let orgTypes = [];
  if (orgStart >= 0) {
    const stop = lines.findIndex((l, i) => i > orgStart && /^(Foreign Institutions|Foreign Components|Required Registrations|Eligible Individuals)/.test(l));
    orgTypes = lines.slice(orgStart + 1, stop < 0 ? orgStart + 40 : stop);
  }
  const purpose = valueAfter(lines, 'Funding Opportunity Purpose');
  const sec = lines.map((l, i) => (l.startsWith('Section I. Notice of Funding Opportunity Description') ? i : -1)).filter((i) => i >= 0).pop();
  const secEnd = lines.findIndex((l, i) => sec !== undefined && i > sec && /^Section II\./.test(l));
  const synopsis = sec === undefined ? '' : lines.slice(sec + 1, Math.min(secEnd < 0 ? sec + 13 : secEnd, sec + 13)).join(' ').slice(0, 1800);

  return {
    kind: 'nih-guide',
    number: (NOFO_RE.exec(lines[lines.findIndex((l) => NUMBER_LABEL.test(l)) + 1]) || [''])[0],
    title: valueAfter(lines, 'Funding Opportunity Title'),
    expired: lines.some((l) => l === 'EXPIRED' || l.startsWith('This notice has expired')),
    activityCode: act ? act[1] : null,
    activityName: act ? act[2] : null,
    companion: (NOFO_RE.exec(valueAfter(lines, 'Companion Funding Opportunity', 3)) || [null])[0],
    institutes: parseInstitutes(lines),
    postedDate: longDateToIso(valueAfter(lines, 'Posted Date')),
    openDate: longDateToIso(valueAfter(lines, 'Open Date')),
    expirationDate: longDateToIso(valueAfter(lines, 'Expiration Date')),
    loiLeadDays: loi ? Number(loi[1]) : null,
    dueRows: parseDueRows(lines),
    fundsText: blockBetween(lines, 'Funds Available and Anticipated Number of Awards', 'Award Budget'),
    projectPeriodText: valueAfter(lines, 'Award Project Period'),
    budgetText: valueAfter(lines, 'Award Budget'),
    orgTypes,
    individualsText: valueAfter(lines, 'Eligible Individuals (Program Director/Principal Investigator)'),
    contacts: parseContacts(lines),
    synopsis: purpose || synopsis,
  };
}

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function nextDueDate(page, today, feasible = () => true) {
  if (page.expirationDate && today > page.expirationDate) return null;
  const row = (page.dueRows || []).find((r) => r.due >= today && feasible(r.due));
  if (!row) return null;
  return { due: row.due, loiDue: page.loiLeadDays ? addDays(row.due, -page.loiLeadDays) : null };
}

function fundingPeriodFrom(text) {
  const upTo = /up to .*?\byears?\b/i.exec(text || '');
  const max = /maximum project period is (.*?\byears?\b)/i.exec(text || '');
  return upTo ? upTo[0] : max ? `up to ${max[1]}` : '';
}

function inheritFromPredecessor(opp, predNumber, page) {
  const out = { ...opp, sourceNotes: [...(opp.sourceNotes || [])] };
  let used = false;
  const fill = (cond, apply) => { if (cond) { apply(); used = true; } };
  fill(!opp.programSummary && page.synopsis, () => { out.programSummary = page.synopsis; });
  fill(!opp.directorate && page.institutes.length, () => { out.directorate = page.institutes.map((i) => i.abbr).join(', '); });
  fill(!(opp.applicantTypes || []).length && page.orgTypes.length, () => { out.applicantTypes = page.orgTypes; });
  fill(!opp.fundingPeriod && fundingPeriodFrom(page.projectPeriodText), () => { out.fundingPeriod = fundingPeriodFrom(page.projectPeriodText); });
  fill((opp.awardCeiling === null || opp.awardCeiling === undefined) && page.budgetText, () => { out.awardCeiling = page.budgetText; });
  fill(!opp.tiersText && tiersFrom(page), () => { out.tiersText = tiersFrom(page); });
  fill(!opp.piText && page.individualsText, () => { out.piText = page.individualsText.slice(0, 240); });
  if (used) out.inheritedFrom = predNumber;
  return out;
}

function enrichWithNihPage(opp, page, url, today, feasible) {
  const out = { ...opp, sourceNotes: [...(opp.sourceNotes || [])], programUrl: url };
  if (page.synopsis) {
    out.description = `${opp.description || ''}\n${page.synopsis}`.trim();
    out.programSummary = page.synopsis;
  }
  out.contacts = page.contacts;
  const next = nextDueDate(page, today, feasible);
  if (next) { out.closeDate = next.due; out.loiDue = next.loiDue; }
  if (page.institutes.length) out.directorate = page.institutes.map((i) => i.abbr).join(', ');
  const period = fundingPeriodFrom(page.projectPeriodText);
  if (period) out.fundingPeriod = period;
  if ((opp.awardCeiling === null || opp.awardCeiling === undefined) && page.budgetText) out.awardCeiling = page.budgetText;
  if (page.individualsText) out.piText = page.individualsText.slice(0, 240);
  if (tiersFrom(page)) out.tiersText = tiersFrom(page);
  if (page.orgTypes && page.orgTypes.length && !(opp.applicantTypes || []).length) out.applicantTypes = page.orgTypes;
  if (page.contacts.length) out.officer = { name: page.contacts[0].name, email: page.contacts[0].email, phone: null };
  return out;
}

function seriesKey(title) {
  return decodeEntities(title)
    .toLowerCase()
    .replace(/^limited competition:\s*/, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function linkSeries(opps) {
  const groups = new Map();
  for (const o of opps) {
    const k = seriesKey(o.title);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  }
  const links = new Map();
  for (const group of groups.values()) {
    const sorted = [...group].sort((a, b) => (a.openDate || '').localeCompare(b.openDate || ''));
    for (const o of group) {
      const others = sorted.filter((x) => x.id !== o.id && x.number !== o.number);
      links.set(o.id, {
        predecessors: others.filter((x) => (x.openDate || '') < (o.openDate || '')),
        successors: others.filter((x) => (x.openDate || '') > (o.openDate || '')),
      });
    }
  }
  return links;
}

function nihGuideUrl(number) {
  const dir = /^(PAR|PA|PAS)-/.test(number) ? 'pa-files' : /^RFA-/.test(number) ? 'rfa-files' : /^NOT-/.test(number) ? 'notice-files' : null;
  return dir ? `https://grants.nih.gov/grants/guide/${dir}/${number}.html` : null;
}

function describeSeries(link) {
  const prev = link.predecessors[link.predecessors.length - 1];
  if (!prev) return '';
  const parts = [`Earlier version: ${prev.number}${prev.openDate ? ` (posted ${prev.openDate})` : ''}`];
  const page = prev.page;
  if (page) {
    if (page.projectPeriodText) parts.push((/up to .*?\byears?\b/i.exec(page.projectPeriodText) || [page.projectPeriodText])[0]);
    if (/not limited/i.test(page.budgetText || '')) parts.push('budget not capped');
    const std = page.dueRows.filter((r) => r.standard).map((r) => r.due);
    if (std.length) parts.push(`due dates were ${std.join(', ')}`);
  }
  return parts.join('; ');
}

module.exports = { inheritFromPredecessor, fundingPeriodFrom, nihGuideUrl, describeSeries, decodeCfEmails, parseNihGuidePage, nextDueDate, enrichWithNihPage, seriesKey, linkSeries };
