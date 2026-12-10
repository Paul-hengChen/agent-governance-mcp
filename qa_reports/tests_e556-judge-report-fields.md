# Tests — e556-judge-report-fields

Ticket `docs/tickets/E556.md` (S1–S21, S12a), spec `specs/e556-judge-report-fields.md` (D1–D10, Copy / Strings).
Author: qa-engineer. Runner: `node --test` (`npm test`), headless, no human interaction (CI-runnable).

## Test-file placement

Dispatch brief `Test-file placement` line acted on: the three new files it names
(`test/e556-fields-schema.test.mjs`, `test/e556-pin4-rules.test.mjs`, `test/e556-judge-report-record.test.mjs`),
creation pre-authorized; moved pins edited in place in the existing files. Scenario grouping follows the spec's
Implementation map. One re-baselined file is outside the ticket's scope survey:
`test/e459-pass-evidence-rule.test.mjs` (pins the `MISSING_EVIDENCE` hint verbatim) — see *Added during build* below.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e556-fields-schema.test.mjs | S1: the new fields are accepted and shape-checked — well-formed writes pass zod, malformed ones are refused by the schema |
| S1 | test/e556-fields-schema.test.mjs | S1: the hand-written JSON copy lists the same keys the zod schema accepts |
| S2 | test/e556-judge-report-record.test.mjs | S2: a pin-3 and an unpinned feature keep the hand-written judge report; the appended text is byte-identical to today's |
| S3 | test/e556-judge-report-record.test.mjs | S3: a pin-3 feature may pass the fields instead; both sections are written and no pin-4 rule refuses an unclean run |
| S4 | test/e556-fields-schema.test.mjs | S4: a write that changes active_feature stamps evidence_schema 4 |
| S5 | test/e556-pin4-rules.test.mjs | S5: a pin-4 PASS without qa_suite_result, or without its exit_code or failed, is refused MISSING_EVIDENCE naming the missing fields; no judge report is created or changed |
| S6 | test/e556-judge-report-record.test.mjs | S6: a pin-4 FAIL needs no field, and the fields a FAIL carries are written |
| S7 | test/e556-pin4-rules.test.mjs | S7: a pin-4 PASS with a clean run is accepted, skipped tests included (passed < total) |
| S8 | test/e556-pin4-rules.test.mjs | S8: a pin-4 PASS on a failing run is refused REVIEW_VERDICT_STATUS_MISMATCH unless every failure is listed off the manifest |
| S9 | test/e556-pin4-rules.test.mjs | S9: with dispatch_mode bugfix a pin-4 PASS is refused while any red is off the manifest, and accepted on a clean run with empty lists |
| S10 | test/e556-pin4-rules.test.mjs | S10: with a manifest, expected_red_diff must be present and count the manifest's real entries (blank and # lines ignored) |
| S11 | test/e556-pin4-rules.test.mjs | S11: with no manifest expected_red_diff is optional; "skipped-no-manifest" is written as the skipped line; a positive count is refused |
| S12 | test/e556-judge-report-record.test.mjs | S12: when a ticket arms the check, a pin-4 PASS needs ac_execution_log, and the per-scenario check reads the written section |
| S12a | test/e556-judge-report-record.test.mjs | S12a: when a proof: line arms the check with no ticket, a pin-4 PASS needs ac_execution_log; an AC1 entry clears it |
| S13 | test/e556-judge-report-record.test.mjs | S13: an AC Execution Log typed inside qa_review cannot override the field; the write is refused and the report is unchanged |
| S14 | test/e556-judge-report-record.test.mjs | S14: a pin-4 chain with no ticket, no proof: line and no manifest needs only the suite result; the report holds the suite line |
| S15 | test/e556-judge-report-record.test.mjs | S15: the server writes each id's judge report in order — verdict heading, suite line, qa_review, Expected-Red Diff, AC Execution Log — and the readers see the PASS |
| S16 | test/e556-judge-report-record.test.mjs | S16: a pin-4 PASS refused by the per-scenario check after the record step leaves the earlier judge report byte-identical |
| S17 | test/e556-fields-schema.test.mjs | S17: in SQLite mode the stored review notes are byte-identical with and without the new fields, and no new refusal fires |
| S18 | test/e556-fields-schema.test.mjs | S18: the served code-reviewer text tells the judge to pass the fields, not to hand-write the report sections; the byte cap holds |
| S19 | (command, judge runs it) | `node --test test/e35-pipeline-order.test.mjs test/error-code-contract.test.mjs` — no test written; also pinned in-suite by `test/e432-judge-report-checks.test.mjs` AC14 (registry 33, pipeline 17) and `test/e424-per-scenario-acceptance.test.mjs` AC11 |
| S20 | (command, judge runs it) | `node scripts/smoke-qa-flow.mjs` — no test written; no suite runs the smoke script. Probe: with pin 4 simulated in a scratch copy, the smoke flow's code-reviewer PASS (`[FAIL] code-reviewer PASS with qa_review accepted`) is the one step that moves, so T-E556-17's `qa_suite_result` edit is load-bearing |
| S21 | (command, judge runs it) | `npm test` — the full suite, including every moved pin below |

