const CONFIG = {
  "keywords": {
    "top": [
      "data curation",
      "digital curation",
      "data preservation",
      "digital preservation",
      "long-term preservation"
    ],
    "core": [
      {
        "anyOf": [
          {
            "term": "FAIR",
            "caseSensitive": true
          },
          "FAIR data",
          "FAIR principles",
          "findable, accessible, interoperable",
          "findable accessible interoperable"
        ]
      },
      "metadata"
    ],
    "archives": [
      {
        "anyOf": [
          "archives",
          "archivists",
          {
            "term": "archive",
            "titleOnly": true
          },
          {
            "term": "archival",
            "titleOnly": true
          }
        ]
      },
      {
        "anyOf": [
          "collections stewardship",
          "collections care",
          "at-risk collections",
          "preservation and access",
          "access to collections",
          "special collections",
          "digital collections"
        ]
      },
      {
        "anyOf": [
          "digitization",
          "digitizing",
          "digitisation",
          "digitising"
        ]
      },
      "historical records",
      "historic records",
      "oral history",
      "born-digital",
      "cultural heritage",
      "records preservation",
      "digital stewardship"
    ],
    "infrastructure": [
      "data archiving",
      "data repository",
      "restricted data access",
      "data governance",
      "data management plan",
      "data sharing",
      "secure data enclave",
      "data privacy",
      "data infrastructure",
      "cyberinfrastructure",
      "data linkage",
      "data harmonizing",
      "data harmonization",
      "repository services",
      {
        "allOf": [
          "data infrastructure",
          "social science"
        ]
      },
      {
        "allOf": [
          "AI",
          "data curation"
        ]
      },
      {
        "allOf": [
          "cyberinfrastructure",
          "social science"
        ]
      }
    ],
    "domain": [
      "social science research",
      "social and behavioral science",
      "longitudinal study",
      "panel data",
      "population research",
      "health research",
      "aging data",
      "gerontology",
      "maternal and child health",
      "public health datasets",
      "criminal justice data",
      "education research",
      "early childhood development",
      "evidence-based policy"
    ],
    "emerging": [
      "AI-enabled curation",
      "social media research data",
      "evolving data",
      "machine-readable metadata",
      "computational social science"
    ]
  },
  "weights": {
    "infrastructure": 3,
    "domain": 2,
    "emerging": 2,
    "funder": 3,
    "top": 8,
    "core": 5,
    "archives": 4
  },
  "funders": [
    "Michigan Department of Transportation",
    "Advanced Technology International",
    "Arnold Ventures",
    "Arthur Vining Davis Foundations",
    "Flu Lab",
    "Overdeck Family Foundation",
    "Patient-Centered Outcomes Research Institute (PCORI)",
    "Schmidt Sciences",
    "Spencer Foundation",
    "Transportation Research Board",
    "Administration for Community Living",
    "Fogarty International Center (FIC)",
    "Institute of Museum & Library Services",
    "National Academy of Sciences",
    "National Endowment for the Humanities",
    "National Human Genome Research Institute (NHGRI)",
    "National Institute of Allergy and Infectious Diseases (NIAID)",
    "National Institute of Arthritis and Musculoskeletal and Skin Diseases (NIAMS)",
    "National Institute of Child Health and Human Development (NICHD)",
    "National Institute of General Medical Sciences (NIGMS)",
    "National Institute on Aging (NIA)",
    "National Institute on Drug Abuse (NIDA)",
    "National Science Foundation (NSF)",
    "U.S. Administration for Children and Families",
    "U.S. Bureau of Labor Statistics",
    "U.S. Centers for Disease Control and Prevention (CDC)",
    "U.S. Department of Defense",
    "U.S. Department of Education",
    "U.S. Department of Justice",
    "U.S. Department of Transportation",
    "Deutsche Forschungsgemeinschaft (DFG)",
    "Centers for Medicare and Medicaid Services",
    "Toyota Research Institute (TRI)",
    "National Institutes of Health"
  ],
  "orspRules": {
    "fullReview": {
      "label": "ORSP Full Review: send final proposal + PAF by",
      "businessDaysBefore": 4
    },
    "limitedReview": {
      "label": "ORSP Limited Review cutoff (9AM ET)",
      "businessDaysBefore": 1
    },
    "submissionCloseTime": "5PM ET on the Submission Deadline date",
    "hideAfter": "sponsorDeadline",
    "_hideAfter_note": "'sponsorDeadline' lists a call until its actual proposal deadline passes (ORSP dates are shown and a warning appears if the ORSP cutoff has passed). 'fullReview' hides a call once the ORSP Full Review cutoff has passed."
  },
  "audience": {
    "_note": "Programs that fund an individual researcher or faculty member are excluded: ICPSR seeks organizational funding to modernize and grow. Tune these lists as staff reject items. Programs aimed at identity groups or place-based populations (for example African American, tribal and Native, Hispanic-serving, women-focused, rural) are also excluded; ICPSR seeks broad data-infrastructure funding.",
    "individualTypePattern": "^individuals?$",
    "titlePatterns": [
      "\\bfellow(?:ship|ships|s)?\\b",
      "\\bearly[- ]career\\b",
      "\\bcareer development\\b",
      "\\byoung investigator",
      "\\bnew investigator",
      "\\bpostdoc(?:toral)?\\b",
      "\\bdissertation\\b",
      "\\bscholars?\\b",
      "\\bmentored\\b",
      "\\bCAREER:",
      "\\bindividual (?:award|grant|investigator)"
    ],
    "identityTitlePatterns": [
      "\\bafrican[- ]american\\b",
      "\\bblack\\b",
      "\\bhispanic\\b",
      "\\blatino\\b",
      "\\blatina\\b",
      "\\blatinx\\b",
      "\\bnative american\\b",
      "\\bamerican indian\\b",
      "\\balaska native\\b",
      "\\bnative hawaiian\\b",
      "\\bpacific islander\\b",
      "\\bindigenous\\b",
      "\\btribal\\b",
      "\\btribes?\\b",
      "\\basian american\\b",
      "\\bhbcus?\\b",
      "\\bminority[- ]serving\\b",
      "\\bwomen\\b",
      "\\bgirls\\b",
      "\\blgbtq",
      "\\bveterans?\\b",
      "\\brural\\b",
      "\\bappalachia(?:n)?\\b",
      "\\bcolonias\\b"
    ],
    "identityDescriptionPatterns": [
      "\\b(?:only|exclusively|solely)\\b[^.]{0,100}\\b(?:federally recognized tribes|tribal|tribes|native american|alaska native|native hawaiian|african american|hispanic|rural)\\b",
      "\\b(?:open|limited|restricted) (?:only )?to\\b[^.]{0,100}\\b(?:federally recognized tribes|tribal governments|tribal organizations|rural communities)\\b"
    ]
  }
};
const NOT_STATED = 'Not stated, see NOFO';
// ---- format.js ----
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


