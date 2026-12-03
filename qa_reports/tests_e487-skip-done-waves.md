# Tests — e487-skip-done-waves (T-E485-01..02)

Ticket: `docs/tickets/E485.md` (scenarios S1–S7, no `## Added during build`; none added). Spec: `specs/e487-skip-done-waves.md`.
Placement: dispatch brief `Test-file placement` line — new file `test/e485-skip-done-waves.test.mjs` (S1, S2, S3, S4, S6),
creation pre-authorized; `test/lane-paths.test.mjs` gets exactly one line, `"tools/conductor.ts",`, in CALLERS2's
`SANCTIONED_LANE_PATHS_IMPORTERS` (ruling R32), nothing else changed. `test/fixtures/e466/**` and `test/fixtures/e443b/**`
imported read-only, not edited. Ticket edits: only the five `Verification: automated test` lines of S1, S2, S3, S4, S6
(`node scripts/check-tickets.mjs docs/tickets/E485.md` → 0 problems).

## Scenario → Test Map

| scenario | verification | test file | exact test name |
|---|---|---|---|
| S1 | automated test | `test/e485-skip-done-waves.test.mjs` | `E485 S1: with target main, a three-wave manifest that reads 狀態：已結案 on origin/main and every wave-2 and wave-3 lane recorded there, a passing wave-1 report closes wave 1, runs close-finished, opens no window, prints out.closed-manifest then out.all-done and no out.skipped, and leaves step done` |
| S2 | automated test | `test/e485-skip-done-waves.test.mjs` | `E485 S2: with a manifest that is not closed, every wave-2 lane recorded on origin/main and the wave-3 lane not, a passing wave-1 report prints out.skipped for wave 2 and opens exactly one window, for wave 3, with the wave-3 take-over line, and the state records wave 3 at step integrator-open` |
| S3 | automated test | `test/e485-skip-done-waves.test.mjs` | `E485 S3: with a manifest that is not closed and every wave-2 and wave-3 lane recorded on origin/main, a passing wave-1 report prints out.skipped for wave 2, then for wave 3, then out.all-done, opens no window, and leaves step done` |
| S4 | automated test | `test/e485-skip-done-waves.test.mjs` | `E485 S4: in a tracked workspace with run target dev, a manifest not closed on origin/dev, the wave-2 records only in the primary working tree and a working-tree manifest that reads 已結案, a passing wave-1 report prints no out.skipped or out.closed-manifest and opens the wave-2 integrator as today` |
| S5 | command | — (judge runs it) | `node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e476-origin-main-reads.test.mjs` |
| S6 | automated test | `test/e485-skip-done-waves.test.mjs` | `E485 S6: with artifacts local and knowledge local, a three-wave manifest only in the primary checkout and not closed, every wave-2 lane recorded only in the primary checkout and the wave-3 lane not, a passing wave-1 report prints out.skipped for wave 2 and opens exactly one window, for wave 3` |
| S7 | command | `test/lane-paths.test.mjs` (one allow-list line) | `node --test test/lane-paths.test.mjs` — the test that turns red/green is `CALLERS2 (allow-list): grep -rln "lane-paths" tools/ gates/ guards/ prompts/ bin/ index.ts names exactly the sanctioned F0 + L1-L3 importer set — a NEW unlisted importer still fails this` |

What each test drives (public interface only): `runConductorCli` (`open --manifest <m> --wave 1`, then `wave-done`)
over the e466 stand-in deps — real git with a bare `origin` in a system temp dir (removed by the harness `cleanup()` in
`after`), the fake window driver, scripted pull-request (`MERGED`) / handoff (exit 0) / close-finished seams. The
three-wave manifest is written by the test over the harness's two-wave one (`manifestText` from the e443b harness):
t1 (wave 1); t2a and t2b (wave 2, t2b's branch `feat/e902-widget`); t3 (wave 3). Assertions: the output lines (exact
Copy / Strings, order by index), the number of windows the driver opened and the new window's writes (slash line +
take-over line), the state file's `step` / `wave` / `windowId`. No line-number or absolute-path text.

- S1: after `open`, a second clone pushes to origin/main the manifest with `狀態：已結案` (before the first `## `) and a
  record for t2a, e902 (t2b) and t3. Checks: wave-1 `/exit`, `closed integrator` line, one close-finished call, one
  window total, `out.closed-manifest` before `out.all-done`, `out.all-done` last, no `out.skipped`, step `done`.
- S2: manifest status `狀態：進行中` (not closed). origin/main gains `.current/history/2026-11/t2a/` and
  `.current/history/2026-12/e902/` (two buckets, one per record-name kind) and `.current/history/archive/t3/` (not a
  `YYYY-MM` bucket, so not a record). Checks: exactly `[out.skipped 2]`, no closed line, two windows total, the new
  one's take-over line names wave 3, `opened integrator — wave 3` after the skipped line, no `out.all-done`, state
  wave 3 / new window / `integrator-open`.
- S3: no status line; records for t2a, e902, t3 on origin/main. Checks: `out.skipped` 2, then 3, then `out.all-done`
  (last), no closed line, one window total, step `done`.
