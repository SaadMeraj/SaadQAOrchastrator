---
name: qa-project-config
description: How every Saad QA Plugin step reads qa-project.yml (environments, login, requirement sources, tracker, rules, approval gates). Load before any planning, generating, running or reporting step.
---

# Reading the project config

Every project using the Saad QA Plugin has a `qa-project.yml` at the repo root (template: `${CLAUDE_PLUGIN_ROOT}/templates/qa-project.yml`). It is the only project-specific input. Never hard-code a project's URL, names or rules into a prompt or script; read them from here.

## Rules

1. **Find it first.** If `qa-project.yml` is missing, stop and suggest `/qa-init`.
2. **Environments.** Test only on environments listed under `environments`. An environment with `read_only: true` (usually UAT/production) is never changed: no create, edit, delete, status change. `playwright.config.ts` refuses to run there unless `QA_READ_ONLY_OK=<env>` is set. Set it only after the QA owner approves that run in chat. Then only tests tagged `@read-only` run, and requests that change data are blocked. If a blocked request only reads data (e.g. a search sent as POST), ask the QA owner before adding it to `read_only_allow`. Always name the environment with `QA_ENV=<env>`; without it the first one with `read_only: false` is used.
3. **Login.** Use the method in `login`. `saved-session` means the QA owner signs in themselves, once per environment and role: `npx playwright test --project=setup-<role> --headed`. The session is saved as `auth/<env>-<role>.json`. The first role under `roles` is the default and is also used by the Playwright MCP browser (`auth/mcp.json`). To look at a page as another role, copy that role's file to `auth/mcp.json`, close the MCP browser and open the page again; copy the first role's file back afterwards. Never copy a read-only environment's session there without approval. `login.signed_in_text` is required. Never type, store or ask for a password in chat. If the session has expired, stop and ask the QA owner to sign in again.
4. **Requirement sources.** Read ACs only from `requirements.*`. Each epic has its own `doc`, `client_sheet` and `source_of_truth`. If two sources disagree (e.g. epic doc vs client sheet), the one named in that epic's `source_of_truth` wins; report the difference.
5. **Test data.** Name every record you create with `test_data.prefix` plus a short description and timestamp. Clean up or inactivate it if `test_data.cleanup` is true.
6. **Approval gates.** Any action listed in `rules.approval_needed` is drafted, shown to the QA owner, and done only after an explicit yes in chat. Typical: `log_bug`, `comment_on_issue`, `edit_shared_sheet`, `send_email`, `touch_read_only_env`, `change_roles_or_permissions`.
7. **Strict pass.** If `rules.strict_pass` is true, an AC is Pass only when every part of it was checked and met. Anything not checked is "Not run" or "Can't test yet" with a reason, never Pass. `scripts/qa-results.mjs` applies this; no one sets an AC status by hand.
8. **Quote exactly.** When citing an AC, a BRD rule or a BA answer, quote it word for word.
9. **No internal notes in client files.** Files listed under `outputs.client_facing` contain results and plain notes only: no internal comments, no tool names, no guesses. The tester is `outputs.tested_by`, never this plugin's name.
10. **Sessions are secrets.** Files in `auth/` and Playwright traces hold a working login. Never attach, upload, commit or paste them.