// ---- scoring.js ----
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


// ---- normalize-grantsgov.js ----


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


// ---- normalize-sam.js ----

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


// ---- deadlines.js ----

function parse(iso) {
  return new Date(iso + 'T00:00:00Z');
}

function format(d) {
  return d.toISOString().slice(0, 10);
}

function isBusinessDay(d, holidays) {
  const day = d.getUTCDay();
  return day !== 0 && day !== 6 && !holidays.includes(format(d));
}

function businessDaysBefore(iso, n, holidays) {
  const d = parse(iso);
  let counted = 0;
  while (counted < n) {
    d.setUTCDate(d.getUTCDate() - 1);
    if (isBusinessDay(d, holidays)) counted++;
  }
  return format(d);
}

function orspDeadlines(sponsorDeadline, rules, holidays, today = format(new Date())) {
  if (!sponsorDeadline) {
    return { sponsor: null, internal: [], warnings: ['No deadline posted'] };
  }
  const warnings = [];
  const d = parse(sponsorDeadline);
  if (d.getUTCDay() === 0 || d.getUTCDay() === 6) warnings.push('Sponsor deadline falls on a weekend');

  const internal = [rules.fullReview, rules.limitedReview].map((r) => ({
    label: r.label,
    date: businessDaysBefore(sponsorDeadline, r.businessDaysBefore, holidays),
  }));
  if (internal.some((i) => i.date < today)) warnings.push('ORSP deadline passed / contact ORSP');

  return { sponsor: sponsorDeadline, internal, warnings };
}

