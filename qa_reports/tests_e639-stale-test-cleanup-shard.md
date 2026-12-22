# Tests — e639-stale-test-cleanup-shard (ticket E639)

Pure test cleanup: the ticket's `## 逐檔動作` entries were applied to the 31 owned test files over
T-E639-05..11 (commits 2440a4d3, 83330c91, 1ca57c22, 3846d2c8, e19eedc0, ccc3aae9, 913c2ffd). No product code
changed and no new test was written; record: `qa_reports/no-new-test_e639-stale-test-cleanup-shard.txt`.
Test-file placement branch acted on: the dispatch brief's `Test-file placement` line (existing files only, no new
test files).

## Scenario → Test Map

All seven scenarios are `command` scenarios: no test is written for them; the judge runs each command.

| scenario | verification | qa run (this round, worktree root) |
|---|---|---|
| S1 | `npm test` | not run by qa this round (the brief scoped the run to the 4 files + S2–S7); per-file `node --test` passes for all 31 files across the two rounds (216/216 previous round, 65/65 this round) |
| S2 | `! grep -nE '…\.length, *[0-9]|CURRENT_VERSIONS…|zero_fire…' <28 owned files>` | exit 0 |
| S3 | `! grep -nE "BASE_SHA|END_SHA|LANE_END_SHA|doc-file mapping" test/e433… test/e434…` | exit 0 |
| S4 | `! grep -nF "assert.match(c, /qa_review/" … && grep -q "never in" … && node --test test/e43-test-file-ask-at-dispatch.test.mjs` | exit 0 |
| S5 | `test -f` new e360/e412 names, `! test -e` old names | exit 0 |
| S6 | e419 title counts (AC3/AC7/boundary = 5, no AC1/AC2/AC8) | exit 0 |
| S7 | `grep -q "^test(\"AC-B11:" test/e393-builder-judge-core.test.mjs` | exit 0 |

Per-file runs this round: `node --test` on e428 (13/13), e432 (28/28), e433 (13/13), e434 (11/11), 0 skipped.

## Open Interface Details

Decisions taken where the ticket left room (locate-by-text, "delete what is left unused", "title change"):

### This round (T-E639-11)
- e428: header lines on the sha256 base removed; `crypto`, `removeInsert`, `swapBack`, `BASE`, `sha256`, `baseOf` and
  `newPart` (used only by the base-diff path of AC12) removed; `count` kept (moved up, used throughout);
  `OLD_SW_SENTENCE` / `BASE_SW_TICKET_FILES` kept (AC4 uses them). AC12 now scans, for every file, the lines of
  that file's Copy constants (`COPY_OF`: SW → C-SW1 + C-SW2, IN → C-IN1, CO → C-CO1), each asserted to occur once
  in the file — the same shape as the former IN_FILE branch.
- e432: AC9 title (line ~365) now "lanes with pre-v5 qa-engineer PASS reports …"; AC12 lost the `sqlite 2` pin and
  the base migrations/DDL freeze, title drops "no SQLite schema change"; AC14 deleted; `sqliteDdl` deleted.
  Left unused and removed: `BASE.srcText` capture and the two `.ts` paths in the base `git archive`; the
  `orchestrator`, `gates`, `versions` module loads in `loadMods`. `BASE`/`BASE_SHA`/`HB` kept (AC9 base replay).
  Header "AC1-AC14" → "AC1-AC13".
- e433: AC7 provenance-comment read removed; AC9 gate count and its count-history comments removed, mapping
  comparison removed, closed-range block (incl. `derivedAcLog`, `HINT_AC_EXECUTION_LOG_MISSING`, and the line
  duplicating the earlier `E556_HINT_AC` check) removed; AC9 is now sync with title "AC9: hints — the two
  rewritten hints name steps that exist in skill-code-reviewer.md"; AC12 deleted. Removed helpers: BASE_SHA,
  END_SHA, `git`, `rangeSkipReason`, `textAt`, `changedBetween`, `registryFrom`, BASE/END registry text; imports
  `spawnSync` (no other use) and `UPDATE_STATE_GATE_PIPELINE`. Header closed-range paragraph trimmed, "AC1-AC9,
  AC12" → "AC1-AC9".
- e434: header base-values/LANE_END_SHA paragraph removed, "AC1-AC11, AC13" → "AC1-AC11"; `designJudgeWs` seeds
  without `chainPath` (comment "design-armed feature"); AC2 base-blob tail removed, title now ends "carries step 6a
  once"; AC9 seed is `{ reviewRound: 0 }`, the visual_round-absent-on-seed assertion removed, title "(a) … counts in
  review_round, with no separate visual counter" (the later `!("visual_round" in s)` check after the rejection is
  outside the ticket's list and stays); AC10 keeps the three hint checks and the documentedInProse loop only, title
  "AC10 (E591): GATE_REGISTRY — three visual hints renamed, every entry documentedInProse: true"; AC13 deleted.
  Removed constants/helpers per the ticket's list plus `COPY.crVisualStep`, `COPY.mappingVround`, and the already
  orphaned `COPY.registryFieldComment`; imports `createHash`, `CURRENT_VERSIONS`, `UPDATE_STATE_GATE_PIPELINE`.
  `BASE_HINT_ASSERTIONS_REQUIRED` / `BASE_HINT_REPORT_INCOMPLETE` kept (AC10 derives the live hints from them);
  `spawnSync` kept (AC11).

### Previous round (T-E639-05..10), recorded here for the batch summary
- Titles and header comments trimmed where they described a removed assertion: e296 AC12 title, e308 AC6 title
  and header, e337 header, e340 header, e35 comment, e355 header (1..2), e380 AC13 title, e419 header, e422 AC9
  title (e329: none needed).
- Orphans removed: e295 `REGISTRY`; e337 `fs`/`path`/`ROOT`; e355 `W9_LOAD`; e409 `lite`; e419 `GATE_REGISTRY`,
  `UPDATE_STATE_GATE_PIPELINE`, `detectDrift`, `RETIRED_CODES`; e422 `CURRENT_VERSIONS`; e426 `raw`.
- Renames by `git mv`: e360 and e412 to their reviewer-visual names.

## Red Reasons

None: the ticket only removes or loosens assertions, so no test is red at its commit (no-new-test record written).
