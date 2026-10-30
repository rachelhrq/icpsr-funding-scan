# ICPSR Proposal Opportunity Tool Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A weekly n8n workflow that scans public funding sources, scores and drafts one-page briefs for opportunities, lets ICPSR staff vet them in Google Sheets, and shows only vetted ones to faculty.

**Architecture:** n8n (UM-hosted) owns scheduling, HTTP fetching, Google Sheets writes and Slack/Gmail alerts. All logic that can be wrong (scoring, normalizing, ORSP date math, dedupe, brief building) lives in small plain-JavaScript modules under `src/`, unit-tested locally with Node's built-in test runner, then pasted into n8n Code nodes via a bundling script. One workflow execution handles every opportunity in a loop.

**Tech Stack:** Node 18+ (`node --test`, no dependencies), n8n Code/HTTP Request/Google Sheets/Slack/Gmail nodes, Google Sheets, Grants.gov search2 API, SAM.gov Opportunities API, NSF Awards API, NIH RePORTER API.

**Spec:** `proposal-opp-tool/2026-10-30-proposal-opportunity-tool-design.md`

This folder is not a git repository, so there are no commit steps. Each task ends with its tests passing.

## Global Constraints

- Free tiers only; n8n budget is 250 runs/yr personal, 1,000 for a larger project: one execution handles all opportunities in a loop, never one execution per opportunity.
- Nothing reaches faculty unvetted; the faculty tab shows only rows with `status = "Approved"`.
- Every extracted fact carries a source link or quoted text.
- ORSP internal deadlines are calculated from rules in `config/orsp-rules.json`, never hand-typed.
- Cadence: weekly.
- Funder watchlist and keyword lists are exactly those in the spec, stored in `config/funders.json` and `config/keywords.json`.
- Contracts (SAM.gov) are covered, not only grants.
- Choices not agreed with the user (spec "Builder's calls") stay marked as defaults in config so they can be tuned.

## Review Focus

1. Opportunity with no close date (forecasted or rolling; the spike returned blank `closeDate`): show "No deadline posted", compute no ORSP dates, never crash.
2. Weekly rescan must not overwrite a staff member's vetting edits, status or notes on rows already in the sheet.
3. Sponsor deadline so close that the ORSP internal deadline is already past, or falls on a weekend/holiday: flag "ORSP deadline passed / contact ORSP", move to prior business day.
4. A source API down, rate-limited or returning an empty/changed response: workflow logs it, alerts staff, and writes no garbage rows.
5. Missing award amount, award count or program officer in the source: show "Not stated, see NOFO" with the link, never blank or a made-up value.

---

### Task 1: Scaffold and connectivity check

**Files:**
- Create: `package.json` (`"scripts": {"test": "node --test test/"}`), `config/`, `src/`, `test/`, `test/fixtures/`, `README.md`
- Create: `docs/connectivity.md` (results)

**Interfaces:**
- Produces: folder layout used by all later tasks; recorded live API responses in `test/fixtures/` (`grantsgov-search.json`, `grantsgov-detail.json`, `sam-search.json`, `nsf-awards.json`, `nih-reporter.json`).

- [ ] **Step 1:** In UM's n8n, build a throwaway workflow with HTTP Request nodes calling Grants.gov `POST https://api.grants.gov/v1/api/search2` (body `{"keyword":"data curation","oppStatuses":"forecasted|posted","rows":5}`), Grants.gov fetchOpportunity, SAM.gov Opportunities (needs the user's free API key), NSF `https://api.nsf.gov/services/v1/awards.json?keyword=data+curation`, and NIH `POST https://api.reporter.nih.gov/v2/projects/search`.
- [ ] **Step 2:** Run each; save each raw JSON response to `test/fixtures/`. Record in `docs/connectivity.md` which calls succeeded, response times, and any n8n restriction hit. This answers the spec's open question about outbound calls.
- [ ] **Step 3:** Run `npm test` with no tests yet. Expected: exits 0 (confirms Node test runner works). If any call is blocked, stop and report to the user before continuing.