function isPastOrspDeadline(deadlines, today) {
  const first = deadlines.internal[0];
  return Boolean(first) && first.date < today;
}

function shouldHide(deadlines, rules, today) {
  return rules.hideAfter === 'fullReview' && isPastOrspDeadline(deadlines, today);
}

function formatOrsp(deadlines) {
  if (!deadlines.sponsor) return '';
  const lines = [...deadlines.internal]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((i) => `${i.label}: ${formatDate(i.date)}`);
  lines.push(`Sponsor deadline (5PM ET): ${formatDate(deadlines.sponsor)}`);
  return lines.join('\n');
}


// ---- merge.js ----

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


// ---- grantees.js ----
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


// ---- brief.js ----


function keywordList(k) {
  return Array.isArray(k) ? k : String(k || '').split(',').map((x) => x.trim()).filter(Boolean);
}

function matchIcpsrProjects(opp, projects) {
  const text = `${opp.title || ''} ${opp.description || ''}`;
  return projects
    .filter((p) => keywordList(p.keywords).some((k) => hasPhrase(text, k)))
    .map((p) => ({ project: p.project, contact: p.contact }));
}

function officerText(o) {
  const parts = [o.name, o.email, o.phone].filter(Boolean);
  return parts.length ? parts.join(', ') : NOT_STATED;
}

function buildBrief(opp, score, deadlines, grantees, icpsrMatches, state = { state: 'Unknown', reasons: [] }) {
  const whyFit = icpsrMatches.length
    ? `Matches ICPSR work: ${icpsrMatches.map((m) => `${m.project} (talk to ${m.contact})`).join('; ')}`
    : 'No matching ICPSR project found';
  const sources = [opp.url, opp.programUrl, ...grantees.map((g) => g.url)].filter(Boolean);

  return {
    id: opp.id,
    source: opp.source,
    title: opp.title,
    agency: opp.agency,
    url: opp.url,
    programUrl: opp.programUrl || '',
    directorate: opp.directorate || '',
    fundingPeriod: opp.fundingPeriod || '',
    seriesNote: opp.seriesNote || '',
    state: state.state,
    stateReasons: state.reasons.join('; '),
    closeDate: opp.closeDate || 'No deadline posted',
    orspDeadlines: formatOrsp(deadlines),
    awardCeiling: opp.awardCeiling === null ? NOT_STATED : formatUsd(opp.awardCeiling),
    awardCount: opp.awardCount === null ? NOT_STATED : opp.awardCount,
    tiers: opp.tiers.join('; '),
    officer: officerText(opp.officer),
    previousGrantees: !grantees.length ? 'No awards found by program-name search; check the program page' : grantees.map((g) => `${g.awardee}, ${g.year}: ${shortTitle(g.title)} (${g.url})`).join('\n'),
    whyFit,
    score: score.score,
    matchedTerms: score.matchedTerms.join('; '),
    sources: sources.join(' '),
    warnings: deadlines.warnings.join('; '),
    status: 'New',
    staffNotes: '',
    rejectReason: '',
    deadlineChanged: false,
  };
}


// ---- page-diff.js ----
function hashText(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(16).padStart(8, '0') + s.length.toString(16);
}

function detectChange(previousHash, pageText) {
  const hash = hashText(pageText.replace(/\s+/g, ' ').trim());
  return { changed: previousHash !== null && previousHash !== hash, hash };
}


// ---- source-check.js ----
function checkGrantsGovResponse(json, kind) {
  if (!json) return { ok: false, error: 'Grants.gov: no response' };
  if (json.errorcode !== undefined && json.errorcode !== 0) {
    return { ok: false, error: `Grants.gov error ${json.errorcode}: ${json.msg || 'unknown'}` };
  }
  const data = json.data;
  if (kind === 'search' && !(data && Array.isArray(data.oppHits))) {
    return { ok: false, error: 'Grants.gov search: response missing data.oppHits' };
  }
  if (kind === 'detail' && !(data && (data.synopsis || data.forecast))) {
    return { ok: false, error: 'Grants.gov detail: response missing synopsis/forecast' };
  }
  return { ok: true, error: null };
}

