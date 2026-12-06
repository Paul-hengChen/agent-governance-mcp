# e510-open-task-sibling

## Problem Statement

All tickets of a batch lane share one task ledger, `.current/<lane>/tasks.md`. At a code-reviewer PASS the server
rejects the write `PASS_TASKS_INCOMPLETE` while any open row of that ledger is not in `completed_tasks`:
`listOpenFeatureTasks` (`gates/open-tasks.ts`) lists every open row regardless of the feature, and rows carry no
feature marker. So when one ticket of a lane stops with open rows, every other ticket of that lane fails its PASS.
Ruling R7 (`docs/discussions/2026-12-05-e505-e510.md`): a row whose id has the form `T-<ticket>-NN` is skipped when
`<ticket>`, lower-cased, is not one of the hyphen-separated parts of the lower-cased `active_feature`; every other
row counts as today.

## User Stories

- As a batch lane, I want a stopped sibling ticket's open rows to be ignored at another ticket's PASS, so that one
  stopped ticket does not block every other ticket of the lane.
- As a maintainer, I want the passed ticket's own open rows, and rows whose id carries no ticket part, to keep
  blocking the PASS, so that the open-task check still guards the feature being signed off.

## Acceptance Criteria

Ticket: docs/tickets/E510.md

Scenarios: S1, S2, S3, S4, S5 (one AC each, ids and meaning as in the ticket; the ticket file is the contract).
The ticket's `## Added during build` section is empty at cut time. Every scenario carries
`Verification: automated test`.

- **AC1** — S1.
  proof: `node --test test/e510-open-task-sibling.test.mjs` — the S1 test passes.
- **AC2** — S2.
  proof: `node --test test/e510-open-task-sibling.test.mjs` — the S2 test passes.
- **AC3** — S3.
  proof: `node --test test/e510-open-task-sibling.test.mjs` — the S3 test passes.
- **AC4** — S4.
  proof: `node --test test/e510-open-task-sibling.test.mjs` — the S4 test passes.
- **AC5** — S5.
  proof: `node --test test/e510-open-task-sibling.test.mjs` — the S5 test passes.

Each scenario is tested end to end through `handleUpdateState` in file mode (`FileHandoffStorage`), with the
ledger at `.current/e900/tasks.md` so `featureLaneLedger` arms for `active_feature: e900-e902-fix`. The ticket's
Context also requires, and the tests check: `test/e247-pass-tasks-incomplete.test.mjs` passes unchanged
(including its direct two-argument call `listOpenFeatureTasks(rows, new Set())`), and the `PASS_TASKS_INCOMPLETE`
hint text stays byte for byte as pinned in `test/e448-judge-evidence-checks.test.mjs`.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| PASS_TASKS_INCOMPLETE hintStatic (unchanged) | today's `hintStatic` in `gates/registry.ts`, byte for byte | docs/tickets/E510.md Context |
| PASS_TASKS_INCOMPLETE rejection text (unchanged format) | `⛔ PASS_TASKS_INCOMPLETE: <ids>. Lane ledger <path> has open task(s) not in completed_tasks. <hintStatic>` — only the listed ids change (skipped rows are no longer listed) | docs/tickets/E510.md S2–S4 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Design constraints (binding for qa-engineer and sr-engineer; no architect hop)

