# Tests — e487-launcher-precheck (E493)

Ticket `docs/tickets/E493.md` (S1–S6), spec `specs/e487-launcher-precheck.md`. Tasks T-E493-01 (scenario tests),
T-E493-02 (S6 re-pins). Test-file placement: dispatch brief's `Test-file placement` line (new file
`test/e493-launcher-precheck.test.mjs` pre-authorized; owned re-pins of `test/fixtures/e466/harness.mjs` and
`test/fixtures/e466/skill-conductor.expected.md`). No forbidden test was edited; `test/e466-prompt.test.mjs` was not
edited.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | `test/e493-launcher-precheck.test.mjs` | E493 S1: open --record on a primary whose config has no cutApprovalAutoTier prints exactly the tier refusal line with its fix, opens no window, writes no state file and exits 1 |
| S2 | `test/e493-launcher-precheck.test.mjs` | E493 S2: with a passing tier and a stand-in user settings file setting fallbackModel, open --record prints one out.refused-launcher line naming that file and ending with the launcher's own fix, and opens no window |
| S3 | `test/e493-launcher-precheck.test.mjs` | E493 S3: open --manifest <manifest> --wave 2 with a config without the tier refuses with out.refused-launcher and opens no window |
| S4 | `test/e493-launcher-precheck.test.mjs` | E493 S4: with a passing tier and no host refusal, launcherRefusals returns no reason and open --record opens the integrator window as before |
| S5 | `test/e493-launcher-precheck.test.mjs` | E493 S5: content/skill-conductor.md line 14 holds sop.precheck once, right after the text it held before this change, and the file still has 41 lines |
| S6 | command (no test) | `node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e466-window-state.test.mjs test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs` — the judge runs it |

Re-pins (T-E493-02):
- `test/fixtures/e466/harness.mjs` — `makeDeps` gains `launcherChecks: () => []` (a stand-in that passes, with a
  comment), so every harness-based conductor test is unchanged.
- `test/fixtures/e466/skill-conductor.expected.md` — line 14 = original line 14 + one space + `sop.precheck`; still
  41 lines; no other line changed.

## Open Interface Details

- **How S1–S4 drive the check**: each case sets `h.deps.launcherChecks = (p) => C.launcherRefusals(p, standIn)`, as
  the spec's qa setup hint says, so the reasons come from the conductor's real exported check (config via the
  primary checkout's `.current/.config.json`, host via the launcher's `hostRefusals`). The stand-in host lives
  under the case's temp dir: `itermInstalled` scripted, `claudeJson` with a trust entry keyed by the primary,
  `userSettings` written only when the case needs it, managed settings paths that do not exist.
- **Stream and wrapper**: the refusal lines are asserted on stderr (`h.err`) with the conductor's existing
  `conductor: refused — ` wrapper (spec: `CONDUCTOR_OUT.refused(...)` to `deps.err`). The ticket's text
  `refused — the lane launcher would refuse: …` is the line minus the `conductor: ` prefix.
- **"Holds" read strictly**: S1 and S3 assert the out.refused-launcher lines are exactly `[<S1 line>]` (one reason,
  nothing else of that shape); S2 asserts exactly one line equal to prefix + the launcher's
  `OUT.refusedFallback(<file>)`, imported from `dist/tools/lane-launch.js`, and that it ends with the literal
  `remove it (a lane never switches its role's model)`.
- **No state, no mailbox, no working-tree change** on every refusal (the spec places the check before the mailbox
  and before any state write); the config and settings files are checked unchanged (R15: the conductor never sets
  a setting).
- **The checks run for the primary checkout**: S1 and S4 record each path `launcherChecks` receives and require it
  to resolve (realpath) to the primary.
- **Extensions inside S1 / S2 (decided by the ticket's Copy and the spec, not new behaviour)**: S1 also covers tier
  values other than `true` (`{}`, `false`, `"true"`, `1`, `null`), which the launcher's `!== true` predicate
  refuses; config parsing is non-fatal for these. S2 also covers several host reasons in the launcher's order
  (iTerm2 with its appended fix, trust and `fallbackModel` with nothing appended) and config-before-host ordering.
  This pins "fixes appended only for tier and iTerm2". No `## Added during build` scenario was added (the brief
  limits ticket edits to `Verification:` lines).
- **S5**: the original line 14 is a literal copied from the file at the base commit (`a11ad7b0`, checked equal at
  write time). Only the line's start is pinned (`startsWith(<old line 14> + " " + sop.precheck)`); the line end is
  not asserted because wave-2 E490 appends to the same line. `sop.precheck` once on line 14 and once in the file;
  41 lines (`split("\n").length - 1`, the convention of `test/e474-question-relay.test.mjs`).
- **Security smoke**: the interface takes no user string beyond paths and config values; boundary config values
  are covered in S1. No access control is involved.

## Red Reasons

- E493 S1 — `C.launcherRefusals` is not exported yet (T-E493-03); `open` runs no launcher check.
- E493 S2 — same: `launcherRefusals` not exported; no host refusal before the window.
- E493 S3 — same: no check on `open --manifest --wave 2`.
- E493 S4 — `launcherRefusals` not exported, so it cannot be called to confirm no reason.
- E493 S5 — `content/skill-conductor.md` line 14 lacks `sop.precheck` (T-E493-04).
- `test/e466-prompt.test.mjs` S2 — the fixture's line 14 is re-pinned (T-E493-02) but the SOP is not appended
  until T-E493-04, so the byte compare differs.

## Runs (base tree `a11ad7b0` + this hop's test edits)

- `node --test test/e493-launcher-precheck.test.mjs`: 0/5 passed, 5 failed (all expected red, reasons above).
- S6 command after the re-pins: 16/17 passed, 1 failed — `test/e466-prompt.test.mjs` S2 (expected red until
  T-E493-04), exit 1.
- Other harness consumers, `node --test test/e485-skip-done-waves.test.mjs test/e488-conductor-target.test.mjs
  test/e488-wave-done-target.test.mjs test/e488-read-location.test.mjs test/e488-sop-reads.test.mjs`: 17/17 passed.
- Full suite (`node scripts/test-lock.mjs -- npm test`), one run: 5112/5120 passed, 6 failed, 2 skipped,
  0 cancelled, exit 1, about 2452 s. The 6 failures are exactly the 6 entries of
  `qa_reports/expected-red_e487-launcher-precheck.txt`; every other test is as at the PM baseline (5113/5115 then,
  plus 5 new tests now; the e466-prompt S2 red accounts for the one fewer pass). On a heavily loaded machine the TAP
  output stalled for about 35 min while `test/e394-release-script.test.mjs` (not in this diff) was still running.
  It was still spawning child processes, so it was not hung, and it finished before the kill point. No file was
  killed, so there was no rerun. The coordinator relayed an instruction to kill pids 86239 / 46491 / 46260 and
  rerun once. By the time it arrived the run had already finished: all three pids were gone and the summary above
  was written. There was nothing to kill. The rule is to rerun only after a kill, so no second run was made.

CI runnability: all new tests are headless (fake window driver, temp git repos under the system temp dir, cleaned
in `after`); no human interaction, no real home directory, no absolute local path in test text.
