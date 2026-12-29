# Review — E737, a stored reply after the last wave tells the run's conductor

covers: T-E737-01, T-E737-02, T-E737-03, T-E737-04, T-E737-05, T-E737-06, T-E737-07

## Summary
After the last wave `conductor.mjs reply` types one fixed line into the run's conductor window or starts one fresh conductor, under a note that keeps two replies from both opening one; scope is the conductor's script, one event type, four documents and one new test file.

## AC Completeness
S1 — implemented — tools/conductor.ts:1420 (`tellWindow`), tools/conductor.ts:1527
S2 — implemented — tools/conductor.ts:1434 (`openForReplies`), tools/conductor.ts:1392 (`recordRepliesConductor`)
S3 — implemented — tools/conductor.ts:1365 (`doneRun`); `answer` does not call `tellConductor`
S4 — implemented — tools/conductor.ts:1413 (`repliesConductorFailed`), tools/conductor.ts:1441-1445
S5 — implemented — tools/conductor.ts:1377 (`claimOpen`), tools/conductor.ts:1371 (`openUnderWay`)
S6 — implemented — docs/unattended-mode.md:656
S7 — implemented — docs/bridge-contract.md:216, docs/bridge-contract.md:363
S8 — implemented — docs/config.md:398, docs/config.md:441, docs/agent-map.md:157, docs/agent-map.md:178; the citation `docs/unattended-mode.md:203-205`, which the checker leaves to a person, still holds the ways in which an answer comes
S9 — implemented — tools/conductor.ts:1399 (`endOpen`), tools/conductor.ts:1472-1475
S10 — implemented — tools/conductor.ts:1405

## Correctness
optional — tools/conductor.ts:1442 — when the window of a failed start does not close, `closeWindow` says so and nobody is told; the hand-over (tools/conductor.ts:1202) does the same, and the printed line names the window.

Tests: each of S1 to S5, S9 and S10 has one test on `runConductorCli` with the title that its verification line names. 34 single changes to the built `conductor.js`, each in a copy outside the worktree, turned at least one of them red: every condition of `doneRun`, both looks at the note, the comparison of the window under the lock, the record and the target of "the same run", the removal of only its own note, the closing of a failed window, each event line, each caught error, the path marks and the exit code.

## Quality
recommended — docs/config.md:422 — the row `conductor` of the table of kinds under `launchOptions` lists the windows that the kind covers and leaves out the conductor that `reply` opens after the last wave. What the row says stays true and docs/config.md:441 in the same section names that conductor; the ticket asks for two other sentences only, so this blocks nothing.
optional — docs/bridge-contract.md:443 — the note on `run-ended` names only a run that ended with `no wave can open`; a run that ended with `all waves done` can also go on in the same file when a reply after it opens an integrator.

## Architecture
ok

`endOpen` takes the claim and an optional window in place of the note and the record of the blueprint's signature; the order of the steps and what is held under the lock are those of the blueprint. The two document sentences beyond the blueprint (the last paragraph of docs/unattended-mode.md, the contract's line on the last conductor's window) are true of the code and follow from the ticket.

## Security
ok

## Performance
ok

## Verdict
APPROVED — all ten scenarios hold, every test can fail, and no finding blocks the change.
