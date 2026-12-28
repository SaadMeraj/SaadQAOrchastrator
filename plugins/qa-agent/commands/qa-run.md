---
description: Generate (if needed) and run automated tests for an epic, story or bug retest, then analyse failures and draft bugs
argument-hint: "<epic-id> [story-id | bug-id] [env]"
---
Act as the QA orchestrator yourself in this session: read `${CLAUDE_PLUGIN_ROOT}/agents/qa-orchestrator.md` and follow it, delegating each stage directly to the named agent. Do not start qa-orchestrator as a sub-agent, because a sub-agent may not be able to start other agents.

Goal: run tests for $ARGUMENTS.

**Read the arguments.** The first word is the epic ID. A word that matches a name under `environments` in `qa-project.yml` is the environment. Any other word is a story or bug ID. If a word fits none of these, or the epic is missing, ask. Never fall back to another environment.

**Environment.** With none given, use the first one with `read_only: false`. Say in one line which environment and URL you will test, then pass it to every stage as `QA_ENV=<env>`. For a read-only environment, get an explicit yes in chat for this run first; only then add `QA_READ_ONLY_OK=<env>`.

**Approval.** Read stage 3 in `run-logs/<epic>.md`.
- New specs: the cases in scope must be approved. If they are not, show the coverage summary and ask now. On an explicit yes, record it and go on. Otherwise stop.
- Regression, or a retest using specs that already exist: the earlier approval is enough.
- Retest of a bug that has no spec: reproduce it by hand and draft a retest comment. No case approval is needed.

**Stages.**
- If specs for the scope don't exist yet, run test-generator first (approved cases only).
- Then execution-agent → failure-analyzer → bug-reporter (drafts only).

Update `run-logs/<epic>.md` after each stage. End with the environment, the counts and the drafts waiting for approval.
