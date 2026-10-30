# Connectivity check (2026-10-30)

Run from the local machine with curl (not yet from UM's n8n).

| Source | Call | Result |
|---|---|---|
| Grants.gov search | POST api.grants.gov/v1/api/search2 (no key) | 200, fixture `grantsgov-search.json` |
| Grants.gov detail | POST api.grants.gov/v1/api/fetchOpportunity | 200, fixture `grantsgov-detail.json` |
| NSF awards | GET api.nsf.gov/services/v1/awards.json | 200, fixture `nsf-awards.json` |
| NIH RePORTER | POST api.reporter.nih.gov/v2/projects/search | 200, fixture `nih-reporter.json` |
| SAM.gov | needs free API key | NOT TESTED (no key yet) |
| Simpler.Grants.gov | user has key | NOT TESTED (key stays in n8n) |

Still to confirm by the user inside UM's n8n: that HTTP Request nodes can reach these hosts.
