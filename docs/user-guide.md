# Saad QA Plugin user guide

Dec 28, 2026 · Saad

Saad QA Plugin takes an epic from acceptance criteria (ACs) to tested results in Claude Code. It reads the requirements, writes test cases, automates them with Playwright, runs them, sorts the failures, and drafts bugs and a report. This guide covers version 0.3.0.

**Status:** the Playwright setup and results script were tested against a dummy app. The agents and slash commands have not had a live run yet, so start with a trial on a QA environment.

## What it does

Each epic goes through six stages. You approve the test cases at stage 3, and nothing is posted to a tracker without your yes.

![Flow for a new story: the plugin reads requirements, plans, runs tests, analyses failures and reports. You approve the test cases, test the manual cases and approve bug drafts.](images/test-flow.png)

The blue boxes on the right are your part. The table lists who runs each stage and what it leaves behind.

| Stage | Who | Result |
|---|---|---|
| 1. Read requirements | requirements-reader | AC file, differences between sources, questions for the BA |
| 2. Plan tests | test-planner | Test cases (CSV) and a coverage table |
| 3. Approve | You | Approval recorded in the epic's run log |
| 4. Automate and run | test-generator, execution-agent | Playwright specs, results file, HTML report |
| 5. Analyse failures | failure-analyzer, bug-reporter | Each failure classified, bug drafts |
| 6. Report | test-report skill | QA report and a filled copy of the client sheet, if there is one |

Everything specific to a project lives in one file, `qa-project.yml`. The plugin itself stays the same for every project.

## Set up

You need Claude Code (VS Code extension or CLI), Node.js, and a test repo, which can be an empty folder.

### 1. Install the plugin

Type these in the Claude Code prompt box:

```
/plugin marketplace add <git URL of the plugin repo, or its folder path>
/plugin install saad-qa-plugin@saad-qa
```

Then check that `/agents` lists its 7 agents and `/mcp` lists playwright. If you host the plugin in git, the `.claude-plugin` folder must be at the top of the repo.

### 2. Configure the project

Open the test repo and run `/qa-init <project name>`. It asks for the details below, then creates the config, the folders and the Playwright base.

| Setting | What to give |
|---|---|
| Environments | Name and URL of each. Mark UAT and production `read_only: true` |
| `signed_in_text` | Text that shows only after sign-in, such as a menu name. Required |
| Epics | Document link, client sheet (if any), and which one is the source of truth |
| Roles | One entry per type of test user. The first is the default |
| Tracker | GitHub, Jira, Azure DevOps or none |

### 3. Sign in once per role

```
npx playwright test --project=setup-<role> --headed
```

Sign in yourself in the browser that opens. The session is saved in `auth/`, which git ignores, and no password is stored. Run the command again when a session expires.

This uses the first environment that is not read-only. To sign in to another one, set `QA_ENV` first: `QA_ENV=staging npx …` in bash, or `$env:QA_ENV="staging"` in PowerShell.

Signing in to a read-only environment also needs `QA_READ_ONLY_OK` set to the same name, for example `QA_ENV=uat QA_READ_ONLY_OK=uat npx …`.

## Daily use

Most work is three commands: plan, run, report. The epic ID always comes first.

| Command | What it does |
|---|---|
| `/qa-plan EPIC-1 S02` | Reads the requirements, writes the test cases and asks for your approval |
| `/qa-run EPIC-1 S02 qa` | Writes missing specs, runs them, analyses failures and drafts bugs |
| `/qa-report EPIC-1 qa` | Builds the QA report and fills a copy of the client sheet |
| `/qa-step EPIC-1 next` | Runs one stage, logs it and stops. Good for demos |

The story ID and environment are optional. Without an environment, the first one that is not read-only is used.

### Example: a new story

1. Run `/qa-plan EPIC-1 S02`. Read the coverage summary and send the questions to the BA.
2. Approve the cases in chat, or ask for changes.
3. Run `/qa-run EPIC-1 S02 qa`. Review the failures and the bug drafts.
4. Say which drafts to post. Only those are posted.
5. Test the manual cases and tell the agent the result of each one.
6. Run `/qa-report EPIC-1 qa`.

### Retests

For a bug, run `/qa-run EPIC-1 <bug ID> qa`. If the bug has no automated test, the agent reproduces it by hand and drafts a retest comment.

