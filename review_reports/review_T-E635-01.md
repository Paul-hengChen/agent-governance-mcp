# Review — T-E635-01

covers: T-E635-01, T-E635-02, T-E635-03

## Round 1 — APPROVED — by code-reviewer

## Summary
Deletes `migrateLaneToFlat` / `migrateLaneToFlatLocked`, `migratePrimaryReverse`, `migrateFeatReverse` and their only-used helpers, the reverse tests per the ticket's per-file list, the orphaned receipt fixture, and the reverse-migration doc text; rebuilds dist (28 ticket paths, plus lane bookkeeping).

## AC Completeness
S1 — implemented — the three names are gone from tools, dist/tools, test (fixtures excepted), bin, scripts and both docs
S2 — implemented — tools/tasks-lane-migrate.ts:77 TASKS_LEDGER_ABSENT message matches the spec Copy entry verbatim; docs/schema-versions.md:131, :184, :200 and docs/lane-protocol-addendum.md:21 no longer describe a reverse migration
S3 — implemented — forward tests kept: e125c AC6 ×2 and AC11, e123b9 AC8 Round 2 placement + deep-equal, lane-migrate FL/CONFLICT/MERGE1-5/COUNT/CALLERS1
S4 — implemented — dist/tools/{lane-migrate,tasks-lane-migrate,lane-paths,config}.* rebuilt, rebuild leaves dist unchanged
S5 — implemented — full suite clean

## Correctness
ok
recommended — tools/lane-migrate.ts:124-127, :269 — `planMoves` keeps its `direction` string and the boolean that only distinguished the two runners; with one caller they are always `"flat->lane"` / `true`. Removing parameters was not in the ticket's helper list, and lane e670 owns later cleanup of this file, so it is not a blocker.

## Quality
ok
optional — test/lane-migrate.test.mjs — `OPTIONAL_FILENAMES` / `ALL_FILENAMES` were unused at base too (qa report notes this); left untouched, correctly out of scope.

## Architecture
ok — every remaining helper in both modules still has a caller (checked: featMarker, splitLines, joinLines, peelClosedLanes, joinCanonical, trimTrailingBlank, receiptPath, TASKS_INDEX_NOTICE, splitBlocks, withSyncLock, isLockPayloadStale, MARKER_LANE_RE in tasks-lane-migrate.ts; isDirectory, isFile, removeDirIfEmpty, planMoves, executeMoves, assertSafeLane, resolveLaneDir, resolveLaneLockPath, withFileLock in lane-migrate.ts); forward path untouched apart from comments; the receipt is still written (out of scope per spec). Every changed file is inside the ticket's allowed paths or is lane bookkeeping (.current/e635, specs, qa_reports).

## Security
ok

## Performance
ok — deletion only.

## Notes
- `scripts/check-md-tables.mjs` exits 1 on `docs/discussions/2026-12-16-role-guide-pm.md:40-47`. The file is unchanged against base 9b22a636 (last commit 0624655c is an ancestor of the base) and is outside this ticket's allowed paths, so it does not block this lane. It needs its own fix on main.
- Same-model note: sr-engineer and code-reviewer are both pinned to opus. Possible same-model bias.
- Coverage: no line-coverage tooling runs in this suite; the change is deletion-only.

## Verdict
APPROVED — all five scenarios pass, the deleted helpers are unused, the forward path is intact and the scope matches the ticket.
