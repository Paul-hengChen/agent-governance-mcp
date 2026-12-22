# Tests — e635-remove-reverse-lane-migrations (T-E635-01)

Ticket: docs/tickets/E635.md. Delete-only test work: the ticket's `## Per-file test actions`, applied by test title and
assertion text against the lane base. No new test file (dispatch brief `Test-file placement`: edit only the five listed
files and delete the receipt fixture), so placement branch = "existing files only, no new file".

## Scenario → Test Map

All five scenarios are command verifications; none gets a test (SOP 4b). The judge runs them.

| scenario | verification | state at the qa commit |
|---|---|---|
| S1 | command `! grep -rnE --exclude-dir=fixtures "migrateLaneToFlat\|migratePrimaryReverse\|migrateFeatReverse" tools dist/tools test bin scripts docs/schema-versions.md docs/lane-protocol-addendum.md` | red (exit 1): hits only in tools/ and dist/tools/; test/ is already clean |
| S2 | command `! grep -niE "reverse runner\|reverse-migration\|reverse migration\|reverse run" docs/schema-versions.md tools/tasks-lane-migrate.ts && ! grep -n "反向遷移" docs/lane-protocol-addendum.md` | red (exit 1): source and docs not yet changed |
| S3 | command `node --test` on the five changed test files | green: 136 tests, 0 fail |
| S4 | command `npm run build && git diff --exit-code -- dist` | for sr-engineer after the source change |
| S5 | command `npm test` | full suite run at the qa commit, see below |

## Per-file actions applied

- `test/lane-migrate.test.mjs`: deleted REV1–REV4, the AC5 banner and AC5-DEBRIS1–4, the AC9 banner and RT1, the AC11
  (e125b) banner and test, COUNT2, MERGE6, the two reverse AC10 (e179) tests, the two reverse AC2 (e125a) tests. CALLERS1
  rewritten: grep pattern drops `migrateLaneToFlat\\(`, title and message name only `migrateFlatToLane(`; its banner
  no longer names `migrateLaneToFlatLocked`. Import drops `migrateLaneToFlat` and the now-unused
  `HANDOFF_LOCK_FILENAME`. Comments that described two runners / the reverse leg (file header, helper notes, COUNT,
  pendingTickets and tasks banners) trimmed to the forward runner. `mkFlatWorkspace`, `writeFlatFile`, `currentDir`,
  `MOVABLE_OPTIONAL_FILENAMES`, `execFileSync`, `PROJECT_ROOT` all still used. `OPTIONAL_FILENAMES` / `ALL_FILENAMES`
  were already unused at base (pre-existing, not orphaned by this change) — left alone.
- `test/e125a-lane-local-ledgers.test.mjs`: deleted the reverse import, the AC7 section (4 tests) and the AC8 reverse
  refusal section (6 tests). Header AC list updated. `receiptPath`, `mkFeatWorkspaceFake`, `NOTICE` and every other
  helper still used.
- `test/e125c-index-compaction.test.mjs`: deleted AC1, AC2×2, AC3, AC4, AC5, AC6 double round trip, AC10 and F2 with
  their banners/comments; AC6 second test keeps the forward assertions, loses the legacy-fallback comment, the
  `migratePrimaryReverse` assertion and the title tail. Import drops `migratePrimaryReverse`; `FROZEN` drops the receipt
  entry; file header and hermetic-fixture comment no longer name AC10. Kept: AC6 ×2 (forward), AC11.
- `test/e123b9-lane-flip.test.mjs`: deleted `AC8 Round 1`; `AC8 Round 2` keeps the wired-trigger placement and
  deep-equal assertions, loses the reverse leg, tolerance loop, console summary and its `before`/`fileCount`/
  `rawHandoffBefore`; title drops "then reverses byte-identically". Import drops `migrateLaneToFlat`; header and AC8
  banner reworded. `hashTree`/`diffTrees` (AC13), `CURRENT_VERSIONS`, `crypto` still used.
- `test/lane-paths.test.mjs`: the baseSha comment no longer names `migrateLaneToFlat`; the allow-list comment says
  "forward ledger migration".
- `test/fixtures/e125c-frozen/tasks-index-receipt.json`: deleted. Recheck: no reader left (`grep -rn e125c-frozen`
  hits only e125c, which no longer maps it, and `test/e522-check-doc-reads.test.mjs`, which reads `primary-tasks`).

## Open Interface Details

None — no interface decided.

## Red Reasons

- S1 (command): `migrateLaneToFlat`, `migrateLaneToFlatLocked`, `migratePrimaryReverse`, `migrateFeatReverse` still
  exist in `tools/lane-migrate.ts`, `tools/tasks-lane-migrate.ts` and `dist/tools/` until T-E635-02.
- S2 (command): `TASKS_LEDGER_ABSENT` still says "or run the tasks reverse migration" and the reverse-runner comments
  remain in `tools/tasks-lane-migrate.ts` (T-E635-02); `docs/schema-versions.md` and `docs/lane-protocol-addendum.md`
  still describe the reverse migration (T-E635-03).

## Suite at the qa commit

`npm test`: 5236 tests, 5234 pass, 0 fail, 2 skipped, exit 0. S3 five-file run: 136 pass, 0 fail.
