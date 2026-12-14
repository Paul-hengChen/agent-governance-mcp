# Review — E585 (T-E585-01..04)

covers: T-E585-01, T-E585-02, T-E585-03, T-E585-04

## Round 1 — APPROVED — by code-reviewer

## Summary
E585: `finish --shipped` / `--abandoned` now also `git rm` the first-level `qa_reports/` + `review_reports/` files the lane's own non-merge first-parent commits added after the recorded fork point (new `planLaneReportRemoval`, unioned with the name match). Usage text, `docs/lane-protocol.md:44` and `docs/install.md` step 5 / step 3 now state the rule. The lifecycle decoy was rebuilt on main before the fork, and the change adds the S1–S4 tests.

## AC Completeness
S1 — implemented — bin/agc-init.mjs:4512-4518 (shipped union into removal.reports, same commit path); test S1 asserts one removing commit
S2 — implemented — bin/agc-init.mjs:3359-3362 (`--first-parent --no-merges --diff-filter=A` from baseSha); test S2 covers the pre-fork and merged-in survivors
S3 — implemented — bin/agc-init.mjs:3357 (`baseSha === "unknown"` -> [])
S4 — implemented — bin/agc-init.mjs:4589-4590, 4621-4622 (union into reports.tracked, read at refs/heads/<branch>, one kept-branch commit)
S5 — implemented — symlink `qa_reports` is not a first-level path (firstLevel filter + ls-tree blob check); e180/e213 green
S6 — implemented (manual verification pending) — bin/agc-init.mjs:1495-1498, 1507-1510; docs/lane-protocol.md:44; docs/install.md:290, :301
S7 — implemented — 177 lines, line 44 is the evidence bullet
S8 — implemented — none of the seven paths is tracked

## Correctness
optional — bin/agc-init.mjs:2897 — on `--abandoned`, an uncommitted edit to a lane-added (not name-matched) tracked report is refused as "unrelated to <id> evidence". That is safe: nothing is discarded, and the wording matches install.md step 1. But the message calls the file unrelated even though finish would otherwise remove it.
optional — test/e585-finish-lane-added-reports.test.mjs — no test covers a report the lane added and later deleted (the ls-tree "still tracked" filter). The spec planner already has that branch, and the code is shared in shape.
Negative controls (run in a copy outside the worktree): the base implementation fails S1, S2 and S4 and passes S3, which matches the manifest. Dropping `--first-parent --no-merges` from planLaneReportRemoval fails S2.

## Quality
optional — test/e585-finish-lane-added-reports.test.mjs:1 — `agc check — comments` flags an 11-line header block (limit 7). I kept it because it is the qa-engineer file header that maps the scenarios and states why, the same as the other ticket test files. Trimming it is optional.
optional — bin/agc-init.mjs:3357-3380 — the git log + ls-tree body is duplicated from planLaneSpecRemoval. A shared helper is possible, but two call sites are tolerable.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1–S5, S7 and S8 are verified by tests or commands, S6 is left for manual verification, and no finding blocks.
