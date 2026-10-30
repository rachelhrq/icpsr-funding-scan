# n8n build guide (Tasks 8-9) — UNTESTED in n8n

I could not reach your n8n, so this is a node-by-node recipe, not an exported workflow. After you build it, export it to `workflows/scan.n8n.json`.

Setup once: `npm run` is not needed; run `node scripts/bundle-nodes.js` and open `dist/n8n-code-node-lib.js`. Paste its whole contents at the top of EVERY Code node below, then add that node's own lines. Store API keys in n8n Credentials (header auth), never in node text.

Keep the run budget: one workflow execution per weekly scan; loops happen inside it.

1. **Schedule Trigger**: weekly.
2. **Code "Search terms"**: `return CONFIG.keywords.infrastructure.filter(k => typeof k === 'string').map(k => ({json: {keyword: k}}));` (add domain terms as needed; the AND-phrases are handled by scoring, not the search).
3. **HTTP Request "Grants.gov search"**: POST `https://api.grants.gov/v1/api/search2`, JSON body `{"keyword": "{{$json.keyword}}", "oppStatuses": "forecasted|posted", "rows": 25}`; turn on "Continue on fail".
4. **Code "Unique hits"** (Run Once for All Items): flatten `$input.all().flatMap(i => i.json.data?.oppHits ?? [])`, de-duplicate by `id`, return one item per hit.
5. **HTTP Request "Grants.gov detail"**: POST `https://api.grants.gov/v1/api/fetchOpportunity`, body `{"opportunityId": {{$json.id}}}`.
6. **Code "Normalize + score"**: pair each detail with its search hit, run `normalizeGrantsGov(hit, detail.data)`, set `description` already included, `scoreOpportunity(opp, CONFIG)`; drop items whose `matchedTerms` is empty.
7. **Google Sheets "Read Candidates"** (all rows) -> **Code "Merge"**: `mergeCandidates(existingRows, incoming)`.
8. For `toAppend` only: **HTTP Request** NSF `https://api.nsf.gov/services/v1/awards.json?keyword=<title words>&printFields=id,title,awardeeName,piFirstName,piLastName,date&rpp=5` and NIH `POST https://api.reporter.nih.gov/v2/projects/search`; then **Code "Brief"**: `parseNsfAwards`/`parseNihReporter`, `matchIcpsrProjects` against the `ICPSR Projects` tab, `orspDeadlines(opp.closeDate, CONFIG.orspRules, HOLIDAYS)`, `buildBrief(...)`.
9. **Google Sheets**: append `toAppend` briefs; update `toUpdate` rows by id, changing only the fields returned.
10. **SAM.gov** (contracts): same pattern with GET `https://api.sam.gov/opportunities/v2/search?postedFrom=<MM/DD/YYYY>&postedTo=<MM/DD/YYYY>&limit=25&title=<keyword>&api_key=<credential>` (date window max 1 year), normalized with `normalizeSam`. Note SAM descriptions are URLs, so scoring uses titles only.
11. **Error handling**: wherever a source node fails or returns no hits at all, add a branch that appends to `Run log` and skips writing candidates from that source.
12. **Alerts (Task 9)**: Slack + Gmail nodes at the end: staff digest "N new candidates need vetting" with the sheet link plus any run-log errors; faculty digest only if `Approved` has rows due within 30 days or `deadlineChanged`.

`HOLIDAYS` is a list of ISO dates (UM holidays) you define in the Code node.

## Corrections after the final review (these supersede the steps above where they differ)

- **Failures (steps 3, 5, 10, 11):** right after each source HTTP node, run `checkGrantsGovResponse(json, 'search' | 'detail')` or `checkSamResponse(json)`. If `ok` is false, write `error` to the `Run log` tab, alert staff, and skip that item; never call `normalizeGrantsGov` with a failed detail response. A search with zero hits across ALL keywords should also be logged as a probable failure.
- **Merge (step 7):** call `mergeCandidates(existingRows, incoming, {rules: CONFIG.orspRules, holidays: HOLIDAYS, today})`. `today` must be the Eastern-time date (`new Date().toLocaleDateString('en-CA', {timeZone: 'America/Detroit'})`). Also call `refreshDeadlineFields(existingRows, ctx)` every run and write those updates, so "ORSP deadline passed" appears as dates pass.
- **What the merge updates:** the close date (always, with `deadlineChanged` for Approved rows) and award ceiling/count only when the sheet cell is blank or "Not stated". Titles and anything staff typed are never overwritten.
- **ICPSR Projects tab:** keywords may be a comma-separated string.
- `HOLIDAYS` must be defined (an array of ISO dates, `[]` if none) in every Code node that calls `orspDeadlines`.