- S4: primary on branch `dev`, manifest with `target: dev` committed and pushed to origin/dev (not closed). origin/main
  also exists and holds a closed manifest plus wave-2 records (fetched into the primary), so a read from any branch
  but the run's target would show. After `open`, the primary's working tree gets the closed manifest copy and the
  wave-2 records, uncommitted. Checks: no `out.skipped`, no `out.closed-manifest`, two windows, wave-2 take-over line,
  state wave 2 / `integrator-open` / target `dev`.
- S6: config `"artifacts": "local"`, `"knowledge": "local"` (committed + pushed); the manifest is removed from the index
  (`git rm --cached`) and pushed, so origin/main has none and the primary keeps it untracked (not closed). After
  `open`, wave-2 records (t2a in 2026-11, e902 in 2026-12) written in the primary only; none for t3; origin/main has no
  `.current/history/`. Checks: exactly `[out.skipped 2]`, no closed line, two windows, wave-3 take-over line, state
  wave 3 / `integrator-open`.

## Open Interface Details

- Finish record shape in tests: a directory `.current/history/<YYYY-MM>/<name>/` holding `handoff.md` (the shape the
  launcher's directory test and `hasHistoryLedger` expect; git cannot track an empty directory). The spec counts the
  entry name either way, so this choice does not narrow the contract.
- Second record name exercised: lane t2b's branch `feat/e902-widget` → `resolveLaneName("e902-widget")` = `e902`; the
  harness's default `feat/<lane>-fx` branches resolve to the lane id itself, which would not tell the two names apart.
- Not-closed status line in S2 / S6: `狀態：進行中` (a status line that is not `已結案`); S3 has none. Both read as
  not closed by `isManifestClosed`.
- `<manifest>` in `out.closed-manifest` / `out.all-done`: the primary-relative key (`specs/fanout-e466-fixture.md`), as
  the spec states.
- S4 extra decoy (origin/main closed + recorded) is outside the ticket's Given but does not contradict it; it pins
  "only the target branch counts" against a hard-coded `main`.

## Red Reasons

- `E485 S1` — red: the conductor opens the wave-2 integrator (`opened integrator — wave 2`) instead of reading the closed
  status line; `out.closed-manifest` not built (T-E485-03).
- `E485 S2` — red: no finish-record check; wave 2 opens, no `out.skipped` line (T-E485-03).
- `E485 S3` — red: same, wave 2 opens instead of `out.skipped` 2, 3 and `out.all-done` (T-E485-03).
- `E485 S4` — GREEN on the base (a guard: today the conductor reads neither the status line nor the records, so wave 2
  opens). Kept as is; it turns red only if the implementation reads the working tree or a branch other than the
  run's target. Not in the expected-red manifest.
- `E485 S6` — red: wave 2 opens; the primary-only records are not read (T-E485-03).
- `CALLERS2 (allow-list)` in `test/lane-paths.test.mjs` — red: `tools/conductor.ts` is listed but does not import
  `lane-paths` yet (T-E485-03 adds the import).

## S5 command (recorded on the base, T-E485-02)

`node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e476-origin-main-reads.test.mjs` →
9 tests, 9 pass, 0 fail, 0 skipped (tree at `70d175fb` + this hop's test changes, no source change).

## Full suite

Command: `node scripts/test-lock.mjs -- npm test`, tree = `70d175fb` + this hop's test changes (no source change).
Host load was high throughout (load average about 25 to 76, other lane suites running), so spawn-heavy tests ran slowly.

- Run 1 — killed in `test/e394-release-script.test.mjs`. After `ok 2332 - AC-S2 --help and a good run exit 0 and print no
  stop record` the log stopped for 5+ minutes while the e394 file process kept running (about 14.5 minutes) and kept
  spawning fake `gh` / `git` children and new `e394-rs-*` fixture directories (about 87 created in that run, against
  about 10–15 in an ordinary one) — a busy loop, not the idle no-child shape the PM probe saw. Killed the e394 file
  process; the run then finished on its own: 5053 tests, 5045 pass, 6 fail, 2 skipped, exit 1. Fails: the killed
  `test/e394-release-script.test.mjs` file (counted as one) + the 5 expected reds (E485 S1, S2, S3, S6; CALLERS2).
- Run 2 — rerun once, unchanged tree, about 43 minutes: 5115 tests, 5107 pass, 6 fail, 2 skipped, exit 1. e394 passed in
  it (`ok 2332 …`). Fails: the 5 expected reds (E485 S1, S2, S3, S6; CALLERS2) + `test/e108-eject.test.mjs` >
  `boundary: a very long garbage flag is rejected cleanly, no crash or hang` (882 s; its `agc init` child, spawned with
  a 15 s timeout, returned status null under load). That file is outside this diff and unchanged; rerun alone right
  after: `node --test test/e108-eject.test.mjs` → 35/35 pass, exit 0.
- Count check: run 2's 5115 = the PM baseline 5110 + the 5 new E485 tests. Every other test is as it was before this
  change (the e108 timeout is load, green on its own); E485 S4 is green as a guard (see Red Reasons).

## CI Runnability

`node --test test/e485-skip-done-waves.test.mjs` runs headless with no human interaction (git and the system temp dir
only; no network, no iTerm2, no `gh`).