function checkSamResponse(json) {
  if (!json) return { ok: false, error: 'SAM.gov: no response' };
  if (json.error) return { ok: false, error: `SAM.gov error: ${json.error.message || JSON.stringify(json.error)}` };
  if (!Array.isArray(json.opportunitiesData)) return { ok: false, error: 'SAM.gov: response missing opportunitiesData' };
  return { ok: true, error: null };
}


// ---- program-page.js ----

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


// ---- nih-guide.js ----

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


// ---- audience.js ----
function classifyAudience(opp, cfg) {
  const reasons = [];
  const types = opp.applicantTypes || [];
  const typeRe = new RegExp(cfg.individualTypePattern, 'i');
  if (types.length && types.every((t) => typeRe.test(t.trim()))) reasons.push('Applicant type is individuals only');
  const hit = cfg.titlePatterns.find((p) => new RegExp(p, 'i').test(opp.title || ''));
  if (hit) reasons.push(`Title suggests an individual award (${hit})`);
  if (reasons.length) return { audience: 'Individual', reasons };

  const identity = [];
  const title = opp.title || '';
  const titleHit = (cfg.identityTitlePatterns || []).find((p) => new RegExp(p, 'i').test(title));
  if (titleHit) identity.push(`Title points to an identity-group or place-based program (${titleHit})`);
  const desc = (opp.description || '').replace(/\s+/g, ' ');
  const descHit = (cfg.identityDescriptionPatterns || []).find((p) => new RegExp(p, 'i').test(desc));
  if (descHit) identity.push('Description limits the program to an identity-group or place-based population');
  return { audience: identity.length ? 'Identity or place-based' : 'Organization', reasons: identity };
}


// ---- summary.js ----

function summarize(text, max = 420) {
  const clean = stripHtml(text);
  if (clean.length <= max) return clean;
  const sentences = clean.split(/(?<=[.!?])\s+/);
  let out = '';
  for (const s of sentences) {
    const next = out ? `${out} ${s}` : s;
    if (next.length > max) break;
    out = next;
  }
  return out || shortTitle(clean, max);
}

function eligibilitySummary(opp) {
  const types = opp.applicantTypes || [];
  const text = stripHtml(opp.eligibilityText || '');
  if (/limited competition/i.test(text) || /\bonly\b[^.]{0,120}\beligible to apply/i.test(text)) {
    return `Limited competition: ${summarize(text, 220)}`;
  }
  if (types.some((t) => /public.*higher education/i.test(t))) return 'U-M (a public university) can apply.';
  if (/institutions of higher education|universities and colleges/i.test(text)) return 'U-M (a public university) can apply (institutions of higher education are eligible).';
  if (types.length) return 'U-M’s applicant type is not listed (check the eligibility text in the announcement).';
  return 'Eligibility not stated; check the announcement.';
}

function fieldsNote(codes, lookup) {
  const all = { ...lookup.NSF, ...lookup.NIH };
  const bases = [...new Set((codes || []).map((c) => c.split('/')[0]))].filter((b) => all[b]);
  if (!bases.length) return '';
  const shown = bases.slice(0, 5);
  const perDirectorate = shown.map((b) => `${b}: ${all[b].fields.join(', ')}`).join(' · ') + (bases.length > 5 ? ' · …' : '');
  const direct = bases.some((b) => all[b].socialScience);
  const history = bases.filter((b) => all[b].icpsrAwards);
  return [
    `Typical fields — ${perDirectorate}.`,
    direct ? 'Direct fit for ICPSR’s social-science field.' : 'Probably needs a partner PI from these fields.',
    history.length ? `ICPSR has held NIH awards from ${history.join(', ')}.` : '',
  ].filter(Boolean).join(' ');
}


// ---- snapshot.js ----

function amountText(v) {
  if (v === null || v === undefined || v === '' || v === 0) return 'Not stated, see announcement';
  return typeof v === 'number' ? `Up to ${formatUsd(v)} per award` : v;
}

