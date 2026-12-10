# e556-judge-report-fields

## Problem Statement

code-reviewer writes the `## Expected-Red Diff` and `## AC Execution Log` sections of the judge report
`qa_reports/review_<task-id>.md` by hand, and the server checks only that the Expected-Red heading exists and that
each ticket scenario has a line ending in `pass`. The suite figures, the manifest diff and the scenario log are
therefore free text the server cannot check. After this ticket code-reviewer passes them as fields of
`tw_update_state` (`qa_suite_result.exit_code` / `.failed`, `expected_red_diff`, `ac_execution_log`); the server
shape-checks them, writes the sections itself in today's format, and — for features stamped with the new
evidence-schema pin 4, in file mode — refuses a PASS whose fields are missing or contradict a clean run, using the
existing error codes and pipeline steps only.

## User Stories

- As code-reviewer, I want to pass the suite result, the expected-red diff and the scenario log as fields, so that
  I no longer hand-format two report sections.
- As a human reading a PASS, I want the server to refuse a PASS whose own suite figures show unexplained failures,
  so that a red run cannot be dispositioned into a PASS.
- As a maintainer with a feature in flight, I want features pinned at 3 (or unpinned) to keep working unchanged, so
  that the new rules never re-judge older work.

## Acceptance Criteria

Ticket: docs/tickets/E556.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S12a, S13, S14, S15, S16, S17, S18, S19, S20, S21.

## Implementation map (scenario → build → test)

Source survey (worktree at `8dcd613b`; line numbers on this tree):

| area | where | finding |
|---|---|---|
| zod schema `qa_suite_result` | `tools/registry.ts:322-341` (`.strict()` object, one-line refine `QA_SUITE_COMMAND_FORBIDDEN_RE` at `:300`) | add `exit_code`, `failed`; add `expected_red_diff`, `ac_execution_log` beside it |
| JSON copy | `tools/registry.ts:728-744` | same keys, hand-written; description says "Recording-only — gates nothing" and must change |
| suite line + notes | `tools/handoff-orchestrator.ts:193-210` (`suiteResultLine`, `composeQaReviewNotes`) | composition point of the appended text |
| record step | `tools/handoff-orchestrator.ts:684-738` (`QA_REVIEW_RECORD`), `gates/qa-review.ts:135-185` (`recordReviewInFileUndoable`, appends `## <ts> — <status> — by <judge>` + `notes.trim()`; undo truncates) | trigger widens in file mode; the sections are part of `notes`, so the existing undo covers S13/S16 |
| clean-run rule | step `REVIEW_VERDICT_STATUS_MISMATCH` `tools/handoff-orchestrator.ts:600-655` (runs before the record step) | add the pin-4 rule here |
| suite-result required | step `PASS_MISSING_EVIDENCE` `:823-851` (code `MISSING_EVIDENCE`, runs after the record step → undo leaves no file, S5) | add the pin-4 rule here |
| manifest count | step `PASS_EXPECTED_RED_DIFF` `:1052-1088`; `gates/expected-red.ts` (`hasExpectedRedManifest`, existence only; nothing counts entries) | add `countExpectedRedManifestEntries` + the pin-4 rule |
| AC log required | step `PASS_AC_EXECUTION_LOG` `:1090-1152`; `gates/ac-execution.ts:63-76` (`hasProofAnnotatedAC`), `:287-296` (`findTicketCitations` arm), `:235-256` (`sliceLastAcExecutionLog`, last heading wins) | add the pin-4 field rule before the existing checks |
| pin | `gates/evidence-schema.ts:14` `EVIDENCE_SCHEMA_CURRENT = 3`; context `:1301-1310`, stamp `:1487` | 3 → 4; `ctx.evidenceSchemaPin` already reaches every step |
| hints | `gates/registry.ts` `MISSING_EVIDENCE` (:285), `EXPECTED_RED_DIFF_MISSING` (:341), `REVIEW_VERDICT_STATUS_MISMATCH` (:501), `AC_EXECUTION_LOG_MISSING` (:578) | new `hintStatic` texts below |
| served text | `content/skill-code-reviewer.md:20,84,88,89,104,105` | replacement lines below, measured 14679 bytes ≤ cap 14685 |

