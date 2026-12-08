# Review — T-E528-01

covers: T-E528-01, T-E528-02

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
- Reviewed `git diff 735d77ea...HEAD` (commits 042a8709, 0c65b44e, 549d4c05): document-reading assertions removed from 8 owned test files (e427 deleted whole, 7 retitles), and the three `docs/tickets/E513.md` Verification lines repointed (R14).
- Every file changed is in the owned set: the 8 test files, `docs/tickets/E513.md` (lines 139/161/168 only), `docs/tickets/E528.md` (only a `## Decisions made during the work` section), `specs/e528-*`, `qa_reports/`, `.current/e528/**`.
- S1, S2 (command half) and S3 run green (see `qa_reports/review_T-E528-01.md`).
- S2's second half (code review: "every assertion that read no document is still present, unchanged") fails: three assertions in `test/e422-ticket-format-doc.test.mjs` that read only parser exports were deleted.
- Verdict: CHANGES_REQUESTED (test defect, route qa-engineer).

## AC Completeness
- S1 — implemented — `scripts/check-doc-reads.mjs` over the 7 surviving owned files exits 0.
- S2 — partial — `node --test` over the 7 surviving files: 73/73 pass, exit 0; the code-review half fails (finding R1 below).
- S3 — implemented — `check-tickets docs/tickets/E513.md` and `check-scenario-tests --run` exit 0; E513 lines 139/168 carry spec titles `title.e513-s8` / `title.e513-s12` verbatim, line 161 is `- Verification: automated test` + blank line + `e513.removed` before `### S12`.

## Correctness
- **R1 (required, test defect)** — `test/e422-ticket-format-doc.test.mjs`: three assertions whose operands come only from code (`dist/tools/ticket-file.js` exports) and read no document were deleted together with the two doc tests that held them (base `735d77ea` lines 75, 83, 89):
  ```js
  assert.equal(TICKET_STATUSES.length, 3);
  assert.ok(FORBIDDEN_FIELD_NAMES.length >= 7);
  for (const required of ["next_role", "agent_id", "handoff", "lane", "round", "evidence", "dispatch"]) {
    assert.ok(FORBIDDEN_FIELD_NAMES.includes(required), required);
  }
  ```
  The ticket's *How to change them* says "An assertion on `content/**`, `templates/**` or code output stays unchanged", S2 says "every assertion that read no document is still present, unchanged", and the spec's own *Reading rule* says such an assertion "stays byte-unchanged (S2), even when the rest of its test goes". The spec's e422 per-file bullet (delete the 14 tests whole, drop the `FORBIDDEN_FIELD_NAMES` / `TICKET_STATUSES` imports) contradicts that rule. The ticket rule wins here, and the spec's general rule agrees with it. No other test pins these values: `test/e424-per-scenario-acceptance.test.mjs:416` checks only that the export names exist. So the parser's forbidden-name list (`next_role`, `agent_id`, …) and its three status forms lose their only guard.
  Fix: restore the two imports and the three assertion lines byte-unchanged (the `for` loop line included) in `test/e422-ticket-format-doc.test.mjs`, inside tests whose titles name no document (for example `AC8 the parser exports three status forms` and `AC8 and AC3 the parser forbids at least seven field names, including the governance names`), with the same treatment the spec gives e425 AC8 / e428 AC5 [S2-literal]. Optional for pm: correct the spec's e422 bullet so that it matches its own Reading rule.
