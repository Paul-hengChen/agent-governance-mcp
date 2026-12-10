# Review — T-E556-01 (e556-judge-report-fields)

covers: T-E556-01, T-E556-02, T-E556-03, T-E556-04, T-E556-05, T-E556-06, T-E556-07, T-E556-08, T-E556-09, T-E556-10, T-E556-11, T-E556-12, T-E556-13, T-E556-14, T-E556-15, T-E556-16, T-E556-17

## Summary
- The server now writes the judge report's suite line, `## Expected-Red Diff` and `## AC Execution Log` sections from new `tw_update_state` fields (`qa_suite_result.exit_code` / `.failed`, `expected_red_diff`, `ac_execution_log`). It shape-checks them as one-line, length-bounded strings and adds pin-4 PASS rules on existing codes and steps. `EVIDENCE_SCHEMA_CURRENT` goes from 3 to 4.
- Scope: diff `8dcd613b...HEAD`, 60 files. The fan-out check finds 0 out of bounds. The forbidden files are untouched: tools/handoff-write.ts, tools/handoff-parse.ts, tools/evidence-file.ts, gates/visual.ts, schema/migrations-handoff.ts and content/const-*.md. Gate count is 34 and step count is 17, both at base and at HEAD.
- Tests: three new scenario files cover S1–S18 and S12a, with exact-text assertions on the public tool entry. The moved pins are within the ticket survey. S22 is a valid re-baseline.
- Suite: 5298/5301 passed, 0 failed, 3 pre-existing environment skips, exit 0. S19 passed 35/35 and S20 passed 12/12. `npm audit --audit-level=high` exits 0. `tsc --noEmit` is clean, and dist/ is unchanged by the pretest rebuild.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — tools/registry.ts (`oneLineField`, `expectedRedDiff`, `acExecutionLogEntry`, the qa_suite_result keys and the JSON copy); test/e556-fields-schema.test.mjs S1 (two tests).
- S2 — implemented — gates/qa-review.ts `composeJudgeReportNotes`: with no new field the text is today's; test S2 compares it byte for byte against `recordReviewInFile`.
- S3 — implemented — the record trigger is widened under every pin; the pin-4 rules are gated by `judgeFieldRulesApply` (handoff-orchestrator.ts, `evidenceSchemaPin >= EVIDENCE_SCHEMA_JUDGE_FIELDS`).
- S4 — implemented — gates/evidence-schema.ts `EVIDENCE_SCHEMA_CURRENT = 4`.
- S5 — implemented — the pin-4 rule in the PASS_MISSING_EVIDENCE step; the record's undo leaves no file.
- S6 — implemented — FAIL writes are outside `judgeFieldRulesApply` (PASS only); the fields are recorded.
- S7, S8, S9 — implemented — `uncleanRunReason` in the REVIEW_VERDICT_STATUS_MISMATCH step, before the record step; the reason order matches Copy e556.err.verdict.
- S10, S11 — implemented — `countExpectedRedManifestEntries` (D4) and the pin-4 rule in PASS_EXPECTED_RED_DIFF; a hand-written section does not stand in for the field.
- S12, S12a — implemented — `acExecutionLogArmed` (D6) and the pin-4 rule in PASS_AC_EXECUTION_LOG; the per-scenario check reads the section the server wrote.
- S13 — implemented — the server's sections are written after `qa_review`, and the last heading wins.
- S14 — implemented — a suite-only PASS is accepted and the report holds the suite line.
- S15 — implemented — each id gets the parts in order; `judgeReportStanding`, `hasEvidenceAnywhere` and `checkLaneEvidence` all read the PASS.
- S16 — implemented — the existing undo of the record step covers it.
- S17 — implemented — `judgeReportFields(parsed, fileMode=false)` drops `failed` and `exit_code`; SQLite keeps the qa_review trigger.
- S18 — implemented — content/skill-code-reviewer.md has the six lines verbatim (14679 bytes, cap 14685).
- S19 — implemented — no new code or step (34 gates and 17 steps at base and HEAD; e35 and error-code-contract pass 35/35).
- S20 — implemented — scripts/smoke-qa-flow.mjs sends the suite result; 12/12 pass.
- S21 — implemented — full suite green.
- S22 — implemented — test/e459 re-baseline, checked against all three conditions: (1) only the test file changed (one constant plus a two-line comment); (2) it is the same kind of assertion, a verbatim string constant used in the same `MSG_MISSING_EVIDENCE_FILE` check; (3) the new value equals `gates/registry.ts` MISSING_EVIDENCE `hintStatic` and Copy e556.hint.missing-evidence byte for byte. The ticket entry has its `Added:` line and its verification line, and the named test exists.

