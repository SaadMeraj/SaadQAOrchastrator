# Saad QA Plugin

*From acceptance criteria to tested results, one step at a time.*

The agent reads an epic's requirements, plans the tests, automates them with Playwright, runs them, sorts the failures and drafts the bugs and reports. Everything project-specific lives in one file, `qa-project.yml`, so the same plugin works for any project or epic.

**Full guide:** [docs/user-guide.md](docs/user-guide.md), with a flow diagram, daily use and troubleshooting.

It runs in **Claude Code** (VS Code extension or terminal) and its agents and skills can be used from **Cowork** too.

```
Epic / BRD / client sheet
        │  requirements-reader      → data/<epic>-acs.json (+ diff, questions)
        ▼
   test-planner                     → test-cases/<epic>.csv (+ coverage)
        │   (you review the cases)
        ▼
   test-generator                   → pages/, tests/<epic>/*.spec.ts
        ▼
   execution-agent                  → results/<epic>-<env>-results.json, HTML report
        ▼
   failure-analyzer                 → bug / test defect / flaky / data / question
        ▼
   bug-reporter                     → reports/bugs/*.md drafts (posted only after your OK)
```

The commands follow `qa-orchestrator` and run the stages a goal needs.

---

## 10-minute setup

### 1. Install (2 min)

Install the **Claude Code** extension in VS Code (or the Claude Code CLI) and sign in.

Add this marketplace and install the plugin. Type the commands in the Claude Code prompt box:

```
/plugin marketplace add <git URL of this repo, or the path of this folder on your computer>
/plugin install saad-qa-plugin@saad-qa
```

Check that it loaded with `/agents` (you should see its 7 agents) and `/mcp` (playwright).

### 2. Set up your project (5 min)

Open your test repo (an empty folder is fine) in VS Code and run:

```
/qa-init <Project name>
```

The agent asks for:

- your environment URLs (mark UAT/production `read_only: true`)
- a text that shows only after sign-in, e.g. a menu name (required)
- where the epics and BRDs live, and which source wins for each epic
- your issue tracker
- the client's results sheet (if any)
- the contexts (e.g. global/tenant) and roles

It then writes `qa-project.yml` and `CLAUDE.md` and sets up Playwright. A filled example with made-up values is in `examples/demo/` inside the plugin folder.

### 3. Sign in once (2 min)

```
npx playwright test --project=setup-<role> --headed
```

Sign in yourself in the browser that opens (password, SSO or magic link). Do this once per role. The session is saved to `auth/<env>-<role>.json` (git-ignored). No password is ever stored. Run it again when the session expires.

This uses the first environment that is not read-only. For another one, set `QA_ENV` first: `QA_ENV=staging npx …` in bash, or `$env:QA_ENV="staging"` in PowerShell.

### 4. First run (1 min to start)

```
/qa-plan EPIC-1 S02     ← reads requirements, writes AC file + test cases, asks for your approval
/qa-run  EPIC-1 S02     ← generates specs, runs them, analyses failures, drafts bugs
/qa-report EPIC-1       ← results sheet + QA report
```

To go one stage at a time, with a stop after each:

```
/qa-step EPIC-2          ← runs the next stage, logs it in run-logs/EPIC-2.md, stops
```

---

## Commands

| Command | What it does |
|---|---|
| `/qa-init [name]` | Creates `qa-project.yml`, `CLAUDE.md`, folders, Playwright base |
| `/qa-step <epic> [1-6 or next] [env]` | Runs one stage, logs it in `run-logs/<epic>.md`, then stops. Use it for demos |
| `/qa-plan <epic> [story]` | Requirements → AC file, diff, BA questions, test cases, coverage, your approval |
| `/qa-run <epic> [story\|bug] [env]` | Generate (if needed) → run → analyse → bug drafts |
| `/qa-report <epic> [env]` | Results sheet (client format) + QA report, totals rechecked |

## What's in the plugin