Untouched-file check (batch-lane stop conditions): `tools/handoff-parse.ts:518-526` parses any integer ≥ 1, so pin 4
round-trips; `tools/handoff-write.ts:400,530-536` carries/writes whatever number it is given;
`tools/evidence-file.ts:246` branches on `=== 1` only; `gates/visual.ts:394` on `>= EVIDENCE_SCHEMA_ACCEPTED_LISTING`
(3, unchanged); `schema/migrations-handoff.ts:161-167` is stamp-only. The verdict heading regex
(`tools/evidence-file.ts:51-52`) matches only `## <ISO ts> — PASS|FAIL — by <signer>`, so the new
`## Expected-Red Diff` / `## AC Execution Log` headings never become verdict headings. **No scenario needs a
non-owned file.** Gate codes and step count stay as they are (S19): every refusal reuses a code already in the
step's `codes` array.

| scenario | implementation task | test task | test file |
|---|---|---|---|
| S1 | T-E556-12 | T-E556-01 | `test/e556-fields-schema.test.mjs` |
| S2, S3 | T-E556-13 | T-E556-03 | `test/e556-judge-report-record.test.mjs` |
| S4 | T-E556-13 | T-E556-01, T-E556-04 | `test/e556-fields-schema.test.mjs`, `test/e23-evidence-schema.test.mjs` |
| S5, S7, S8, S9 | T-E556-14 | T-E556-02 | `test/e556-pin4-rules.test.mjs` |
| S6 | T-E556-13 | T-E556-03 | `test/e556-judge-report-record.test.mjs` |
| S10, S11 | T-E556-15 | T-E556-02 | `test/e556-pin4-rules.test.mjs` |
| S12, S12a, S13 | T-E556-15 | T-E556-03 | `test/e556-judge-report-record.test.mjs` |
| S14, S15, S16 | T-E556-13 | T-E556-03 | `test/e556-judge-report-record.test.mjs` |
| S17 | T-E556-13 | T-E556-01 | `test/e556-fields-schema.test.mjs` |
| S18 | T-E556-16 | T-E556-01, T-E556-05, T-E556-06 | `test/e556-fields-schema.test.mjs` + moved SOP pins |
| S19 | T-E556-17 | (command) | `node --test test/e35-pipeline-order.test.mjs test/error-code-contract.test.mjs` |
| S20 | T-E556-17 | (command) | `node scripts/smoke-qa-flow.mjs` |
| S21 | T-E556-17 | T-E556-04..11 (moved pins) | `npm test` |

## Decisions (PM, at the cut — the ticket's rulings are final and are not reopened)

