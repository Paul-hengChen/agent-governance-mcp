# e642-stale-test-cleanup-test

## Problem Statement
The stale-test audit (`docs/discussions/2026-12-03-stale-test-audit.md`, rulings R4, R6, R7, R9, R10, R12, R15) found tests in four files that pin duplicated facts (gate count, pipeline order, schema versions), compare source-comment text, freeze a whole SOP or an error-code mapping, compute their own local booleans, or assert that removed things are absent. These four files were held back because E631 and E633 also edit them; both are merged. E642 removes or corrects the listed tests. Test-only: no product code changes.

## User Stories
- As a maintainer, I want each fact pinned by exactly one canonical test, so that a legitimate count or version bump turns one test red, not several.
- As a maintainer, I want no test to depend on comment text or a frozen copy of a closed ticket's text, so that the suite fails only on behaviour.

## Acceptance Criteria
Ticket: docs/tickets/E642.md

Scenarios: S1, S2, S3, S4, S5 (S5 is under `## Added during build`).

The ticket's `## Per-file test actions` list is the contract for which tests and assertions change. The tables below only relocate it to the lane base; they add no action.

### Current locations (lane base `463161f7`)

Line numbers are those of the unedited files. Delete from the bottom of a file upward, or locate by title and assertion text.

`test/context-budget.test.mjs` (1226 lines; same line numbers as the ticket)

| ticket line | current line | located by | action |
|---|---|---|---|
| 224 | 224 | `"fence markers themselves must be removed"` in "AC3: lite (stripped) constitution OMITS chain-only sections" | delete the assertion; the `CHAIN_MARKERS` loop stays |
| 823 | 822-823 | comment above `P2_S1_ANTISWEEP_SENTINELS` | delete the "Span-B fences" wording |
| 827 | 826-827 | comment above `P2_S4_ANTISWEEP_SENTINELS` | delete the "S2 (qa_round loop)" wording |
| 1214-1219 | 1214-1219 | WHY comment of "AC-P2-6: non-visual §4 …" | delete the qa_round / Span-A / Span-B reasoning; title at 1213 unchanged |

`test/e431-test-first-server-path.test.mjs` (954 lines)

| ticket line | current line | located by | action |
|---|---|---|---|
| 782-783 | 782-783, title 781 | "AC16 (E591): a v15 handoff migrates to schema 18 …; versions pinned" | delete both `CURRENT_VERSIONS` assertions; drop "; versions pinned" from the title |
| 819 | 819 | "AC17 (E612): registry has 27 entries …" | new title without the entry count, the removed codes and the pipeline; keep HOP_CAP 14 |
| 820 | 820 | `GATE_REGISTRY.length, 27` | delete |
| 821-824 | 821-824 | `const codes` and the `for (const gone of …)` loop | delete |
| 836-839 | 837-839 | `registrySrc` and its two assertions | delete; `documentedInProse` at 836 stays |
| 841-850 | 841-850 | `UPDATE_STATE_GATE_PIPELINE.map((s) => s.name)` | delete |
| orphans | 23, 27 | imports of `CURRENT_VERSIONS`, `UPDATE_STATE_GATE_PIPELINE` | delete |
| keep | 774, 825-836, 851, 853-855 | `doesNotMatch(text(r), /REVIEWER_…/)`, the two registry entries, `HOP_CAP_EXPORTED, 14`, the `const HOP_CAP = 14;` lookup | untouched |

`test/e462-stale-comments-wording.test.mjs` (745 lines)

| ticket line | current line | located by | action |
|---|---|---|---|
| 309-314 | 309-314 (with `GONE` 293-307 and the section comment 289-291) | "AC1 no stale old-chain phrase remains …" | delete |
| 316-322 | 316-320 | "AC1 tools/registry.ts comments name the build-entry edge …" | delete |
| 324-360 | 322-352 | "AC1 kept text (E591): HOP_CAP declaration, …" | delete the whole test |
| 362-369 | 354-361 | "AC1 no line containing chain_path is added or changed …" | delete |
| 375-381, first assertion | 370, title 367 | `OLD.resumeTernary` in "AC2 the two resume_of ternaries are gone …" | delete the assertion and `OLD.resumeTernary` (64); title keeps only "both consumers read parsed.resume_of"; 371-372 stay |
| 631-639 | 623-631 | "AC4 gate count stays 27 (E612) …" | delete; `GATE_REGISTRY` leaves the import at 38, `gate` stays |
| 691-702 | 683-694 | "AC6 no other line of the SOP changes …" | delete, with `OLD.done` (60) |
| 712-753 | 696-745 | AC9 section comment, `commentText`, `commentBlockAt`, the two AC9 tests and the comment at 734-735 | delete, with `norm` (215) |
| 75-209 | 67-209 | "Frozen cut-base text" section: `FROZEN_TR_VISUAL_CAP_COMMENT`, `FROZEN_REG_MAPPING_COMMENT`, `FROZEN_TOUCHED_FILES`, `FROZEN_CHAIN_PATH_LINES`, `FROZEN_SW_SOP` and their comments | delete |
| orphans | 2 ("stale old-chain comments"), 8-12, 57 ("and to rebuild the expected lines") | header and `OLD` comments that describe the deleted tests | delete that wording |

