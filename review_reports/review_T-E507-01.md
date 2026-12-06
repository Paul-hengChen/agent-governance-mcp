# Review — T-E507-01

covers: T-E507-01, T-E507-02

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
- Feature e507-iterm-timeout: a 30 s `timeout` on the shared `osascript` runner (`tools/lane-launch.ts`), an `ETIMEDOUT` → unknown branch in `conductorCheck` (`tools/conductor.ts`), one SOP sentence (`content/skill-conductor.md`), rebuilt `dist/`, and six scenario tests (`test/e507-iterm-timeout.test.mjs`).
- Base `2a6431aa`, commits b1db8043 (tests) and e66299ad (build). Every touched file is in the lane's owned set; `test/fixtures/e466/skill-conductor.expected.md` was not recreated; the e466 harness was not edited.
- The implementation meets S1–S6 and the ticket's rule that only `ETIMEDOUT` reads unknown (checked by hand, see Correctness). Full suite 5299/5302 pass, 0 fail, 3 skipped.
- Verdict: CHANGES_REQUESTED, because of a test defect. No test pins the ticket's explicit rule that any other probe error behaves as today. A catch-all mutation passes all six tests.

## AC Completeness
AC (S1) — implemented — tools/lane-launch.ts:820-822 (`OSASCRIPT_TIMEOUT_MS = 30000`, `timeout: OSASCRIPT_TIMEOUT_MS` in `runOsascript`)
AC (S2) — implemented — tools/conductor.ts:728-751 (`probeWindow` and the `CONDUCTOR_OUT.unknown` branch, exit 0, no save)
AC (S3) — implemented — tools/conductor.ts, the unchanged `false` path
AC (S4) — implemented — tools/conductor.ts, the unchanged `true` path
AC (S5) — implemented — tools/lane-launch.ts:460, the unchanged `.catch(() => true)`
AC (S6) — implemented — content/skill-conductor.md:25

## Correctness
- **required (test defect)**: the ticket's Context says "Only a timeout error (`code` `ETIMEDOUT`) reads as unknown; any other error thrown by the window probe in `check` behaves as it does today". Spec Design decision 2 repeats it ("Any other thrown error propagates exactly as today (no catch-all)"). No test covers this. Negative control in a scratch copy outside the worktree: I replaced `if ((e as …)?.code === "ETIMEDOUT") return "unknown";` with an unconditional `return "unknown";` in `tools/conductor.ts:734`. With that change, `check` given an `EACCES`-coded probe error printed the unknown line and exited 0. S2–S5 would all stay green, because none of them throws a non-`ETIMEDOUT` error from `check`'s probe. The real HEAD code rethrows (`threw EACCES`), so the build is correct and only the pin is missing. Under SOP step 4 this is a case the ticket already decides, so it is a test defect: add a test, e.g. `check` with an `exists` that throws an error with another `code` (or none) rejects or propagates as before, prints no unknown line, and saves no step. Because the ticket file is not in the lane's owned set, the coordinator decides whether the `## Added during build` entry for it goes in `docs/tickets/E507.md` or is recorded only in `qa_reports/tests_e507-iterm-timeout.md`.
- Tests S1–S6 otherwise exercise their scenarios on the public interface and are not vacuous. S1 reads the dist export and the runner's source slice. S2 checks the exact line, exit 0, no gone line on either stream, and a byte-identical state file. S3 checks exit 1, the gone line and step `integrator-gone`. S4 checks exact output arrays with and without a question. S5 checks the lane status read while the probe is timing out. S6 composes the served prompt and checks only the ending of *The integrator gone* paragraph (*Limits* is not frozen; ticket review A2 respected).
- Node's timeout error shape is confirmed empirically: `execFileSync("sleep",["5"],{timeout:200})` throws `code` `ETIMEDOUT`. `createItermDriver().exists` does not catch errors, so a real timeout reaches `probeWindow`.
- `qa_reports/expected-red_e507-iterm-timeout.txt`: S1, S2 and S6 are all green now; no red is off the manifest.

## Quality
- **required (comment discipline, sent back with the test fix)**: `agc check — comments: test/e507-iterm-timeout.test.mjs:1 long-block 12 lines (limit 7)`. The file-header block is long rationale. Trim it to WHAT/WHY in at most 7 lines; the ruling summary already lives in the spec.
- Source comments in `tools/conductor.ts:728` and `tools/lane-launch.ts:819` are one line each, WHAT and WHY. No findings.
- Naming (`probeWindow`, `OSASCRIPT_TIMEOUT_MS`, `CONDUCTOR_OUT.unknown`) matches the surrounding code.