- **D1 "New field" for the record trigger** means any of `qa_suite_result.exit_code`, `qa_suite_result.failed`,
  `expected_red_diff`, `ac_execution_log`. A `qa_suite_result` with only `passed`/`total`/`command` and no
  `qa_review` still records nothing (today's behaviour). File mode only; in SQLite the record step is unchanged
  (trigger `qa_review`, notes from `passed`/`total`/`command` only) so S17 holds byte-for-byte.
- **D2 Pin-4 rules** apply when `storage instanceof FileHandoffStorage`, `ctx.evidenceSchemaPin >= 4`,
  `agent_id === code-reviewer` (the resolved judge), `status === "PASS"`, any `review_verdict` or none, and
  regardless of whether `completed_tasks` is empty (the ticket scopes them by writer and status only). The existing
  heading-existence / per-scenario checks keep their current `completed_tasks.length > 0` guard and run after the
  new field rule inside the same step.
- **D3 Clean-run rule** (step `REVIEW_VERDICT_STATUS_MISMATCH`, only when both `exit_code` and `failed` are
  present): accepted iff `still_red` is empty AND NOT (bugfix AND `red_off_manifest` non-empty) AND
  ((`exit_code === 0` AND `failed === 0`) OR (`failed >= 1` AND `failed === red_off_manifest.length`)).
  `"skipped-no-manifest"` or an absent `expected_red_diff` counts as empty lists. `failed: 0` with `exit_code ≠ 0`
  is refused (S8 case 1). Bugfix = `parsed.dispatch_mode ?? prevState.dispatch_mode` equals `"bugfix"`.
- **D4 Manifest entry** = a line whose `trim()` is non-empty and whose `trimStart()` does not start with `#`.
  Counting reads the file once; an unreadable file counts as present with the read error surfaced as 0 entries
  (never throws).
- **D5 Empty `ac_execution_log` array** is accepted by the schema (0..200) but is treated as absent: no section is
  written and, under pin 4 with the check armed, it is refused `AC_EXECUTION_LOG_MISSING`.
- **D6 Arm for the AC field rule** = `hasProofAnnotatedAC(...).armed` OR the spec cites at least one ticket file
  (the same citation scan `evaluateTicketAcceptance` uses), exported from `gates/ac-execution.ts` as one predicate.
- **D7 Composition** (file mode): parts joined by one blank line, in order — suite line (when `qa_suite_result` is
  given), `qa_review.trim()` (when given), the Expected-Red section (when `expected_red_diff` is given), the AC
  section (when `ac_execution_log` is non-empty). With no new field the notes are exactly today's
  `composeQaReviewNotes` output (S2 byte-identity). Renderers are pure exports of `gates/qa-review.ts`; the
  orchestrator keeps the call site.
- **D8 Pin < 4 or absent**: no new refusal; sections from fields are still written (S3).
- **D9 Served-text and hint texts are fixed here (Copy / Strings)** so qa-engineer pins them before the build; tool
  input-schema descriptions are free prose for sr-engineer, and qa pins only these substrings: the
  `qa_suite_result` description names `exit_code` and `failed` and no longer says `gates nothing`; the
  `expected_red_diff` and `ac_execution_log` descriptions each name their field name.
- **D10 Moved pins vs `## Added during build`**: the ticket's own scope survey already names the moving pins and
  "the tests that start a feature and write a PASS" (Context, last paragraph); the probe found no red test today. No
  scenario is appended at the cut. qa-engineer appends one under `## Added during build` (with the full paths) if
  it re-baselines a test the survey does not cover.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| e556.suite-line | `suite-result: <passed>/<total> passed, <failed> failed, exit code <exit_code> (server-recorded from qa_suite_result)`; with `command`: `...exit code <exit_code> (server-recorded from qa_suite_result; command: <command>)`. Only `failed` given: drop `, exit code <exit_code>`; only `exit_code` given: drop `, <failed> failed`. Neither: today's line unchanged | authored-here — extends the E161 line, keeps its prefix so existing readers match |
| e556.er-heading | `## Expected-Red Diff` | ticket Context (heading unchanged) |
| e556.er-skipped | `Expected-Red Diff: skipped (no manifest)` | `content/skill-code-reviewer.md:84` (today's hand-written wording) |
| e556.er-body | lines `- manifest entries: <n>`, `- still red: <k>`, then one `  - <test> — <disposition>` per row, `- red off manifest: <m>`, then one `  - <test> — <disposition>` per row | authored-here — one line per fact, rows in field order |
| e556.ac-heading | `## AC Execution Log` | ticket Context |
| e556.ac-line | `- <scenario_id> — <ran> — <outcome> — <result>` | ticket Context (`gates/ac-execution.ts:147-152`) |
| e556.err.missing-evidence | `⛔ MISSING_EVIDENCE: missing <fields> on a code-reviewer PASS (evidence schema v4). ` + hint; `<fields>` = `qa_suite_result`, or the comma-joined subset of `qa_suite_result.exit_code`, `qa_suite_result.failed` | authored-here — names the missing fields (S5) |
| e556.err.verdict | `⛔ REVIEW_VERDICT_STATUS_MISMATCH: PASS with an unclean suite run — <reason>. ` + hint; `<reason>` one of `expected_red_diff.still_red lists <k>`, `dispatch_mode bugfix and expected_red_diff.red_off_manifest lists <m>`, `exit_code=<e>, failed=<f> but expected_red_diff.red_off_manifest lists <m>` (first that applies, in this order) | authored-here — "a hint that says which of these failed" (ticket) |
| e556.err.er-missing | `⛔ EXPECTED_RED_DIFF_MISSING: expected-red manifest exists (at <path>, <n> entries) but expected_red_diff is <missing \| "skipped-no-manifest">. ` + hint | authored-here |
| e556.err.er-count | `⛔ EXPECTED_RED_DIFF_MISSING: expected_red_diff.manifest_entries is <given> but the manifest at <path> has <n> entries. ` + hint (no manifest: `<n>` = 0) | authored-here — "the hint gives both counts" (S10) |
| e556.err.ac-missing | `⛔ AC_EXECUTION_LOG_MISSING: ac_execution_log is missing on a PASS while spec <specPath> arms the AC Execution Log check (evidence schema v4). ` + hint | authored-here — "naming the field" (S12) |
| e556.err.target | `⛔ QA_REVIEW_TARGET_REQUIRED: judge-report fields on a <status> write with review_task_ids and completed_tasks both empty. ` + hint (only when `qa_review` is absent; with `qa_review` today's text is unchanged) | authored-here |
| e556.hint.missing-evidence | `Provide qa_review naming the id on this PASS write, or make the id's qa_reports/review_<id>.md (or the report whose covers: line names it) end with a server-recorded PASS verdict (file mode) / insert a PASS reports row (SQLite) before PASS. Under evidence schema v4 a code-reviewer PASS also needs qa_suite_result with exit_code and failed.` | authored-here — today's text + one sentence |
| e556.hint.verdict | `A code-reviewer APPROVED verdict requires status=PASS or In_Progress; CHANGES_REQUESTED requires status=FAIL. Align review_verdict with status, or omit review_verdict. Under evidence schema v4 a PASS also needs expected_red_diff.still_red empty and a clean run (qa_suite_result exit_code 0 and failed 0) or failed equal to the rows in expected_red_diff.red_off_manifest; with dispatch_mode bugfix, no red_off_manifest rows.` | authored-here — today's text + one sentence |
| e556.hint.er | `qa_reports/expected-red_<feature>.txt is declared: pass expected_red_diff on the PASS with manifest_entries equal to its entry count (non-blank lines not starting with #) and every still-red or off-manifest red test listed; the server writes the ## Expected-Red Diff section. With no manifest, omit the field or pass "skipped-no-manifest". Features pinned below evidence schema v4 may instead record a ## Expected-Red Diff section in a qa_reports/review_<id>.md for the PASS'd ids (covers: files count).` | authored-here |
| e556.hint.ac | `Pass ac_execution_log on the PASS: one entry { scenario_id, ran, outcome, result } per proof:-annotated AC in specs/<feature>.md or per ticket scenario; the server writes each as a line under ## AC Execution Log in the judge report. Features pinned below evidence schema v4 may instead record that section in a qa_reports/review_<id>.md for one of the PASS'd ids (covers: files count; the heading may carry a prefix/suffix but must contain the canonical name, evidence schema v2). The server checks presence and per-scenario results only — the proofs' truthfulness stays with the judge.` | authored-here |
| e556.sop.artifact (`content/skill-code-reviewer.md:20`) | ``- Judge report `qa_reports/review_<task-id>.md` — the server writes it from the fields of your PASS / FAIL write (steps 7, 8); never by hand.`` | authored-here — S18 |
| e556.sop.step7 (`:84`) | ``7. **Expected-Red Diff**<!-- origin:start --> (v3.57.0, C15)<!-- origin:end -->: diff the suite's actual reds against `qa_reports/expected-red_<feature>.txt` (`<test file> \| <test name>`; blank and `#` lines ignored) and pass `expected_red_diff`: `"skipped-no-manifest"` with no manifest, else `{ manifest_entries, still_red: [{ test, disposition }], red_off_manifest: [...] }`, exceptions only (a manifest test now green is not listed). A scenario test still red is an unmet scenario; an actual red not on the manifest with no innocent disposition is a regression — both are rejections, never dispositioned away.`` | authored-here — S18 |
| e556.sop.step7-server (`:88`) | ``   - The server writes the `## Expected-Red Diff` section. PASS is rejected `EXPECTED_RED_DIFF_MISSING` while the manifest exists and the field is missing or its `manifest_entries` is not the manifest's entry count, and `REVIEW_VERDICT_STATUS_MISMATCH` unless `still_red` is empty and the run is clean (`exit_code` 0, `failed` 0) or `failed` equals the `red_off_manifest` rows (bugfix: no rows).`` | authored-here — S18 |
| e556.sop.step8 (`:89`) | ``8. **AC Execution**<!-- origin:start --> (v3.77.0, E3)<!-- origin:end -->: pass `ac_execution_log`, one `{ scenario_id, ran, outcome, result }` per ticket scenario (per spec AC with no ticket file, `proof:` lines included): command or test, outcome / exit code, `pass` / `fail` / `manual`. A scenario you cannot run is logged with a one-line reason, never skipped. Any fail is a rejection. ONE log per round covers every id. The server writes each entry under `## AC Execution Log` as `- <scenario id> — <ran> — <outcome> — <result>`. When the spec has a `proof:` line or a line `Ticket: <path to the ticket file>`, PASS without the field is rejected `AC_EXECUTION_LOG_MISSING`, and with a ticket file also while a scenario verified by a test or a command (added-during-build ones included) has no `pass` entry; device-or-person scenarios never block. The server runs nothing.`` | authored-here — S18 |
| e556.sop.pass-row (`:104`) | ``- **PASS row**: `tw_update_state(status=PASS, agent_id="code-reviewer", review_verdict="APPROVED", completed_tasks=[<ids>], qa_review="<summary>", qa_suite_result={passed, total, failed, exit_code, command}, expected_red_diff, ac_execution_log)` from the full suite. `completed_tasks` lists every feature task, qa-engineer's and sr-engineer's (else `PASS_TASKS_INCOMPLETE`). The server writes the judge report from the fields and checks it (else `MISSING_EVIDENCE` / `QA_COMPLETION_EVIDENCE_MISSING`). Then `tw_complete_task(<task-id>, agent_id="code-reviewer")` per id.`` | authored-here — S18 |
| e556.sop.reject-row (`:105`) | in today's line replace `qa_review="<findings>", qa_suite_result, blocking_reason=` with `qa_review="<findings>", qa_suite_result, expected_red_diff, ac_execution_log, blocking_reason=`; rest unchanged | authored-here — S6, S18 |

Measured on a scratch copy with exactly these six line edits: `content/skill-code-reviewer.md` = 14679 bytes, under
the `test/e118-reviewer-ac-completeness.test.mjs` cap 14685 (no re-baseline needed; if the built file differs by
whitespace, qa re-measures). The file is in no `test/fixtures/compose-golden/*` file and not measured by
`test/context-budget.test.mjs` (grep, 2026-12-10).

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- qa-engineer's files, the review report `review_reports/review_<task-id>.md` and its format (E557, wave 2), the
  visual report, serving rejection findings through the state (R85), any sidecar, the pull-request summary.
- Constitution fragments (`content/const-*.md`, R96); `tools/handoff-write.ts`, `tools/handoff-parse.ts`,
  `tools/evidence-file.ts`, `gates/visual.ts`, `schema/migrations-handoff.ts` pin branches.
- New error codes or pipeline steps (R93, S19).
- Release bookkeeping (version, CHANGELOG, backlog done-mark): integrator / release-engineer after merge.

## Dependencies / Prerequisites

- Batch lane under `specs/fanout-stop-producing-artifacts.md` (wave 1, row e556); chain qa-engineer → sr-engineer →
  code-reviewer (v5; architect skipped: the design is fixed by the ticket and this map, every change sits in existing
  steps). No `chain_path` field.
- Probe (2026-12-10, worktree HEAD `8dcd613b`, `node scripts/test-lock.mjs -- npm test`): 5276/5279 passed,
  0 failed, 3 skipped, exit 0. No red test in any file, forbidden or owned.
- Resource audit: the ticket and manifest cite only repository files (discussion record, source lines); no URL,
  Figma or tracker link — no `external_refs`.
- Existing tests expected to move (ticket survey, confirmed by grep on this tree):
  - pin value: `test/e23-evidence-schema.test.mjs`, `test/e452-allowed-differences.test.mjs`,
    `test/e432-judge-report-checks.test.mjs`, `test/e462-stale-comments-wording.test.mjs`;
  - `qa_suite_result` keys / description / suite line: `test/e161-qa-suite-result.test.mjs`,
    `test/e453-served-text-v5.test.mjs`;
  - SOP text: `test/e380-qa-suite-result-sop.test.mjs` (`qa_suite_result={passed, total, command}`, "The server
    records `qa_review` into the judge report"), `test/e433-test-first-rules.test.mjs` (same + step 8 sentence),
    `test/e424-per-scenario-acceptance.test.mjs` (step 8 sentences), `test/ac-execution.test.mjs`,
    `test/e434-reviewer-visual.test.mjs`, `test/e118-reviewer-ac-completeness.test.mjs` (cap, expected to hold);
  - hint strings: `test/e448-judge-evidence-checks.test.mjs` (AC19 verbatim hints for the four codes);
  - tests that start a feature (now pin 4) and write a code-reviewer PASS through `tw_update_state` — grep
    candidates, qa confirms each: `test/qa-flow.test.mjs`, `test/e150-completed-tasks-carry-forward.test.mjs`,
    `test/feature-lease.test.mjs`, `test/e32-e33-gate-hardening.test.mjs`, `test/qa-review-scoped-append.test.mjs`,
    `test/repro-first-gate.test.mjs`, `test/gates-expected-red.test.mjs`, `test/e236-rejected-write-evidence.test.mjs`,
    `test/e139-non-reviewer-verdict.test.mjs`, `test/e366-sqlite-rejected-write-evidence.test.mjs`,
    `test/e510-open-task-sibling.test.mjs`, `test/e423-spec-workshop.test.mjs`, `test/e396-covers-expected-red.test.mjs`,
    `test/e247-pass-tasks-incomplete.test.mjs`, `test/handoff-write-arg-guard.test.mjs`,
    `test/e446-doc-writer-close.test.mjs`, `test/e426-ticket-scenarios-fixed.test.mjs`, `test/e154-multi-covers.test.mjs`,
    `test/e151-resume-of-rejection-hint.test.mjs`, `test/success-metrics.test.mjs`,
    `test/hop-count-transitions.test.mjs`, `test/e461-sr-return-rag-cleanup.test.mjs`,
    `test/e451-visual-header-anchor.test.mjs`, `test/e431-test-first-server-path.test.mjs`,
    `test/e405-release-runner.test.mjs`, `test/e38-next-role-lookahead.test.mjs`.
  - Not expected to move (write PASS only into handoff files / transition tables, no `tw_update_state` call):
    `test/visual-round-transitions.test.mjs`, `test/stale-dispatch-detection.test.mjs`,
    `test/handoff-versioning.test.mjs`, `test/e548-release-removes-reports.test.mjs`,
    `test/e463-release-gh-checks.test.mjs`, `test/e394-release-script.test.mjs`, `test/e284-fanout-handoff.test.mjs`,
    `test/e177b-lane-status.test.mjs`.
- Lane rules handed down by the manifest: mailbox pre-review of this cut (`type: proposal`, `re: cut e556`); no
  `git commit --amend`; grep evidence files for absolute paths before closing; run
  `node scripts/lane-status.mjs --lanes e556` before the close report and confirm the last PASS `covers:` lists every
  completed task id.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E556 | server writes the judge report from `qa_suite_result.exit_code`/`failed`, `expected_red_diff`, `ac_execution_log`; pin 3 → 4; pin-4 file-mode PASS rules on existing codes/steps; served text and hints name the fields (S1–S21, S12a) | none | 12 source + `dist/**` + ~38 tests | `tools/registry.ts`, `tools/handoff-orchestrator.ts`, `tools/handoff-types.ts`, `gates/expected-red.ts`, `gates/ac-execution.ts`, `gates/qa-review.ts`, `gates/evidence-schema.ts`, `gates/registry.ts`, `content/skill-code-reviewer.md`, `docs/architecture.md`, `docs/schema-versions.md`, `scripts/smoke-qa-flow.mjs`, `dist/**`, `test/**` | — |

## Tasks

See `.current/e556/tasks.md` (T-E556-01 .. T-E556-17): qa-engineer T-01..T-11 first (new scenario tests, moved pins,
expected-red manifest), then sr-engineer T-12..T-17, then code-reviewer judges.
