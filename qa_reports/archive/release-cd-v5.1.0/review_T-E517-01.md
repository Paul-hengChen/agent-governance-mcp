# Judge report — T-E517-01

covers: T-E517-01, T-E517-02, T-E517-03

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Suite at HEAD: `node scripts/test-lock.mjs -- npm test` — 5345 tests, 5342 pass, 0 fail, 3 skipped. Actual reds: none.
- test/e517-coord-batch-stop-lease.test.mjs | E517 S1 — scenario test, now green — built (T-E517-03)
- test/e517-coord-batch-stop-lease.test.mjs | E517 S3 — scenario test, now green — built (T-E517-03)
- test/skill-manifest.test.mjs | t-golden-byte-identity — scenario test (S2), now green — built
- test/e516-spec-workshop-git-grant.test.mjs | S5 — reader of the moved cap, now green — built
- Reds off the manifest: none.

## AC Execution Log
- S1 — test test/e517-coord-batch-stop-lease.test.mjs — E517 S1: the served coordinator SOP names the batch-stop exception — ok (full suite exit 0) — pass
- S2 — test test/skill-manifest.test.mjs — t-golden-byte-identity (AC1/AC5) — ok; `git diff 21999284...HEAD --stat -- test/fixtures/` shows only skill-coordinator-monolith.txt — pass
- S3 — npm run build && node --test test/context-budget.test.mjs test/skill-manifest.test.mjs test/e516-spec-workshop-git-grant.test.mjs test/feature-lease.test.mjs — 149/149 pass, exit 0; budget diff touches only the teamwork cap title, assertion and one E517 history line — pass
## 2026-12-06T16:03:16.159Z — PASS — by code-reviewer

suite-result: 5342/5345 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. coord.lease-batch-stop byte-exact in content/coord-03-core-fallback.md line 11 (rest unchanged); only skill-coordinator-monolith.txt golden and only the teamwork cap (20161 -> 20177, one E517 history line) moved; S1/S2/S3 green; S3 command 149/149; hygiene scan 20/20; no repo-only path or bare ticket id in content/**; no absolute paths in evidence.