Moved pins (red now, green after the build; listed in the manifest):

| file | test | what moved |
|---|---|---|
| test/e23-evidence-schema.test.mjs | AC1-1, AC1-2, AC1-3 | pin value 3 → 4 |
| test/e432-judge-report-checks.test.mjs | AC14 | `EVIDENCE_SCHEMA_CURRENT` 3 → 4 (gate count 33, step count 17 kept) |
| test/e452-allowed-differences.test.mjs | AC7 (first test) | current pin 4 and new-feature stamp 4; the pin-3 envelope still cites `v3` |
| test/e462-stale-comments-wording.test.mjs | AC3 | pin 3 → 4 |
| test/e161-qa-suite-result.test.mjs | AC-E161-9 | JSON keys gain `exit_code`, `failed`; description names both, no longer `gates nothing` (D9) |
| test/e453-served-text-v5.test.mjs | AC1, AC26 | `cr.reject_head` = Copy e556.sop.reject-row |
| test/e453-served-text-v5.test.mjs | AC27 | `tw_update_state` declares `expected_red_diff`, `ac_execution_log`; base keys, order and enums unchanged; `ac_execution_log[].result` enum, if exposed, is `pass`/`fail`/`manual` |
| test/e380-qa-suite-result-sop.test.mjs | AC9, AC13 | PASS row = Copy e556.sop.pass-row |
| test/e424-per-scenario-acceptance.test.mjs | AC12 | step 8 = Copy e556.sop.step8 (equality, was ends-with) |
| test/e433-test-first-rules.test.mjs | AC5 | step 8 substrings, PASS row, rejection row per Copy e556.sop.* |
| test/e433-test-first-rules.test.mjs | AC9 | live `EXPECTED_RED_DIFF_MISSING` / `AC_EXECUTION_LOG_MISSING` hints = Copy e556.hint.er / e556.hint.ac (closed-range base-vs-end checks unchanged) |
| test/e448-judge-evidence-checks.test.mjs | AC19 | `REVIEW_VERDICT_STATUS_MISMATCH` / `AC_EXECUTION_LOG_MISSING` = Copy e556.hint.verdict / e556.hint.ac (count stays 18) |
| test/e448-judge-evidence-checks.test.mjs | new: E556 S5/S10 hint test | `MISSING_EVIDENCE` / `EXPECTED_RED_DIFF_MISSING` = Copy e556.hint.missing-evidence / e556.hint.er |
| test/e459-pass-evidence-rule.test.mjs | AC12 (x2), AC13 (x2) | `HINT_MISSING_EVIDENCE` = Copy e556.hint.missing-evidence (outside the survey) |