## Correctness
- Tests (step 4/4a): every automatable scenario has a named test. All 20 verification titles exist verbatim; the S11 title differs only by the JS-escaped quotes in its source. The assertions check exact message prefixes, the hint suffixes, the byte-identity of state and report snapshots on refusals, and the section bodies, so none would pass on a wrong result. The tests go through `TOOL_REGISTRY.run` → zod → orchestrator, which is the public interface. S17 actually ran: better-sqlite3 was present and the test was not skipped.
- Expected-Red Diff: the manifest has 40 entries; all 40 are green and there are 0 reds off the manifest.
- The pin-4 suite rule sits inside PASS_MISSING_EVIDENCE, after the existing per-id check (sr-engineer's flag 1). A pin-4 PASS with no qa_review and no record therefore reports today's id-naming MISSING_EVIDENCE message. Its hint still names `qa_suite_result with exit_code and failed`, so the S5 "hint naming the missing fields" property holds. The ticket fixes the order of steps, not the order of rules within a step. No finding.
- The SQLite notes leave out `failed` and `exit_code` (sr-engineer's flag 2). The ticket requires this ("the stored notes stay byte-identical to today's"), and S17 asserts it. No finding.
- The refusal text says `v${pin}` (sr-engineer's flag 3). The rule runs only at pin ≥ 4, so it prints v4 today, which matches Copy. No finding.
- A field value such as `covers: X` (sr-engineer's flag 4). A `test` value of `covers: X` renders as `  - covers: X — …`, and `COVERS_LINE_RE` (tools/evidence-file.ts:160) accepts that line. The judge (code-reviewer) is the only writer of these fields, and it can already write any `covers:` line, multi-line, through free-text `qa_review` today. The new fields are one-line and prefixed, so they are a narrower channel than the existing one. This ticket introduces no new trust class, so it is not a defect of this ticket. recommended: if covers-spoofing ever matters, filter the line at the reader, which covers qa_review too.
- optional: `scenario_id`, `ran` and `outcome` have no `min(1)`, so an empty `scenario_id` renders as `-  — … — pass`. The per-scenario check simply finds no matching id, so this is harmless.

## Quality
- Naming and structure follow the surrounding code. The renderers are pure exports, as D7 asks, and the old `suiteResultLine` and `composeQaReviewNotes` are fully replaced, leaving no dead code.
- Comment check (5d), `agc check — comments` warnings that touch the diff. All are kept, each for the reason given:
  - gates/evidence-schema.ts:1, a 17-line block: the per-pin rule list is this module's contract.
  - gates/expected-red.ts:1, a 9-line block: the header now names the count rule.
  - tools/handoff-orchestrator.ts:758, an 11-line block: the existing record-step block gains four lines on the file-mode trigger.
  - tools/handoff-types.ts:165, a 9-line block: the field-semantics comment names pin 4.
  - Three test file headers: Given/When/Then intent.
  - recommended: trim the evidence-schema.ts header by moving the per-pin rules to docs/schema-versions.md, which now holds the same table.

## Architecture
- There is no architecture spec. The architect was skipped per the spec's Dependencies section, and the spec's implementation map stands in for one. Every rule sits in the step the map names: 8, 10 (record), 13, 15 and 16. docs/architecture.md and docs/schema-versions.md are updated to match. No layering change.

## Security
- Every new string is one line by construction: `QA_SUITE_COMMAND_FORBIDDEN_RE` refuses C0 control characters, DEL, U+0085, U+2028 and U+2029. Every string is length-bounded and every list capped at 200, so no value can add a heading or row to the server-written section. Manifest reads never throw. No secrets, and no new input reaches the filesystem path: the paths are derived from `active_feature` exactly as before.

## Performance
- The pin-4 rules add one manifest read and one spec read (plus a ticket scan) per PASS write. The rendering is linear in rows, with at most 200 per list. There is no hot-path regression.

## Verdict
APPROVED — every scenario S1–S22 (including S12a) is implemented and covered by a sound test, the suite is green, and no required finding remains.
