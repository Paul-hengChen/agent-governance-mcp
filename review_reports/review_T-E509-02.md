# Review — T-E509-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- `gates/feature-lease.ts`: `FeatureLeaseFields.blocking_reason?` plus a release clause. When the incumbent is `Blocked` and its `blocking_reason` starts with `stopped — `, the lease is not held. The clause sits beside the PASS and release-closing releases and runs before the age test.
- `tools/handoff-orchestrator.ts`: the FEATURE_LEASE step passes `blocking_reason: prevState.blocking_reason` in every storage mode.
- `gates/registry.ts`: FEATURE_LEASE_HELD `triggerEdge` and `clearingArtifact` now name the batch stop. `hintStatic` and `armCondition` are unchanged.
- dist/ matches a fresh `npm run build` (no diff after building). Full suite green.
- Verdict: APPROVED.

## AC Completeness
- Constraint 1 (predicate, prefix test, before age, FAIL still holds) — implemented — gates/feature-lease.ts:60-65
- Constraint 2 (wiring in every mode, literal isFeatureLeaseHeld call stays) — implemented — tools/handoff-orchestrator.ts:287-288
- Constraint 3 (registry triggerEdge/clearingArtifact; armCondition, hintStatic unchanged; GATE_REGISTRY.length 33) — implemented — gates/registry.ts:255-258; test R1–R3
- Constraint 4 (no role:Status pair in triggerEdge, no new camelCase in armCondition, no absolute path/URL) — implemented — test R4; grep found no path or URL
- Constraint 5 (no storage/parse/write change) — implemented — diff touches none of those files
- S1–S5 — implemented — see review_reports/review_T-E509-01.md

## Correctness
No findings. `(prevState.blocking_reason ?? "").startsWith(BATCH_STOP_PREFIX)` handles an absent reason (S3) and enforces prefix-only matching (S4). The `status === "Blocked"` guard keeps FAIL holding the lease (S5). SQLite already returns `blocking_reason` from its reader (tools/storage-sqlite.ts:465), and file mode returns it from parseHandoff, so no change was needed there. Out-of-scope items (no-write cap stops, TTL, lease_override) are untouched.

## Quality
No findings. The comments added by the diff are one line each and say why; the header comment and the orchestrator comment name the exception, as constraint 1 and 2 require. The prefix is one named constant.

## Architecture
The predicate module stays import-free and pure, and the orchestrator remains the only place that assembles gate input. This fits the existing layering.

## Security
No findings. `blocking_reason` is only prefix-compared and never interpreted. A writer could claim a batch stop to release its own lease, but the R6 ruling accepts that: only the incumbent's own handoff can carry the reason.

## Performance
No findings. One constant-time string prefix check.

## Verdict
APPROVED — the implementation matches design constraints 1–5 and scenarios S1–S5 exactly, with no findings.
