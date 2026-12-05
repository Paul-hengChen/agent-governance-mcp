# e511e-lane-protocol-pins

## Problem Statement
Four test files that read `docs/lane-protocol.md` and `content/skill-integrator.md` pin more than the rule they check: fixed line indexes into the lane protocol (`LANE_LINES[38]` / `[40]` in e425, `lp.split("\n")[36]` in e433), a whole-subsection copy of C-LP2 and a fixed `##` heading list (e425), the lane protocol §1 line count (e443b), an "SOP ends with" check and a first-400-characters window (e178a). These pins were written to prove that a closed ticket edited its own line in place; now they only detect that the file changed, so later edits to the served files (waves 2–5 of `specs/fanout-merged-waves.md`: e499, e505, e507, e508) turn them red. This ticket rewrites those assertions to locate text by content or section heading, keeps every rule check, and makes no change outside the four test files (rulings R1–R15, `docs/discussions/2026-12-05-e511.md`).

## User Stories
- As a lane that edits the lane protocol or the integrator SOP, I want these tests to check the rule sentences and not the line layout, so that an edit elsewhere in the file does not turn them red.
- As the code reviewer, I want every rewritten assertion to still fail when its rule sentence is removed, so that the rewrite did not weaken a rule check.

## Acceptance Criteria
Ticket: docs/tickets/E511e.md

| scenario | task |
|---|---|
| S1 — an edit at the top and the end of each served file breaks none of these tests | T-E511E-01, T-E511E-02 |
| S2 — every rewritten assertion still fails when its rule is removed (`## Reverse check` in `review_reports/review_T-E511E-*.md`, done by code-reviewer) | T-E511E-01, T-E511E-02 |
| S3 — the full suite passes and every done ticket's named tests are found | T-E511E-01, T-E511E-02 |

Each scenario carries its own `Verification:` line in the ticket file; code-reviewer runs them verbatim. S1 runs on `git archive HEAD`, so the test changes must be committed before it runs.

Base check (PM, on `501035a5`): S1 run on the base tree fails 3 tests — e178a "AC1: content/skill-integrator.md — frontmatter, …, no-tier watermark", e425 "AC1: lane protocol holds C-LP1, C-LP2 and C-LP3 at their places; skeleton and line 41 index kept", e433 "AC13: lane-protocol test-ownership lines …". The e443b §1 line count and the e178a 400-character window do not fail under the S1 trial edit (the inserted line falls before §1, and is short), but the ticket table names them, so they change too.

Ticket table line refs, checked against the files on this branch: e425 :187-191, :196-197, :210 and the `FROZEN` constitution / coordinator lines :237-257 — unchanged; e433 :608 and the closed range :627-640 — unchanged; e443b :43, :104 — unchanged; e178a watermark check now at :86-90 (ticket says :85-89; one line later), `LANE_PROTOCOL.slice(0, 400)` at :398 — unchanged.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string; renamed test titles are qa-engineer interface detail (ticket Context, R11/R14) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any edit to `docs/lane-protocol.md`, `content/**`, or any served file (R4).
- Pins on any file other than the three served files (R1): the e425 `FROZEN` constitution and coordinator lines (:237-257), the e433 const-06 line read (:212), the e433 closed-range diff between two fixed commits (:627-640) and its `docs/lane-protocol-addendum.md` line read, the e443b `CLAUDE.md` line count (A2-25).
- Any test file not in the ticket's allowed paths (the other E511a–f lanes own theirs).
- Done-ticket files: no done ticket's `Verification: test` line names a test in these four files (grep of `docs/tickets/*.md` with `status: done`, on this branch), so none is touched. If a rename turns out to need one, that path is outside allowed paths → stop per the batch-lane rule.
- Removing the `stage4Layers` literal from `test/e178a-integrator-role.test.mjs`: `test/e292-integrator-sop.test.mjs:109-111` reads e178a's source and requires it.
- Re-opening rulings R1–R16 of `docs/discussions/2026-12-05-e511.md`; adding a helper file (R9) or an SOP rule (R4).
- Release bookkeeping (version, CHANGELOG, backlog) — release-engineer, post-PASS, outside this lane.

## Dependencies / Prerequisites
- Base: `501035a5` (`.current/e511e/base-sha`), which carries `specs/fanout-merged-waves.md`. No dependency lanes (wave 1).
- Chain (test-only ticket, per the manifest's PM brief): qa-engineer rewrites the tests and renames titles that name a removed pin (e425 AC1 "line 41 index kept", e443b A2-21 "§1 keeps its line count"; qa-engineer judges whether e433 AC13's "every other line and heading is unchanged" still describes the kept closed-range diff) → sr-engineer confirms there is nothing to build → code-reviewer judges, runs S1–S3, writes the `## Reverse check` section (R10) and PASS.
- Rewrite shapes (ticket Context, R2, R3, R13): e425 — locate §3's first bullet by heading/text, check C-LP2 is found by its `### 批次 lane` heading inside §3 and still holds its rule sentences (drop the whole-subsection byte copy and the "directly before `## 4.`" adjacency), the `##` headings appear in the listed order with other sections allowed between; e433 — find the test-ownership line by its text, not index 36; e443b — delete the §1 line-count assert and `LP_S1_LINES`; e178a — the no-tier watermark rule is inside `## Output`, and the lane protocol names `content/skill-integrator.md` before its first `##` heading.
- Boundaries: new test text carries no absolute path or full host URL (`test/e234-hygiene-scan.test.mjs`).
- No expected-red set is anticipated: the rewritten tests are green on the base tree.
- S3 uses `scripts/scenario-results-node.mjs` as on the base; the E483 update lands at the integration layer after wave 1 (manifest note, review A5).
- Allowed paths (exactly the ticket's, plus lane bookkeeping): `test/e425-stop-ticket-batch.test.mjs`, `test/e433-test-first-rules.test.mjs`, `test/e443b-served-text.test.mjs`, `test/e178a-integrator-role.test.mjs`; bookkeeping `specs/e511e-*.md`, `.current/e511e/**`, `qa_reports/`, `review_reports/`.
- External refs: none (Resource Audit: the ticket and record cite only repo paths).

## Gate Summary
- Visual State-Count / Geometric-Density / Scope Decision: not armed (no design file). Scope: single feature (`scope_decision: single-feature`).
- Parallel-Lane Cut: this spec is already one lane of `specs/fanout-merged-waves.md` (wave 1); no further split.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: zero questions. The ticket fixes each pin to change, the replacement shape (R2, R3, R13) and the rename rule (R11, R14).
- Option choice: none. needs-human-ruling item: none.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E511E-01 | qa-engineer: in the e425 lane-protocol test, replace `LANE_LINES[38]` / `[40]` with heading/text lookups, replace the whole C-LP2 subsection copy with a heading lookup inside §3 that checks its rule sentences, make the `##` heading list an in-order check allowing other sections; keep the `FROZEN` constitution/coordinator lines; rename the AC1 title | none | 1 | `test/e425-stop-ticket-batch.test.mjs` | — |
| T-E511E-02 | qa-engineer: e433 — find the test-ownership line by text, not `split("\n")[36]` (closed-range diff stays); e443b — delete the §1 line count (`LP_S1_LINES`) and rename A2-21; e178a — watermark rule inside `## Output`, lane protocol names `content/skill-integrator.md` before its first `##` heading; keep the `stage4Layers` literal | none | 3 | `test/e433-test-first-rules.test.mjs`, `test/e443b-served-text.test.mjs`, `test/e178a-integrator-role.test.mjs` | — |