`test/visual-gate-e2e.test.mjs` (410 lines)

| ticket line | current line | located by | action |
|---|---|---|---|
| 6-14 | 6-14 | header from "E435: computeNewRound loses its qa slot" on | delete; the header words at 2 and 4-5 about the round sentinel, round persistence, AC-6, AC-7, `computeNewRound`, `writeState` and readback go with the deleted tests |
| 114-127 | 114-127 (section comment 112) | "AC-6 (E591): Round 6 sentinel has no counter to read …" | delete |
| 129-151 | 129-142, 144-151 | the two "AC-6: Round 6 sentinel — …" tests | delete |
| 155-194 | 155-173, 175-192 (section comment 153) | the two "AC-7 (E591): …" tests | delete |
| 221-228 | 221-228 | "AC-10 (E591): … computeNewRound on PM re-entry …" | delete |
| orphans | 24, 31-35 | imports of `computeNewRound`, `parseHandoff`, `writeHandoffState`, `resetSession`, `markStateRead` | delete |
| keep | 196-208, 210-219, 392-410 | "AC-10 (E591): … no visual round cap …", "AC-10: … PM reset …", "v3.16.0 AC-9: …" | untouched |

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | test-only change; no user-facing string introduced or changed |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any product code (`tools/`, `gates/`, `schema/`, `prompts/`, `bin/`, `scripts/`, `content/`, `dist/`) and any other test file.
- Tests and assertions not on the ticket's list. Two of them hold a literal version and stay: `EVIDENCE_SCHEMA_CURRENT, 4` (e462:526, the evidence schema, which R4's canonical schema-version test does not cover) and `/^schema_version: 18$/m` on a written handoff (e431:426, 810, behaviour of the migration). S1's command matches neither.
- `OLD.evidenceCovers` (e462:62): already unused before this ticket, so not an orphan of it.

## Dependencies / Prerequisites
- E631 and E633 are merged into the lane base `463161f7`.
- S1 and S2 fail on the unedited files, and every hit is on the ticket's list: S1 hits e431:782, 783, 820 and e462:84, 135, 143-149, 339, 341, 360, 627, 686, 693; S2 hits visual-gate-e2e:114, 129, 144, 155, 175. `test/context-budget.test.mjs` has no S1 hit; its actions are covered by S5.
- Trial of the full list on a scratch copy of the lane base: S1, S2, S3 (121 tests) and S5 exit 0, and the tests that read these files' text or hold the kept canonical facts pass (e269, e435, e516, e517, e538, render-structure, error-code-contract, e35, schema-versions). S4 was not run there.
- E633 S3 (done) must keep passing: `HOP_CAP_EXPORTED, 14` stays in e431 and `VISUAL_BASELINES_REQUIRED MUST appear` stays in visual-gate-e2e. Its command exits 0 on the trial copy.
- No `Verification: test` line in `docs/tickets/` names a test in these four files (519 test-form lines checked), so no done ticket needs an R19–R21 update.
- Stale comments are deleted, not rewritten (R9; `content/const-15-core-tail.md` *Comment discipline*). After each deletion, remove what it leaves unused in the same file and confirm "no other use" first.
- Chain: pm → qa-engineer (T-E642-01..03) → sr-engineer (T-E642-04) → code-reviewer. No architect: test files only, no module, data-model or API change. No test is expected red; qa-engineer records `qa_reports/no-new-test_e642-stale-test-cleanup-test.txt`.
- Task split: the e462 edit alone is about 300 lines, so it is two tasks; they share that file and run serially (serial — shared layer).
- Resource Audit: zero external references. No design file.

## Cut

| id | desc | depends_on | est. files | touches |
| --- | --- | --- | --- | --- |
| T-E642-01 | qa-engineer: e462 part 1 — delete the four AC1 tests with `GONE` and the visual-cap, mapping, touched-files and chain_path constants; drop the ternary assertion and fix that AC2 title; `node --test` the file | none | 1 | `test/e462-stale-comments-wording.test.mjs` |
| T-E642-02 | qa-engineer: e462 part 2 — delete the AC4 gate-count test, the AC6 freeze with `FROZEN_SW_SOP`, both AC9 tests with their helpers, and the orphans and header wording; `node --test` the file | T-E642-01 | 1 | `test/e462-stale-comments-wording.test.mjs` |
| T-E642-03 | qa-engineer: apply the list to e431, visual-gate-e2e and context-budget, drop orphans; write the no-new-test record; run S1, S2, S3, S5 | T-E642-02 | 3 | `test/e431-test-first-server-path.test.mjs`, `test/visual-gate-e2e.test.mjs`, `test/context-budget.test.mjs` |
| T-E642-04 | sr-engineer: confirm nothing to build (test-only ticket); run `npm test` (S4) and `node scripts/check-scenario-tests.mjs --results <file>` per `docs/lane-protocol-addendum.md` §3, expect exit 0 | T-E642-03 | 0 | — |
