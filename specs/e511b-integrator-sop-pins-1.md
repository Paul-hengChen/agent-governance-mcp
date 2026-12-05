# e511b-integrator-sop-pins-1

Ticket: docs/tickets/E511b.md

## Problem Statement
Five test files pin more than the rule they check for the served files `content/skill-integrator.md`,
`content/skill-conductor.md` and `docs/lane-protocol.md`: total line counts, fixed line indexes, and a test title
naming a line count. Once the ticket that wrote each pin closed, the pin guards no rule and only turns red on any
later edit. This ticket rewrites those pins in the five test files only, under the settled rulings R1-R15 of
`docs/discussions/2026-12-05-e511.md` (not reopened here).

## User Stories
- As a lane editing a served SOP file, I want the tests to check the rule sentences and not the line layout, so that
  an unrelated insert or a new section does not turn unrelated tests red.

## Acceptance Criteria
Ticket: docs/tickets/E511b.md

Scenarios: S1, S2, S3 (no `## Added during build` scenarios; none appended at the cut).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | test-only ticket; no served or user-facing string is introduced or changed |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any edit to `content/**`, `docs/lane-protocol.md` or any other served file (R4).
- Pins on files other than the three served files, except the e410 rows and line-count test the ticket's Context
  table names explicitly (R1, R6).
- Other lanes' ticket files, `specs/fanout-*.md`, `NEW-TICKETS.md`, `package.json`, `package-lock.json`,
  `CHANGELOG.md`.
- Release bookkeeping (version bump, CHANGELOG, backlog done-marking): release-engineer, post-PASS.

## Dependencies / Prerequisites
- Rulings R1-R15 of `docs/discussions/2026-12-05-e511.md` are settled; no question batch, no open choice.
- Resource audit: the ticket names no external reference (no URL, design source or tracker link). `external_refs`
  omitted.
- Not design-armed (no `design/<feature>.md`); no visual arm, no Visual Structural Assertions.
- Done-ticket verification lines (R11, R14): the only test title naming a removed assertion is the e472 test
  `S1, S2 in-place: ... keeps 269 lines, ...`. `docs/tickets/E472.md` names only its S1 and S2 tests, so no
  verification line changes. `docs/tickets/E466.md` (S8) and `docs/tickets/E473.md` (S1-S4) name titles that carry
  no line count or line number and are not renamed. qa-engineer re-checks this if a further title is renamed and,
  only then, updates that one `Verification: test` line.
- Hygiene boundary: `test/e234-hygiene-scan.test.mjs` scans the tracked tree; no absolute path or full host URL in
  any new text (tests, evidence, review reports).
- S1 runs on the committed tree (`git archive HEAD`): the coordinator commits before code-reviewer runs it.

### PM probe (2026-12-05, lane base, before any change)
- Full suite `node scripts/test-lock.mjs -- npm test`: exit 0, 5177 tests, 5174 pass, 0 fail, 3 skipped. No red
  test in any file, owned or forbidden.
- S1 command on the base tree (expected red, the readers this ticket rewrites):
  - `test/e410-task-alias-content-tail.test.mjs` — `AC2: each site carries its new span, ...` (fixed line index,
    expected) and `AC2: each edited file keeps its line count` (line count, expected; deleted by this ticket).
  - `test/e466-integrator-sop.test.mjs` — `S8: ...` (line count, expected).
  - `test/e472-integrator-merge.test.mjs` — `S1, S2 in-place: ... keeps 269 lines, ...` (line count, expected).
  - `test/e473-close-before-finish.test.mjs` — `S1 — The integrator SOP closes windows before finishing: ...`
    (line count, expected).
  - `test/e443a-integrator-sop.test.mjs` — green under S1 (its :90 line-count compare is relative to a reverted
    copy); still removed per R2.
  - No newly found red.

### Chain
v5 main chain, test-only ticket: qa-engineer rewrites the tests per scenario (no new red; expected-red manifest
`qa_reports/expected-red_e511b-integrator-sop-pins-1.txt` records "none — test-only rewrite, base suite green");
sr-engineer confirms nothing to build and runs S1 and S3; code-reviewer judges, runs the S2 reverse check, writes
PASS with a `## Reverse check` section in `review_reports/review_T-E511B-*.md`, and calls `tw_complete_task`.

## Tasks
| task | role | scenarios | files |
|---|---|---|---|
| T-E511B-01 | qa-engineer | S1 | `test/e410-task-alias-content-tail.test.mjs` — delete the `AC2: each edited file keeps its line count` test (all seven files, R6); turn the 15 fixed `ROWS` line numbers into a whole-file search: the new span is present, the old span is absent from the file, and the line holding the new span has no `Task` alias; drop the line-number column and the re-pin comments; keep AC3's 16-pair count intact |
| T-E511B-02 | qa-engineer | S1, S3 | `test/e443a-integrator-sop.test.mjs` (delete the :90 line-count compare), `test/e466-integrator-sop.test.mjs` (delete `SOP_LINES` and the :57 assert), `test/e472-integrator-merge.test.mjs` (delete `SOP_LINES` and the :129 assert; rename the :121 test to what it still checks, e.g. no "keeps 269 lines"), `test/e473-close-before-finish.test.mjs` (delete `SOP_LINES` and the :84 assert); stale comments naming the pins updated; `docs/tickets/E466.md` / `E472.md` / `E473.md` only if a renamed title is named on a `Verification: test` line (none at the cut) |
| T-E511B-03 | sr-engineer | S1, S3 | none — confirm nothing to build; run the S1 command (after the coordinator's commit) and the S3 command, record both exit codes |
| T-E511B-04 | code-reviewer | S1, S2, S3 | `review_reports/review_T-E511B-*.md` — judge; per rewritten assertion delete its rule sentence in a scratch copy of the served file, run the test, list assertion / deleted sentence / failing test under `## Reverse check`; run S1, S2, S3 verbatim; PASS + `tw_complete_task` |

## Gate Summary
| gate | result |
|---|---|
| Visual State-Count Split | not triggered (no design) |
| Geometric-Density Split Gate | not triggered (non-design) |
| Parallel-Lane Cut | not triggered — this lane is already one fan-out lane of `specs/fanout-merged-waves.md` |
| Scope Decision Gate | not gated (non-design); `scope_decision: single-feature` set anyway |
| Resource Audit Gate | zero external references; `external_refs` omitted |
| Question Batch Gate | no-op — zero clarifications (R1-R15 settled) |
| Ambiguity Gate | clear |
| Cut-Approval Gate | cut below; PM is Task-dispatched and does not set `cut_approved` (coordinator, manifest tier after integrator mailbox pre-review) |
| Manifest-Tier Self-Attestation | no option choice, no needs-human-ruling item |

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E511b | Integrator SOP tests, first group: stop pinning line counts and line numbers (S1-S3); tests only | none | 5 | `test/e410-task-alias-content-tail.test.mjs`, `test/e443a-integrator-sop.test.mjs`, `test/e466-integrator-sop.test.mjs`, `test/e472-integrator-merge.test.mjs`, `test/e473-close-before-finish.test.mjs` | — |
