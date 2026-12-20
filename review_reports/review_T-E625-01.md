# Review — T-E625-01

covers: T-E625-01, T-E625-02, T-E625-03, T-E625-04, T-E625-05

## Round 1 — BLOCKED — by code-reviewer

## Summary
E625: moves the ALLOWED_TRANSITIONS matrix and judge rule into docs/architecture.md, retires docs/qa-flow-enforcement-architecture.md, repoints the sync script / Dockerfile / transitions.ts comments and their test pins, and fixes the stale lines in architecture.md, lane-protocol.md, skill-integrator.md, ticket-format.md, gate-retro-procedure.md and dependency-advisories.md (22 files, 0 out of bounds per fanout check).

## AC Completeness
S1 — implemented — docs/architecture.md:157 (matrix), scripts/check-transitions-sync.mjs:17, Dockerfile:16; check:transitions-sync OK (20 keys)
S2 — implemented — docs/architecture.md `## Judge rule`; no VISUAL_ROUND_CAP / MIGRATION_HINT / migration-v5
S3 — implemented — retired file removed; tools/transitions.ts:3, :242 name docs/architecture.md
S4 — implemented — test/check-version.test.mjs CTS-1..11, test/e539-dockerfile-sources.test.mjs S1
S5 — implemented — docs/architecture.md:39-41, :134, :303, :319
S6 — implemented — docs/lane-protocol.md:119, content/skill-integrator.md:102
S7 — implemented — test/e262-architect-hop-order.test.mjs, test/e178a-integrator-role.test.mjs AC10
S8 — implemented — docs/ticket-format.md:164-165
S9 — implemented — docs/gate-retro-procedure.md:147-152 (commits e60b2418, 6e9ed712 verified)
S10 — implemented — docs/dependency-advisories.md:29, :282, :294

## Correctness
required — docs/tickets/E563.md:55 — CTS-11's rename (test/check-version.test.mjs) leaves E563 S2's `Verification: test` line naming the old title, so `node scripts/check-scenario-tests.mjs --results <file>` exits 1 ("E563 S2: test not found: ... CTS-11: E563 S2 — docs/qa-flow-enforcement-architecture.md absent -> fails loud and names the docs/ path"). E563.md is outside this lane's allowed paths (E627 owns it); the integrator has sent the handling to a human ruling. Not fixable inside this lane: Blocked, not FAIL.
recommended — test/e262-architect-hop-order.test.mjs:28 — the `W2` constant still stores the old lane-protocol line ("sr-engineer 也在這之後才開始…才派 sr-engineer") and is only asserted against itself, so it pins nothing about docs/lane-protocol.md and now contradicts it. Pre-existing vacuity, not introduced here; S6 is covered by its command verification. Either drop W2 or read it from docs/lane-protocol.md in a later ticket.

## Quality
ok

## Architecture
ok — moved matrix matches `ALLOWED` in tools/transitions.ts row for row (check:transitions-sync exact match, 20 keys; the spec's "22" was the pre-E613 count). The "Transition rules beyond the matrix" section matches validateTransition's order (agent_id, round cap, hop cap, sr-return cap, self-loop, Amend-Resume, table), the caps (4/14/2), the reset rules in computeNewRound / computeSrReturnCount, and the five REMOVED_OLD_PATH_STEPS. The judge rule matches JUDGE_ROLE, requireJudge, PASS_IDENTITY_REFINE_MESSAGE and REPORT_SIGNERS. Pinned/banned strings in tools/transitions.ts (HOP_CAP = 14 etc.) survive; full suite green. content/skill-integrator.md cites no repo-only path. The gate-retro ledger moved to column 0 is a valid standalone table after the list.

## Security
ok

## Performance
ok

## Verdict
BLOCKED (no APPROVED / CHANGES_REQUESTED this round) — the lane's own work satisfies S1–S10 and the suite is green, but `check-scenario-tests` is red only on E563 S2, a file outside this lane awaiting a human ruling; on resume with that resolved and the checker at exit 0, this round's findings support APPROVED.
