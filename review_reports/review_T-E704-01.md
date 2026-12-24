# Review — E704, conductor precheck

covers: T-E704-01, T-E704-02, T-E704-03

## Summary
Adds `conductor.mjs precheck --record <record> [--target <branch>]` (one source module and its build output), eight tests, the usage line of the shared harness, one paragraph in `docs/config.md` and three re-pointed citations in `docs/agent-map.md`; scope is S1 to S9 of `docs/tickets/E704.md`.

## AC Completeness
S1 — implemented — tools/conductor.ts:554-567
S2 — implemented — tools/conductor.ts:565
S3 — implemented — tools/conductor.ts:531-538, no write call in the new functions
S4 — implemented — tools/conductor.ts:559-562, tools/conductor.ts:551
S5 — implemented — tools/conductor.ts:964, tools/conductor.ts:976
S6 — implemented — docs/config.md:559, docs/agent-map.md:118, docs/agent-map.md:156, docs/agent-map.md:213; the ticket's command exits 0 and the three citations match the code by content
S7 — implemented — tools/conductor.ts:545
S8 — implemented — tools/conductor.ts:535, tools/conductor.ts:558
S9 — partial — tools/conductor.ts:542; it holds for a worktree beside the primary checkout and fails for one below its folder

## Correctness
required — tools/conductor.ts:542 — implementation: a record in a second worktree that lies below the primary checkout's folder (for example `.claude/worktrees/<name>`) is not reported as outside the primary checkout, because the check only asks whether the path starts below that folder. Reproduced with the scenario's Given and a worktree at `.claude/worktrees/second`, the record unchanged and already on the target branch. Without `"knowledge": "local"`: `not ready — .claude/worktrees/second/docs/discussions/<record> is not on origin/main; fix: merge the record into main`, exit 1. S9 excludes that report by name, and its fix is wrong: the record is merged already. With `"knowledge": "local"`: `ready — … send .claude/worktrees/second/docs/discussions/<record> …`, exit 0, where S9 asks for `not ready` and exit 1. Expected in both: the one `recordNotInPrimary` line and exit 1. The test is which working tree holds the file, not its path prefix.
required — test/e704-conductor-precheck.test.mjs — test: the S9 test creates its second worktree only beside the primary checkout, so it passes on the wrong result above. S9 says "a second worktree of the repository" with no limit on its place; the test needs the same assertions for a worktree below the primary checkout's folder, with and without `"knowledge": "local"`. The scenario stands as written; the spec's "outside the primary checkout" is to be read as S9 means it.
optional — tools/conductor.ts:545 — the version check compares the checkout's bytes with the committed text, so a checkout that converts line endings is reported as another version. The spec asks for the comparison of the texts, no scenario is broken, and the conductor runs only with iTerm2, where such conversion is rare.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — S9 is not met for a worktree below the primary checkout's folder, and its test does not see it.
