---
name: bug-report-format
description: The standard bug report format for the Saad QA Plugin (title, story/AC with exact quote, environment, steps, expected, actual, evidence, severity). Use whenever drafting a bug or an issue comment.
---

# Bug report format

Draft to `reports/bugs/<date>-<short-slug>.md`. Never post to the tracker unless `log_bug` is approved in chat.

```markdown
## <Title: what is wrong, where, in plain words>
**Story / AC:** <story ID> · <AC ID>   **Severity:** <Critical|High|Medium|Low>
**Environment:** <env name + URL> · <role/user type> · <company/tenant context if relevant>

**AC (<AC ID>):**
> <exact AC text>

**Rule (optional, if a global rule applies):**
> <exact rule text, with its ID>

**Preconditions:** <data that must exist>

**Steps to reproduce**
1. …
2. …

**Expected:** <what the AC/rule says should happen>
**Actual:** <what happens, with exact on-screen text in quotes>

**Evidence:** <screenshot/video file names, never a trace>
**Notes:** <pattern found, related bugs, what was ruled out>
```

## Rules

- One bug per distinct defect. Same root cause in many places: one bug that lists them all.
- Severity guide: Critical = data loss, security or blocks a release flow; High = main flow broken, no workaround; Medium = wrong result with a workaround; Low = display, wording, audit detail.
- Before drafting, search the tracker for an existing issue (read-only). If one exists, draft a comment instead.
- A requirement question (AC unclear, two sources disagree) is not a bug: put it in `reports/questions-for-ba.md` with both texts quoted.
- Retest comment format: `Retest <date> (<env>, <context>): <Fixed | Partly fixed | Not fixed>. <one line what works>. <one line what still fails>. Evidence: <files>.`
