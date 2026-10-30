const { decodeEntities } = require('./format');

function textify(html) {
  return decodeEntities(html
    .replace(/<(script|style|nav|footer|header)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]+>/g, '\n'))
    .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function after(lines, label, count = 1) {
  const i = lines.findIndex((l) => l.startsWith(label));
  if (i < 0) return '';
  const rest = lines[i].slice(label.length).trim();
  return [rest, ...lines.slice(i + 1, i + 1 + count)].filter(Boolean).join(' ').trim();
}

function programContacts(lines) {
  const start = lines.indexOf('Program contacts');
  if (start < 0) return [];
  const end = lines.findIndex((l, i) => i > start && /^Program events|^Additional program resources|^Awards made/.test(l));
  const seg = lines.slice(start + 1, end < 0 ? start + 20 : end).filter((l) => l !== 'Name' && l !== 'Email');
  const out = [];
  for (let i = 0; i + 1 < seg.length; i += 2) {
    if (/@/.test(seg[i + 1])) out.push({ name: seg[i], title: null, phone: null, email: seg[i + 1] });
  }
  return out;
}

function isContactsHeading(l) {
  return /^(?:[IVX]+\.\s*)?Agency Contacts$/.test(l);
}

function solicitationContacts(lines) {
  const i = lines.findIndex(isContactsHeading);
  if (i < 0) return [];
  const seg = lines.slice(i + 1, i + 60).join(' ');
  const re = /([A-Z][A-Za-z.'’ -]+?),\s+([^,]{3,80}?),\s*telephone:\s*([\d()\-. ]+?),?\s*email:\s*([\w.+-]+@[\w.-]+)/g;
  const out = []; const seen = new Set();
  for (const m of seg.matchAll(re)) {
    const name = m[1].trim();
    if (seen.has(name)) continue;
    seen.add(name);
    out.push({ name, title: m[2].trim(), phone: m[3].trim(), email: m[4].trim() });
  }
  return out;
}

function orgDirectorates(lines) {
  const i = lines.findIndex((l) => /^Organization\(s\)$/.test(l));
  if (i < 0) return [];
  return lines.slice(i + 1, i + 5).map((l) => /\(([A-Z]{2,6})\)\s*$/.exec(l)).filter(Boolean).map((m) => m[1]);
}

function awardTerms(lines) {
  const i = lines.findIndex((l) => l.startsWith('Anticipated Funding Amount:'));
  if (i < 0) return { fundingPeriod: '', tiersText: '' };
  const end = lines.findIndex((l, k) => k > i && /^(?:[IVX]+\.\s*)?(Eligibility Information|Proposal Preparation)/.test(l));
  const block = lines.slice(i + 2, end < 0 ? i + 8 : end).join(' ');
  const yr = /up to (?:a |an )?([a-z0-9]+)[- ]year/i.exec(block);
  return { fundingPeriod: yr ? `up to ${yr[1].toLowerCase()} years` : '', tiersText: block.slice(0, 1500) };
}

function blockAfter(lines, startRe, endRe) {
  const i = lines.findIndex((l) => startRe.test(l));
  if (i < 0) return '';
  const j = lines.findIndex((l, k) => k > i && endRe.test(l));
  return lines.slice(i + 1, j < 0 ? i + 8 : j).join(' ').slice(0, 900);
}

function valueAt(lines, re) {
  const i = lines.findIndex((l) => re.test(l));
  return i < 0 ? '' : (lines[i + 1] || '');
}

function parseNsfPage(html) {
  const lines = textify(String(html || ''));
  const joined = lines.join('\n');
  const kind = lines.includes('Program contacts') ? 'program' : lines.some(isContactsHeading) ? 'solicitation' : 'unknown';

  let synopsis = '';
  const si = lines.findIndex((l) => l === 'Synopsis' || l.startsWith('Synopsis of Program'));
  if (si >= 0) synopsis = lines.slice(si + 1, si + 12).join(' ').slice(0, 1800);

  const awardsRaw = after(lines, 'Estimated Number of Awards:', 2);
  const awardsMatch = /^(\d+)\s*(to\s*\d+)?/.exec(awardsRaw);
  const awardsText = awardsMatch ? awardsMatch[0].replace(/\s+/g, ' ').trim() : '';

  return {
    kind,
    synopsis,
    contacts: kind === 'program' ? programContacts(lines) : kind === 'solicitation' ? solicitationContacts(lines) : [],
    awaitingPublication: /waiting for a new publication/i.test(joined),
    noUpcomingDueDates: /No upcoming due dates/i.test(joined),
    deadlineText: after(lines, 'Full Proposal Deadline', 3),
    fundingText: after(lines, 'Anticipated Funding Amount:', 1),
    awardsText,
    ...awardTerms(lines),
    eligibilityText: blockAfter(lines, /^Who May Submit Proposals/, /^Who May Serve as PI/),
    piText: valueAt(lines, /^Who May Serve as PI/),
    directorates: [...new Set([
      ...orgDirectorates(lines),
      ...(kind === 'solicitation' ? solicitationContacts(lines) : []).map((c) => /^([A-Z]{2,6}\/[A-Z]{2,6})/.exec(c.title || '')).filter(Boolean).map((m) => m[1]),
    ])],
  };
}

function enrichWithPage(opp, page, url) {
  const out = { ...opp, sourceNotes: [...(opp.sourceNotes || [])], programUrl: url };
  if (page.synopsis) {
    out.description = `${opp.description || ''}\n${page.synopsis}`.trim();
    out.programSummary = page.synopsis;
  }
  out.contacts = page.contacts;
  if (page.eligibilityText) out.eligibilityText = page.eligibilityText;
  if (page.piText) out.piText = page.piText;
  if (page.directorates && page.directorates.length) out.directorate = page.directorates.join(', ');
  if (page.fundingPeriod) out.fundingPeriod = page.fundingPeriod;
  if (page.tiersText) out.tiersText = page.tiersText;
  if (page.contacts.length) {
    const c = page.contacts[0];
    out.officer = { name: c.name, email: c.email, phone: c.phone };
  }
  if ((opp.awardCount === null || opp.awardCount === undefined) && page.awardsText) out.awardCount = page.awardsText;
  if (page.fundingText) {
    out.sourceNotes.push(`Program page funding: ${page.fundingText}`);
    if (opp.awardCeiling === null || opp.awardCeiling === undefined) out.awardCeiling = `Total program funding: ${page.fundingText}`;
  }
  return out;
}

function classifyState(opp, page, today) {
  const reasons = [];
  const twoYears = `${Number(today.slice(0, 4)) + 2}${today.slice(4)}`;
  if (opp.closeDate && opp.closeDate < today) return { state: 'Closed', reasons: ['Deadline has passed'], effectiveCloseDate: opp.closeDate };

  const placeholder = Boolean(opp.closeDate && opp.closeDate > twoYears);
  if (placeholder) reasons.push('Placeholder deadline (more than 2 years out)');
  if (opp.status === 'forecasted') reasons.push('Forecasted: not yet posted');
  if (!opp.closeDate) reasons.push('No deadline posted');
  if (page && page.awaitingPublication) reasons.push('Program page: waiting for a new publication');

  const awaiting = placeholder || opp.status === 'forecasted' || !opp.closeDate;
  if (awaiting) {
    if (page && page.noUpcomingDueDates) reasons.push('Program page: no upcoming due dates');
    return { state: 'Awaiting posting', reasons, effectiveCloseDate: null };
  }
  if (page && (page.noUpcomingDueDates || page.awaitingPublication)) {
    reasons.push('Program page says no upcoming due dates; verify the deadline');
  }
  return { state: 'Active', reasons, effectiveCloseDate: opp.closeDate };
}

module.exports = { parseNsfPage, enrichWithPage, classifyState, textify };