1. **Predicate** (`gates/open-tasks.ts`): `listOpenFeatureTasks` gains an optional third parameter, the active
   feature name. When it is given, a row is skipped when its id has the form `T-<ticket>-NN` (literal `T-`; the
   ticket part is letters, then a digit, then letters or digits, matched without regard to case; `NN` is one or
   more digits; the whole id must match) and the lower-cased ticket part is not one of the hyphen-separated parts
   of the lower-cased feature name (whole-part equality, never a prefix test: S5). Every other row counts as today:
   ids not of that form (`T-1`), and ids whose ticket part has a hyphen. When the parameter is omitted, the
   function returns exactly what it returns today (e247's direct call). The module stays pure; post-PASS role-row
   exemption, dedup and ledger order are unchanged.
2. **Wiring** (`tools/handoff-orchestrator.ts`, `PASS_TASKS_INCOMPLETE` step): the existing literal
   `listOpenFeatureTasks(...)` call passes `parsed.active_feature` as the third argument. The step's comment may
   name the sibling-ticket skip. Rejection text and `gate("PASS_TASKS_INCOMPLETE").hintStatic` unchanged.
3. **Registry untouched**: `gates/registry.ts` is outside the owned set and needs no change — its `armCondition`
   (`status=PASS && featureLaneLedger().armed && listOpenFeatureTasks() non-empty; FileHandoffStorage only`) stays
   true, and its camelCase names stay literally present in the orchestrator (`test/error-code-contract.test.mjs`).
   No gate added or removed; pipeline order unchanged (`test/e35-pipeline-order.test.mjs`).
4. **Rebuild**: `dist/gates/open-tasks.*` and `dist/tools/handoff-orchestrator.*` rebuilt and committed with the
   source.

## Planning grep (test impact)

Grepped `test/` for `listOpenFeatureTasks` and `PASS_TASKS_INCOMPLETE`. `test/e247-pass-tasks-incomplete.test.mjs`
uses ids `T-1`/`T-2`/`A`–`C` (no ticket part) and a two-argument direct call: unaffected by constraint 1.
`test/e448-judge-evidence-checks.test.mjs` pins the hint (unchanged). `test/e35-pipeline-order.test.mjs`,
`test/e462-stale-comments-wording.test.mjs`, `test/error-code-contract.test.mjs`,
`test/e431-test-first-server-path.test.mjs`, `test/e453-served-text-v5.test.mjs`,
`test/e380-qa-suite-result-sop.test.mjs` read names, order or served prose, none of which changes. No test outside
`test/e510-*.test.mjs` is expected to go red.

## Out of Scope

- When the check arms (`featureLaneLedger`).
- Task rows recording their feature.
- Served prose (`content/skill-code-reviewer.md` "`completed_tasks` lists every feature task") and
  `docs/architecture.md` — still accurate, outside the owned set.
- Reopening ruling R7 or any other ruling.
- Release bookkeeping (version, CHANGELOG, backlog done-marking): release-engineer, post-PASS.

## Dependencies / Prerequisites

E509 (same write-path file) is merged on this branch's base (`6825bd81`, merged via PR #281). Wave 4 of
`specs/fanout-merged-waves.md`, lane e510. No design file (mode = no-design), so Visual Structural Assertions are
omitted. No question was batched: ruling R7 and the ticket's Context settle every behaviour S1–S5 cover; the
parameter name is an interface detail left to sr-engineer.

## Tasks

- [ ] T-E510-01 [P0] qa-engineer: write S1–S5 as tests in `test/e510-open-task-sibling.test.mjs` through `handleUpdateState` in file mode (S1, S2, S3, S5 red before the build; S4 green today), plus the e247 two-argument unchanged-return check and the hint byte-pin | depends_on: none
- [ ] T-E510-02 [P0] sr-engineer: implement constraints 1–2 in `gates/open-tasks.ts` and `tools/handoff-orchestrator.ts`, rebuild their `dist/` files, all of `test/e510-*` plus the full suite green | depends_on: T-E510-01

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E510 | PASS-time open-task check skips `T-<ticket>-NN` rows whose ticket is not a whole hyphen part of `active_feature`; own-ticket rows, the lane's first ticket, and ids without a ticket part still block (S1–S5); hint unchanged; e247 unchanged | — | 5 | `gates/open-tasks.ts`, `tools/handoff-orchestrator.ts`, `dist/gates/open-tasks.*`, `dist/tools/handoff-orchestrator.*`, `test/e510-*.test.mjs` | — |

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered. One ticket in one lane; predicate and its one call site are one change.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references (no URL, design link or outside ticket in the ticket or ruling R7).
- Question Batch / Ambiguity: none open. R7 fixes the rule; S3 fixes ids without a ticket part; S4 fixes the lane's
  own first ticket; S5 fixes whole-part matching.
- Architect: not needed (two source files, no data model, schema or API change).
- Cut-Approval: batch lane. PM does not set `cut_approved` (Task-dispatched); the manifest tier decides against
  `specs/fanout-merged-waves.md` lane row e510.
