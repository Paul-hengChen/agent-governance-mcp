# Judge report — T-E528-01

covers: T-E528-01, T-E528-02

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Expected-Red Diff
- Manifest `qa_reports/expected-red_e528-doc-reads-tickets.txt` is comment-only (no `<file> | <name>` entries); it records S3 as red until T-E528-02.
- S3 (command, not a test entry): now green. T-E528-02 repointed E513 lines 139/161/168.
- Actual reds: none. S2 is 73/73 pass, and `check-scenario-tests --run` (which runs the suite) reports 230 named tests in 60 done tickets passed. No red is off the manifest.

## AC Execution Log
- S1 — node -e "...scripts/check-doc-reads.mjs over the surviving owned files..." (ticket command verbatim) — exit 0 — pass
- S2 — node -e "...node --test over the surviving owned files..." (ticket command verbatim) — 73 tests, 73 pass, 0 fail — pass (command half). The diff-review half fails: three code-only assertions were deleted from test/e422-ticket-format-doc.test.mjs (see review_reports/review_T-E528-01.md R1)
- S3 — node scripts/check-tickets.mjs docs/tickets/E513.md && node scripts/check-scenario-tests.mjs --run — "1 file(s), 13 scenario(s), 0 problem(s)"; "ok — 230 named test(s) in 60 done ticket(s) passed" — pass
## 2026-12-07T06:22:36.281Z — FAIL — by code-reviewer

suite-result: 73/73 passed (server-recorded from qa_suite_result; command: node --test over the 7 surviving owned test files (ticket E528 S2 command))

Round 1 CHANGES_REQUESTED. S1 exit 0; S2 command 73/73 pass; S3 exit 0 (E513 13 scenarios 0 problems; 230 named tests in 60 done tickets passed). R1 (required, test defect): test/e422-ticket-format-doc.test.mjs dropped three assertions whose operands are only dist/tools/ticket-file.js exports — base 735d77ea L75 `assert.equal(TICKET_STATUSES.length, 3);`, L83 `assert.ok(FORBIDDEN_FIELD_NAMES.length >= 7);`, L88-90 the `for (const required of [...]) assert.ok(FORBIDDEN_FIELD_NAMES.includes(required), required);` loop. Ticket E528 (`An assertion on ... code output stays unchanged`; S2 `every assertion that read no document is still present, unchanged`) and the spec's own Reading rule ([S2-literal], stays byte-unchanged even when the rest of its test goes) require keeping them; the spec's e422 per-file bullet contradicts that rule. No other test pins these values. Fix: restore the two imports and the three assertion lines byte-unchanged in e422, inside tests titled without a document name (as e425 AC8 / e428 AC5). All other removals verified as document reads; E513 lines 139/161/168 correct; no file outside the owned set. review_report: review_reports/review_T-E528-01.md


## Round 2 — APPROVED — by code-reviewer

## Expected-Red Diff
- The manifest `qa_reports/expected-red_e528-doc-reads-tickets.txt` has comments only (no `<file> | <name>` entries) and records S3 as red until T-E528-02. S3 is now green, because T-E528-02 is built.
- Actual reds: none. S2 passes 75/75, and `check-scenario-tests --run` (which runs every test/*.test.mjs) reports all 230 named tests passed. No red is off the manifest.

## AC Execution Log
- S1 — node -e "...scripts/check-doc-reads.mjs over the surviving owned files..." (ticket command verbatim) — exit 0 — pass
- S2 — node -e "...node --test over the surviving owned files..." (ticket command verbatim) — 75 tests, 75 pass, 0 fail, exit 0; diff review: restored base L75/L83/L88-90 byte-identical — pass
- S3 — node scripts/check-tickets.mjs docs/tickets/E513.md && node scripts/check-scenario-tests.mjs --run — "1 file(s), 13 scenario(s), 0 problem(s)"; "ok — 230 named test(s) in 60 done ticket(s) passed"; exit 0 — pass
## 2026-12-07T06:32:41.927Z — PASS — by code-reviewer

suite-result: 75/75 passed (server-recorded from qa_suite_result; command: node --test over the 7 surviving owned test files (ticket E528 S2 command))

Round 2 APPROVED. R1 resolved by 84e7f7b4: imports FORBIDDEN_FIELD_NAMES / TICKET_STATUSES restored; base 735d77ea L75, L83, L88-90 present byte-identical (grep -xF) in test/e422-ticket-format-doc.test.mjs inside doc-free titles 'AC8 the parser exports three status forms' and 'AC8 and AC3 the parser forbids at least seven field names, including the governance names'. No other code/test/ticket/spec change since round 1; round-1 checks of every other removal hold. S1 exit 0; S2 75/75 pass exit 0; S3 exit 0 (E513: 13 scenarios 0 problems; check-scenario-tests --run, which runs every test/*.test.mjs: 230 named tests in 60 done tickets passed — the sr handoff's '13 named tests' conflated check-tickets' scenario count). Expected-red manifest comment-only; no actual reds. One optional finding (e422 header omits the parser-export tests). review_report: review_reports/review_T-E528-01.md

