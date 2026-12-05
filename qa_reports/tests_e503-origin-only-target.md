# Tests — e503-origin-only-target (T-E503-01)

Ticket: docs/tickets/E503.md (S1–S8). Spec: specs/e503-origin-only-target.md. Test file: `test/e503-origin-only-target.test.mjs`
(new file; placement per the dispatch brief's Test-file placement line, which pre-authorized its creation).
Every scenario is automatable; no command or device-or-person scenario.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e503-origin-only-target.test.mjs | S1 handoff resolves an origin-only target: exit 0, 目標分支 trunk @ origin/trunk, 本機無 trunk, lane commits vs origin/trunk |
| S2 | test/e503-origin-only-target.test.mjs | S2 check resolves an origin-only target: diffs origin/trunk...feat/a instead of exiting 2 with REF_NOT_FOUND |
| S3 | test/e503-origin-only-target.test.mjs | S3 a target written origin/trunk names branch trunk and no line contains origin/origin/ |
| S4 | test/e503-origin-only-target.test.mjs | S4 a local trunk still wins: 目標分支 carries the local commit and 目標分支對 origin reads 本機落後 1 |
| S5 | test/e503-origin-only-target.test.mjs | S5 handoff --check after the merge: 目標分支, worktree, lane-status MOVED; 目標分支對 origin MOVED （本機已建 trunk）; exit 0 |
| S6 | test/e503-origin-only-target.test.mjs | S6 a section recorded as origin/trunk is the same branch: 目標分支, worktree, lane-status MOVED; origin/origin/ value DIFF; exit 1 |
| S7 | test/e503-origin-only-target.test.mjs | S7 a branch missing everywhere: handoff and check exit 2 with today's REF_NOT_FOUND text, unchanged |
| S8 | test/e503-origin-only-target.test.mjs | S8 origin/trunk with a local trunk present: 目標分支 trunk @ origin/trunk, 目標分支對 origin 本機落後 1 |

Fixtures: temp repos under `os.tmpdir()` (primary + bare `origin`), in-test manifests, the public CLI
`scripts/fanout.mjs` spawned from the temp primary. "Origin-only" = the primary sits on `integ/fx` and the local
`trunk` is deleted after the push; "local behind" = a local `trunk` reset one commit behind `origin/trunk`.
Lane worktree state for S1 / S5 is written with `writeHandoffState` from `dist/tools/handoff.js` (as e284 does).

## Open Interface Details

- **Which branch name `check` prints (S2; left to qa-engineer by spec constraint 4):** `check` prints the ref it
  actually diffs, `origin/trunk`: the line reads `git diff --no-renames --name-only origin/trunk...feat/a`.
  Reason: that line is a git command a reader may copy and run; with no local `trunk`, `trunk...feat/a` would not
  resolve. It also matches what an explicit `--base origin/trunk` prints today (checked against today's dist), so
  the default and the explicit flag agree.
- **S5 target source:** the manifest carries `target: trunk` (the ticket's "origin-only `trunk`"); S6 has no
  `target:` line and no `--target`, as the scenario states.
- **S5 / S6 merge simulation:** the merge is done in the primary (`checkout -b trunk origin/trunk`, `merge --no-ff
  integ/fx`, `push origin trunk`, delete `integ/fx`), leaving the same refs as a merge on origin followed by
  checking out a local `trunk` at it; the test asserts local `trunk` equals `origin/trunk`.
- **S6 pre-change section:** built from a generated `--closing --target origin/trunk` section by rewriting only
  the branch spelling to `origin/trunk` (目標分支 and the `origin/trunk ← integ/fx @ <sha7>` annotations) and the
  目標分支對 origin value to `origin/origin/trunk 不存在`. That is exactly today's output in that situation, so the
  fixture is the same before and after the build.
- **S7 message:** the target is named by the `target:` line, so the asserted texts are today's target-line
  REF_NOT_FOUND messages (the e487 Copy strings), compared as the whole stderr.
- **S1 lane-status:** the lane row `a（feat/a）` must contain `，commits 1，` (its one commit on top of
  origin/trunk), and the primary row (on `integ/fx` = origin/trunk) `，commits 0，`.

## Run

`node --test test/e503-origin-only-target.test.mjs` against today's dist: 8 tests, 2 pass (S4, S7), 6 fail (S1, S2, S3, S5, S6, S8), each for the
reason below. S4 and S7 pin unchanged behaviour (R1 "a local branch still wins"; REF_NOT_FOUND unchanged) and are
green today by design; they are kept and are not in the manifest. No file other than this test file, the two
qa_reports files and the ticket's Verification lines was changed, so no other test can have changed state.
The suite is headless (temp dirs only, no prompts).

Full regression (`node --test test/*.test.mjs` against today's dist): 5185 tests, 5176 pass, 6 fail — the six
manifest entries above and nothing else.

## Red Reasons

- S1: `handoff` exits 2 — `REF_NOT_FOUND: target branch "trunk" named by the manifest's target: line does not
  resolve` (rev-parse alone, no origin fallback).
- S2: `check` exits 2 — `REF_NOT_FOUND: base "trunk" is the target branch named by the manifest's target: line and
  does not resolve`.
- S3: 目標分支 reads `origin/trunk @ <sha7>` instead of `trunk @ <sha7>` (and the origin fact reads
  `origin/origin/trunk 不存在`).
- S5: the `--closing` section cannot be generated: `handoff` exits 2 with the same REF_NOT_FOUND as S1.
- S6: `worktree` and `lane-status` read DIFF (`origin/trunk ← integ/fx` vs primary on `trunk`); only 目標分支
  reads MOVED; the legacy `origin/origin/trunk 不存在` still equals today's now-fact, so it is not yet DIFF.
- S8: 目標分支 reads `origin/trunk @ <sha7>` instead of `trunk @ <sha7>` (origin fact `origin/origin/trunk 不存在`
  instead of `本機落後 1`).
