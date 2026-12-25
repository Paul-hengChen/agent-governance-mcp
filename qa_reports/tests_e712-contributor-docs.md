# Tests — e712-contributor-docs

Placement: the brief's line. Two existing test files and five existing fixtures; no new test file.

The tests patch of the ticket is applied whole, and no word of it is changed.

## Scenario → Test Map

| scenario | test | before the build |
|---|---|---|
| S1 to S10 | none: commands, code-reviewer runs them | each command exits 1 |
| S11 | `test/release-staging.test.mjs` — E71(a): STAGE_PATHS holds exactly 33 paths (18 directories + 15 metadata), set-equal to FEATURE_DIRS/METADATA_PATHS/E65_METADATA_PATHS/E94_METADATA_PATHS/E198B_METADATA_PATHS (AC-S6) | red |
| S12 | `test/release-staging.test.mjs` — Partition (E66, T-E66-02): every top-level repo directory is classified in exactly one of FEATURE_DIRS / NON_SOURCE_DIRS | red |

The `Verification:` lines of S11 and S12 in the ticket name these tests now.

## Tests that moved with S11

| file | test | change |
|---|---|---|
| `test/release-staging.test.mjs` | AC1: the staging list lives in … | reads the list of folders, which no longer holds `multi-agent-scripts/` |
| `test/e394-release-script.test.mjs` | L:E64 L:E71 L:E71a staging plan: … | 34 becomes 33; `research/` replaces `multi-agent-scripts/` as the example of a changed folder that is missing |

Three messages in `test/release-staging.test.mjs` change too: two named a deleted file as the place of the list, and one counted 29 missing paths instead of 28. The tests they belong to check the same as before.

## Copies of the skill texts

Before the patch, the five fixtures were byte-equal to the five skill texts. With the patch they are ahead of them until sr-engineer changes the skills. No test compares a copy with its skill, so none turned red; the commands of S7, S8 and S10 compare them.

## Open Interface Details

None. The ticket gives the counts, the titles and the lists.

## Red Reasons

- S11: the release script still lists `multi-agent-scripts/`: 19 folders, not 18.
- S12: `multi-agent-scripts/` is still tracked, and neither list of the test holds it. The test reads `git ls-files`, so it turns green only when the deletion is staged.
- AC1: the script's list of folders has one entry more than the list of the test file.
- The staging plan test: the script's lists hold 34 paths, not 33.

## Runs

- The 139 test files that name a changed file, a fixture or a project skill: 1559 tests, 1555 passed, 4 failed. The four are the entries of the expected-red list.
- Full suite at commit 90943533, `node scripts/test-lock.mjs -- npm test`: 5357 tests, 5353 passed, 4 failed, 0 skipped, exit code 1. The four are the entries of the expected-red list, and no other test is red.
- The build, `check:agent-map`, `check:no-comments`, `check:md-tables` and `check:tickets` exit 0. `npm audit --audit-level=high` reports no high or critical finding (1 low, 7 moderate).
