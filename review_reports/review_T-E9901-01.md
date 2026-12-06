# Review — T-E9901-01

## Round 1 — APPROVED — by code-reviewer

## Summary
- Diff `087c1a32...HEAD` (3 commits): adds `scratch-s9/e9901.md` (`E9901 wave 1\n`), the S1 test `test/e9901-scratch.test.mjs`, and a one-entry re-baseline of `NON_SOURCE_DIRS` in `test/release-staging.test.mjs` (S2, `## Added during build`). The rest is lane bookkeeping: the spec, ticket S2, qa_reports, `.current/e9901/`.
- Scope: `node scripts/fanout.mjs check specs/fanout-s9-scratch.md e9901 --base 087c1a32` reported 10 files changed, 0 out of bounds, exit 0. The check names `test/release-staging.test.mjs` as a re-baseline that an added scenario names.
- Verdict: APPROVED.

## AC Completeness
AC S1 — implemented — scratch-s9/e9901.md:1 (bytes `E9901 wave 1\n`); test/e9901-scratch.test.mjs:14-17
AC S2 — implemented — test/release-staging.test.mjs:70 (`"scratch-s9/"` in `NON_SOURCE_DIRS`); the Partition test at test/release-staging.test.mjs:771 passes

## Correctness
No required findings.
- S1 test: it does a strict equality check on the whole file content (`assert.equal(content, "E9901 wave 1\n")`), through the public artifact. Negative control, run in a clone outside the worktree: content without the trailing newline makes the test fail (0 pass / 1 fail).
- S2 re-baseline, against the three conditions in docs/ticket-format.md *Batch summary*:
  1. Only the test file changes. The diff adds one line to the `NON_SOURCE_DIRS` array and nothing else. No fixture or golden file is involved.
  2. The kind of assertion and what it checks are unchanged. The Partition assertion body (test/release-staging.test.mjs:771ff) is untouched.
  3. The new expected value is exactly what the ticket's change produces: one more list entry, for the one new tracked top-level directory `scratch-s9/`.
  - Stop conditions also checked. No other wave-1 lane owns the file (e9902 is wave 2). The e9901 forbidden list does not name it. It is not a shared generated file. The manifest scope cut names it explicitly (需要更新基準).
  - Negative control: in a clone at ac045cb7 with the entry removed, the Partition test fails with `uncovered: ["scratch-s9/"]`, so the entry is load-bearing.
- recommended: docs/tickets/E9901.md keeps `Verification: automated test` on S1 and S2, but the tests now exist. docs/ticket-format.md:127-128 says that line "is replaced by `Verification: test <path> — <title>`" once the test exists. The fan-out check lists Verification-line edits as allowed ticket-file bookkeeping, so qa's reason ("brief forbade touching the ticket file") does not hold under the lane rules. Impact is low: an unnamed `automated test` line is outside the named-test check (ticket-format.md:211-212), so no gate depends on it, and this ticket never lands on main. It is not blocking. The test titles to use are in qa_reports/tests_e9901-scratch-wave1.md.

## Quality
No findings. The test follows the repo's ROOT-resolution idiom. The header comment states the contract briefly. The inline comment on the new `NON_SOURCE_DIRS` entry matches the style of its neighbours. `agc check — comments`: no comment the diff adds is over length.

## Architecture
There is no architecture spec (no-design, single trivial ticket). No layering change. No TS, dist/ or content/ edits.

## Security
No findings. A static text file and two tests. No input crosses a trust boundary. No secrets.

## Performance
No findings. One synchronous small-file read in a test.

## Verdict
APPROVED — S1 and S2 are both met with sound tests (negative controls confirm both). The re-baseline meets all three conditions, scope is contained (0 out of bounds), and every full-suite failure is environmental (the better-sqlite3 native binding), not this diff.
