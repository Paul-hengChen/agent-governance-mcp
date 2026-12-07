# Test report — e531-doc-reads-migration-sweeps (T-E531-01)

Author: qa-engineer. Test commit: `bcdce2e1` on `feat/e531-doc-reads-migration-sweeps` (base `e8ccafbf`).
Deletion-only ticket: no test is added and none is red. Record: `qa_reports/no-new-test_e531-doc-reads-migration-sweeps.txt`.

## Scenario → Test Map

| scenario | verification | test |
|---|---|---|
| S1 | command (check-doc-reads.mjs on the 11 owned files) | none: command scenario, run by the judge |
| S2 | command (`node --test` on the 11 owned files) + review of the diff | none: command scenario, run by the judge |

Test-file placement: brief line "the 11 owned test files named in docs/tickets/E531.md allowed paths (edit in place; create no new test file)" — acted on: edited in place, no new file, no file deleted.

## Per-file summary (all per spec "Per-file changes")

| file | deleted | retitled |
|---|---|---|
| test/e431-test-first-server-path.test.mjs | OVERLAY doc half (`md`, `doc`, doc-mirror `deepEqual`, overlay-tables assertion); helper `parseOverlayTable` | OVERLAY (E435) title |
| test/e433-test-first-rules.test.mjs | tests AC10, AC13 + banners; `BASE_LP`, `BASE_LPA`, `END_LP`, `END_LPA`; COPY `chainDocs`, `oldReleaseGate`, `releaseCd63/69/95` + their comment lines; header AC lists | — |
| test/e435-remove-old-path.test.mjs | AC8 read + `must` loop + sr_return match (existsSync kept) | AC8 |
| test/e453-served-text-v5.test.mjs | AC5 doc tail; AC6 table/rows/ip/bl assertions; tests AC7, AC8, AC21, AC22; AC9 arch row; AC10 arch asserts; AC11 mig asserts; 12 COPY entries; helper `section`; header phrases; E454 banner | AC5, AC6, AC9, AC10 |
| test/e462-stale-comments-wording.test.mjs | `docs/migration-v5.md` from `FROZEN_TOUCHED_FILES` and its two `FROZEN_CHAIN_PATH_LINES` entries (trailing commas fixed); three AC7 tests + banner; `MIG`, `section`, `bullets`, COPY `migMidline`, `migReviewEvidence`, `migSqliteChecks`, `FROZEN_MIG_UNITS` + comments; header phrases | — |
| test/check-md-tables.test.mjs | tests AC7 (+ banner), CQ-9; ADV banner sentence | — |
| test/e299-check-bookkeeping.test.mjs | test REAL-CORPUS | — |
| test/e283-validate-handoff.test.mjs | test AC-E283-11; header phrases | — |
| test/e235b-relative-worktree.test.mjs | `specs/fanout-*` input line, `files.length >= 13` assertion; banner reworded | R11 fixture sweep |
| test/e443a-wave-columns.test.mjs | A1-3 subtest "every specs/fanout-*.md recorded at the dispatch base…"; `findBaseline`, `BASELINE_NAME`; header sentence | — |
| test/e92-e86-handoff-write-boundary.test.mjs | Copy/Strings oracle test; `E92_OMISSION_TEMPLATE`; banner sentence; `docs/backlog.md` corpus input; corpus banner | Corpus sweep |

`git diff -U0` added lines are only the 8 retitles, the listed comment edits and the two shortened-array tail lines (trailing comma), so every kept assertion is byte-unchanged (S2).

## Open Interface Details

- None decided: every change is fixed by the spec. Two comment choices within the spec's general rule, left as is:
  - `test/e431-…` banner `// ---- one table, doc mirror (blueprint OQ9; E435)` is unchanged (the spec lists no change for it).
  - `test/e453-…` header line 2 still lists `AC5-AC12, AC16-AC27`, though AC7, AC8, AC21 and AC22 are now deleted (the spec lists no change for that line; e433's equivalent line was listed and changed).

## Red Reasons

None. No test is red at `bcdce2e1`.

## Command results

- S1: `node -e "… scripts/check-doc-reads.mjs <11 files> …"` → exit 0. Each file run alone also exits 0.
- S2: `node -e "… node --test <11 files> …"` → exit 0; tests 389, pass 389, fail 0, skipped 0.
- Full suite: `node scripts/test-lock.mjs -- npm test` → exit 0; tests 5354, pass 5351, fail 0, skipped 3 (pre-existing, unrelated: e130 AC4/AC14 history-dependent skips for unreachable `121ddc8`; E417 F6 needs git ≥ 2.44).
- CI runnability: all headless, no human interaction.