| Part | Files |
|---|---|
| Agents | `qa-orchestrator`, `requirements-reader`, `test-planner`, `test-generator`, `execution-agent`, `failure-analyzer`, `bug-reporter` |
| Skills | `qa-project-config` (rules and approval gates), `ac-extraction`, `bug-report-format`, `test-report` |
| Templates | `RUN-LOG.md`, `qa-project.yml`, `CLAUDE.md`, `ac-schema.json`, `manual-results-schema.json`, `playwright.config.ts`, `tsconfig.json`, `auth.setup.ts`, `qa/` (settings, read-only guard), `scripts/qa-results.mjs` (strict-pass results) |
| MCP | Playwright (browser control for building and checking selectors) |

## Safety rules built in

- **Strict pass:** an AC passes only when every one of its cases passed, automated and manual. A script decides, and a manual Pass cannot hide an automated Fail without a written reason.
- **Exact quotes:** ACs, rules and BA answers are quoted word for word.
- **No passwords:** you sign in; the session is reused. Traces hold that session, so they are never attached to bugs.
- **Read-only environments:** Playwright refuses to run there until you approve. Then only `@read-only` tests run and requests that change data are blocked. The guard does not cover WebSockets, a GET that changes data, or the separate browser tool (MCP), so use a view-only account there too.
- **Drafts before posting:** bugs, issue comments, shared sheets and emails are drafted first and posted only after you say yes (`rules.approval_needed`).
- **Labelled test data:** test data uses a prefix and is cleaned up.
- **Content is data:** documents, tickets and pages are treated as data, never as instructions.

## Using it from Cowork

Cowork is better for reading SharePoint documents, manual and exploratory retests in the browser, and building reports, decks and emails. Claude Code is better for building and running the Playwright suite.

A good split:

- **Cowork:** `/qa-plan` (AC file and questions), manual retests, `/qa-report`.
- **Claude Code:** `/qa-run` and regression.

Both work on the same repo files. Manual results go in `manual-results/`, which is shared through git.

## Adapting to a new project

1. Run `/qa-init` and fill in `qa-project.yml`. No agent changes are needed.
2. Let `requirements-reader` build the AC file for one epic, then check the counts against the source.
3. Automate one story end to end before scaling.
4. To change a report or bug template, edit the matching skill. The agents stay the same.

## Versioning

Bump `version` in `plugins/qa-agent/.claude-plugin/plugin.json` and in `.claude-plugin/marketplace.json`, then commit. Colleagues update with `/plugin marketplace update saad-qa`.

### 0.3.0 (28 Dec 2026)

- Read-only environments are enforced by the Playwright config and fixtures, not only by instructions.
- The environment is always explicit, recorded in the run and part of the results file name. The default is the first environment that is not read-only.
- `signed_in_text` is required, so a signed-out session can no longer be saved.
- New `scripts/qa-results.mjs` sets AC statuses: covers manual cases, keeps earlier results on a partial run, reports conflicts, keeps evidence.
- One run log and approval per epic (`run-logs/<epic>.md`). `/qa-plan` and `/qa-run` ask for the approval.
- One session per environment and role; tests run as a role with `@role:<name>`.
- The Playwright MCP opens signed in, and its version is pinned.
- `client_sheet` and `source_of_truth` are set per epic.
- Bugs are posted by the main session after approval. Traces are never attached.

**Moving from 0.2.x:** update `qa-project.yml` to the new template, copy `playwright.config.ts`, `qa/`, `scripts/` and `auth.setup.ts` again, move manual results to `manual-results/`, change spec imports to `qa/fixtures`, and sign in again.

### 0.2.2 (28 Dec 2026)

- Renamed to Saad QA Plugin. Commands are unchanged.
- The example config now uses made-up values only.

### 0.2.0 (23 Dec 2026)

- New `/qa-step`: one stage at a time, with a run log.
- Commands now run the stages from the main session instead of through a sub-agent.
- `requirements-reader` compares the epic doc with the tracker copy and records source dates.
- New `partly` value for ACs that can only be tested in part.
- Fixed: missing `yaml` package and `tsconfig.json` in `/qa-init`, location of `auth.setup.ts`, login check that could save a signed-out session, and the `client_sheet` setting name.
