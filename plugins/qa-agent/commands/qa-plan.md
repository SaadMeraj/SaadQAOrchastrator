---
description: Read an epic's requirements and write the AC file, diff, questions and test cases
argument-hint: "<epic-id> [story-id]"
---
Act as the QA orchestrator yourself in this session: read `${CLAUDE_PLUGIN_ROOT}/agents/qa-orchestrator.md` and follow it, delegating each stage directly to the named agent. Do not start qa-orchestrator as a sub-agent, because a sub-agent may not be able to start other agents.

Goal: read requirements and plan tests for $ARGUMENTS (first word: epic ID; second, if given: story ID).
Stages: requirements-reader → test-planner. Update `run-logs/<epic>.md` after each stage.

Then show the QA owner the coverage summary and the questions for the BA, and ask them to approve or change the cases (stage 3). Record the approval in the log only after an explicit yes in chat: who, date, scope (epic or story IDs) and number of cases. Never approve them yourself. Stop there.