### Where files go

| Folder | Contents | In git |
|---|---|---|
| `data/`, `test-cases/` | ACs, rules, questions, test cases | Yes |
| `tests/`, `pages/` | Playwright specs and page objects | Yes |
| `manual-results/`, `run-logs/` | Manual results, and one log with approval per epic | Yes |
| `reports/` | Reports and bug drafts | Yes |
| `results/` | Run results and screenshots | No |
| `auth/` | Saved login sessions | No, never share |

The files in git can hold client requirements and data, so keep the test repo private.

## How results are decided

A script, `scripts/qa-results.mjs`, sets every AC status, so neither the agents nor the tester mark an AC by hand. An AC passes only when all its cases passed, automated and manual.

| Status | When |
|---|---|
| Fail | At least one case failed |
| Can't test yet | The AC is fully or partly blocked, or a case is skipped with a reason |
| Not run | A case has not been run, or no case covers the AC |
| Pass | Every case passed |

- **Manual against automated:** if they differ and one is Fail, the AC is Fail. You can overrule this by giving a written reason. It stops counting when the test runs again on a later day.
- **Flaky tests:** a failed test is run once more. If it then passes, it stays Fail and is marked flaky.
- **Partial runs:** only the cases that ran are updated. Other results stay as they were.
- **Environments:** each one has its own results file, so QA and UAT results never mix.

## Safety rules and their limits

Read-only environments are protected by code. The other rules are instructions the agents follow, so check their work.

**Enforced by code**

- Playwright refuses to run on a read-only environment until you approve that run.
- After approval, only tests tagged `@read-only` run, and requests that change data are blocked.
- An unknown environment name stops the run.
- A session is saved only if the signed-in text is on the page.

**Followed by the agents**

- Bugs, comments, shared sheets and emails are drafted first and sent only after your yes.
- ACs, rules and BA answers are quoted word for word.
- Test data gets a prefix and is cleaned up.
- Playwright traces are never attached to bugs, because they contain the login session.

### What the read-only guard does not cover

- The separate browser tool (Playwright MCP) that agents use to look at pages
- WebSocket messages
- GET requests that change data
- Specs that don't import `test` from `qa/fixtures`, or that open their own browser context

Use a view-only account on UAT and production as well.

## Troubleshooting

| Message or symptom | What to do |
|---|---|
| Not signed in as "…" | Sign in again with the command shown in the message |
| `signed_in_text` is missing | Set it in `qa-project.yml` to text that shows only after sign-in |
| "uat" is read-only. Nothing was run | Expected. Approve the run in chat if you want read-only checks there |
| Blocked POST … is read-only | If the request only reads data, add its URL pattern to `read_only_allow`. Otherwise the test doesn't belong on that environment |
| Unknown environment | Use a name listed under `environments` |
| Error reading storage state from … `auth/mcp.json` | Sign in as the first role on an environment that is not read-only |
| `results/last-run.json` not found | Run the tests without the `--reporter` option |
| A test matches no test case and was ignored | Start the test title with a case ID from the CSV, such as `TC-014` |
| An AC is Not run although its tests passed | A manual case is still open. The note names it |

## Version 0.3.0

This version moves the most important safety and results rules from instructions into code.

**What changed**

- Read-only environments are enforced by the Playwright config.
- The environment is part of every run and every results file name.
- A script decides AC statuses.
- Each epic has its own run log and approval.
- Each role has its own login session.
- The client sheet and source of truth are set per epic.

**What was tested**

| Part | Tested |
|---|---|
| Plugin structure (Claude Code validator) | Passed |
| Read-only guard, environments, sign-in check, roles | Passed on a dummy app |
| Results script: strict pass, conflicts, flaky, partial runs | Passed on a dummy app |
| Agents and slash commands in a live session | Not yet |

### Moving a project from 0.2.x

1. Update `qa-project.yml` to the new template.
2. Copy `playwright.config.ts`, `qa/`, `scripts/` and `auth.setup.ts` from the plugin's `templates` folder again. `auth.setup.ts` goes in `tests/`.
3. Move manual results to `manual-results/<epic>.json`.
4. Change the imports in your specs to `qa/fixtures`.
5. Record the approval for each epic in `run-logs/<epic>.md`.
6. Sign in again for each role.
