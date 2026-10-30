# ICPSR Proposal Opportunity Tool

## Use it now (no n8n)

```
npm run scan                 # about 15 seconds; needs Node
SAM_KEY=<your key> npm run scan   # also scans SAM.gov contracts (key has a small daily quota)
open output/opportunities.html
```

You get `output/opportunities.html` (the page to use and share), plus `.csv` (spreadsheet) and `.json`.

**Each opportunity shows a snapshot:** name (linked to the program page), Active or Awaiting posting, a program summary, sponsor deadline, the first internal ORSP deadline (Full Review cutoff) and the Limited Review cutoff, amount, number of awards, funding period, tiers, who can apply (U-M eligibility, who may be PI, typical fields and whether a partner PI is needed), and why it fits ICPSR (matched keywords and ICPSR projects). **"More details"** opens the program officer and contacts, previous grantees (with title and link), the earlier version of the program, and all source links.

**Staff vetting:** each card has a review dropdown (Needs review / Approved / Rejected) and a notes box. Choices are saved in that browser. Click "Export staff review (JSON)", save the file as `data/vetting.json`, and rerun `npm run scan` to embed the decisions in the page you share. Filter by "Approved" to give faculty only the vetted list.

## Schedule and sharing

A GitHub Actions workflow (`.github/workflows/weekly-scan.yml`) runs the scan every Monday and saves the results. The shared page is a private page on claude.ai that is republished from `output/artifact.html`. Setup and weekly steps are in `docs/scheduling.md`.

## What it searches

- **Federal grants (all agencies):** every phrase in `config/keywords.json` is searched on Grants.gov (about 43 searches), plus a **sweep** of everything currently open from the agencies in `config/federal-agencies.json` (Justice, Education, ACF, ACL, CDC, CMS, AHRQ, HRSA, Transportation, Labor, IMLS, NEH). The sweep results are scored for relevance like everything else.
- **Federal contracts:** SAM.gov, when you set `SAM_KEY` (BLS, CMS and similar contract work is posted there).
- **Watch list (foundations and State of Michigan):** these have no feed. `config/watchlist.json` lists each source; the scan checks the page loads, finds your keywords on it, shows lines about deadlines or open calls, and flags changes since the last scan (`data/watch-state.json`). Add or fix URLs there. Needed: Sloan (blocks automated checks), Overdeck, Arthur Vining Davis, Toyota Research Institute, DFG, and any other funder.

## What is left out

- Programs for individual researchers (fellowships, early-career, young-investigator awards)
- Programs aimed at identity groups or place-based populations (African American, tribal and Native, Hispanic-serving, women-focused, rural and similar); patterns are in `config/audience.json`
- Anything whose actual proposal (sponsor) deadline has passed. Only the proposal (sponsor) deadline is shown; ORSP internal dates and NIH letter-of-intent dates are not displayed (the ORSP dates are still calculated and kept in `output/opportunities.json`).

## Tune it (edit, then `npm test` and `npm run scan`)

- `config/keywords.json`: search terms and weights (data curation / preservation 8, FAIR / metadata 5, archives and collections 4, others 3 or 2)
- `config/funders.json`, `config/federal-agencies.json`, `config/watchlist.json`, `config/audience.json` (programs for individuals are dropped), `config/orsp-rules.json`
- `config/directorates.json`: typical fields per directorate or institute (written from general knowledge; please correct)
- `config/icpsr-projects.json`: ICPSR projects used for "why it fits" (staff must fill in contacts)

## Layout

- `scan.js`: the standalone runner (network calls and file output)
- `src/`: tested logic shared with the future n8n version (`npm test`)
- `scripts/bundle-nodes.js` builds `dist/n8n-code-node-lib.js` for pasting into n8n Code nodes
- `docs/`: n8n build guide, sheet layout, handover; `progress.md`: decisions log
- `spike/`: throwaway earlier experiment
# icpsr-rfp-scanner