function awardsText(v) {
  if (v === null || v === undefined || v === '') return 'Not stated';
  return typeof v === 'number' ? `${v} award${v === 1 ? '' : 's'}` : `${v} awards`;
}

function dated(item) {
  return item ? { label: item.label, date: formatDate(item.date) } : null;
}

function buildRecord({ opp, score, state, deadlines, grantees, icpsrMatches, directorates }) {
  const directorate = opp.directorate || '';
  const codes = directorate.split(',').map((c) => c.trim()).filter(Boolean);
  const urls = [opp.url, opp.programUrl, ...grantees.map((g) => g.url)].filter(Boolean);
  return {
    id: opp.id,
    number: opp.number || null,
    title: decodeEntities(opp.title),
    funder: decodeEntities(opp.agency || ''),
    url: opp.url,
    programUrl: opp.programUrl || '',
    directorate,
    fieldsNote: fieldsNote(codes, directorates),
    state: state.state,
    stateReasons: state.reasons,
    deadline: {
      sponsor: deadlines.sponsor ? formatDate(deadlines.sponsor) : 'No deadline posted',
      loi: opp.loiDue ? formatDate(opp.loiDue) : null,
      firstInternal: dated(deadlines.internal[0]),
      limited: dated(deadlines.internal[1]),
      warnings: deadlines.warnings,
    },
    money: {
      amount: amountText(opp.awardCeiling),
      awards: awardsText(opp.awardCount),
      period: opp.fundingPeriod || 'Not stated',
      tiers: opp.tiersText || (opp.tiers || []).join('; ') || 'No tiers stated',
    },
    summary: summarize(opp.programSummary || opp.description || '', 420),
    eligibility: eligibilitySummary(opp),
    piEligibility: opp.piText || '',
    inherited: opp.inheritedFrom ? `Terms below come from the earlier version ${opp.inheritedFrom}; the new notice may differ.` : '',
    whyFit: { terms: score.matchedTerms, projects: icpsrMatches },
    score: score.score,
    officer: opp.officer,
    contacts: opp.contacts || [],
    grantees: grantees.map((g) => ({ awardee: g.awardee, pi: g.pi, year: g.year, title: shortTitle(g.title), url: g.url })),
    seriesNote: opp.seriesNote || '',
    sources: [...new Set(urls)],
    warnings: deadlines.warnings,
    notes: opp.sourceNotes || [],
  };
}


// ---- search-terms.js ----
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


// ---- watch.js ----

const HIGHLIGHT_RE = /(deadline|due (?:date|by|on)|\bcloses?\b|\bopens?\b|open call|rolling|letter of (?:intent|interest)|request for proposals|\bRFPs?\b|apply by|applications? (?:are|is) (?:now )?(?:open|due))/i;

const DATE_RE = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,2}\b|\b20\d\d\b/;

function classifyFetch(status, text) {
  if (status === null || status === undefined) return 'Unreachable';
  const head = String(text || '').slice(0, 3000);
  if (status === 403 || status === 429 || /Just a moment|Attention Required|Access denied/i.test(head)) return 'Blocked to automated checks';
  if (status >= 400) return 'Moved or missing';
  const visible = String(text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (visible.length < 400 || /requires JavaScript|enable JavaScript/i.test(visible)) return 'Needs a browser (script-driven page)';
  return 'Readable';
}

function analyzeWatchPage(html, prevHash, config) {
  const raw = String(html || '');
  const lines = textify(raw);
  const body = lines.join('\n');
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(raw);
  const title = titleMatch ? decodeEntities(titleMatch[1]).replace(/\s+/g, ' ').trim() : '';
  const scored = scoreOpportunity({ title, description: body.slice(0, 60000), agency: '' }, config);
  const candidates = [...new Set(lines.filter((l) => l.length >= 20 && l.length <= 220 && HIGHLIGHT_RE.test(l)))];
  const dated = candidates.filter((l) => DATE_RE.test(l));
  const highlights = [...dated, ...candidates.filter((l) => !DATE_RE.test(l))].slice(0, 6);
  const diff = detectChange(prevHash, body);
  return { title, matches: scored.matchedTerms, score: scored.score, highlights, changed: diff.changed, hash: diff.hash };
}

