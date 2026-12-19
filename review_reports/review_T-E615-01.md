# Review — T-E615-01 (e615-remove-releases)

covers: T-E615-01, T-E615-02, T-E615-03, T-E615-04, T-E615-05, T-E615-06, T-E615-07, T-E615-08, T-E615-09, T-E615-10, T-E615-11, T-E615-12, T-E615-13, T-E615-14, T-E615-15, T-E615-16, T-E615-17, T-E615-18, T-E615-19, T-E615-20, T-E615-21, T-E615-22, T-E615-23, T-E615-24, T-E615-25, T-E615-26, T-E615-27, T-E615-28

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
Removes release-engineer from agc (prompt, SOP, template, enums, routes; three pm-only exit keys kept), deletes the release closing-write lease/stale-dispatch exceptions, narrows the open-task exemption to doc-writer, moves the metrics emit to the judge's PASS with field `version`, and drops releasing from the Constitution, role SOPs and docs (170 files vs d909732e; fan-out check: 0 out of bounds).

## AC Completeness
S1 — implemented — tools/registry.ts (PROMPT_REGISTRY, next_role/dispatch_pins/tw_switch_role enums), tools/fanout-manifest.ts PIN_ROLES, tools/role.ts; three files deleted
S2 — implemented — tools/transitions.ts:254-265 (pm-only exits), isAgent no longer accepts release-engineer
S3 — implemented — gates/feature-lease.ts (isReleaseClosingWrite deleted), tools/handoff-orchestrator.ts lease fields
S4 — implemented — tools/handoff-orchestrator.ts emit at JUDGE_ROLE PASS; tools/metrics.ts `version`; tools/gate-stats.ts, scripts/summarize-metrics.mjs legacy read
S5 — implemented — gates/open-tasks.ts POST_PASS_ROW_RE, gates/registry.ts hint
S6 — implemented — content/const-15-core-tail.md scope sentence and namespace sentence; content/*.md release mentions gone
S7 — partial — `npm test`-equivalent suite exits 0, but the lane addendum's `node scripts/check-scenario-tests.mjs` exits 1 (see Correctness)
S8–S15 — implemented — re-baselines in test/fixtures/e605, e607 fixtures and e413/e426/e438/e499/e562/e608 tests; all green

## Correctness
required — docs/tickets/E587.md:54 — `node scripts/check-scenario-tests.mjs --results <suite results>` exits 1: "E587 S2: test not found: test/e394-release-sop.test.mjs". Change 1 (R12) deletes `test/e394-release-sop.test.mjs`, but done ticket E587 names a test in it as its S2 verification. The fix needs an edit to `docs/tickets/E587.md` (outside E615's allowed paths, and the ticket says ticket files are kept as history) or a different disposition of that test; the ticket makes no provision for it. Scenario defect — routed to pm.
recommended — tools/metrics.ts:104 — `"version" in parsed` throws on a non-object JSON line (e.g. `5`, `"x"`), which the outer catch turns into fail-open (append) instead of skipping the line as before; the documented contract (fail open, never throw) still holds and gate-stats dedupes at read time, so not blocking. A `typeof parsed === "object" && parsed !== null` guard would restore the old skip.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — every scenario test (S1–S6, S8–S15) is green and the implementation is sound, but deleting test/e394 breaks done ticket E587's named-test check, which the lane addendum requires to exit 0 and the ticket gives no allowed way to fix.
