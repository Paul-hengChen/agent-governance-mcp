# e713-served-texts

## Problem Statement

An agent reads the descriptions of tools, fields and prompts before it has read any rule, and after a refused write the gate's hint is all it has. Several of these texts, and about a dozen statements of `docs/agent-map.md`, say something else than the server does. After this change they say what the server does. Only texts change, and one start-up error of HTTP mode covers one more cause.

## User Stories

- As an agent in a role, I want the description of a tool or field to state the server's real behaviour, so that my first write is accepted.
- As an agent whose write was refused, I want the hint to name everything the gate checks, so that one correction is enough.
- As a person who runs HTTP mode, I want the error about a missing package to say how to repair my install, so that I can start the server.

## Acceptance Criteria

Ticket: docs/tickets/E713.md

- S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17

### Verification method

| method | scenarios |
|---|---|
| automated test | S1, S2, S3, S4, S5, S6, S7, S8, S10, S11, S12, S13, S14, all in `test/e713-served-texts.test.mjs` |
| command | S9, S15, S16, S17, all on `docs/agent-map.md` |

## Design

The change is two ready patches in `docs/discussions/2026-12-25-doc-check-and-readme-highlights/`. Their words are the contract beside the ticket and are not copied here. A word changes only for a reason that the review can check.

| patch | role that applies it | with task | files |
|---|---|---|---|
| `E713-tests.diff` | qa-engineer | T-E713-01 | 9 under `test/` |
| `E713.diff` | sr-engineer | T-E713-05 | 11 outside `test/` |

- Apply from the repository root: `patch --no-backup-if-mismatch -p1 < <file>`, never `git apply`, and once only. The first task of the role applies the whole patch; every later task of that role checks its own files against the ticket.
- No role applies both patches. sr-engineer does not change the tests.
- `dist/` is in neither patch. `npm run build` writes it; each build task takes the generated files of its own sources.
- After the build, `npm run agent-map` changes nothing: `E713.diff` already holds the generated blocks.
- The line numbers that `docs/agent-map.md` cites stay as the patch leaves them, also where a later merge moves a line. E717 brings them up to date.

### Which file makes a scenario true

| scenario | files |
|---|---|
| S1 | `prompts/sr-engineer.ts` |
| S2, S10 | `gates/registry.ts`, `tools/registry.ts` |
| S3, S4, S8 | `tools/registry.ts` |
| S5 | `tools/sync.ts`, `tools/drift.ts` |
| S6 | `gates/registry.ts` |
| S7 | `gates/registry.ts`, `tools/registry.ts`, `tools/gate-stats.ts` |
| S9 | `gates/registry.ts`, `docs/agent-map.md` |
| S11 | `gates/ac-execution.ts` |
| S12 | `tools/handoff-orchestrator.ts`, `tools/registry.ts` |
| S13 | `index.ts` |
| S14 | `tools/rag.ts` |
| S15, S16, S17 | `docs/agent-map.md` |

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| every description, hint, message and map statement of this ticket | the added lines of `E713.diff`, by reference | docs/tickets/E713.md, Context (*The change is ready*) and S1–S17 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Any name, enum, schema or error code.
- The two hints on visual evidence that ruling R34 of `docs/discussions/2026-12-17-post-split-process-review.md` keeps.
- The line numbers cited in `docs/agent-map.md` (E717).
- Every file outside the lane's owned column in `specs/fanout-e710-e717.md`.

## Dependencies / Prerequisites

- No ticket comes first. No open question: ruling R1 and *Settled while cutting* in `docs/discussions/2026-12-25-doc-check-and-readme-highlights.md` decide the behaviour. No external reference.
- Chain: qa-engineer → sr-engineer → code-reviewer, dispatch mode `feature`. No architect hop: the words are written, and no interface changes.
- Tried on a scratch copy of this tree with git left out. Tests patch alone: the build passes and 29 tests of the nine files are red for the texts (13 in the new file, 16 in the other eight), the start of qa-engineer's list of expected red tests. Both patches: all 29 are green, `npm run agent-map` changes nothing, and the full suite has no red test that the copy without the patches does not have too. The same 8 are red in both, because they need git or list tracked files, so this run says nothing about them; they passed in the run on the merged tree that the record describes. S9 (its text checks), S15, S16 and S17 hold on the patched map. No test outside the ticket's allowed paths needs an edit.
- Task size: at most 5 files and 300 lines a task; generated `dist/**` files go with their sources and are not counted. `test/e713-served-texts.test.mjs` is new and has 416 lines, so two tasks share it: T-E713-01 its lines 1–258 (helpers, S1–S7), T-E713-02 its lines 259–416 (S8, S10–S14). The patch creates it whole; it is committed whole with T-E713-02.
- `npm run check:agent-map` and `npm run check:no-comments` exit 0 at the end. Visual Structural Assertions are left out: the ticket has no design.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E713-01 | qa: apply `E713-tests.diff` once; check the first part of the new test file, lines 1–258 (S1–S7) | — | 1 | `test/e713-served-texts.test.mjs` |
| T-E713-02 | qa: check the second part of the new test file, lines 259–416 (S8, S10–S14) | T-E713-01 | 1 | `test/e713-served-texts.test.mjs` |
| T-E713-03 | qa: the texts pinned in the tests of the prompt list, the scenario record, the visual hints and the tool descriptions (S1, S6, S7, S8, S11) | T-E713-02 | 5 | `test/e178a-integrator-role.test.mjs`, `test/e424-ac-execution-exports.test.mjs`, `test/e424-per-scenario-acceptance.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/e441-tool-description-contracts.test.mjs` |
| T-E713-04 | qa: the texts pinned in the tests of the judge's evidence (S2, S6), and the list of expected red tests | T-E713-03 | 3 | `test/e448-judge-evidence-checks.test.mjs`, `test/e452-allowed-differences.test.mjs`, `test/e459-pass-evidence-rule.test.mjs` |
| T-E713-05 | sr: apply `E713.diff` once and build; gate hints, tool and field descriptions, the agent map (S2, S3, S4, S6, S8, S9, S10, S11, S12, S15, S16, S17) | T-E713-04 | 5 and their `dist/` files | `gates/registry.ts`, `gates/ac-execution.ts`, `tools/registry.ts`, `tools/handoff-orchestrator.ts`, `docs/agent-map.md`, `dist/**` |
| T-E713-06 | sr: the sr-engineer prompt, the messages of `tw_sync` and `tw_detect_drift`, the rule places of `tw_gate_stats` (S1, S5, S7) | T-E713-05 | 4 and their `dist/` files | `prompts/sr-engineer.ts`, `tools/sync.ts`, `tools/drift.ts`, `tools/gate-stats.ts`, `dist/**` |
| T-E713-07 | sr: the two errors on a missing package of HTTP mode (S13, S14) | T-E713-06 | 2 and their `dist/` files | `index.ts`, `tools/rag.ts`, `dist/**` |
