# Agent map: the release process, a larger cap, and a map an agent cannot skip

Goal: fix what the agent map gets wrong about how a release runs, raise its size cap, and make the agents
that must read the map actually read it before they answer.

## Background

On 2026-12-11 spec-workshop, asked whether the next release is v5.2.0, said release-engineer would decide the
version. The primary release path is the GitHub Actions `Release` workflow (`docs/release-cd.md:3`); the human
picks the bump kind when dispatching it (`docs/release-cd.md:20,34`); release-engineer is the manual fallback
(`docs/release-cd.md:109-115`, `content/skill-release-engineer.md:34`).

Two causes:

1. The agent did not read the map, although `CLAUDE.md:241` tells spec-workshop to read it before discussing an
   architecture change; a memory note and Constitution §7 (verify before asserting) also applied and were not used.
2. The map would have given the same wrong answer: it lists release-engineer as the post-PASS release step
   (`docs/agent-map.md:167`, `:198`) and names neither `release.yml` nor `docs/release-cd.md`. The release process
   was outside the first version's scope (`docs/discussions/2026-12-10-agent-architecture-map.md` R7).

The map is 38,055 bytes (`wc -c docs/agent-map.md` at `ddbb28b5`); the cap is 40,960 bytes
(`scripts/check-agent-map.mjs:20`, `test/e558-check-agent-map.test.mjs:23`).

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-11 | the map's size cap | The cap is raised to 100 KB: the checker fails when `docs/agent-map.md` exceeds 100 KB. 100 KB is a ceiling, not a target size; the map grows only by the content the rulings below require. | `docs/discussions/2026-12-10-agent-architecture-map.md` R8 |
| R2 | 2026-12-11 | correcting the map | The map's content is corrected: the release process at least; the full list of corrections is ruled in a later question. | — |
| R3 | 2026-12-11 | Q1 — inject the map's index into prompts | Yes. A `.current/.config.json` key (e.g. `architectureMap`, a workspace-relative path); when set, the spec-workshop, ticket-reviewer and pm prompts carry the map's section index (heading and line range) as a data block, like the Spec Context block (`prompts/build.ts:400`). The instruction to read the matching section before answering how the project works lives in those SOPs, worded for every project; with the key absent no index block is added. Not the whole map. (Correction, ticket review round 1: the new SOP sentences are served whether or not the key is set, so "with the key absent nothing changes" was wrong; only the index block is conditional.) | — |
| R4 | 2026-12-11 | Q2 — every reply cites its source | Yes. In every spec-workshop reply, not only question batches, each statement of how the project currently works carries a `file:line` or a command that was run, or is labelled unverified. | — |
| R5 | 2026-12-11 | Q3 — acceptance questions | Yes. A fourth fixed acceptance question: how a release runs and who picks the version; plus one question per gap the corrections close. Same method as `docs/discussions/2026-12-10-agent-architecture-map.md` R1/R10: a fresh agent reads only the map and the code, the human judges. | — |
| R6 | 2026-12-11 | Q4 — scope of the corrections | Yes. All 14 gaps of the 2026-12-11 survey (3 wrong, 11 absent), and the map's Rule enforcement section gains a third tier: CI, npm lifecycle scripts and the release script. | — |
| R7 | 2026-12-11 | Q5 — ticket split | Yes. Two tickets in one wave, in parallel: E561 corrects the map (R2, R5, R6) and raises the cap (R1); E562 adds the `architectureMap` key, the index block and the SOP reading rule (R3) and the citation rule (R4). They share no file; the map's generated blocks read only the compiled registries (`scripts/agent-map.mjs:8,55`), which E562 does not change. | — |
| R8 | 2026-12-11 | Q6 — order of E561 and E562 | E562 runs in wave 2, after E561, and updates the map's line citations into the files it changes (39 such citations at `ddbb28b5`, corrected from 35 in ticket review round 1: two more files, `tools/role.ts` and `docs/config.md`); `docs/agent-map.md` joins E562's allowed paths. The checker fails only on a line past a file's end, so a shifted citation would pass silently. | R7 |
| R9 | 2026-12-11 | Q7 — the index on the `tw_switch_role` path | Yes. When pm or ticket-reviewer loads through `tw_switch_role` (the path their subagent templates use, `templates/claude-code-agents/pm.md:9`, `ticket-reviewer.md:9`), the result carries the same index in a new JSON field, never inside `sop` (`test/skill-manifest.test.mjs:414` compares `sop` byte for byte). Extends R3; spec-workshop has no such path. | — |

## Survey (2026-12-11)

Wrong: release path (`docs/agent-map.md:167,198` vs `docs/release-cd.md:3,109-117`); chain after PASS (`:198` vs `tools/transitions.ts:266-271`); build gate "prompt only" (`:188` vs `.github/workflows/ci.yml:3-42`). Absent: release preconditions and failure resume (`docs/release-cd.md:61-107`); CI scenario-test check (`ci.yml:36-38`); npm lifecycle checks (`package.json:20-25`); `finish --abandoned` (`bin/agc-init.mjs:1491-1523`); pre-report `agc check` (`docs/lane-protocol.md:151`); mailbox protocol (`docs/lane-protocol.md:94-131`); cut pre-review (`docs/lane-protocol.md:118-120`); mid-wave base fix (`docs/lane-protocol.md:170-177`); non-lane sessions (`docs/lane-protocol.md:133-147`); feature-close roll-up and join precondition (`content/coord-03-core-fallback.md:11`). Plus `agc trial` and the lane git guard.

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E561 | — |
| 2 | E562 | E561 |

## Ticket review

2026-12-11, mode: subagent (ticket-reviewer), two rounds. Round 1: 2 blocking challenges, both on E562 — C1, the
"no key, byte-identical" scenario could not be built because the new SOP sentences are always served (fixed: S2
reworded, R3 correction note); C2, a refused path had no defined error channel and the whole-file error would drop
every key (fixed: per-key rejection modelled on `waveDoneAt`). 7 advice items, all applied. Round 2: `close`; one
new advice item (the notices go through `renderDataBlock`), applied.

## Open questions

None.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-11 | human | Rulings R1–R9 (R8 replaces R7; R1 replaces `docs/discussions/2026-12-10-agent-architecture-map.md` R8; Q1–Q7 accepted as recommended, and the human was asked to confirm them as their own before approving), tickets E561 and E562, the wave table (wave 1: E561; wave 2: E562 after E561), and the `docs/backlog.md` rows E561 and E562 | this spec-workshop session, reply "approve" |
