# Tests — e576-addendum-scenario-check

Ticket: `docs/tickets/E576.md` (S1). Spec: `specs/e576-addendum-scenario-check.md`. Task: T-E576-01.
Base: de50faa4. Not bugfix mode (`dispatch_mode` absent = feature).

## Decision: no new test file

- S1 is `Verification: command grep -q 'scenario-results-node.mjs' docs/lane-protocol-addendum.md && grep -q 'check-scenario-tests.mjs --results' docs/lane-protocol-addendum.md`.
- `docs/ticket-format.md` *Tests never read documents*: a test file never reads a tracked `.md` outside
  `content/`/`templates/`; `docs/lane-protocol-addendum.md` is such a document. The same section allows a
  `command` verification to read one.
- `docs/ticket-format.md` *Named tests checked in CI*: `command` verifications are out of scope of the
  named-test check, so no `Verification: test ...` line is needed.
- Dispatch brief `Test-file placement`: no new test file expected; creating one is not pre-authorized and
  `test/**` is forbidden for this lane. Branch acted on: no new test (SOP step 4a/4b, command scenario).
- Ticket verification line left unchanged (it is a `command` line, not `automated test`).
- No-new-test record: `qa_reports/no-new-test_e576-addendum-scenario-check.txt`.

## Scenario → Test Map

| scenario | test | verified by |
|---|---|---|
| S1 | none (command scenario) | code-reviewer runs the S1 command verbatim from the worktree root; passes on exit 0 |

## Open Interface Details

None. The bullet's content (three commands verbatim, exit-0 rule) is fixed by the spec; wording is sr-engineer's.

## Red Reasons

- S1 (command, not a test): red now. Ran at de50faa4 from the worktree root, exit 1:
  `docs/lane-protocol-addendum.md` does not yet name `scenario-results-node.mjs` / `check-scenario-tests.mjs --results`.
  Turns green when sr-engineer adds the §3 bullet.

## Expected-red manifest

Not written. No new or updated test exists, so no suite test is red; S1's red state is a command result,
not a test entry. The feature is not bugfix mode, so the repro-manifest gate needs only the no-new-test record.

## Regression run

Not run: this hop changed no test and no source (only `qa_reports/`), so the suite is as before.

## CI runnability

Unchanged; the S1 command is headless (`grep -q`).