## Program pages and Active / Awaiting state (added after the spike)

- After "Normalize" for each Grants.gov opportunity whose `programLink` contains `nsf.gov`: HTTP Request GET that link with **Follow Redirects on** and a normal browser User-Agent (the old `pub_summ.jsp` links redirect to the current program or solicitation page). Run `parseNsfPage(html)`, then `enrichWithPage(opp, page, finalUrl)`, THEN `scoreOpportunity` (so the page text feeds relevance). Other funders: just keep `programLink` as `programUrl`; NIH's link is a guide page this parser doesn't read.
- Then `classifyState(opp, page, today)`; drop `Closed`; pass the result as the last argument of `buildBrief`.
- Page text comes from the funder; only the specific fields in `parseNsfPage` are used.
- **SAM.gov quota:** a non-federal key gets a small daily request quota (HTTP 429, resets 00:00 UTC). Keep SAM to a handful of calls per weekly run (combine terms, don't loop all keywords) and log 429s in `Run log`.

## Changes after spike review 2 (individual awards, formats, grantees)

- **Individual awards are dropped:** after normalizing, run `classifyAudience(opp, CONFIG.audience)`; skip items whose `audience` is `Individual` (applicant types "Individuals" only, or a title like "Fellowship", "Early Career", "Young Investigator"). Patterns live in `config/audience.json`; tune as staff reject items. This will not catch every individual-PI program (NSF core research programs fund individual PIs and look like any other program).
- **Dates and money:** the brief already formats deadlines (`Tue, Apr 13, 2027`) and USD (`$250,000`). Use `classifyState(...).effectiveCloseDate` (null for Awaiting posting) for `orspDeadlines(...)`, `buildBrief` and `mergeCandidates` so placeholder dates like 2076 never produce ORSP dates.
- **Previous grantees:** NSF: query `https://api.nsf.gov/services/v1/awards.json?keyword=<nsfAwardQuery(title)>&printFields=id,title,awardeeName,piFirstName,piLastName,date&rpp=15` (the quoted program acronym, e.g. `"FAIROS"`; a loose keyword returned unrelated awards). NIH: `POST https://api.reporter.nih.gov/v2/projects/search` with `{"criteria":{"foa":["<opportunity number>"]},"limit":5}`. A new program with no earlier awards shows "No awards found by program-name search; check the program page".

## NIH announcements (parser and series linking)

- **Where the NIH page comes from:** if the Grants.gov detail has `announcementUrl` (the HTML "Full Announcement" attachment, `https://www.grants.gov/grantsws/rest/opportunity/att/download/<id>`), fetch that; otherwise `nihGuideUrl(number)`, then `programLink`. Newer NIH notices (about 2026) are only available as the attachment; old Guide URLs 404 for them. Forecasts have neither, so they have no page yet.
- **Parse and enrich:** `parseNihGuidePage(html)`; `enrichWithNihPage(opp, page, url, today)` sets the next standard due date (and the letter-of-intent date when the page gives a lead time), the participating institutes as `directorate`, `fundingPeriod`, the scientific contact as `officer`, and adds the synopsis to the text that gets scored.
- **Series linking:** for each relevant NIH opportunity, search Grants.gov by its title (parentheses removed) with statuses `forecasted|posted|closed|archived`, normalize the hits, `linkSeries([opp, ...related])`, fetch each predecessor's page and `describeSeries(link)` into `seriesNote`. This is how a forecast like PAR-27-103 shows PAR-23-237's terms.
- Email addresses on NIH pages are obfuscated (Cloudflare); `decodeCfEmails` handles them.
