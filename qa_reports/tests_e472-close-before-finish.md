# Tests — e472-close-before-finish (E473, T-E473-01)

Author: qa-engineer. Ticket `docs/tickets/E473.md` S1–S4; spec `specs/e472-close-before-finish.md` @ 1a40bbf5.
Test-file placement: dispatch brief branch — new file `test/e473-close-before-finish.test.mjs` (creation pre-authorized; only `test/e473-*.test.mjs`). `test/e428-tracker-mirror.test.mjs` edited only to re-pin `BASE[IN_FILE].sha` (human ruling).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e473-close-before-finish.test.mjs | S1 — The integrator SOP closes windows before finishing: Stage 6 step 1 runs the launcher's close-only run before agc feature finish, and finishes a lane reported not closed only after the human closed it |
| S2 | test/e473-close-before-finish.test.mjs | S2 — Finish warns about a window not recorded closed: the warning names lane and window id, once per window, before the worktree is removed |
| S3 | test/e473-close-before-finish.test.mjs | S3 — No warning when the window is recorded closed or never opened: windowClosed true, no entry for the lane, or no record file |
| S4 | test/e473-close-before-finish.test.mjs | S4 — No warning when the launcher's record says the window is gone, or the record cannot be read: finish otherwise runs as it does without a record |

S1 reads the composed `integrator` prompt (`PROMPT_REGISTRY` entry → `buildPromptForRole`), finds the single Stage 6 step 1 line and asserts `sop.s6-step1.anchor + " " + sop.s6-step1.close + " finish also removes the default-location mailbox"` occurs once; also the 269-line count and no bare ticket id. S2–S4 run `bin/agc-init.mjs feature start t1-x --path <tmp>` then `feature finish t1 …` in a temp repo (OS temp dir), with a hand-written record at `<git rev-parse --git-common-dir>/agc-lane-launch.json` in the launcher's `LaneLaunchRecord` shape.

S2 covers: (a) `--abandoned`, open window → exact warning once on stderr, exit 0, worktree removed; (b) `--shipped` on an unmerged lane → finish refuses, warning still printed as the first stderr line, worktree still present (proves "before it removes the worktree"); (c) `--shipped` merged, five manifest keys → one line per distinct window id (501 deduplicated across two manifests, 502 from another key), closed / window-gone / other-lane entries add nothing.

## e428 re-pin

`BASE[IN_FILE].sha`: `fa3ce3bdda6e429d37f907f44679d55bfc98e91674961022146dc1b8ae6e8279` → `9cb24fd611878c4f65b4c9ab95e4352c12e46409b53b3d83498b437efe07982c`, with a `Re-pinned by E473` comment. Computed by applying the spec's exact insert (anchor + one space + `sop.s6-step1.close` before ` finish also removes the default-location mailbox`) to a scratch copy of `content/skill-integrator.md` outside the repo, then taking C-IN1 out the way the test does; the scratch copy keeps 269 lines, and the current file reproduces the old pin `fa3ce3bd…` (sanity). `content/**` not edited. AC6 and AC12 of e428 are red until T-E473-02 lands the insert.

## Open Interface Details

- Lane name `t1` from slug `t1-x` (the lane module's ticket-id pattern accepts it), as the ticket's scenarios name it.
- "No window warning" is detected by the fragment `the lane launcher's record does not say lane`, common to every `e473.finish-window-warning` line.
- "finish otherwise runs as it does without a record" (S4, also applied in S3): stderr and stdout, with temp paths normalized, equal a baseline `--abandoned` run with no record file; exit code equal; worktree removed; branch kept.
- Unreadable records exercised: invalid JSON, empty file, `version: 2`, `manifests` an array, top-level array, and the record path being a directory.

## Red Reasons

- S1 — red: `content/skill-integrator.md` Stage 6 step 1 does not yet carry `sop.s6-step1.close` (T-E473-02).
- S2 — red: `runFeatureFinish` does not read the launcher's record, prints no `e473.finish-window-warning` (T-E473-03).
- S3 — GREEN already: the no-warning behaviour exists today because finish reads no record at all; kept as the guard that T-E473-03/-04 do not over-warn.
- S4 — GREEN already: same reason; guards that `window-gone` and unreadable records stay silent and never refuse.
- e428 AC6, AC12 — red: re-pinned base includes the not-yet-inserted sentence pair (T-E473-02).

## CI Runnability

Headless; no human interaction; fixtures under `os.tmpdir()`, removed in `after`.

## sr-engineer return #1 (S1 fix)

sr-engineer's reason verified: `buildPromptForRole` fills every `<agc install>` with the serving install root (`prompts/build.ts` → `fillInstallRoot`, `prompts/install-root.ts`, shipped by E469), so the composed prompt can never contain the literal `node <agc install>/scripts/lane-launch.mjs`. Test defect, not a build defect. Fix (S1 only, title unchanged, manifest entry unchanged):
- the raw `content/skill-integrator.md` must carry `anchor + " " + sop.s6-step1.close + tail` verbatim (placeholder included), once;
- the composed step 1 line must carry the same with `sop.s6-step1.close` passed through `fillInstallRoot` (imported from `dist/prompts/install-root.js`), once; served exactly once in the whole prompt; no unfilled `<agc install>` on the line; the close-only run named as `node <INSTALL_ROOT>/scripts/lane-launch.mjs <manifest> --close-finished`; the not-closed hold sentence; close before the tail; no bare ticket id. Line-count and other assertions untouched.
Result: S1–S4 green against a02e0cda.
