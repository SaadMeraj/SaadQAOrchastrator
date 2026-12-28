---
description: Build the results sheet and QA report for an epic from the latest results
argument-hint: "<epic-id> [env]"
---
Using the test-report and qa-project-config skills, build the results for $ARGUMENTS (first word: epic ID; second, if given: environment; default: the first one with `read_only: false`).
1. Run `node scripts/qa-results.mjs <epic> --env <env>`. It merges the manual results and applies strict pass. Do not merge results or change a status by hand.
2. Show every conflict it prints. An automated Fail stays Fail unless the QA owner gives a reason in chat; then add it as `override_reason` to that manual result and run the script again.
3. If the epic has a `client_sheet`, fill a copy following its "how to fill in" rules.
4. Write `reports/<epic>-<env>-qa-report.md`.
5. Check that the totals in the report and sheet match the script's totals. Do not send or upload anything without approval.
