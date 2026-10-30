# Google Sheet layout

One Google Sheet, four tabs. Staff edit only the three vetting columns (status, staffNotes, rejectReason) in `Candidates`.

**Candidates** (written by the workflow; columns exactly as `buildBrief` returns them):
id, source, title, agency, url, programUrl, state, stateReasons, closeDate, orspDeadlines, awardCeiling, awardCount, tiers, officer, previousGrantees, whyFit, score, matchedTerms, sources, warnings, status, staffNotes, rejectReason, deadlineChanged  (24 columns, A to X; status is column U)

`state` is `Active` (real deadline not yet passed) or `Awaiting posting` (forecasted, no deadline, a placeholder deadline, or the program page says no upcoming due dates); `stateReasons` says why. Closed opportunities are not written.

- `status` is `New`, `Approved` or `Rejected` (use a dropdown). The workflow never changes status, staffNotes or rejectReason on rows that already exist.
- Rejecting requires a reason in `rejectReason`.

**Approved** (faculty view): one formula in A1 so only approved rows can appear:
`=SORT(FILTER(Candidates!A2:X, Candidates!U2:U="Approved"), 7, TRUE, 9, TRUE)` (Active first, then by deadline)
Share this tab (or a copy of the sheet with only this tab) with faculty; keep `Candidates` staff-only. Hide the id, source, score, matchedTerms and status columns here.

**Rejected**: `=FILTER(Candidates!A2:X, Candidates!U2:U="Rejected")` — review it monthly to tune keywords.

**ICPSR Projects** (staff-maintained, used for "why it fits"): columns project, keywords (comma-separated), contact.

**Run log** (written by the workflow): timestamp, source, status (ok/error), message.
