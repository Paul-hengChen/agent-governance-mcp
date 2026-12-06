# Test report — e510-open-task-sibling (T-E510-01)

Author: qa-engineer. Ticket: docs/tickets/E510.md. Spec: specs/e510-open-task-sibling.md.
Test-file placement: brief's `Test-file placement` line (create `test/e510-open-task-sibling.test.mjs`, pre-authorized);
no existing test covers ticket-part skipping, and only `test/e510-*.test.mjs` is in the lane's owned set.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e510-open-task-sibling.test.mjs | S1 — a stopped sibling's rows do not block the PASS |
| S2 | test/e510-open-task-sibling.test.mjs | S2 — the passed ticket's own open row still blocks |
| S3 | test/e510-open-task-sibling.test.mjs | S3 — ids without a ticket part still count |
| S4 | test/e510-open-task-sibling.test.mjs | S4 — the lane's own first ticket counts |
| S5 | test/e510-open-task-sibling.test.mjs | S5 — the ticket part matches whole parts only |
| Context (e247) | test/e510-open-task-sibling.test.mjs | E510 context — the two-argument listOpenFeatureTasks call returns what it returns today (e247) |
| Context (e448) | test/e510-open-task-sibling.test.mjs | E510 context — the PASS_TASKS_INCOMPLETE hint stays byte for byte as pinned (e448) |

Every scenario runs end to end through `handleUpdateState` in file mode (`FileHandoffStorage`), ledger at
`.current/e900/tasks.md`, `active_feature: e900-e902-fix`; each test asserts `featureLaneLedger(...).armed === true` as
a control. Temp workspaces under `os.tmpdir()`, removed with `fs.rmSync` in an `after` hook. Setup follows
`test/e247-pass-tasks-incomplete.test.mjs` (seed `code-reviewer:In_Progress`, `forceSeedStamp`, review_reports per
completed id for E448).

## Open Interface Details

- S3, S4, S5 write PASS with `completed_tasks: []` and no `qa_review` (a `qa_review` with no target fires
  QA_REVIEW_TARGET_REQUIRED, a different gate). Verified today that such a PASS reaches PASS_TASKS_INCOMPLETE
  (S4 green, S5 rejected by that gate only).
- "Naming X and not Y" (S2, S3) is asserted as the exact ordered id list parsed from
  `⛔ PASS_TASKS_INCOMPLETE: <ids>. `, i.e. the only listed id is the expected one.
- S2 also checks the unchanged rejection format: `. Lane ledger <path> has open task(s) not in completed_tasks. `
  then the pinned hint as the text's suffix.
- S5 "is skipped" is asserted as the PASS being accepted (T-E90-01 is the only open row).
- The e247/e448 pins are restated as a literal copy of the e448 hint compared with `gate(...).hintStatic`, and a
  two-argument `listOpenFeatureTasks` call over sibling-shaped ids, which must list them all.

## Red Reasons

- S1: `listOpenFeatureTasks` has no feature argument yet; rejection `PASS_TASKS_INCOMPLETE: T-E901-01`.
- S2: rejection lists `T-E901-01, T-E902-02`; expected `T-E902-02` only.
- S3: rejection lists `T-1, T-E901-01`; expected `T-1` only.
- S5: rejection `PASS_TASKS_INCOMPLETE: T-E90-01`; expected the PASS accepted.

Green today (behaviour already holds, kept as guards): S4, both E510 context checks.

## Run

- `node --test test/e510-open-task-sibling.test.mjs`: 7 tests, 3 pass, 4 fail (S1, S2, S3, S5) — matches the manifest.
- `npm test` (full, headless): 5303 tests, 5296 pass, 4 fail (exactly the four above), 3 skipped. No other test changed.
- CI runnability: headless, no human interaction.

## Notes

- Ticket `Verification:` lines were not rewritten: `docs/tickets/E510.md` is outside the ticket's allowed paths in this
  batch lane. The map above names the test for each scenario.

## sr-engineer return 1 (2026-12-06)

- Reason (sr-engineer): `readHandoffState` (`tools/handoff-parse.ts`) returns a JSON string, so `st.status` in S1 and
  S2 was always `undefined`: S1's `assert.equal(st.status, "PASS")` could never pass and S2's
  `assert.notEqual(st.status, "PASS")` was vacuous.
- Verified independently: the signature is `readHandoffState(workspacePath: string): string`, and
  `test/dispatch-mechanism.test.mjs` reads it with `JSON.parse(readHandoffState(ws))`. A real test defect.
- Fix: S1 and S2 now read `JSON.parse(readHandoffState(ws))`. These were the only two `readHandoffState` uses in the
  file. Scenario meaning unchanged.
- Manifest: nothing is expected red after the T-E510-02 build; the former entries are kept as `#` comments.
- Run after the fix: `node --test test/e510-open-task-sibling.test.mjs` 7/7 pass.
