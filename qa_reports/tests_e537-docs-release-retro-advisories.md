# Tests — e537-docs-release-retro-advisories (T-E537-01)

Scenario source: `docs/tickets/E537.md` `## Scenarios`. Scope of this hop: S1 only.
Placement branch acted on: the dispatch brief's `Test-file placement` line (modify the eight named files only; no new test file).

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | test/e435-remove-old-path.test.mjs | E537 S1: a qa-engineer PASS and a pre-v5-only step (pm -> sr-engineer) are rejected with their current hints and no text names docs/migration-v5.md or the pre-v5 chain; the guide does not exist |
| S1 (file absent) | test/e435-remove-old-path.test.mjs | AC8 (E537 S1): the v5 migration guide file does not exist |
| S1 (existing pins updated to the new text) | the 28 other entries in `qa_reports/expected-red_e537-docs-release-retro-advisories.txt` | each expected rejection text drops the sentence and ends at its step hint; each "names docs/migration-v5.md" check is inverted to "names neither `docs/migration-v5.md` nor `pre-v5 chain`"; `T.MIGRATION_HINT === undefined` |
| S2 | — (command scenario) | judge runs the ticket's `node -e` command verbatim |
| S3 | — (command scenario) | judge runs the ticket's `node -e` command verbatim |
| S4 | — (device-or-person) | the human reads the three documents on the pull request |

All tests drive the server (`validateTransition`, `requireJudge`, `TOOL_REGISTRY.run` for `tw_update_state` / `tw_complete_task`, `handleUpdateState`, SQLite storage); the only file-system assertion is the deleted guide's absence, which S1 names. No test reads a document.

## Open Interface Details

- Forbidden pointers are the two strings `docs/migration-v5.md` and `pre-v5 chain` (the scenario's wording), checked on the full rejection text (envelope or zod JSON), not just the hint field.
- "Nothing after the step hint" is asserted with `endsWith(<step hint>)` on the envelope hint and `equal` on the zod issue message / `requireJudge` message / `tw_complete_task` refusal, so the remaining text stays byte-identical to today up to where the sentence started.
- `T.MIGRATION_HINT` must be `undefined` (export removed), per the spec's test rules.
- `oldPathStepHint(sr-engineer:In_Progress, qa-engineer:FAIL)` is pinned to equal the QA_JUDGE hint exactly (previously only `endsWith(MIGRATION)`).
- e462: the frozen `MIGRATION_HINT` line pin is removed (the line is deleted by ruling R16); the visual-cap and mapping-comment pins stay. This test is green before and after.
- e453: no hint check exists; file left unchanged.

## Red Reasons

29 red tests against the unchanged implementation (8 files: qa-flow 10, e431 8, e435 8, e32-e33 1, e151 1, e432 1; e462 and e453 0). PM's trial counted 28; the difference: +2 new e435 assertions/tests (AC1 no-pointer check, the dedicated E537 S1 test), −1 e462 (pin removed rather than rewritten, so it is not red).

- Every hint/message test: `tools/transitions.ts` still appends `MIGRATION_HINT` (`:169`, `:349`, `:370-374`), so the text ends with the migration sentence and names `docs/migration-v5.md` / `pre-v5 chain`.
- e435 AC3 (schema 16): additionally `T.MIGRATION_HINT` is still exported.
- e435 AC8 and the E537 S1 test: `docs/migration-v5.md` still exists.

Trial (scratch, reverted): with `dist/tools/transitions.js` patched so `MIGRATION_HINT` is `""` and not exported, and `docs/migration-v5.md` moved away, the eight files ran 298/298 green. `dist/` and the guide were restored byte-for-byte afterwards.

## Regression

Full suite `node --test test/*.test.mjs` on the lane with only the test edits: 5235 tests, 5203 pass, 29 fail, 3 skipped. The 29 failures are exactly the 29 manifest entries; none outside the eight files.

Ticket `Verification:` line for S1 left as `automated test`: the dispatch brief forbids edits outside the eight test files and qa_reports/.

CI runnability: headless, no human interaction.
