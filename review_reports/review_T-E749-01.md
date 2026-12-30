# Review — T-E749-01

covers: T-E749-01, T-E749-02, T-E749-03, T-E749-04, T-E749-05, T-E749-06

## Summary
The argument of a prompt is the workspace path only when it names a directory, or names nothing and is written from the root or the home directory; with it go the two texts of the old rule, the size cap, four citations of the architecture map and the bridge contract's words on the kind of a `list` line. Judged: the whole lane diff from `88637f96`, 18 files, 0 out of bounds.

## AC Completeness
S1 — implemented — index.ts:47-54, test/e749-prompt-argument.test.mjs:135
S2 — implemented — index.ts:47-54, test/e749-prompt-argument.test.mjs:150
S3 — implemented — index.ts:64-75, test/e749-prompt-argument.test.mjs:168
S4 — implemented — index.ts:50, test/e749-prompt-argument.test.mjs:174
S5 — implemented — index.ts:38-45, test/e749-prompt-argument.test.mjs:192
S6 — implemented — docs/install.md:478
S7 — implemented — content/skill-spec-workshop.md:50-64, test/e749-prompt-argument.test.mjs:204
S8 — implemented — test/context-budget.test.mjs:314-322
S9 — implemented — docs/agent-map.md:156, docs/agent-map.md:193, docs/agent-map.md:221
S10 — implemented — docs/bridge-contract.md:366
S11 — implemented — docs/bridge-contract.md:392-395
S12 (added during the build) — implemented — index.ts:51-53, test/e749-prompt-argument.test.mjs:216

## Correctness
ok

## Quality
optional — index.ts:38 — `startsAtRootOrHome` repeats which forms of `~` mean the home directory from `normalizeWorkspacePath` (`prompts/build.ts:165-175`), so a new form would have to be added in both; that file is outside the ticket's allowed paths, and the two agree today.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario is met, each of the 14 faults put into the built code or the SOP in a scratch copy turned the test of its scenario red, and the two citations that S9 leaves to a person point at the whole section *Start of the run*, which ends at line 64 now.
