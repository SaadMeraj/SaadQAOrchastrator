---
description: Run exactly one stage of the QA flow for an epic, log it, then stop. Good for demos and for reviewing each stage.
argument-hint: "<epic-id> [1-6 | next] [env]"
---
Act as the QA orchestrator yourself in this session: read `${CLAUDE_PLUGIN_ROOT}/agents/qa-orchestrator.md` and follow it, delegating each stage directly to the named agent. Do not start qa-orchestrator as a sub-agent, because a sub-agent may not be able to start other agents.

Run one stage only for $ARGUMENTS (first word: epic ID; then a stage number or `next`; then an environment, if given). The log is `run-logs/<epic>.md`, one per epic. Never use another epic's log or approval. If no stage is given, or it is `next`, take the first stage not marked Done in this epic's log. If the log does not exist, create it from `${CLAUDE_PLUGIN_ROOT}/templates/RUN-LOG.md` and start with stage 1.

| Stage | Who | Needs | Leaves behind |
|---|---|---|---|
| 1 | requirements-reader | `qa-project.yml` | `data/<epic>-acs.json`, `-rules.json`, `-ac-diff.md`, `-questions.md` |
| 2 | test-planner | stage 1 | `test-cases/<epic>.csv`, `<epic>-coverage.md` |
| 3 | QA owner | stage 2 | approval written in `run-logs/<epic>.md` |
| 4 | test-generator, then execution-agent | stage 3 approved, saved login session | specs, `results/<epic>-<env>-results.json` |
| 5 | failure-analyzer, then bug-reporter | stage 4 | `reports/bugs/*.md` drafts |
| 6 | test-report skill | stage 4 | `reports/<epic>-<env>-qa-report.md` |

1. Say in one line which stage runs, on which environment, and what it will produce. The environment rules in `/qa-run` apply here too: `QA_ENV=<env>`, and an explicit yes in chat for a read-only one.
2. If something the stage needs is missing, say what and stop.
3. For stage 3, show the coverage summary and ask the QA owner to approve or change the cases. Never approve them yourself. Record who, date, scope and number of cases.
4. Run the stage. Then update the log: input, output, counts, what it caught, what it could not do.
5. Stop. Give the result in a few lines and name the next stage. Do not start it.