Survey files confirmed NOT to move (no edit): `test/ac-execution.test.mjs`, `test/e434-reviewer-visual.test.mjs`,
`test/e118-reviewer-ac-completeness.test.mjs` (cap 14685 holds: the six Copy edits measure 14679 bytes),
`test/e38-next-role-lookahead.test.mjs`, `test/e405-release-runner.test.mjs`, and every T-E556-07..11 "pin-4 PASS
writer" (`qa-flow`, `e150`, `feature-lease`, `e32-e33`, `qa-review-scoped-append`, `repro-first-gate`,
`gates-expected-red`, `e236`, `e139`, `e366`, `e510`, `e423`, `e396`, `e247`, `handoff-write-arg-guard`, `e446`,
`e426`, `e154`, `e151`, `success-metrics`, `hop-count-transitions`, `e461`, `e451`, `e431`). Evidence: a scratch copy
of this tree (outside the repo) with `EVIDENCE_SCHEMA_CURRENT = 4` and a probe rule refusing EVERY pin-4 file-mode
code-reviewer PASS at step `PASS_MISSING_EVIDENCE`, full suite: only the 6 pin-value tests failed and the probe never
fired — no existing test drives a code-reviewer PASS on a pin-4 feature (they seed handoffs with
`writeHandoffState`, which stamps no pin). A second scratch run with the six SOP line edits and the four Copy hints
applied failed exactly the pins moved above (plus `e459`); with the moved test files copied in, only the two
registry-shape pins (AC-E161-9, e453 AC27) stayed red, as expected without the schema change.

## Open Interface Details

- **Pin-4 fixtures**: seeded with `writeHandoffState({ evidenceSchema: 4 })` at `code-reviewer:In_Progress`, so the
  tests do not depend on the stamp value; S4 tests the stamp itself.
- **Writes go through `TOOL_REGISTRY` `tw_update_state` `.run`** (zod, then orchestrator); a zod refusal is a thrown
  error, a gate refusal an `isError` result starting `⛔ <CODE>: `. S1 asserts a schema refusal carries no gate code
  and names the field (or the offending key).
- **S1 boundary values chosen**: `exit_code` 0..255 (300, -1, 1.5 refused), `failed` integer ≥ 0, `scenario_id` 64,
  `ran` 300, `outcome` 200, `test` 500, `disposition` 200, each list 200 rows (201 refused); `expected_red_diff`
  string form is exactly `"skipped-no-manifest"` (`"skipped"` and `""` refused); `qa_suite_result` stays strict
  (unknown key refused). One-line rule: LF, CR and U+2028 refused in `outcome`, `ran`, `test`, `disposition`.
- **MISSING_EVIDENCE text (S5)**: asserts the lead `⛔ MISSING_EVIDENCE: missing qa_suite_result on a code-reviewer
  PASS (evidence schema v4). ` exactly when the whole field is absent; for the partial cases it asserts each missing
  dotted name (`qa_suite_result.exit_code`, `qa_suite_result.failed`) is present and the ` on a code-reviewer PASS
  (evidence schema v4). ` lead, not the join separator (Copy says "comma-joined"). Text ends with the hint.
- **REVIEW_VERDICT_STATUS_MISMATCH text (S8, S9)**: asserts the full lead + `<reason>` + `. ` per Copy e556.err.verdict,
  first-applicable reason in the Copy order; S8 case 1 (`failed 0`, `exit_code 1`) expects the third reason with
  `lists 0`.
