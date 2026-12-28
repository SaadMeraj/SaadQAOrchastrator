---
name: ac-extraction
description: How to turn any epic, user story, BRD or client results sheet into the standard AC file (ac-schema.json). Use when reading requirements for a new epic or reconciling ACs between sources.
---

# AC extraction

Output: `data/<epic-id>-acs.json`, matching `${CLAUDE_PLUGIN_ROOT}/templates/ac-schema.json`.

## Steps

1. **Collect sources** from `qa-project.yml > requirements`: epic documents, global rule documents (e.g. a BRD of shared behaviours), the client's results sheet if any, and the tracker stories if they hold a copy of the ACs. Put each source's last-modified date in `last_modified`.
2. **Read every story and AC.** Keep the AC text exactly as written: no rewording, no merging, no fixing typos.
3. **Split compound ACs only where the source splits them.** If the client sheet splits AC-01 into AC-01.1 … AC-01.6, keep those IDs and texts; record the parent in `parent_ac`.
4. **Resolve references.** If an AC says "behaves per <global doc> Section B" or "relies on <rule ID>", add the referenced rule IDs to `references` and copy the referenced rule text into `data/<epic-id>-rules.json` once.
5. **Mark testability.**
   - `testable: "yes"`: can be tested now on a listed environment.
   - `testable: "partly"`: some parts can be tested now, others are blocked. Give `blocked_reason` for the rest. Under strict pass it cannot be Pass yet.
   - `testable: "blocked"`: depends on another epic, missing data or a role you don't have. Give `blocked_reason`.
   - `testable: "manual-only"`: needs human judgement (wording, look and feel, BA decision).
   - If this comes from developers' notes and was not checked on the test environment, say so in the totals.
6. **Client status.** If the client sheet has a status column (e.g. "Yes / Not yet"), copy it into `client_status` exactly.
7. **Reconcile.** When there are two sources, produce `data/<epic-id>-ac-diff.md`: new ACs, removed ACs, changed wording (old vs new quoted), split ACs. This is the first thing to show the QA owner.
8. **Count check.** Print totals by story and by testable state, and make sure the count matches the client sheet's row count if there is one.

## Pitfalls

- Tables in .docx often hold the ACs; read table cells, not just paragraphs.
- "Given/When/Then" may run across several lines; keep them together as one AC.
- Do not invent ACs from Figma or from your own idea of good behaviour. Put those in `data/<epic-id>-questions.md` as questions for the BA.
