---
description: Set up the Saad QA Plugin in this repo — create qa-project.yml, CLAUDE.md, folders and the Playwright base
argument-hint: "[project name]"
---
Set up the Saad QA Plugin for project "$ARGUMENTS" in the current repository.

1. If `qa-project.yml` exists, show it and stop.
2. Copy `${CLAUDE_PLUGIN_ROOT}/templates/qa-project.yml` and `${CLAUDE_PLUGIN_ROOT}/templates/CLAUDE.md` to the repo root. If a `CLAUDE.md` exists, add the template's text to it instead of replacing it. `${CLAUDE_PLUGIN_ROOT}/examples/demo/qa-project.yml` shows a filled file; never copy its values.
3. Ask the QA owner, in one short list, for: test environment URLs (and which are read-only), a text that shows only after sign-in (required), where the epics/BRDs live, each epic's client results sheet (if any) and source of truth, the issue tracker, contexts (e.g. global/tenant) and roles. Fill the YAML with the answers. Delete example entries that don't apply. Leave no `<...>` behind.
4. Create folders: `data/ test-cases/ pages/ tests/ manual-results/ run-logs/ results/ reports/bugs/ auth/`.
5. If there is no Playwright project, run `npm init -y && npm i -D @playwright/test typescript yaml @types/node && npx playwright install chromium`, then copy from `${CLAUDE_PLUGIN_ROOT}/templates/`:
   - `playwright.config.ts` and `tsconfig.json` to the repo root,
   - `qa/` to `qa/`,
   - `scripts/qa-results.mjs` to `scripts/`,
   - `auth.setup.ts` to `tests/`.

   If a Playwright project exists, do not overwrite its config without asking. Tell the QA owner that the read-only guard, the roles and the results script work only with this config, `qa/` and `scripts/`.
6. Add `auth/`, `.env`, `results/`, `test-results/`, `playwright-report/` and `.playwright-mcp/` to `.gitignore`. Do not ignore `manual-results/` or `run-logs/`: they are shared through git.
7. Run `npx tsc --noEmit` and `npx playwright test --list`, and fix any setup error.
8. Tell the QA owner to run `npx playwright test --project=setup-<role> --headed` once for each role and sign in themselves to save the session.
