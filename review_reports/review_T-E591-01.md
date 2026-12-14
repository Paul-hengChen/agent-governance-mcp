# Review — T-E591-01

covers: T-E591-01, T-E591-02, T-E591-03, T-E591-04, T-E591-05, T-E591-06, T-E591-07, T-E591-08, T-E591-09

## Round 1 — APPROVED — by code-reviewer

## Summary
Retires `VISUAL_ROUND_EXCEEDED` / `VISUAL_ROUND_CAP(_EXPORTED)` (registry 33 → 32), drops `visual_round` / `visual_rounds_total` from the handoff (schema 17 → 18, drop-only migration), the metrics record and the gate-stats/summarizer means, keeps the ignored positional slots (R16) and the unread SQLite column at schema 2 (R17), and adds a one-entry gate-stats rename table; diff `c9b5df02...HEAD` minus the merge of main (PR #377), 0 files out of bounds per `node scripts/fanout.mjs check specs/fanout-e591-e593.md e591 --base origin/main`.

## AC Completeness
AC1 (S1) — implemented — gates/registry.ts (entry, union, TRANSITION_GATE_CODES removed), tools/transitions.ts (cap, branch, union member, export removed)
AC2 (S2) — implemented — schema/migrations-handoff.ts:225-236, schema/versions.ts:8
AC3 (S3) — implemented — tools/handoff-types.ts, tools/handoff-parse.ts, tools/handoff-write.ts, tools/handoff-orchestrator.ts
AC4 (S4) — implemented — tools/transitions.ts:592-646 (slot kept, `prev_visual_rounds_total` deleted, 3-key return); orchestrator passes literal 0 in the slot
AC5 (S5) — implemented — tools/metrics.ts:43-125, scripts/summarize-metrics.mjs:92-119, tools/gate-stats.ts:56-431
AC6 (S6) — implemented — tools/gate-stats.ts:258-286 (`GATE_CODE_RENAMES`, applied before `byCode` aggregation)
AC7 (S7) — implemented — tools/storage-sqlite.ts (column kept in DDL/ALTER, left out of upsert and parse; sqlite schema 2)
AC8 (S8) — implemented — `npm run check:agent-map` exit 0; docs/agent-map.md regenerated + hand citations

## Correctness
ok
Test review: S1–S7 each have one named test in test/e591-retire-visual-round.test.mjs matching the ticket's Verification titles, on public surfaces (dist exports, TOOL_REGISTRY handlers, on-disk files, the summarize script); assertions are whole-object or exact-count and fail on a wrong result. S7 ran (not skipped). Re-pins judged:
- test/e453-served-text-v5.test.mjs AC9 (c292ca98): the old pin targeted a line of the removed visual-cap comment; the new pin asserts `const REVIEW_ROUND_CAP = 4;` exists, equals the Limits value, and that no transitions.ts line states another REVIEW_ROUND_CAP value — same intent (code cap agrees with Limits), not weaker.
- test/error-code-contract.test.mjs AC-5 (c292ca98): the `RENAME_TABLE_OLD_NAMES` allowlist exempts one token, only in tools/gate-stats.ts, only as the exact `["OLD", "NEW"]` pair with NEW registered and OLD unregistered, and fails when stale — narrow; every other token stays under the strict parity check.
- Other re-baselines (visual-round-transitions, qa-flow, success-metrics, schema-version pins, registry-count pins) replace visual-counter assertions with absence assertions; none deletes a check on a still-live behaviour.

## Quality
optional — tools/transitions.ts:36 — `TransitionRequest.prev_visual_round?` is kept though the spec allowed removing it (object field, not positional); harmless, documented as ignored.
optional — test/e591-retire-visual-round.test.mjs:1 — `agc check — comments` long-block (10 lines) on the file header; kept: it states the contract under test.
Comment check (5d): the other `agc check — comments` warnings on touched files (high-ratio in handoff-*.ts, transitions.ts, metrics.ts, migrations-handoff.ts; transitions.ts:471/592 long-block; qa-flow/visual-gate-e2e test headers) pre-date this diff, which removes more comment lines than it adds; kept.

## Architecture
ok
recommended — docs/qa-flow-enforcement-architecture.md:313 — stale prose still names `visual_round` and the Round-6 sentinel; out of scope by integrator ruling (spec Out of Scope), reported only.

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1–S8 are implemented and pass, the full suite is clean with every expected-red entry green, and no finding blocks.