- **EXPECTED_RED_DIFF_MISSING text (S10, S11)**: `<path>` = `expectedRedManifestPath(ws, feature)` (the absolute
  path today's message prints); with no manifest the test accepts any non-space path and `0 entries`.
- **AC_EXECUTION_LOG_MISSING field text (S12)**: `<specPath>` accepted as the absolute spec path or `specs/<feature>.md`.
- **Report layout**: the tests pin heading lines, the suite line, the body lines of Copy e556.er-body / e556.ac-line,
  and order (verdict heading < suite line < qa_review < `## Expected-Red Diff` < `## AC Execution Log`); they do not
  pin blank lines between a section heading and its body. The skipped section's body holds the line
  `Expected-Red Diff: skipped (no manifest)` (e556.er-skipped).
- **S14 "release-gate feature"**: feature `release-gate-e556` with a spec that has no `proof:` and no `Ticket:` line.
- **S17**: compares SQLite `reports.notes` of a PASS with all three fields (and `exit_code`/`failed`) against the same
  PASS with only `passed`/`total`/`command`, for a clean and an unclean run; both accepted, rows equal.
- **S18**: the skill file must contain the six Copy lines verbatim (reject row as a prefix); the composed prompt
  (`buildCodeReviewerPrompt`) must contain them after `stripOriginTags`; six hand-write phrases must be gone from both;
  byte cap 14685.

## Added during build (pending — not written by qa-engineer)

The brief forbids qa-engineer to edit `docs/` (only `test/**`), so the ticket file was NOT edited. Two ticket edits
the SOP / spec D10 assign to the test author are left for the coordinator or pm:

1. Append under `## Added during build` (spec D10: a re-baselined test outside the scope survey):
   `### S22 — The MISSING_EVIDENCE hint is the new text wherever it is pinned` — Given the gate registry; When the
   `MISSING_EVIDENCE` hint is read; Then it is Copy e556.hint.missing-evidence verbatim, in
   `test/e459-pass-evidence-rule.test.mjs` as in `test/e448-judge-evidence-checks.test.mjs`;
   `Verification: test test/e459-pass-evidence-rule.test.mjs — AC12: a judge PASS over an id whose report has standing FAIL (no qa_review) -> MISSING_EVIDENCE naming T1 with msg.missing_evidence_file and hint.missing_evidence`;
   `Added: the test author, 2026-12-10, test/e459-pass-evidence-rule.test.mjs pins the MISSING_EVIDENCE hint verbatim and is outside the ticket's scope survey`.
2. Replace each `Verification: automated test` line of S1–S18 and S12a with
   `Verification: test <file> — <test name>` from the Scenario → Test Map above.

## Red Reasons

- `test/e161-qa-suite-result.test.mjs` | AC-E161-9 (E556 re-pin): tools/list tw_update_state inputSchema declares qa_suite_result with the required shape and description — JSON inputSchema qa_suite_result lacks exit_code/failed and still says "gates nothing" (T-E556-12)
- `test/e23-evidence-schema.test.mjs` | AC1-1: first write of a new active_feature stamps evidence_schema: 4 on disk (EVIDENCE_SCHEMA_CURRENT) — EVIDENCE_SCHEMA_CURRENT is still 3; a new feature is stamped 3, not 4 (T-E556-13)
- `test/e23-evidence-schema.test.mjs` | AC1-2: a subsequent same-feature write (no client arg exists to set it) preserves the stamped pin — EVIDENCE_SCHEMA_CURRENT is still 3; a new feature is stamped 3, not 4 (T-E556-13)
- `test/e23-evidence-schema.test.mjs` | AC1-3: an active_feature change drops a stale pin and re-stamps EVIDENCE_SCHEMA_CURRENT — never carries the old value forward — EVIDENCE_SCHEMA_CURRENT is still 3; a new feature is stamped 3, not 4 (T-E556-13)
- `test/e380-qa-suite-result-sop.test.mjs` | AC9: skill-code-reviewer.md's PASS row equals the pinned PASS write byte for byte — content/skill-code-reviewer.md PASS row is not yet Copy e556.sop.pass-row (T-E556-16)
- `test/e380-qa-suite-result-sop.test.mjs` | AC13: the PASS line tells the judge to fill qa_suite_result from the full suite, and the rejection row carries it too — content/skill-code-reviewer.md PASS row is not yet Copy e556.sop.pass-row (T-E556-16)
- `test/e424-per-scenario-acceptance.test.mjs` | AC12 (E556 re-pin): skill-code-reviewer.md step 8 carries Copy e556.sop.step8 verbatim — the judge passes ac_execution_log and the server writes the lines — content/skill-code-reviewer.md step 8 is not yet Copy e556.sop.step8 (T-E556-16)
- `test/e432-judge-report-checks.test.mjs` | AC14 (E435): registry 33, pipeline 17 (base names and order, step 9 renamed), evidence schema 4 (E556), handoff 17, sqlite 2 — EVIDENCE_SCHEMA_CURRENT is still 3 (T-E556-13)
- `test/e433-test-first-rules.test.mjs` | AC5 (E435): skill-code-reviewer.md is the chain's judge (tests vs scenarios, full suite, Expected-Red Diff, AC Execution, audits, PASS and rejection rows, clean-context carve-outs) — SOP step 8 / PASS row / rejection row not yet Copy e556.sop.*; EXPECTED_RED_DIFF_MISSING and AC_EXECUTION_LOG_MISSING hints not yet Copy e556.hint.er / e556.hint.ac (T-E556-16)
- `test/e433-test-first-rules.test.mjs` | AC9 (E435): hints — MISSING_EVIDENCE unchanged, two rewritten hints name steps that exist in skill-code-reviewer.md, 33 live entries (35 in the closed range), only SR_RETURN_CAP_EXCEEDED documentedInProse flipped — SOP step 8 / PASS row / rejection row not yet Copy e556.sop.*; EXPECTED_RED_DIFF_MISSING and AC_EXECUTION_LOG_MISSING hints not yet Copy e556.hint.er / e556.hint.ac (T-E556-16)
- `test/e448-judge-evidence-checks.test.mjs` | AC19: the 18 E458 (8) hints equal their Copy / Strings text verbatim — gates/registry.ts hintStatic for the four codes not yet Copy e556.hint.* (T-E556-16)
- `test/e448-judge-evidence-checks.test.mjs` | E556 S5/S10: the MISSING_EVIDENCE and EXPECTED_RED_DIFF_MISSING hints name the judge-report fields verbatim — gates/registry.ts hintStatic for the four codes not yet Copy e556.hint.* (T-E556-16)
- `test/e452-allowed-differences.test.mjs` | AC7 (E556 re-pin): EVIDENCE_SCHEMA_CURRENT is 4; a new feature's first accepted write stamps evidence_schema: 4; a pin-3 envelope cites Evidence schema: v3 — EVIDENCE_SCHEMA_CURRENT is still 3; new feature stamped 3 (T-E556-13)
- `test/e453-served-text-v5.test.mjs` | AC1: code-reviewer Rejection rows bullet starts with the FAIL write and rolls back only an id the task list already shows [x] — rejection row not yet Copy e556.sop.reject-row; tw_update_state JSON schema lacks expected_red_diff / ac_execution_log (T-E556-12, T-E556-16)
- `test/e453-served-text-v5.test.mjs` | AC26: the content lines this feature changes cite no repo-only path and no bare ticket id — rejection row not yet Copy e556.sop.reject-row; tw_update_state JSON schema lacks expected_red_diff / ac_execution_log (T-E556-12, T-E556-16)
- `test/e453-served-text-v5.test.mjs` | AC27: TOOL_REGISTRY names, input-schema property keys and enums equal base (descriptions are the only registry change) — rejection row not yet Copy e556.sop.reject-row; tw_update_state JSON schema lacks expected_red_diff / ac_execution_log (T-E556-12, T-E556-16)
- `test/e459-pass-evidence-rule.test.mjs` | AC12: a judge PASS over an id whose report has standing FAIL (no qa_review) -> MISSING_EVIDENCE naming T1 with msg.missing_evidence_file and hint.missing_evidence — MISSING_EVIDENCE hintStatic not yet Copy e556.hint.missing-evidence (T-E556-16); outside the ticket survey, see test report
- `test/e459-pass-evidence-rule.test.mjs` | AC12: standing none (hand-written text only, incl. a hand-written '## Round 1 — PASS — by code-reviewer') is not PASS evidence either; several ids are listed with every checked path — MISSING_EVIDENCE hintStatic not yet Copy e556.hint.missing-evidence (T-E556-16); outside the ticket survey, see test report
- `test/e459-pass-evidence-rule.test.mjs` | AC13: a covers: T2 report with standing PASS clears a PASS over [T2] without qa_review; at standing FAIL or none it is rejected MISSING_EVIDENCE — MISSING_EVIDENCE hintStatic not yet Copy e556.hint.missing-evidence (T-E556-16); outside the ticket survey, see test report
- `test/e459-pass-evidence-rule.test.mjs` | AC13: the rule covers every id the PASS lists in completed_tasks (carried-forward ids too), under every evidence_schema pin — MISSING_EVIDENCE hintStatic not yet Copy e556.hint.missing-evidence (T-E556-16); outside the ticket survey, see test report
- `test/e462-stale-comments-wording.test.mjs` | AC3 EVIDENCE_SCHEMA_CURRENT is not bumped by the retitle (4 since E556) — EVIDENCE_SCHEMA_CURRENT is still 3 (T-E556-13)
- `test/e556-fields-schema.test.mjs` | S1: the new fields are accepted and shape-checked — well-formed writes pass zod, malformed ones are refused by the schema — zod qa_suite_result is .strict() without exit_code/failed and has no expected_red_diff / ac_execution_log; pin 3; SOP not edited (T-E556-12, -13, -16)
- `test/e556-fields-schema.test.mjs` | S1: the hand-written JSON copy lists the same keys the zod schema accepts — zod qa_suite_result is .strict() without exit_code/failed and has no expected_red_diff / ac_execution_log; pin 3; SOP not edited (T-E556-12, -13, -16)
- `test/e556-fields-schema.test.mjs` | S4: a write that changes active_feature stamps evidence_schema 4 — zod qa_suite_result is .strict() without exit_code/failed and has no expected_red_diff / ac_execution_log; pin 3; SOP not edited (T-E556-12, -13, -16)
- `test/e556-fields-schema.test.mjs` | S17: in SQLite mode the stored review notes are byte-identical with and without the new fields, and no new refusal fires — zod qa_suite_result is .strict() without exit_code/failed and has no expected_red_diff / ac_execution_log; pin 3; SOP not edited (T-E556-12, -13, -16)
- `test/e556-fields-schema.test.mjs` | S18: the served code-reviewer text tells the judge to pass the fields, not to hand-write the report sections; the byte cap holds — zod qa_suite_result is .strict() without exit_code/failed and has no expected_red_diff / ac_execution_log; pin 3; SOP not edited (T-E556-12, -13, -16)
- `test/e556-judge-report-record.test.mjs` | S3: a pin-3 feature may pass the fields instead; both sections are written and no pin-4 rule refuses an unclean run — zod refuses exit_code/failed; record trigger, composition and section renderers not built (T-E556-12, -13, -15)
- `test/e556-judge-report-record.test.mjs` | S6: a pin-4 FAIL needs no field, and the fields a FAIL carries are written — zod refuses exit_code/failed; record trigger, composition and section renderers not built (T-E556-12, -13, -15)
- `test/e556-judge-report-record.test.mjs` | S12: when a ticket arms the check, a pin-4 PASS needs ac_execution_log, and the per-scenario check reads the written section — zod refuses exit_code/failed; record trigger, composition and section renderers not built (T-E556-12, -13, -15)
- `test/e556-judge-report-record.test.mjs` | S12a: when a proof: line arms the check with no ticket, a pin-4 PASS needs ac_execution_log; an AC1 entry clears it — zod refuses exit_code/failed; record trigger, composition and section renderers not built (T-E556-12, -13, -15)
- `test/e556-judge-report-record.test.mjs` | S13: an AC Execution Log typed inside qa_review cannot override the field; the write is refused and the report is unchanged — zod refuses exit_code/failed; record trigger, composition and section renderers not built (T-E556-12, -13, -15)
- `test/e556-judge-report-record.test.mjs` | S14: a pin-4 chain with no ticket, no proof: line and no manifest needs only the suite result; the report holds the suite line — zod refuses exit_code/failed; record trigger, composition and section renderers not built (T-E556-12, -13, -15)
- `test/e556-judge-report-record.test.mjs` | S15: the server writes each id's judge report in order — verdict heading, suite line, qa_review, Expected-Red Diff, AC Execution Log — and the readers see the PASS — zod refuses exit_code/failed; record trigger, composition and section renderers not built (T-E556-12, -13, -15)
- `test/e556-judge-report-record.test.mjs` | S16: a pin-4 PASS refused by the per-scenario check after the record step leaves the earlier judge report byte-identical — zod refuses exit_code/failed; record trigger, composition and section renderers not built (T-E556-12, -13, -15)
- `test/e556-pin4-rules.test.mjs` | S5: a pin-4 PASS without qa_suite_result, or without its exit_code or failed, is refused MISSING_EVIDENCE naming the missing fields; no judge report is created or changed — zod refuses exit_code/failed; pin-4 rules in REVIEW_VERDICT_STATUS_MISMATCH, PASS_MISSING_EVIDENCE, PASS_EXPECTED_RED_DIFF not built (T-E556-12, -14, -15)
- `test/e556-pin4-rules.test.mjs` | S7: a pin-4 PASS with a clean run is accepted, skipped tests included (passed < total) — zod refuses exit_code/failed; pin-4 rules in REVIEW_VERDICT_STATUS_MISMATCH, PASS_MISSING_EVIDENCE, PASS_EXPECTED_RED_DIFF not built (T-E556-12, -14, -15)
- `test/e556-pin4-rules.test.mjs` | S8: a pin-4 PASS on a failing run is refused REVIEW_VERDICT_STATUS_MISMATCH unless every failure is listed off the manifest — zod refuses exit_code/failed; pin-4 rules in REVIEW_VERDICT_STATUS_MISMATCH, PASS_MISSING_EVIDENCE, PASS_EXPECTED_RED_DIFF not built (T-E556-12, -14, -15)
- `test/e556-pin4-rules.test.mjs` | S9: with dispatch_mode bugfix a pin-4 PASS is refused while any red is off the manifest, and accepted on a clean run with empty lists — zod refuses exit_code/failed; pin-4 rules in REVIEW_VERDICT_STATUS_MISMATCH, PASS_MISSING_EVIDENCE, PASS_EXPECTED_RED_DIFF not built (T-E556-12, -14, -15)
- `test/e556-pin4-rules.test.mjs` | S10: with a manifest, expected_red_diff must be present and count the manifest's real entries (blank and # lines ignored) — zod refuses exit_code/failed; pin-4 rules in REVIEW_VERDICT_STATUS_MISMATCH, PASS_MISSING_EVIDENCE, PASS_EXPECTED_RED_DIFF not built (T-E556-12, -14, -15)
- `test/e556-pin4-rules.test.mjs` | S11: with no manifest expected_red_diff is optional; "skipped-no-manifest" is written as the skipped line; a positive count is refused — zod refuses exit_code/failed; pin-4 rules in REVIEW_VERDICT_STATUS_MISMATCH, PASS_MISSING_EVIDENCE, PASS_EXPECTED_RED_DIFF not built (T-E556-12, -14, -15)

Expected-red count: 40. Green-now scenario tests: S2 (`test/e556-judge-report-record.test.mjs`, regression guard for the pin-3 / no-pin route, green before and after the build) and the source-hygiene check in `test/e556-fields-schema.test.mjs`. Every other test is as before (baseline probe 2026-12-10: 0 failed).
