# Handover

- **Add a keyword or funder:** edit `config/keywords.json` or `config/funders.json`, run `npm test`, run `node scripts/bundle-nodes.js`, and repaste `dist/n8n-code-node-lib.js` into each n8n Code node.
- **Vetting:** staff open the Candidates tab, set `status` to Approved or Rejected, and give a reason when rejecting. Faculty only see the Approved tab.
- **Publish the workflow:** in n8n, export/publish the workflow so another person can import it (credentials are not included; they must add their own Slack, Gmail, Google and API keys).
- **Run budget:** weekly = about 52 executions a year against the 250 personal / 1,000 project allowance.
- **Keys:** SAM.gov key and Simpler.Grants.gov key live in n8n Credentials only. SAM keys expire periodically (check sam.gov account).
- **Check ORSP rules** (`config/orsp-rules.json`, source in `docs/orsp-rules-source.md`) when ORSP updates its policy.
- **Not yet done:** foundation page scans (Task 10 code exists; URLs in `config/foundation-pages.json` are unverified guesses), recompete tracker (not in scope).
