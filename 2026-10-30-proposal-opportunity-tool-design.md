# ICPSR Proposal Opportunity Tool — Design

Status: DRAFT for approval. Nothing has been built (one throwaway Grants.gov query was run to confirm the API works; no files kept).

## Intent and why

ICPSR's goal is sustainable funding for its data repository. Today opportunities are found by hand, mostly through PIVOT-RP, which requires login and many clicks. Notice of public solicitations, including recompetes of awards like NACJD and CFData, sometimes arrives too late, and agencies don't always make contact.

This tool scans for opportunities, collects what a faculty member needs to decide whether to pursue one, explains why it might fit ICPSR, and puts it in front of faculty only after an ICPSR staff member has vetted it. It is the front door of the larger proposal workflow (the "Proposal Submission Workflow" board). Everything after the go/no-go decision (task lists, reminders, ORSP review, submission) is Alison's proposal-management side and is out of scope.

End user: a faculty member. Secondary user: the ICPSR staff vetter.

## Goals

- Don't miss relevant public solicitations; shorten time from posting to a go/no-go decision.
- For each vetted opportunity, give faculty a one-page brief with:
  - Deadlines: sponsor deadline, UM ORSP internal deadlines (calculated from ORSP rules), review period.
  - Money: amount per award, number of awards, tiers/levels within the program.
  - Program officer name and contact information.
  - Previous relevant grantees.
  - A "why it might fit ICPSR" line linking to specific past/current ICPSR projects or proposals, and suggested people to talk to.
- The brief answers the faculty questions from the board: Is this related to an existing proposal or project? Do I have work that could use this funding? Who should I talk to? Can I stay in the loop or review a draft?
- Human-in-the-loop: nothing reaches faculty unvetted. Staff confirm or correct each extracted fact, mark relevant/not relevant, and record a reason on rejection.
- Sustainable: runs without login-gated vendor tools, is maintainable by non-programmers, and can be handed over (the n8n workflow can be published).

## Non-goals

- Writing proposals, managing proposal tasks, or ORSP submission workflow.
- Replacing PIVOT-RP or Web of Science entirely; they are optional supplements.

## Anti-goals (a failure even if it technically works)

- Incorrect or misleading facts reaching faculty.
- Irrelevant opportunities flooding faculty. The spike showed keyword search alone returns noise (e.g. drone inspection grants, embassy programs).
- Faculty abandoning it after the first week because of either of the above.

## Decisions made with the user

- Build with free public, machine-readable sources first; PIVOT-RP and Web of Science optional.
- Automation in n8n (UM-hosted). Available: webhooks, HTTP Request nodes, run on any schedule, 250 free runs personally / 1,000 for a larger project, workflow can be published for handover.
- Staff and faculty work in Google Workspace (mainly), Slack and Gmail. Vetting and the faculty view live in Google Sheets; alerts go to Slack and Gmail.
- Funder watchlist (funders ICPSR has worked with): MDOT, Advanced Technology International, Arnold Ventures, Arthur Vining Davis Foundations, Flu Lab, Overdeck Family Foundation, PCORI, Schmidt Sciences, Spencer Foundation, TRB, ACL, FIC, IMLS, NAS, NEH, NHGRI, NIAID, NIAMS, NICHD, NIGMS, NIA, NIDA, NSF, ACF, BLS, CDC, DoD, ED, DOJ, DOT, DFG, CMS, Toyota Research Institute.
- Contracts (e.g. NACJD, CFData type) must be covered, not only grants.
- Search vocabulary is the user's keyword lists:
  - Infrastructure/stewardship: data curation, data archiving, data preservation, data repository, metadata, FAIR data, restricted data access, data governance, data management plans, data sharing, secure data enclave, data privacy, data infrastructure, cyberinfrastructure, data linkage, data harmonizing, repository services.
  - Domain: social science research, social and behavioral science, longitudinal studies, panel data, population research, health research, aging data, gerontology, maternal and child health, public health datasets, criminal justice data, education research, early childhood development, evidence-based policy.
  - Emerging: AI-enabled curation, social media research data, evolving data, machine-readable metadata, computational social science.
  - Combined phrases: "data infrastructure" AND "social science"; "data archiving" OR "data curation" OR "data repository"; "FAIR data" AND "metadata"; "restricted data access" OR "data governance"; "AI for data curation" OR "cyberinfrastructure for social science".
- Run budget rule: one n8n execution handles all opportunities in a loop. Never one execution per opportunity. Vetting is a spreadsheet edit and triggers no run.

## Builder's calls (the designer's choices, not agreed with the user)

- Sources, in order: Grants.gov search API (no key needed; confirmed working); SAM.gov Opportunities API for contracts (needs a free API key, to be obtained); NSF and NIH award data for previous grantees; later, scheduled change-detection on foundation funding pages (no feed exists) and FLAGGED for staff because accuracy is lower.
- Relevance: keyword match score plus a bonus for watchlist funders. Weights left to the builder; tune using staff rejection reasons.
- Cadence: weekly to start.
- Faculty view: short list sorted by deadline, one screen per opportunity.
- Optional, user has not decided: a tracker of ICPSR's own awards with end dates to anticipate recompetes. The user said agencies don't always give notice, so this may help, but the public-solicitation scan is the committed safety net.

## Constraints

- Free tiers only for now; n8n run limits above.
- Must record each fact's source (link or quoted text) so staff can verify quickly.
- ORSP internal-deadline rules come from `Proposals/ORSP Standard Operating Procedures and Policies.pdf`; sponsor rules from `Proposals/nsf24_1.pdf` (PAPPG). Calculate dates from rules, don't hand-type them.

## Left to the builder

- Spreadsheet layout (tabs: Candidates with staff vetting columns; Approved view for faculty; Rejected with reasons).
- Scoring weights and thresholds.
- How the brief text is generated and the "why it fits" matching to past ICPSR work (source for past work: the M-Reports/ORSP database noted on the board; access not yet confirmed).
- Slack/Gmail alert format.

## Open questions

- Does UM's n8n allow outbound calls to Grants.gov/SAM.gov (the user confirmed HTTP Request nodes exist; not yet tested)?
- Access to ICPSR's past-proposal data for "why it fits."
- Whether to include the own-award recompete tracker.
