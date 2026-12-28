---
name: test-report
description: How the Saad QA Plugin turns run results into the results sheet and the QA report (counts, per-AC status, open defects, can't-test reasons). Use for /qa-report or when the client asks for a results sheet.
---

# Test report

Inputs: `results/<epic>-<env>-results.json`, `data/<epic>-acs.json` and `reports/bugs/*.md`. One report covers one environment; never mix them.

Refresh the results first with `node scripts/qa-results.mjs <epic> --env <env>`, and take every status and total from that file.

## Manual results

Record them in `manual-results/<epic>.json` (shared through git; schema: `${CLAUDE_PLUGIN_ROOT}/templates/manual-results-schema.json`), one entry per case tested, only as the tester reports them:

```json
{ "results": [
  { "tc_id": "TC-010", "env": "qa", "status": "Pass", "tester": "<name>", "date": "2026-01-31", "note": "", "evidence": [] }
] }
```

If a manual and an automated result differ and one is Fail, the AC is Fail. Only the QA owner can change that, by giving an `override_reason`. It stops counting when the test runs again on a later day.

## Status values (use exactly these unless qa-project.yml > outputs.status_values overrides them)

- **Pass**: every part checked and met (strict pass).
- **Fail**: at least one part not met; note = bug number or bug draft title.
- **Can't test yet**: blocked; note = the reason (dependency, data, role).
- **Not run**: testable but not executed yet.

## Results sheet (client format)

If the epic's `client_sheet` is set, fill that file's columns exactly as its "how to fill in" instructions say (read them first; they override this skill). Typical: Result, Date (as the sheet asks), Tested By (`outputs.tested_by`), Note. Leave Note blank for Pass. Keep the client's data validation lists. Write a copy; never overwrite the client's original.

## QA report (internal or client)

Sections, in this order, short:
1. Summary: totals (ACs, Pass, Fail, Can't test yet, Not run) with % of executed.
2. Results by story: one table row per story.
3. Open defects: ID/title, story/AC, severity, status.
4. Closed defects in this cycle: count + list.
5. Can't test yet: grouped by reason.
6. Conflicts between manual and automated results, and flaky tests (internal report only).
7. Environment, build/date, testers.

Numbers must add up; they must match `totals` in the results file.