### Task 2: Relevance scoring

**Files:**
- Create: `config/keywords.json`, `config/funders.json`, `src/scoring.js`
- Test: `test/scoring.test.js`

**Interfaces:**
- Produces: `scoreOpportunity(opp: {title:string, description:string, agency:string}, config: {keywords:{infrastructure:string[], domain:string[], emerging:string[]}, funders:string[], weights:{infrastructure:number, domain:number, emerging:number, funder:number}}) -> {score:number, matchedTerms:string[], funderMatch:boolean}`
- Default weights (builder's call, tunable): infrastructure 3, domain 2, emerging 2, funder 3.

- [ ] **Step 1:** Write failing tests: (a) "Findable Accessible Interoperable Reusable Open Science" style text with "FAIR data" and "data curation" from NSF scores above 0 with `funderMatch` true; (b) "FY26 US DOT Drone Infrastructure Inspection Grants" scores 0 matchedTerms despite containing "infrastructure"; (c) matching is case-insensitive and whole-phrase; (d) AND-phrases from the spec ("data infrastructure" AND "social science") require both parts.
- [ ] **Step 2:** Run `npm test`; expect FAIL (module missing).
- [ ] **Step 3:** Implement `scoreOpportunity` in `src/scoring.js`; fill the two config files with the spec's lists verbatim; match the agency string to funders by normalized substring.
- [ ] **Step 4:** Run `npm test`; expect PASS.

### Task 3: Grants.gov normalizer

**Files:**
- Create: `src/normalize-grantsgov.js`
- Test: `test/normalize-grantsgov.test.js` (uses fixtures from Task 1)

**Interfaces:**
- Produces: type `Opportunity = {id:string, source:"grants.gov"|"sam.gov", title:string, agency:string, url:string, openDate:string|null, closeDate:string|null (ISO yyyy-mm-dd), awardCeiling:number|null, awardCount:number|null, tiers:string[], description:string, officer:{name:string|null, email:string|null, phone:string|null}, sourceNotes:string[]}` and `normalizeGrantsGov(search: object, detail: object|null) -> Opportunity`.

- [ ] **Step 1:** Write failing tests against the recorded fixtures: blank `closeDate` -> `null` (Review Focus 1); `MM/DD/YYYY` -> ISO; missing ceiling/count/officer -> `null` and a `sourceNotes` entry "Not stated, see NOFO" (Review Focus 5); `url` is the Grants.gov opportunity page for the opportunity number.
- [ ] **Step 2:** Run; expect FAIL.
- [ ] **Step 3:** Implement `normalizeGrantsGov` mapping fields exactly as they appear in the Task 1 fixtures (the search hit has `number`, `title`, `agency`, `closeDate`; the detail response supplies award and contact fields).
- [ ] **Step 4:** Run; expect PASS.

### Task 4: SAM.gov normalizer

**Files:**
- Create: `src/normalize-sam.js`
- Test: `test/normalize-sam.test.js`

**Interfaces:**
- Consumes: `Opportunity` from Task 3.
- Produces: `normalizeSam(record: object) -> Opportunity` with `source:"sam.gov"`, contact from the record's point-of-contact, `awardCeiling` from the award field if present else `null`.

- [ ] **Step 1:** Write failing tests from the `sam-search.json` fixture: response deadline -> `closeDate` ISO; missing deadline -> `null`; POC mapped to `officer`; same missing-field rules as Task 3.
- [ ] **Step 2:** Run; expect FAIL. **Step 3:** Implement. **Step 4:** Run; expect PASS.

### Task 5: ORSP and sponsor deadlines

**Files:**
- Create: `config/orsp-rules.json`, `src/deadlines.js`, `docs/orsp-rules-source.md`
- Test: `test/deadlines.test.js`

**Interfaces:**
- Produces: `orspDeadlines(sponsorDeadline: string|null, rules: object, holidays: string[]) -> {sponsor:string|null, internal:{label:string, date:string}[], warnings:string[]}`

- [ ] **Step 1:** Read `Proposals/ORSP Standard Operating Procedures and Policies.pdf` (and `nsf24_1.pdf` for sponsor timing). Encode each internal-deadline rule (e.g. "N business days before sponsor deadline") in `config/orsp-rules.json` and quote the source page in `docs/orsp-rules-source.md`. If the SOP doesn't state a rule, stop and ask the user.
- [ ] **Step 2:** Write failing tests using the extracted rules: normal date; weekend result moves to prior business day; holiday handled; already-past result adds warning "ORSP deadline passed / contact ORSP" (Review Focus 3); `null` sponsor deadline returns empty `internal` and warning "No deadline posted" (Review Focus 1).
- [ ] **Step 3:** Run; expect FAIL. **Step 4:** Implement. **Step 5:** Run; expect PASS.

### Task 6: Dedupe and merge preserving staff edits

**Files:**
- Create: `src/merge.js`
- Test: `test/merge.test.js`

**Interfaces:**
- Produces: `mergeCandidates(existingRows: SheetRow[], incoming: Opportunity[]) -> {toAppend: Opportunity[], toUpdate: {id:string, fields:Partial<Opportunity>}[]}` where `SheetRow` has `id`, `status` (`"New"|"Approved"|"Rejected"`), `staffNotes`, `rejectReason`.

- [ ] **Step 1:** Write failing tests: unseen id -> appended; seen id with changed `closeDate` -> `toUpdate` carries only source fields, never `status`, `staffNotes` or `rejectReason` (Review Focus 2); same opportunity found on both Grants.gov and SAM.gov (matching normalized title + agency) -> appended once; an Approved row whose deadline changed is flagged `deadlineChanged: true`.
- [ ] **Step 2:** Run; expect FAIL. **Step 3:** Implement. **Step 4:** Run; expect PASS.

### Task 7: Previous grantees and brief

**Files:**
- Create: `src/grantees.js`, `src/brief.js`
- Test: `test/grantees.test.js`, `test/brief.test.js`

**Interfaces:**
- Consumes: `Opportunity`, `scoreOpportunity`, `orspDeadlines`.
- Produces: `parseNsfAwards(json: object) -> {awardee:string, pi:string, title:string, year:number, url:string}[]`, `parseNihReporter(json: object) -> same shape`, `buildBrief(opp: Opportunity, score: object, deadlines: object, grantees: object[], icpsrMatches: {project:string, contact:string}[]) -> BriefRow` where `BriefRow` is a flat object with one key per sheet column from Task 8, including `whyFit` and a `sources` column listing the link behind each fact.
- ICPSR matches (builder's call, since access to the M-Reports/ORSP database is unconfirmed): matched by keyword overlap against a staff-maintained `ICPSR Projects` sheet tab (project, keywords, contact).

- [ ] **Step 1:** Write failing tests from the NSF and NIH fixtures: parsers return up to 5 recent grantees; empty result -> `[]`; `buildBrief` uses "Not stated, see NOFO" for null award/count/officer (Review Focus 5); `whyFit` names matched ICPSR projects and their contacts, and says "No matching ICPSR project found" when none.
- [ ] **Step 2:** Run; expect FAIL. **Step 3:** Implement. **Step 4:** Run; expect PASS.

### Task 8: Sheet layout and n8n workflow assembly

**Files:**
- Create: `scripts/bundle-nodes.js` (concatenates `src/*.js` into paste-ready Code-node text under `dist/`), `workflows/scan.n8n.json` (exported workflow), `docs/sheet-layout.md`

**Interfaces:**
- Consumes: all `src/` modules.
- Produces: Google Sheet with tabs `Candidates` (columns: id, source, title, agency, url, closeDate, orspDeadlines, awardCeiling, awardCount, tiers, officer, previousGrantees, whyFit, score, matchedTerms, sources, warnings, status, staffNotes, rejectReason, deadlineChanged), `Approved` (faculty view: a `FILTER` on `status="Approved"` sorted by closeDate, plus a one-page brief view per selected row), `Rejected` (rows with reasons), `ICPSR Projects`.

- [ ] **Step 1:** Create the Google Sheet per `docs/sheet-layout.md`; the `Approved` tab must contain no formula that can show a row with another status.
- [ ] **Step 2:** In n8n build: Schedule (weekly) -> loop over each keyword phrase -> HTTP Request Grants.gov and SAM.gov -> Code (normalize, score, drop score 0) -> read `Candidates` -> Code (`mergeCandidates`) -> HTTP Request NSF/NIH for new rows only -> Code (`buildBrief`) -> write to `Candidates` (append and update only the source columns). Add an error branch: any failed or empty source call writes a row to a `Run log` tab and triggers the Task 9 alert, and no candidate rows are written from that source (Review Focus 4).
- [ ] **Step 3:** Run it manually once. Verify: rows appear in `Candidates` with status `New`; edit a status and note in one row, run again, and confirm the edit survives; break a source URL, run, and confirm no junk rows and an error logged.
- [ ] **Step 4:** Export the workflow JSON to `workflows/scan.n8n.json`; confirm the run uses one execution (check n8n's execution count).

### Task 9: Alerts

**Files:**
- Modify: `workflows/scan.n8n.json`

- [ ] **Step 1:** Add Slack and Gmail nodes at the end of the workflow: a staff digest ("N new candidates need vetting" with the sheet link, plus any run-log errors) and a faculty digest sent only when `Approved` has rows whose `closeDate` is within 30 days or `deadlineChanged` is true.
- [ ] **Step 2:** Run manually. Expected: staff digest arrives in Slack and email; no faculty message if nothing qualifies; faculty digest appears after setting one test row to Approved with a near deadline.

### Task 10: Foundation page change detection

**Files:**
- Create: `config/foundation-pages.json` (URL per funder without a feed: Arnold Ventures, Schmidt Sciences, Spencer, Overdeck, Arthur Vining Davis, PCORI, TRI, DFG), `src/page-diff.js`
- Test: `test/page-diff.test.js`

**Interfaces:**
- Produces: `detectChange(previousHash: string|null, pageText: string) -> {changed:boolean, hash:string}`

- [ ] **Step 1:** Write failing tests: first sight (`previousHash` null) -> `changed:false`, hash stored; identical text -> `false`; changed text -> `true`; whitespace-only difference -> `false`.
- [ ] **Step 2:** Run; expect FAIL. **Step 3:** Implement (normalize whitespace, hash). **Step 4:** Run; expect PASS.
- [ ] **Step 5:** Add the pages to the n8n workflow; a change adds a row to `Candidates` titled "Funding page changed: <funder>" with `status = New` and a warning "Low confidence: check page".

### Task 11: Handover

**Files:**
- Modify: `README.md`; Create: `docs/handover.md`

- [ ] **Step 1:** Document: how to add a keyword or funder (edit config, re-bundle, repaste), how staff vet, how to publish the n8n workflow, the weekly run count against the free-run limit, and where the SAM.gov API key is stored.
- [ ] **Step 2:** Have a non-author (a staff member) follow `docs/handover.md` to add one keyword and confirm it appears in results. Expected: succeeds without help.

---

## Self-review notes

- Spec coverage: sources (Tasks 1, 3, 4, 7, 10), keyword/funder scoring (2), brief fields (5, 7), vetting and faculty view (8), alerts (9), sustainability/handover (11), run budget (global, 8). The optional recompete tracker is intentionally not in this plan because the user hasn't decided; it would be a separate follow-up plan.
- Types: `Opportunity`, `SheetRow` and `BriefRow` are defined where first produced and reused unchanged.
