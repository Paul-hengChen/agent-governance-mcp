# Test report — e633-delete-comment-tools-transitions

T-E633-01 only removes assertions. Test-file placement: the dispatch brief names the three existing files, and no new test file is needed.

## Scenario → Test Map

All six scenarios have a `command` verification, so none gets a test; code-reviewer runs the commands in `docs/tickets/E633.md`.

| scenario | test | state after T-E633-01 |
|---|---|---|
| S1 | none — command | waits for T-E633-02 |
| S2 | none — command | waits for T-E633-02 |
| S3 | none — command (it runs the three edited files) | passes, 82 of 82 tests |
| S4 | none — command | waits for T-E633-03 |
| S5 | none — command (build and full suite) | see Runs |
| S6 | none — command | waits for T-E633-02 |

## Assertions Removed

| file | removed | kept | title or comment corrected |
|---|---|---|---|
| `test/e431-test-first-server-path.test.mjs` | the `comment` slice and its four assertions | `HOP_CAP_EXPORTED` is 14; the lookup of `const HOP_CAP = 14;` | AC17 (E612) title: `; comment fixed` dropped |
| `test/e462-stale-comments-wording.test.mjs` | the `tools/transitions.ts` half of the build-entry edge test | the `tools/registry.ts` half | title names `tools/registry.ts` only |
| `test/e462-stale-comments-wording.test.mjs` | the head line, the slice and the two phrase assertions of `AC1 kept text` | the lookup of `const HOP_CAP = 14;`, the visual-cap absence check, the mapping-comment part | title and WHY comment say `HOP_CAP declaration`; the `AC1 kept text` prefix stays |
| `test/visual-gate-e2e.test.mjs` | the `v3.16.0` comment assertion and the comment line above it | the `VISUAL_BASELINES_REQUIRED` source check | none needed |

## Open Interface Details

None.

## Red Reasons

No red test. Record: `qa_reports/no-new-test_e633-delete-comment-tools-transitions.txt`.

## Runs

- S3's command in the worktree: exit 0, 82 of 82.
- Scratch copy (`agc trial`) with all 180 comments of `tools/transitions.ts` stripped and `tsc` run: the three files pass, 82 of 82.
- Full suite in scratch copies, stripped and unstripped: the same 8 tests fail in both (5135 of 5144 pass, 1 skipped), so none of them is caused by the missing comments. The copy is not a git repository. The 8 are: `AC16: the paths tracked under .claude/ …`, six tests of the document-read check, and `Partition (E66, T-E66-02) …`.
- The full suite in the worktree runs on the commit that carries this report; its result is in the hand-off note.