- Every other removed assertion was checked: each one's operand or message derives from `docs/ticket-format.md`, `docs/lane-protocol.md`, `docs/config.md`, `docs/install.md` or `docs/tickets/E511*.md`, or it checks a command run over a document (e513 S12's check-tickets and `agc trial` runs, R20). The [S2-literal] keeps are present and unchanged: e425 AC8 `C["C-LP2"]` sanity, e428 AC5 `TF_B.length`, e428 sanity asserts in AC2/AC3/AC4/AC7/AC8/AC10/AC11, and e513 S12's two `words()` assertions.
- e428 AC8: the `deepEqual(sourceWrites(...))` line changed its argument list. This is required, because the removed `fmt` parameter carried the document read. The asserted values and the message are unchanged, and the spec names it. Accepted.
- e426 AC9 (entry dropped from `ADDED`) and e428 AC12 (`scanned > 20` dropped) are recorded pm decisions in `docs/tickets/E528.md` *Decisions made during the work*. The loop assertion lines are byte-unchanged. Accepted.
- Named tests (4a): E513 S8 and S12 now name titles that exist in their files, and `check-scenario-tests --run` finds them.

## Quality
- No leftover unused constants or helpers in the touched files (checked `assertMapShape`, `linesOf`, `baseOf`, `count`, `norm`, `cells`, `block`, `nonBlank`, `CHECK_TICKETS`).
- e513 S12's `{ timeout: 900000 }` was dropped along with the long runs. Fine.
- Comments trimmed only where they describe deleted reads. Comment check (5d): every comment the diff adds is a header/WHY sentence describing what remains. Kept.

## Architecture
No architecture spec. Test-only and ticket-line change. No layering change.

## Security
No findings. No code, no new input boundary.

## Performance
No findings. Net removal of file reads. e513 S12 no longer runs six `agc trial` suites (a large speed-up).

## Verdict
CHANGES_REQUESTED — R1: three code-only assertions in e422 were deleted, which breaks S2's "every assertion that read no document is still present, unchanged".

## Round 2 — APPROVED — by code-reviewer

## Summary
- Re-judged `git diff 735d77ea...HEAD` after rework commit 84e7f7b4. The only change to code or tests since round 1 is `test/e422-ticket-format-doc.test.mjs` (+12/-1). `docs/tickets/E513.md`, `docs/tickets/E528.md` and `specs/` are unchanged since 549d4c05.
- R1 is fixed. The imports `FORBIDDEN_FIELD_NAMES` and `TICKET_STATUSES` are restored. Base `735d77ea` lines 75, 83, 88, 89 and 90 are each present in HEAD as byte-identical whole lines (checked with `grep -xF` against `git show 735d77ea:test/e422-ticket-format-doc.test.mjs`). They sit in two new tests whose titles name no document: `AC8 the parser exports three status forms` and `AC8 and AC3 the parser forbids at least seven field names, including the governance names`.
- S1, S2 and S3 were re-run verbatim and all exit 0. S2 is 75/75 (73 plus the 2 restored tests). In S3, `check-scenario-tests --run` reports 230 named tests in 60 done tickets passed. The "13 named tests" in the sr handoff is wrong: 13 is check-tickets' scenario count for E513.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — `scripts/check-doc-reads.mjs` over the 7 surviving owned files exits 0. The restored tests read only `dist/tools/ticket-file.js` exports.
- S2 — implemented — `node --test`: 75/75 pass, exit 0. Diff review: every assertion that reads no document is present and unchanged (R1 is closed; the round-1 checks of every other removal still hold, because no other test line changed).
- S3 — implemented — `check-tickets docs/tickets/E513.md` gives 13 scenarios and 0 problems. `check-scenario-tests --run` passes 230 named tests in 60 done tickets. Both exit 0.

## Correctness
- R1 (round 1, required) — resolved, as described above. The import line differs from base only by dropping `parseTicketFile`, which nothing uses. This is acceptable: an import is not an assertion.
- No new findings.

## Quality
- optional — `test/e422-ticket-format-doc.test.mjs:2-3`: the header now describes only the template tests and does not mention the two parser-export tests. This is report-only.

## Architecture
No architecture spec. Test-only and ticket-line change.

## Security
No findings.

## Performance
No findings. The two restored tests check arrays in memory.

## Verdict
APPROVED — R1 is resolved with byte-identical restored assertions, S1–S3 exit 0, and no file outside the owned set changed.
