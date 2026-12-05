# Judge report — T-E503-01

covers: T-E503-01, T-E503-02

## Round 1 — APPROVED — by code-reviewer

Suite: `node scripts/test-lock.mjs -- npm test` on af386ff5 (committed, clean tree): 5185 tests, 5182 pass, 0 fail, 3 skipped, exit 0. `npm run build` afterwards: exit 0, and `dist/` is unchanged (git status shows only reviewer-written files).

## Expected-Red Diff

Manifest: qa_reports/expected-red_e503-origin-only-target.txt (6 entries). Actual reds in the full suite: none.
- S1 handoff resolves an origin-only target — on the manifest, now green — built (T-E503-02).
- S2 check resolves an origin-only target — on the manifest, now green — built.
- S3 a target written origin/trunk names branch trunk — on the manifest, now green — built.
- S5 handoff --check after the merge — on the manifest, now green — built.
- S6 a section recorded as origin/trunk is the same branch — on the manifest, now green — built.
- S8 origin/trunk with a local trunk present — on the manifest, now green — built.
- No red outside the manifest: no regression.

## AC Execution Log

- S1 — test test/e503-origin-only-target.test.mjs — S1 handoff resolves an origin-only target: exit 0, 目標分支 trunk @ origin/trunk, 本機無 trunk, lane commits vs origin/trunk — ok — pass
- S2 — test test/e503-origin-only-target.test.mjs — S2 check resolves an origin-only target: diffs origin/trunk...feat/a instead of exiting 2 with REF_NOT_FOUND — ok — pass
- S3 — test test/e503-origin-only-target.test.mjs — S3 a target written origin/trunk names branch trunk and no line contains origin/origin/ — ok — pass
- S4 — test test/e503-origin-only-target.test.mjs — S4 a local trunk still wins: 目標分支 carries the local commit and 目標分支對 origin reads 本機落後 1 — ok — pass
- S5 — test test/e503-origin-only-target.test.mjs — S5 handoff --check after the merge: 目標分支, worktree, lane-status MOVED; 目標分支對 origin MOVED （本機已建 trunk）; exit 0 — ok — pass
- S6 — test test/e503-origin-only-target.test.mjs — S6 a section recorded as origin/trunk is the same branch: 目標分支, worktree, lane-status MOVED; origin/origin/ value DIFF; exit 1 — ok — pass
- S7 — test test/e503-origin-only-target.test.mjs — S7 a branch missing everywhere: handoff and check exit 2 with today's REF_NOT_FOUND text, unchanged — ok — pass
- S8 — test test/e503-origin-only-target.test.mjs — S8 origin/trunk with a local trunk present: 目標分支 trunk @ origin/trunk, 目標分支對 origin 本機落後 1 — ok — pass

Standalone run: `node --test test/e503-origin-only-target.test.mjs` → tests 8, pass 8, fail 0.
## 2026-12-05T17:20:35.017Z — PASS — by code-reviewer

suite-result: 5182/5185 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED T-E503-01 + T-E503-02 (E503 S1-S8). Tests: one test per scenario, run through the public CLI, with exact assertions; titles match the Verification lines. Impl: resolveTargetRef in fanout-manifest.ts, imported by fanout-handoff.ts (constraint 5); facts name the bare branch; ORIGIN_ONLY_FACT and LOCAL_CREATED_REASON match the ticket Copy text verbatim; REF_NOT_FOUND text unchanged (S7, byte-compared). Expected-red: all 6 manifest entries are green, and no red is outside the manifest. Spec constraint 2 says the target commit and contradicts the ticket Copy, R11 and S8; the code follows the ticket, the contract. Logged as a recommended doc-only finding, not blocking. The S2 check-prints-origin/trunk choice is accepted. Full suite was run after commit; npm run build left dist unchanged. Reports: review_reports/review_T-E503-01.md, review_reports/review_T-E503-02.md, qa_reports/review_T-E503-01.md (covers both ids).

