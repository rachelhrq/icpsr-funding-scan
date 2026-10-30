const { orspDeadlines, formatOrsp } = require('./deadlines');
const { formatUsd } = require('./format');

const NOT_STATED = 'Not stated, see NOFO';
const NO_DEADLINE = 'No deadline posted';

function isBlank(v) {
  return v === null || v === undefined || v === '' || v === NOT_STATED || v === NO_DEADLINE;
}

function isoDate(v) {
  if (isBlank(v)) return null;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v));
  return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : String(v);
}

function fingerprint(o) {
  const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return `${norm(o.title)}|${norm(o.agency)}|${isoDate(o.closeDate) || ''}`;
}

function deadlineFields(closeDate, ctx) {
  const d = orspDeadlines(closeDate, ctx.rules, ctx.holidays, ctx.today);
  return { orspDeadlines: formatOrsp(d), warnings: d.warnings.join('; ') };
}

function mergeCandidates(existingRows, incoming, ctx) {
  const byId = new Map(existingRows.map((r) => [r.id, r]));
  const seenPrints = new Set(existingRows.map(fingerprint));
  const toAppend = [];
  const toUpdate = [];

  for (const opp of incoming) {
    const existing = byId.get(opp.id);
    if (existing) {
      const fields = {};
      if (isoDate(existing.closeDate) !== opp.closeDate) {
        fields.closeDate = opp.closeDate === null ? NO_DEADLINE : opp.closeDate;
        if (existing.status === 'Approved') fields.deadlineChanged = true;
        if (ctx) Object.assign(fields, deadlineFields(opp.closeDate, ctx));
      }
      for (const k of ['awardCeiling', 'awardCount']) {
        if (isBlank(existing[k]) && opp[k] !== null && opp[k] !== undefined) fields[k] = k === 'awardCeiling' ? formatUsd(opp[k]) : opp[k];
      }
      if (Object.keys(fields).length) toUpdate.push({ id: opp.id, fields });
      continue;
    }
    const print = fingerprint(opp);
    if (seenPrints.has(print)) continue;
    seenPrints.add(print);
    toAppend.push(opp);
  }
  return { toAppend, toUpdate };
}

function refreshDeadlineFields(rows, ctx) {
  const updates = [];
  for (const row of rows) {
    if (row.status === 'Rejected') continue;
    const fresh = deadlineFields(isoDate(row.closeDate), ctx);
    if (fresh.orspDeadlines !== (row.orspDeadlines || '') || fresh.warnings !== (row.warnings || '')) {
      updates.push({ id: row.id, fields: fresh });
    }
  }
  return updates;
}

module.exports = { mergeCandidates, refreshDeadlineFields };
