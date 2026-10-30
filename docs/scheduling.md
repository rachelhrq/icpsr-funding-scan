# Weekly schedule and the shared page

Two pieces, because GitHub cannot publish to claude.ai:

1. **GitHub Actions** runs the scan every Monday (about 7am Eastern) in the cloud and saves the new results (`output/` and `data/watch-state.json`) back into the repository. Your Mac does not need to be on.
2. **The private page on claude.ai** (https://claude.ai/artifact/7jJgLjN4VRXC9yKyejodqP) shows those results. It updates when `output/artifact.html` is republished to the same link, which is a step you ask Claude Code to do (see below).

## One-time setup (about 10 minutes)

1. On github.com create a **private** repository (for example `icpsr-funding-scan`). Do not add a README.
2. In a terminal in this folder:
   ```
   git add -A
   git commit -m "ICPSR funding scan"
   git remote add origin https://github.com/<your-account>/icpsr-funding-scan.git
   git push -u origin main
   ```
3. Optional, for SAM.gov contracts: repository **Settings > Secrets and variables > Actions > New repository secret**, name `SAM_KEY`, value your SAM.gov key. Use a freshly created key, because the old one was pasted into a chat.
4. Open the **Actions** tab, choose **Weekly funding scan**, and press **Run workflow** once. Check that it finishes green. Cloud servers are sometimes blocked by funder websites, so look at the watch list in the new `output/opportunities.html` and see which sources say "Blocked to automated checks".

## Each week

- Monday morning the workflow runs by itself and commits the results.
- To refresh the shared page: run `git pull` in this folder, then ask Claude Code to "refresh the funding page" (it publishes `output/artifact.html` to the same link).
- Share the page with colleagues from its **Share** menu on claude.ai. Until you do, only you can open it.

## Staff review notes

Choices made on the page are stored in each person's own browser. To keep them in the next scan, press **Copy staff review (JSON)** on the page, paste the text into `data/vetting.json`, and commit it. A shared review store would remove this step.

## If something fails

- The Actions tab shows the log. A red run usually means a funder site changed; the tests list which parser broke.
- GitHub pauses scheduled runs if a repository has no activity for 60 days. The weekly commits count as activity.
