# Tests — e519-plan-once (T-E519-01)

Ticket: `docs/tickets/E519.md` (S1–S3). Spec: `specs/e519-plan-once.md`.

Test-file placement: acted on the dispatch brief's `Test-file placement` line — created `test/e519-plan-once.test.mjs`
(creation pre-authorized; matches the ticket's allowed path `test/e519-*.test.mjs`). No fixture directory added; the
e466 harness (`test/fixtures/e466/harness.mjs`) is imported read-only.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | `test/e519-plan-once.test.mjs` | S1: the last wave computes the plan once — a met wave-done at integrator-open with no later wave reads the manifest from the target branch exactly twice; output is closed integrator then all waves done |
| S2 | — (command scenario) | judge runs: `npm run build && node --test test/e515-handover.test.mjs test/e466-wave-done.test.mjs test/e485-skip-done-waves.test.mjs test/e490-wave-done-host.test.mjs test/e466-rotation.test.mjs` — run by qa-engineer at hand-off against the unchanged conductor: 22/22 pass |
| S3 | `test/e519-plan-once.test.mjs` | S3: every later wave skipped lists the finish records once — a met wave-done at integrator-open whose later wave is fully finish-recorded lists .current/history/ on the target once and reads the manifest twice; output is closed integrator, wave 2 skipped, all waves done |

## Open Interface Details

- Counting seam: the test wraps `ConductorDeps.git` (the public `GitRunner` seam passed to `runConductorCli`) with a
  delegating recorder installed only on the `wave-done` call's deps; the `open` call that sets up the wave is not
  counted. Reason: the ticket says "a git runner that counts its calls"; the seam is public and the harness already
  passes the real runner through it.
- "Manifest read from the target branch" = a recorded call with `args[0] === "cat-file"` and an argument equal to
  `origin/main:specs/fanout-e466-fixture.md` (the harness manifest key on target `main`). Reason: the conductor reads
  target-side files as `git cat-file blob origin/<target>:<key>`; matching the full ref:path excludes config and
  other reads.
- "`git ls-tree` whose path argument is exactly `.current/history/`" = `args[0] === "ls-tree"`, an argument equal to
  `origin/main`, and last argument exactly `.current/history/` (month-bucket listings like
  `.current/history/2026-11/` excluded). Reason: ticket S3 wording.
- S3 fixture: the e466 two-wave manifest (t1 wave 1, t2 wave 2) with a finish record committed and pushed at
  `.current/history/2026-11/t2/handoff.md` on origin/main — the same shape as `test/e515-handover.test.mjs` S4(c).
- Output strings: `OUT.closed`, `OUT.allDone` from the harness and the literal
  `wave 2 skipped — every lane has a finish record`, as `test/e515-handover.test.mjs` S4 pins them.

## Red Reasons

- S1: red — manifest `cat-file` reads on origin/main = 3 (manifestIn + planAfterWave twice); test requires 2. Output
  and step assertions pass.
- S3: red — `ls-tree ... -- .current/history/` on origin/main = 2 (one per planAfterWave); test requires 1 (manifest
  reads also 3 vs 2). Output, no-window and step assertions pass.

## Run

- `node --test test/e519-plan-once.test.mjs`: 0/2 pass (both red as above).
- S2 command (after `npm run build`): 22/22 pass, 0 fail.
- Full suite (`node scripts/test-lock.mjs -- npm test`): 5345 tests, 5340 pass, 2 fail (exactly S1 and S3 above),
  3 skipped. Lane-base baseline (PM probe): 5340/5343 pass, 0 fail, 3 skipped, so no other test changed.
- CI runnability: headless; real git in temp dirs under the OS temp dir, no window/network/human interaction.
