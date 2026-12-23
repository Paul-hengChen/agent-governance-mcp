# Review — T-E695-01

covers: T-E695-01, T-E695-02, T-E695-03, T-E695-04, T-E695-05, T-E695-06

## Summary
One held-lane function used by the lane launcher's wave choice and the conductor's next wave, with the conductor SOP, the architecture map, build output and tests; scope is E695 S1–S17. The implementation is correct in every case tried; four facts the ticket's rule names have no test.

## AC Completeness
S1 — implemented — tools/lane-launch.ts:1009-1012
S2 — implemented — tools/lane-launch.ts:551, tools/lane-launch.ts:1010
S3 — implemented — tools/lane-launch.ts:78, tools/lane-launch.ts:1010-1011
S4 — implemented — tools/lane-launch.ts:1010
S5 — implemented — tools/lane-launch.ts:1012-1016
S6 — implemented — tools/conductor.ts:694-702
S7 — implemented — tools/conductor.ts:698-702
S8 — implemented — tools/conductor.ts:667, tools/conductor.ts:703-710
S9 — implemented — tools/conductor.ts:690-691, tools/conductor.ts:698-701
S10 — implemented — content/skill-conductor.md:18, content/skill-conductor.md:23, content/skill-conductor.md:31
S11 — implemented — docs/agent-map.md:211
S12 — implemented — tools/conductor.ts:690-691
S13 — implemented — tools/conductor.ts:691
S14 — implemented — tools/conductor.ts:550-555, tools/conductor.ts:592-593
S15 — implemented — tools/lane-launch.ts:550
S16 — implemented — tools/lane-launch.ts:699-707
S17 — implemented — tools/lane-launch.ts:549-564

## Correctness
required — test/e695-launcher.test.mjs, test/e695-conductor.test.mjs — test defect: "a lane in its 相依 cell is not merged and is itself stopped" is only tested for the stopped half. With `|| facts.merged(dep, lane)` removed (tools/lane-launch.ts:555) all 60 test files that use either program stay as green as the control, while the behaviour changes: with t1 merged and its ticket still at `stopped — awaiting manual verification`, the built launcher starts t3 (depends on t1), the broken one skips it and starts t5 of wave 3. The discussion record states this case (docs/discussions/2026-12-22-unattended-mode.md:19) and E698 and E700 rely on it. The conductor has the same gap: with `merged: () => false` (tools/conductor.ts:695) nothing goes red; t1 with its finish record on the target branch and its worktree ticket still stopped must let wave 2 open.
required — test/e695-conductor.test.mjs — test defect: no test has a stopped lane under `waveDoneAt` `pr-open`. With `&& worktreeGone(l)` removed (tools/conductor.ts:691) nothing goes red, while a stopped t1 whose worktree exists then counts as finished, and wave 2, whose only lane depends on it, opens instead of wave 3.
required — test/e695-launcher.test.mjs — test defect: "it has … no launch record" is not tested. With `!facts.launched(l) &&` removed (tools/lane-launch.ts:550) nothing goes red, while a launched t3 whose window is gone and whose dependency t1 is stopped and unmerged is then passed over instead of resumed, and t5 of wave 3 starts.
required — test/e695-conductor.test.mjs — test defect: "stopped (its launch record is `finished` …)" is not tested. When any launch record counts (tools/conductor.ts:692) nothing goes red, while a t1 that runs again and whose ticket still reads `stopped — …` then holds its wave-2 dependent, and wave 3 opens instead of wave 2.
recommended — tools/conductor.ts:692 — a lane opened by hand with no launch record, `approval` not `human`, that stopped is stopped for the launcher (S16) but not for the conductor, so wave-done opens the wave of its held dependents. This follows the ticket and the spec's fact table to the letter; no change asked.
optional — tools/lane-launch.ts:1010 — when an earlier lane is released while a lane of a later wave is paused, the run takes the earlier wave and leaves the paused lane to the next run. This is the ticket's "lowest wave" rule with the existing polling per wave.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — the implementation holds in every case tried, but four facts the ticket's rule names can be removed without a test going red; qa-engineer appends them under `## Added during build` and tests them.

## Round 2 — APPROVED — by code-reviewer

covers: T-E695-01, T-E695-02, T-E695-03, T-E695-04, T-E695-05, T-E695-06

### Summary
Scenarios S18–S36 with their tests and one optional parameter in a test helper; no source, build output, SOP or map line changed since round 1.

### AC Completeness
S1–S17 — implemented — as in round 1, the code is unchanged
S18 — implemented — tools/lane-launch.ts:555
S19 — implemented — tools/lane-launch.ts:550
S20 — implemented — tools/conductor.ts:690, tools/conductor.ts:695
S21 — implemented — tools/conductor.ts:691
S22 — implemented — tools/conductor.ts:692
S23 — implemented — tools/lane-launch.ts:1011-1012
S24 — implemented — tools/lane-launch.ts:703
S25 — implemented — tools/conductor.ts:691
S26 — implemented — tools/conductor.ts:691
S27 — implemented — tools/conductor.ts:691
S28 — implemented — tools/conductor.ts:680
S29 — implemented — tools/conductor.ts:681-683
S30 — implemented — tools/conductor.ts:695, tools/conductor.ts:701
S31 — implemented — tools/conductor.ts:698-701
S32 — implemented — tools/conductor.ts:677
S33 — implemented — tools/conductor.ts:703
S34 — implemented — tools/conductor.ts:701
S35 — implemented — tools/lane-launch.ts:690-697
S36 — implemented — tools/lane-launch.ts:683

### Correctness
ok — the four required findings of round 1 are closed: each of my faults, inserted again on its own, now turns a test red (merged ignored: S18, S20, S25; worktree need not be gone under pr-open: S21, S29; launch record ignored: S19, S30; any launch record can be stopped: S22).
ok — S18–S36 each follow from the ticket's Context, a recorded decision or the spec's fact table; none decides new behaviour. Their tests read printed lines, opened windows and the state file, not internals.
ok — the fault table was sampled: 18 of its faults, those above included, give the red set it states or the equivalent one for a fault placed in the shared function. The three faults it leaves to older tests are caught there. Its fault L04 is indeed not visible from outside: a lane that is not finished keeps the launcher on that lane's wave or a lower one, its dependents are all in later waves, and a held lane above the wave that runs prints nothing.

### Quality
ok — `writeWorktreeTicket` gained an optional parameter with the old value as default; only test/e695-conductor.test.mjs uses it.

### Architecture
ok

### Security
ok

### Performance
ok

### Verdict
APPROVED — every fact of the held-lane rule now has a test that fails without it, and the unchanged implementation meets S1–S36.
