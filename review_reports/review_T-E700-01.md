# Review — T-E700-01 to T-E700-13 (e700-unattended-mode-rules)

covers: T-E700-01, T-E700-02, T-E700-03, T-E700-04, T-E700-05, T-E700-06, T-E700-07, T-E700-08, T-E700-09, T-E700-10, T-E700-11, T-E700-12, T-E700-13

## Summary
Writes the rules of unattended mode into `docs/unattended-mode.md`, points the integrator and conductor SOPs at it, and changes the constitution, lane protocol, config document, agent map, tests and goldens that would contradict it. No script or `tools/*.ts` changes.

## AC Completeness
S1 — implemented — `content/skill-integrator.md`, *Output*; test S1
S2 — implemented — `docs/unattended-mode.md:8-21`
S3 — implemented — `docs/unattended-mode.md:196-257`
S4 — implemented — `docs/unattended-mode.md:259-276`
S5 — implemented — `docs/unattended-mode.md:278-294`
S6 — implemented — `docs/unattended-mode.md:409-424`
S7 — implemented — `docs/unattended-mode.md:426-443`
S8 — implemented — `docs/unattended-mode.md:445-453`
S9 — implemented — `docs/unattended-mode.md:455-509`
S10 — implemented — `content/skill-integrator.md:176`; test S10
S11 — implemented — `docs/unattended-mode.md:511-530`
S12 — implemented — `docs/lane-protocol.md:68-70,157,160,177`, `docs/lane-protocol-addendum.md:40`
S13 — implemented — `content/const-08-chain-31-mid.md:3,5`; test S13
S14 — implemented — `docs/config.md:60,411`, section `unattendedAfterMinutes`
S15 — implemented — `docs/agent-map.md`, `CLAUDE.md:98-99`
S16 — implemented — `docs/unattended-mode.md:561-636`
S17 — manual — not run; a person runs it in a throwaway repository
S18 — implemented — `content/skill-integrator.md:153`; test S18
S19 — implemented — `docs/unattended-mode.md:296-351,402-407`
S20 — implemented — `docs/unattended-mode.md:353-400`
S21 — implemented — `docs/unattended-mode.md:501-505`
S22 — implemented — `docs/unattended-mode.md:532-559`
S23 — implemented — `content/skill-integrator.md:243-245`; test S23
S24 — implemented — `content/skill-integrator.md`, *Decision rights*; test S24
S25 — implemented — `content/skill-integrator.md:176`; test S25
S26 — implemented — `content/skill-integrator.md`, *Close the manifest*; test S26
S27 — implemented — `content/skill-conductor.md:10,41-43`; test S27
S28 — implemented — `docs/unattended-mode.md:76,112-116,127-128`
S29 — implemented — `docs/unattended-mode.md:488-491,616-620`
S30 — implemented — `content/skill-integrator.md:106`, `content/skill-conductor.md:49`; test S30
S31 — implemented — every moved citation of `docs/agent-map.md` read against its line; the unmoved ones compared with the base
S32 — implemented — `docs/unattended-mode.md:638-648`

## Correctness
recommended — docs/unattended-mode.md:344-345 — "the manifest tier approves the new cut …, and only then does the ticket resume" is what S19 asks, but the tier is applied by the pm of the resumed session, so no one can approve before the resume. What the integrator can do before it is to make the tier's conditions hold (changed ticket and row in the lane, pre-review closed). A later wording could say that.
recommended — content/coord-03-core-fallback.md — its manifest-tier writer action takes the date of the approval note from `fanout.mjs check --cut`, which names the latest `人類` row only, while the constitution now takes the date of a fresh `代理` row in unattended mode. No gate reads the date. The file and the script are outside the allowed paths, and the spec lists this under *Out of Scope*.

Read sentence by sentence against rules 2-8 and 10-12 and the paragraph on what the human is told: each rule is present, in the section its reader opens, and none is reversed or weakened; *An agent ruling* agrees with the parts after it. The commands, flags, exit codes and stored texts agree with `tools/unattended.ts`, `tools/conductor.ts`, `tools/lane-launch.ts` and `scripts/fanout.mjs`. sr-engineer's own wordings agree with the ticket and the code:
- exit 2 of `cap`: the script returns 2 for every case it cannot count, and the ticket lets only exit 0 go on.
- a question about a simulation: rule 6 drops only the timer.
- a pull request's answer by `--ticket`: an overturn would take the ruling off the list, which rule 2 forbids.
- a held lane's cut by `--topic`: rule 8 names that reply under `裁決 <topic>`.
- `reply #<number>` in front of a second reply: the list drops the question only on that text.
- a lane merged early is not reopened: rule 7 has the integrator set `done`.

Negative control in a copy outside the worktree: each of the 15 fixed texts, put back to its old wording alone, turns the test of its scenario red.

## Quality
optional — docs/unattended-mode.md:191-193 — three blank lines before `## The integrator` where one is enough.
No comment was added to a source file or a test.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario but the person's S17 is met, the suite and the scenario check are clean, and no finding blocks.
