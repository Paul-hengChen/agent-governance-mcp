# Review — T-E728-01

covers: T-E728-01, T-E728-02, T-E728-03, T-E728-04, T-E728-05, T-E728-06, T-E728-07, T-E728-08, T-E728-09, T-E728-10

## Summary
The lane launcher and the conductor choose iTerm2 or tmux for a clone's windows by the machine or by `agc.windowDriver`, with new refusals, Linux's managed settings path and the documents (S1 to S19); the code of the iTerm2 driver and `tools/window-tmux.ts` are unchanged.

## AC Completeness
S1 — implemented — tools/lane-launch.ts:1594
S2 — implemented — tools/lane-launch.ts:1594
S3 — implemented — tools/lane-launch.ts:1594
S4 — implemented — tools/lane-launch.ts:1594
S5 — implemented — tools/lane-launch.ts:1663
S6 — implemented — tools/lane-launch.ts:1606
S7 — implemented — tools/lane-launch.ts:1672, tools/lane-launch.ts:1391, tools/conductor.ts:1484
S8 — implemented — tools/conductor.ts:64, tools/conductor.ts:311
S9 — implemented — tools/lane-launch.ts:1743
S10 — implemented — content/server-introduction.md:12
S11 — implemented — docs/tickets/E714.md:200
S12 — implemented — both drivers reject an id of the other form; test/e728-window-drivers.test.mjs
S13 — implemented — README.md:180, README.md:213, README.md:265
S14 — implemented — docs/config.md:638, docs/config.md:647
S15 — implemented — docs/bridge-contract.md:110, docs/bridge-contract.md:120
S16 — implemented — the code it needs is that of S1 to S9; the run itself is the human's own check after the merge (ruling Q8) and was not made here
S17 — implemented — docs/agent-map.md; each moved citation of the two source files points at the same text as before the change
S18 — implemented — tools/lane-launch.ts:1663
S19 — implemented — tools/lane-launch.ts:1663

## Correctness
optional — tools/lane-launch.ts:1600 — a switch value that holds a line break or a control character is printed as it is, so the refusal then takes more than one line; only the person's own git config can hold such a value, and nothing but the message uses it.

## Quality
optional — tools/lane-launch.ts:1658 — nothing passes the `home` parameter of `itermInstalled` any more; the default is always used.
optional — tools/conductor.ts:1484 — the driver looks up the primary checkout before it reads the switch; no test goes red when it reads the switch in the current directory instead, because every worktree of a clone reads the same git config. The lookup matters only with git's per-worktree config, and it agrees there with what `precheck` reads.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario that a test or a command verifies passes, 37 of 38 separate edits of the built code or the introduction turned a test red in a scratch copy (the other is the edit under Quality that changes no behaviour of an ordinary clone), and no finding blocks.