## Architecture
No architecture spec (below the threshold; the spec's design decisions bind). The implementation follows decisions 1–5 exactly. The launcher has no change beyond the shared runner option. `open`, `close`, `wake` and `wave-done` get no new handling (out of scope respected). `npm run build` leaves no diff, so dist matches source.

## Security
No findings. No new input surface. The timeout is a fixed constant. Window ids still go through `windowArg`, and AppleScript text still travels via argv. Information hygiene: no absolute paths or secrets in the served SOP sentence. `npm audit --audit-level=high`: 0 high/critical (1 low, 6 moderate).

## Performance
No findings. Bounding each `osascript` call to 30 s is the improvement this ticket wants; the hot paths are otherwise unchanged.

## Verdict
CHANGES_REQUESTED — the build is correct, but the ticket's "only `ETIMEDOUT` reads unknown" rule has no test (a catch-all mutation passes the suite), and the test header comment exceeds the comment limit; route to qa-engineer.

## Round 2 — APPROVED — by code-reviewer

## Summary
- Since round 1: qa commit d4508fb5 added S7 under `docs/tickets/E507.md` `## Added during build` (a non-timeout probe error behaves as today), added its test, cut the test header comment to 5 lines, and updated `qa_reports/tests_e507-iterm-timeout.md` plus one comment line in the expected-red manifest. sr commit 69076a58 changed state only. No source, dist or SOP file changed after round 1.
- Both round-1 required findings are fixed (see Correctness and Quality).
- Full suite: 5300/5303 pass, 0 fail, 3 skipped. `npm audit --audit-level=high` exit 0. `agc check` exit 0 with no comment warning.
- Verdict: APPROVED.

## AC Completeness
S1–S6 — implemented — unchanged since round 1 (tools/lane-launch.ts:820-822, tools/conductor.ts:728-751, content/skill-conductor.md:25).
S7 — implemented — tools/conductor.ts:733-734 (only `ETIMEDOUT` returns `"unknown"`; any other error is rethrown).

## Correctness
- Round-1 test defect fixed. S7 (`test/e507-iterm-timeout.test.mjs`, "S7: check with an exists probe that throws a non-timeout error lets the error propagate, …") drives `check` through the CLI entry twice: once with an `EACCES` error, once with an error that has no `code`. Each run asserts the exact error object is rethrown (identity check), that no `integrator window unknown` line appears on stdout or stderr, that the step is still `integrator-open`, and that the state file is byte-identical. The assertions are tight and the test goes through the public interface.
- Negative control, in a `git archive HEAD` scratch copy outside the worktree, rebuilt with `tsc`:
  (a) the round-1 catch-all mutant (the `ETIMEDOUT` guard replaced by an unconditional `return "unknown";`): S1–S6 pass, S7 fails (6/7).
  (b) a swallow mutant (`throw e;` deleted): S7 fails (6/7).
  The unmodified copy passes 7/7.
- Ticket edit: `git diff 2a6431aa...HEAD -- docs/tickets/E507.md` adds lines only under `## Added during build`, which stays the last section. No existing scenario changed. S7 has the scenario shape plus `Verification: automated test` and `Added: qa-engineer, 2026-12-06, <reason>`, as `docs/ticket-format.md` requires. It extends behaviour the ticket's Context already decides ("any other error … behaves as it does today"), so it is a correct append, not a new decision. `node scripts/check-tickets.mjs docs/tickets/E507.md` passes (7 scenarios, 0 problems). `docs/tickets/E507.md` is outside the ticket's `allowed paths`, but the coordinator authorised the append (recorded in tests_e507-iterm-timeout.md), so this is no finding.
- Expected-red manifest: the only new line is a `#` comment. S7 is a green characterization, which is correct because it pins behaviour that already exists.

## Quality
- Round-1 comment finding fixed. The file header is now 5 lines, and `agc check` reports no comment warning. S7 carries a 2-line WHY comment, within the limit.
- Nothing else changed since round 1.

## Architecture
Unchanged since round 1. The build follows spec design decisions 1–5, and decision 2 ("no catch-all") is now pinned by S7.

## Security
No findings. No source change since round 1. `npm audit --audit-level=high` exit 0 (1 low, 6 moderate, 0 high/critical).

## Performance
No findings. Since round 1 only a test was added.

## Verdict
APPROVED — S1–S7 are met and each has a test that fails on a wrong result (the round-1 catch-all mutant is now caught), the comment limit is met, the full suite has 0 failures and the audit is clean.
