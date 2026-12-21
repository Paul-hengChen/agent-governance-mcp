# Review — T-E639-05

covers: T-E639-05, T-E639-06, T-E639-07, T-E639-08, T-E639-09, T-E639-10, T-E639-11, T-E639-12

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
Test-only stale-test cleanup of the 31 owned files (shard T2, ticket E639): deletions, rewrites, title/header trims and two `git mv` renames; `git diff 9b22a636...HEAD` touches only owned test files, `qa_reports/`, `specs/e639-*` and `.current/e639/`.

## AC Completeness
S1 — implemented — full suite exit 0, 5251/5253 pass, 0 fail, 2 skipped
S2 — implemented — grep exit 0 (no count/version literal pins in the 28 listed files)
S3 — implemented — grep exit 0 (no BASE_SHA/END_SHA/LANE_END_SHA/doc-file mapping in e433, e434)
S4 — implemented — test/e43-test-file-ask-at-dispatch.test.mjs:82-83 matches `tests_<feature>.md` and ``never in `qa_review` ``; 11/11 pass
S5 — implemented — renames R093/R097 to the reviewer-visual names, old names gone
S6 — implemented — e419 keeps AC3, AC7 (x2 each) and boundary; AC1/AC2/AC8 gone
S7 — implemented — e393 AC-B11 kept

## Correctness
required — docs/tickets/E612.md:195, docs/tickets/E615.md:248 — `node scripts/check-scenario-tests.mjs --results <file>` exits 1 (2 problems): done tickets E612 S8 and E615 S11 name, as their `Verification: test` line, the e426 AC3 title "... on the same line; the file has 88 lines". The ticket's e426 action (119 標題拿掉「88 lines」) renamed that test (test/e426-ticket-scenarios-fixed.test.mjs:119), so both Verification lines now point at no test. The checker requires the Verification lines to be updated in the same change, but neither ticket file is in E639's allowed paths, so the lane cannot fix it without a cut amendment. Scenario defect: the ticket's allowed paths (or its per-file action) must be amended by pm — e.g. add docs/tickets/E612.md and docs/tickets/E615.md to allowed paths with an action to update those two Verification lines to the new title (or drop/retire those two named-test lines, since the line-count check they describe is deleted by R4). docs/lane-protocol-addendum.md:24 makes checker exit 0 a PASS precondition.
ok otherwise — every per-file action in `## 逐檔動作` checked against the diff: each listed deletion/rewrite is present; canonical tests kept (e35 lines 60–94 untouched, only 108–125 changed; e393 AC-B11; e391 AC-G2-11; e419 AC3/AC7/boundary). Disclosed extras judged acceptable: title/header trims only describe removed assertions; removed names (e295 REGISTRY, e337 fs/path/ROOT, e409 lite, e419 GATE_REGISTRY/UPDATE_STATE_GATE_PIPELINE/detectDrift/RETIRED_CODES, e432 loadMods orchestrator/gates/versions and BASE.srcText, e434 COPY.crVisualStep/mappingVround/registryFieldComment, createHash) are each unused after the listed deletions (scan: no top-level name or import left with a single occurrence except e432 `HB`, unused already at base). e428 AC12 rewrite scans each file's Copy-constant lines, asserted once in the file, exactly the ticket's "同 IN_FILE 分支" shape, with the vacuity guard kept. e434 AC9 post-rejection `!("visual_round" in s)` is outside the ticket's list (only the seed-time check at 655–656 is listed), so keeping it follows "列表外的測試與斷言不動". e423 new title "ninth entry … first 8" matches PROMPT_REGISTRY[8] / slice(0, 8). e413/e392/e408 relocate lines by content with a presence assert or a following exact-match assert.

## Quality
optional — test/e434-reviewer-visual.test.mjs:596 — added comment "Every live entry is documentedInProse: true." restates the loop below; could be dropped.
optional — test/e428-tracker-mirror.test.mjs:481 — added comment restates the loop; could be dropped.
optional — test/e432-judge-report-checks.test.mjs:119 — `HB` is unused (pre-existing at base, not introduced here).
Comment check (5d): `agc check — comments` long-block warnings on the header blocks of e412, e428, e432, e433, e434 — kept: each block pre-exists and this diff only shortened it; restructuring headers is the repo-wide comment cleanup's scope (E643+), not this ticket's list. Every reasoning comment the ticket named (e32 44–46, e38 49–51, e380 3–5, e413 re-pins/line 111, e423 re-pins, e426 re-pins, e428 sha256 header, e434 base-values/LANE_END_SHA header and test-first comment, e360/e412 "file name kept, D20") is gone.

## Architecture
ok

## Security
ok

## Performance
ok — the suite loses several git archive / hash-object subprocess calls (e433, e434, e432), no regression.

## Verdict
CHANGES_REQUESTED — the test edits match the ticket, but the e426 AC3 rename leaves two done-ticket Verification lines dangling and check-scenario-tests exits 1; that fix lies outside the allowed paths, so pm must amend the cut.
