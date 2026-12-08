# Review — T-E550-01

covers: T-E550-01, T-E550-02, T-E550-03, T-E550-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- The launcher gains `--relaunch <lane>`. The integrator re-runs the launcher with it after a send-back to a batch lane's final report. The launcher checks that the latest answer to the last report is a `type: reply`, closes the old window, and opens a new session in the same worktree with the recorded base. The prompt is the batch render plus the send-back paragraph.
- The rules text adds one paragraph to `content/skill-integrator.md` 5a and one bullet to `docs/lane-protocol.md` §3, verbatim from Copy / Strings. The script header and the usage line name the option. `test/e465-config.test.mjs` S7 is re-baselined, as S5 allows.
- The exit rule is unchanged: `run()` still exits when no lane of the wave is running (`tools/lane-launch.ts` `run()`; the relaunch step runs only between the first `observe` pass and `wake`). Resume after a ruling stays out of scope: a stopped ticket is refused (`refRelaunchStopped`).
- Verdict: APPROVED. Every finding below is recommended or optional.

## AC Completeness
S1 — implemented — tools/lane-launch.ts `LaunchRun.relaunch` (checks 1–7, `closeWindow`, render with `rec.baseSha` + `withSendBack`, `session(..., ref)`); test S1 green
S2 — implemented — tools/lane-launch.ts `relaunch` returns `OUT.refRelaunchClosed` before any window action; test S2 green
S3 — implemented — content/skill-integrator.md 5a paragraph (directly after the `Pass →` line) and docs/lane-protocol.md §3 bullet; test S3 green
S4 — implemented — docs/lane-protocol.md bullet `- **收工後的退回**` directly after `- **一張票一個 session**`; the ticket's command exits 0
S5 — implemented — `LANE_LAUNCH_USAGE` = e550.usage; scripts/lane-launch.mjs lines 5 and 7 = e550.header-usage and e550.header-relaunch; e465 S7 green

## Correctness
Tests:
- S1 drives `runLaneLaunchCli` through the shared seams. It asserts that `/exit` reaches the old window before the new window opens, that the new window runs `launchCommand(<worktree>, lane)`, that the prompt is byte-equal to `renderPrompt(..., base: recordedBase)` + `\n\n` + the send-back paragraph, and that the record is `running` with `baseSha` and `relaunch: {toLane: 1, report: 2}`. It also checks the `relaunched` line, and that a new lane report finishes the lane with exit 0. The fixture's recorded base deliberately differs from the manifest base, so a fresh-base render would fail the test. The fixture also puts a later `close` to an *earlier* report after the reply, so the test proves that only the last report counts. The assertions are strict.
- S2 asserts exit 1, the exact close refusal, no open, no close, nothing typed, the state file's sha unchanged, and the lane still `finished`. A `close` after a `reply` on the same report wins, so the test proves that the latest answer decides.
- Each refusal (1–7 and not-closed), the argv usage errors, the one-ticket floor rule, the window-gone resume and `isRecord` compatibility each have their own test.
- Negative control (scratch copy outside the worktree): I removed the `relaunched` slice in `probeFinished` in dist. S1, "not finished by its old final report" and the window-gone resume test went red (3 of 15). The floor rule is pinned.
- Named tests (4a): the verification titles for S1, S2, S3 and S5 match tests in the named files exactly.
- The `test/e465-config.test.mjs` change is a re-baseline. The USAGE and HEADER_USAGE constants change, and one assertion pins the new e550.header-relaunch line directly after the options line. The title and the other assertions are unchanged. S5 names the file, it is a test file, and the fanout check lists it as "re-baseline (named by an added scenario)". This meets S5's wording ("script header comment lines are the ones that name `--relaunch <lane>`").

Implementation:
- recommended — tools/lane-launch.ts `relaunch()`, the line `if (!r.ok) return \`render failed: ${r.errors[0]?.code}\``. The builder's note asks about this path. It runs after a successful `closeWindow`, and it refuses with exit 1 and no state write. The record stays `finished`, and its `windowId` names a window that is gone and `windowClosed` is unset. I judge this acceptable. A re-run is idempotent, because `closeWindow` on a window that is already gone counts as closed. `--close-finished` likewise treats the gone window as closed. Nothing runs in the worktree, so no two sessions can share it. The path is practically unreachable, because the same manifest and lane rendered when the lane first launched. The reason text reuses the existing `render failed: <code>` fragment from `resume` (`OUT.notStarted`), so it is not new copy. An optional refinement would write `windowClosed: true` before refusing, but the spec says a refusal writes no state, so the current behaviour follows the spec.
- optional — `probeFinished`, one-ticket path: for a relaunched lane, the `finish record` fallback (`hasFinishRecord` in `.current/history/`) could still finish the lane at once if the lane already had a history record. A lane that the integrator is sending back is not yet `agc feature finish`ed, so this is not reachable in the documented flow. It also predates this diff.
- optional — after a relaunch of a lane from an earlier wave, `run()` picks that lane's wave as the current wave. This is correct here: another launcher run that polls a later wave holds the lock, and `--relaunch` is then refused as busy, as the SOP paragraph states.
- The argv parser handles every case the spec lists: no value, a value starting with `-`, the flag twice, `--close-finished` in either order, and `--wake-weekly` in either order. `--relaunch --wake-weekly` is a usage error, which is correct, because the value starts with `-`.
- `latestAnswer` uses `to-integrator#<n>(?!\d)`, which the `#20` case covers. `lastReportNumber` falls back to the message's position when `seq:` is not an integer, as the spec says.

## Quality
- Naming and structure match the surrounding code (the `OUT.ref*` family, `session(...)` extended by one optional parameter, the same remaining/filtered render logic as `resume`).
- recommended — `relaunch()` repeats the `remaining` / `filtered` / `skipTickets` computation from `resume()` (about 3 lines). A small shared helper would remove the duplication. This is not blocking.
- Comment check (5d): `agc check — comments` warns on the header blocks of `test/e550-relaunch-after-sendback.test.mjs:1` (17 lines) and `test/e550-rules-text.test.mjs:1` (10 lines). I kept them. They state each test file's WHAT and WHY plus its seams, in the same style as the sibling e443b/e508 test headers, and are test-only. Trimming them is optional. The comments added in `tools/lane-launch.ts` are short and state what the code does.

## Architecture
No architecture spec (the chain skipped the architect role, per scope_decision). The change is additive inside `LaunchRun`: the new branch runs only under `opts.relaunch`, or for a record that carries `relaunch`. `isRecord` gains one optional field, and `LAUNCH_STATE_VERSION` stays 1. `scripts/lane-launch.mjs` stays a thin wrapper. `dist/tools/lane-launch.*` matches a fresh build: after `npm run build`, `git status --porcelain` shows only `.current/e550` bookkeeping.

## Security
No new trust boundary. The lane id from argv is only compared against manifest lanes (`find(l => l.lane === laneId)`) before any path is built from it, and an unknown id is refused first. `latestAnswer` interpolates `report`, an integer it parsed itself, into a RegExp, so there is no injection. The mailbox files are read-only. The shipped `content/skill-integrator.md` paragraph has no repo-only path, no bare ticket id and no absolute local path. It uses the `<agc install>` placeholder, and the S3 test asserts there is no ticket id.

## Performance
No regression. The relaunch step runs once per invocation and reads two mailbox files. `probeFinished` adds at most one `slice` on the one-ticket path.

## Verdict
APPROVED. All five scenarios are met and proven by strict tests or by the ticket's command, the exit rule is unchanged, dist matches the build, and the full suite is green (5259/5262, 0 fail, 3 skipped).
