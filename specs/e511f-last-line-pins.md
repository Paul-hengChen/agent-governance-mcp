# e511f-last-line-pins

## Problem Statement
Three resident tests pin the shape of a served file instead of the rule they check: `test/e285-integrator-session-handoff.test.mjs` asserts that `content/skill-integrator.md` ends with the watermark bullet, `test/e286-integrator-trust-and-git.test.mjs` asserts that `docs/lane-protocol.md` §7 is the last `##` section, and `test/e290-lane-protocol-generic.test.mjs` asserts that the `##` headings of `docs/lane-protocol.md` are exactly a fixed list of eight. Any later edit that appends a section to either file turns these tests red without breaking any rule. A dry run of the S1 command on base 501035a5 confirms that exactly these three tests fail (AC-E285-5, e286 AC5, AC-E290-2; 23 pass, 3 fail) and that no other pin in the three test files (line count, fixed index, whole-file hash, frozen section, frozen "before" line) breaks under the S1 edit. Rulings: `docs/discussions/2026-12-05-e511.md` R1-R15, R13 in particular.

## User Stories
- As a maintainer editing the integrator SOP or the lane protocol, I want the tests to check the rule (watermark bullet in `## Output`, §7 present once, the eight headings in order), so that appending a section does not turn unrelated tests red.
- As the reviewer, I want every rewritten assertion still to fail when its rule sentence is deleted, so that loosening a pin does not drop the rule check.

## Acceptance Criteria
Ticket: docs/tickets/E511f.md

- S1
- S2
- S3

Per-file rewrite (from the ticket's Context table, R13):
- e285 AC-E285-5: drop `SOP.trimEnd().endsWith(...)`; assert the watermark bullet (`End every reply with the watermark ... Constitution §1).`) is inside `sec("## Output")`. The title does not name the removed assertion; keep it.
- e286 AC5: drop the "last `##` section" assertion; keep the "heading occurs exactly once" assertion and the §7 content checks; rename the title so it no longer says "is the last section".
- e290 AC-E290-2: replace `deepEqual` with an in-order check of the eight headings that allows other `##` sections between and after them; rename the title so it no longer says "exactly" or "§7 last".

Renamed tests: `grep` over `docs/tickets/` finds no done ticket whose `Verification:` line names AC-E285-5, the e286 AC5 test or AC-E290-2 (E469 and E491 list the e290 / e286 files only in `allowed paths`, not in a Verification line), so no ticket file outside this lane changes.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | test-only change; no user-facing string |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any served file (`content/skill-integrator.md`, `content/skill-conductor.md`, `docs/lane-protocol.md`) and anything under `content/**` or `docs/**`, this lane's ticket file aside.
- Pins on files other than the three served files (R1), and other tests in the three test files: they survive the S1 edit (dry run) and pin rules (e.g. AC-E285-3 "Take-over directly before Status" is a placement rule, not a last-line pin).
- Release bookkeeping (version, CHANGELOG, backlog done-mark): release-engineer / integrator after PASS.

## Dependencies / Prerequisites
- Base 501035a5 (carries `specs/fanout-merged-waves.md`). No dependency on other lanes; e511e owns the e178a watermark pin (R13).
- Test-only work: qa-engineer rewrites the three tests and records a no-new-test / no-expected-red note (feature mode, not bugfix); sr-engineer confirms there is nothing to build; code-reviewer judges and writes `## Reverse check` (S2) in `review_reports/review_T-E511F-*.md`.
- S1 runs on `git archive HEAD`: commit the test changes before running it.
- No external references (Resource Audit: the ticket and ruling record cite only repo paths). No Question Batch items.
- No `design/e511f-last-line-pins.md`; mode = no-design.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E511F-01 | qa-engineer: e285 AC-E285-5 watermark bullet inside `## Output` (drop ends-with); e286 AC5 drop last-section assertion, keep exactly-once, rename title; e290 AC-E290-2 eight headings in order with gaps allowed, rename title; record no-new-test / no-expected-red note | none | 3 | `test/e285-integrator-session-handoff.test.mjs`, `test/e286-integrator-trust-and-git.test.mjs`, `test/e290-lane-protocol-generic.test.mjs` | — |
| T-E511F-02 | sr-engineer: confirm nothing to build (test-only), run S1 and S3 on the committed tree | T-E511F-01 | 0 | — | — |
| T-E511F-03 | code-reviewer: judge S1-S3, write `## Reverse check` per S2 | T-E511F-02 | 0 | — | — |
