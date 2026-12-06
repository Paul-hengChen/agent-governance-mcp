# Tests — e507-iterm-timeout (T-E507-01)

Ticket: docs/tickets/E507.md (S1–S6; S7 added during build, review round 1). Spec: specs/e507-iterm-timeout.md (Design decisions 1–6 followed as binding).
Test file: `test/e507-iterm-timeout.test.mjs` (new; placement per the dispatch brief's `Test-file placement` line —
no existing test file covered the timeout scope). No fixtures added (`test/fixtures/e507/` not needed).
Run: `npm run build && node --test test/e507-iterm-timeout.test.mjs` — headless, no iTerm2, no human interaction.

## Scenario → Test Map

| scenario | test file | exact test name | state now |
|---|---|---|---|
| S1 | test/e507-iterm-timeout.test.mjs | S1: the lane launcher exports the window-call timeout OSASCRIPT_TIMEOUT_MS = 30000 and the default osascript runner of createItermDriver passes it as the timeout option | red |
| S2 | test/e507-iterm-timeout.test.mjs | S2: check with an exists probe that throws ETIMEDOUT prints the integrator window unknown line, exits 0, prints no integrator gone and leaves step integrator-open | red |
| S3 | test/e507-iterm-timeout.test.mjs | S3: check with an exists probe that returns false and no wave-done report prints integrator gone and saves step integrator-gone | green (characterization) |
| S4 | test/e507-iterm-timeout.test.mjs | S4: check with an exists probe that returns true prints exactly the integrator alive line and the waiting-question lines | green (characterization) |
| S5 | test/e507-iterm-timeout.test.mjs | S5: a launcher poll whose exists probe throws ETIMEDOUT keeps the lane running and prints no window gone line | green (characterization) |
| S6 | test/e507-iterm-timeout.test.mjs | S6: the served conductor SOP's The integrator gone paragraph ends with the keep-watching sentence | red |
| S7 | test/e507-iterm-timeout.test.mjs | S7: check with an exists probe that throws a non-timeout error lets the error propagate, prints no integrator window unknown line and leaves the state file unchanged | green (characterization) |

S3, S4 and S5 are green before the build, as the spec's Expected-red set says: they pin behaviour that already
exists (definite false → gone, true → alive, launcher reads a failed probe as a window still there).

## Open Interface Details

- **Driving `check` (S2–S4)**: through `runConductorCli(["check"], deps, primary)` with the e466 harness
  (`makeEnv`, `makeDeps`, `FakeDriver`). Window id `42` for wave 2 is produced by setting the test's own
  `driver.nextId = 42` before `open --manifest … --wave 2`, so the state is real (written by `open`), not hand-made.
  `exists` is overridden on the test's own driver instance; `test/fixtures/e466/harness.mjs` is untouched.
- **Timeout error shape**: `Object.assign(new Error(...), { code: "ETIMEDOUT" })`, the shape Node's `execFileSync`
  throws when `timeout` fires (spec decision 1).
- **"leaves the recorded step" (S2)**: asserted twice — `step` is still `integrator-open`, and the state file is
  byte-identical to before `check` (no `save` at all, per spec decision 2).
- **Stream of the unknown line (S2)**: stdout (`deps.out`), per the ticket's Copy / Strings. The test asserts it is
  in `out` and that neither `out` nor `err` has an `integrator gone` line.
- **S3 exit code**: 1, as today (`test/e466-wave-done.test.mjs` S6 pins the same); the gone line is on stderr.
- **S4 waiting-question lines**: one `type: question` block is appended to the conductor mailbox's `to-lane.md`
  after `open`; the output must be exactly `[alive line, waiting line]`. A first run without a question pins
  exactly `[alive line]`.
- **S5 driving**: e443b harness `runCore` with one lane; at poll 1 the driver's `exists` is replaced by a throwing
  one; at poll 4 the lane status is read from the launcher state file (must be `running`), the override is removed
  and a lane report is posted, so the run ends normally (`finished t1 — lane report`, exit 0) instead of stopping on
  the fake clock's poll cap.
- **S1 source check**: the runner's text is sliced from `export const runOsascript` to the end of its
  `execFileSync("osascript", …)` statement; the options object must contain `timeout: OSASCRIPT_TIMEOUT_MS`. Also
  asserts `createItermDriver(run: OsascriptRunner = runOsascript)` (default runner) and that the constant is declared
  `= 30000` / `30_000`. The exported value is read from `dist/tools/lane-launch.js`.
- **S6 served SOP**: composed via `buildPromptForRole("skill-conductor.md", …)` from `dist/prompts/build.js` (what
  an MCP client receives). The paragraph is the first non-blank run of lines after the `## The integrator gone`
  heading; the test asserts it ends with ` <sentence>` (one space, same line) and contains it once. No other
  section is read — *Limits* is not frozen (ticket review A2); `test/fixtures/e466/skill-conductor.expected.md` is
  not recreated (spec C1).

- **S7 (added during build, review round 1)**: appended to `docs/tickets/E507.md` `## Added during build` (coordinator
  decision; test author appends per `docs/ticket-format.md`). Two probe errors in one test: `code` `EACCES` and an
  error with no `code`. "As today" = `check` rejects with the very error object the probe threw (identity check via
  `assert.rejects`), no `integrator window unknown` line on either stream, state file byte-identical. Green before
  and after the build: it pins the existing propagate path against a catch-all (the reviewer's negative control).

## Red Reasons

- S1: `OSASCRIPT_TIMEOUT_MS` is not exported from `dist/tools/lane-launch.js` yet (`undefined !== 30000`); the
  source runner has no `timeout` option.
- S2: `conductorCheck` has no `ETIMEDOUT` branch yet — the probe's error propagates and `check` rejects with
  `spawnSync osascript ETIMEDOUT`.
- S6: the *The integrator gone* paragraph ends with `Continue only when the human says so.`; the keep-watching
  sentence is absent.

## Security smoke cases

Not applicable as input boundaries: the feature adds no input surface (a fixed timeout constant, an error-code
branch, one SOP sentence). The boundary that matters — only `ETIMEDOUT` reads as unknown, a definite `false` still
reads gone — is pinned by S2 vs S3.

## Notes

- Round 1 fix: the test file header was trimmed to 5 lines (`agc check` comment-length limit 7).

- Ticket verification field (SOP step 6): `docs/tickets/E507.md` is outside this hop's owned paths, so its
  `Verification: automated test` lines were NOT rewritten; the map above names each test.
- Full-suite regression: see the hand-off note (only a new test file was added; no existing file changed).
