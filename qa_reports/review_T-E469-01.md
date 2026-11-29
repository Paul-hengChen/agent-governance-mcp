# Judge report — T-E469-01

covers: T-E469-01, T-E469-02, T-E469-03

## Round 1 — APPROVED — by code-reviewer

Suite: `node scripts/test-lock.mjs -- npm test` on a clean tree at ee5902ec — 5016 tests, 5013 pass, 0 fail, 3 skipped.

## Expected-Red Diff
All 18 manifest entries (`qa_reports/expected-red_e469-install-path.txt`) are green, and there is no actual red.
- test/e469-install-path.test.mjs | S1 — scenario test, now green — built
- test/e469-install-path.test.mjs | S2 — scenario test, now green — built
- test/e469-install-path.test.mjs | S3 — scenario test, now green — built
- test/e469-install-path.test.mjs | S4 — scenario test, now green — built
- test/context-budget.test.mjs | AC4 — re-pin, now green — built
- test/e425-stop-ticket-batch.test.mjs | AC2 — re-pin, now green — built
- test/e428-tracker-mirror.test.mjs | AC1 — re-pin, now green — built
- test/e434-reviewer-visual.test.mjs | AC2 — re-pin, now green — built
- test/compose-equivalence.test.mjs | 4 build-full-* goldens — re-pin, now green — goldens recaptured with stand-in
- test/e177a-manifest.test.mjs | AC6 render e177a — re-pin, now green — built
- test/e235b-relative-worktree.test.mjs | R3 AC2 golden — re-pin (ruling Q15), now green — built
- test/e289-render-addendum.test.mjs | AC-E289-7, AC-E289-8 — re-pin, now green — built
- test/e290-lane-protocol-generic.test.mjs | AC-E290-7 — re-pin, now green — built
- test/e443a-batch-render.test.mjs | A1-10 — re-pin, now green — built
- Actual reds off the manifest: none.

## AC Execution Log
- S1 — test test/e469-install-path.test.mjs — S1: every registered role prompt (chain and lite, design and non-design, fullDetail both ways) holds no <agc install>; every site names this checkout — ok (red on origin/main copy) — pass
- S2 — test test/e469-install-path.test.mjs — S2: a server running from another checkout (temp copy standing in for a lane worktree) names that copy, never this checkout — ok (red on origin/main copy) — pass
- S3 — test test/e469-install-path.test.mjs — S3: with no laneProtocolAddendum, render names <install>/docs/lane-protocol.md by absolute path, never relative to the workspace — ok (red on origin/main copy) — pass
- S4 — test test/e469-install-path.test.mjs — S4: with laneProtocolAddendum set, render names the absolute <install>/docs/lane-protocol.md and still names the addendum — ok (red on origin/main copy) — pass
- S5 — test test/e469-install-path.test.mjs — S5: no file under test/fixtures/compose-golden/ holds this checkout's absolute path or the home directory — ok (fails when a local path is injected into a golden) — pass
## 2026-11-29T18:05:36.881Z — PASS — by code-reviewer

suite-result: 5013/5016 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E469 S1-S5 all implemented and tested; S1-S4 confirmed red on an origin/main copy, S5 confirmed to catch an injected local path. Full suite 5013/5016 pass, 0 fail, 3 skipped; all 18 expected-red entries green, no off-manifest red. dist/ equals fresh build; forbidden files (e343, e177a-check-cli, e178b, e443b, content/**, bin/**, scripts/**) untouched; LANE_PROTOCOL_POINTER + replaceLanePointer seam preserved; no local path in tracked files. Recommended only: build.ts:502 comment still calls switchRole the mirror call site (divergence logged as E469-NEW-1). Process note: pm/qa reverted dist probes with git checkout (Constitution §6) — no residue found.

