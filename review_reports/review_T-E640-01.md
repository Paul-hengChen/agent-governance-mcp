# Review — T-E640-01

covers: T-E640-01, T-E640-02, T-E640-03, T-E640-04, T-E640-05, T-E640-06, T-E640-07

## Summary
Test-only stale-test cleanup of the 29 owned files (shard T3, e435 … e607) per `docs/tickets/E640.md` `## 逐檔動作`: deletes duplicated count/schema pins, comment-text checks, byte/line/hash freezes, own-constant checks and removed-thing absence checks; corrects titles; e466:132 now compares with `PROMPT_REGISTRY.length`. No product code changed.

## AC Completeness
AC1 (S1, suite passes) — implemented — full suite exit 0 (5254/5256 pass, 0 fail, 2 skipped); but the addendum §3 scenario checker exits 1, see Correctness
AC2 (S2, no duplicated count/schema literal in the 28 non-canonical files) — implemented — ticket grep exits 0
AC3 (S3, one canonical prompt count in e466) — implemented — test/e466-prompt.test.mjs:118 only; :132 compares with `PROMPT_REGISTRY.length`
AC4 (S4, no `BASE_SOP` in e445) — implemented — grep exits 0
Per-file list — implemented — every listed item removed or corrected; nothing outside the list removed beyond orphans (top-level identifier sweep found no orphan left and no still-used identifier removed)

## Correctness
required — docs/tickets/{E466,E476,E481,E489,E492,E498,E499,E516,E517,E550,E552,E591,E592,E607,E615}.md — scenario defect: `node scripts/check-scenario-tests.mjs --results <file>` (lane-protocol addendum §3, a PASS precondition) exits 1 with 19 "test not found" problems. Each is a done ticket's Verification line naming a test title this diff renamed (E466 S1, E476 S3, E481 S1, E489 S5, E492 S4, E498 S1, E499 S4/S6, E516 S1, E517 S1, E550 S5, E552 S6, E592 S9, E607 S4, E615 S13) or deleted whole (E499 S2, E591 S1, E592 S6, E592 S8). The checker says to update those Verification lines in the same change, but none of the 15 ticket files is in E640's allowed paths, and for the deleted tests someone must rule what the old scenario's verification becomes. The test edits themselves follow the list; the ticket's allowed paths (and a ruling for the deleted-test scenarios) are what is missing.
optional — test/e445-spec-workshop-questioning.test.mjs — both AC10 halves were removed; the ticket range (265–287) names only the unchanged-sections half, but "刪整支 AC10" plus the mandatory `BASE_SOP` removal (S4) leaves the added-lines half (which diffs against `BASE_SOP`) no base to run on, so removing it is forced. Its generic-text checks on steps 2–5 are not replaced here; recorded, not blocking.
optional — test/e492-stage6-any-host.test.mjs:201 — the `swapE516Clause(const15Line())` call sits inside the ticket's 204–207 range but kept lines 208–209 need `line` and the "Two namespaces" opening only the swap restores; keeping the call is the only way to keep 208–209 as the ticket requires.
optional — test/e516-spec-workshop-git-grant.test.mjs:38 — `OLD_CLAUSE` kept against the ticket's delete list because `OLD_ENDING` (:40) uses it in S2 (:127, :136); the ticket conditions the removal on "確認無他用", so keeping it is correct.

## Quality
optional — test/e543-coord-lease-pm-path-rule.test.mjs:89 — the E543 S2 title still says "coord.lease-release-close occurs exactly once", which the body no longer checks (and the clause was removed by E615); the title is not on the ticket list, so out of scope here. A later cleanup could correct it.
optional — test/e466-prompt.test.mjs:112–117 — the stacked "Re-pinned by E481/E612/E613/E615/E616" comments above the canonical count stay; not on the list (left for the repo-wide comment cleanup).

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — the test edits match the list, the kept caps and canonical count are untouched, and S1–S4 pass, but the required scenario checker fails on 19 done-ticket Verification lines that only files outside the allowed paths can fix (scenario defect, to pm).
