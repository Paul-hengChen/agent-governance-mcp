# Judge report — T-E509-01

covers: T-E509-01, T-E509-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e509-batch-stop-lease.txt (4 entries). Full suite actual reds: none (5257 pass, 0 fail, 3 skipped, none in e509).
- test/e509-batch-stop-lease.test.mjs | S1 — a batch stop releases the lease (file mode) — scenario test, now green: built
- test/e509-batch-stop-lease.test.mjs | S1 — a batch stop releases the lease (SQLite mode) — scenario test, now green: built
- test/e509-batch-stop-lease.test.mjs | R4 — triggerEdge names the batch stop as the exception, with no role:Status pair — now green: built
- test/e509-batch-stop-lease.test.mjs | R5 — clearingArtifact lists the batch stop — now green: built
- No actual red off the manifest.

## AC Execution Log
- S1 — node --test test/e509-batch-stop-lease.test.mjs — "S1 — a batch stop releases the lease (file mode)" + "(SQLite mode)" ok — pass
- S2 — node --test test/e509-batch-stop-lease.test.mjs — "S2 — an ordinary Blocked still holds the lease (file mode)" + "(SQLite mode)" ok — pass
- S3 — node --test test/e509-batch-stop-lease.test.mjs — "S3 — Blocked with no blocking reason still holds the lease (file mode)" + "(SQLite mode)" ok — pass
- S4 — node --test test/e509-batch-stop-lease.test.mjs — "S4 — the prefix must open the reason (file mode)" + "(SQLite mode)" ok — pass
- S5 — node --test test/e509-batch-stop-lease.test.mjs — "S5 — FAIL with a stopped reason still holds the lease (file mode)" + "(SQLite mode)" ok — pass

Full suite: node scripts/test-lock.mjs -- npm test — exit 0; tests 5260, pass 5257, fail 0, skipped 3.
Negative controls in a copy outside the worktree: (A) orchestrator blocking_reason line removed → S1 red in file and SQLite mode; (B) startsWith→includes plus Blocked guard dropped → S4 and S5 red in both modes.
## 2026-12-06T04:14:39.004Z — PASS — by code-reviewer

suite-result: 5257/5257 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1-S5 each tested in file and SQLite mode through handleUpdateState (15/15 green). Predicate is a prefix test (startsWith "stopped — ") gated on status Blocked, placed before the age test; orchestrator passes blocking_reason in every storage mode; registry triggerEdge/clearingArtifact name the batch stop, hintStatic/armCondition unchanged, GATE_REGISTRY.length 33, no role:Status pair, no absolute paths/URLs. dist/ matches a fresh build. Negative controls (copy outside worktree): dropping the orchestrator wiring turns S1 red in both modes; startsWith->includes plus dropping the Blocked guard turns S4/S5 red in both modes. Expected-red manifest: all 4 entries green, no off-manifest reds. Full suite: 5257 pass, 0 fail, 3 skipped (none in e509).

