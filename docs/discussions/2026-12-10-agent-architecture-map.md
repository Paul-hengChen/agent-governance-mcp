# An architecture map for agents that discuss agc changes

Goal: an agent that discusses a change to agc's architecture with the human (spec-workshop, ticket-reviewer) first reads one map of how agc fits together, so its questions and tickets stop resting on wrong premises. Only for this repository, pointed to from `CLAUDE.md`; nothing in `content/**` names it.

## Background

Three cases where an agent got agc wrong, found in this repository's session transcripts (they are the map's acceptance cases):

1. 2026-12-09/10, E553: the ticket said a pm feature spec is "only a pointer plus scenario numbers", reading one SOP line (`content/skill-pm.md:20`, the Acceptance Criteria rule). The Spec Schema requires about ten H2 sections (`content/skill-pm.md:16-35`), and actual specs add pm's own sections (E552's spec, 25.7 KB, carries a PM probe and a Mechanism section, `specs/e552-resume-ruled-ticket.md:26`). The ticket passed ticket-review: every cited line matched; the premise was never checked. Type: what an artifact contains and who reads it.
2. 2026-12-10: a question's example had lane C depend on lane B with both fanned out together. A lane never depends on a lane of its own wave (`tools/fanout-manifest.ts:943-945`, `tools/lane-launch.ts:81`); dependent tickets in one lane run in order and the lane takes the later wave (`tools/fanout-waves.ts:248-266`, `content/skill-integrator.md:91`); a stopped dependency leaves its dependent undispatched and marked waiting (`docs/lane-protocol.md:67`, `:70`). `docs/lane-protocol.md` does not state the first rule. Type: process invariants.
3. 2026-11-30: a question treated the SessionStart hook as loaded by default; it was already ruled opt-in, loaded by invoking `/teamwork`. Type: earlier rulings.

Round 1 of the ticket review (2026-12-10) found the same kind of error in this record's own first draft: case 1 said sr-engineer builds from a spec's Mechanism section, and case 2 cited the wrong source for the wave rule, both carried over without opening an instance. Both are corrected above.

Agreed in discussion before the rulings (2026-12-10): the map holds indexes and relations, never copies of SOP or constitution text: a generated skeleton (tools, prompts, gates, pipeline, which fragments each mode composes, server-enforced rules), an artifact genealogy with a role responsibility table, process state machines with invariants, and a rulings index. codegraph is not adopted: it indexes code call edges, and agc's architecture is mostly rules in markdown.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-10 | Q1 — acceptance by a fresh agent | Yes. For each acceptance case a subagent that has not seen the discussion reads only the map and the code and answers a fixed question; the human judges the answer. These scenarios are `device-or-person`. | — |
| R2 | 2026-12-10 | Q2 — where the record and tickets are drafted | Drafted in the session scratchpad; moved into the primary checkout and committed once it is back on an up-to-date `main` (on the integration branch of the E556/E557 run when ruled, `git worktree list`; back on `main` at `fe997bce` by the end of the run). | — |
| R3 | 2026-12-10 | Q3 — the ticket-reviewer's premise check | A new duty in `content/skill-ticket-reviewer.md`, worded generically for every project: challenge a ticket's premise about what an artifact contains or what a process can do, by opening a real instance. Reading the map is stated only in this repository's `CLAUDE.md`. Re-pins `test/e481-ticket-reviewer.test.mjs:74,418`. (Correction, ticket review round 1: `test/e497-raw-text-tests.test.mjs` does not move; check 3 is unchanged.) | — |
| R4 | 2026-12-10 | Q4 — how staleness is checked | A `postbuild` checker script, like `scripts/check-transitions-sync.mjs`, not a `node --test` test (tests may not read repository documents: `docs/ticket-format.md:125-132`, `test/e538-no-doc-reads.test.mjs:29-32`). It fails the build when a generated block differs from the generator's output or a hand-written `file:line` names a missing file or a line past its end. | — |
| R5 | 2026-12-10 | Q5 — where the map lives | A new `docs/agent-map.md`; `docs/architecture.md` (user-facing, 23,225 bytes at `8dcd613b`, 23,657 at `fe997bce`; none of the map's tables) stays as it is. | — |
| R6 | 2026-12-10 | Q6 — the rulings index | Hand-curated by topic, one line each: conclusion, record path, ruling id; not a dump of all 29 records' Rulings tables. spec-workshop working in this repository adds a line when a ruling changes the architecture; that rule lives in `CLAUDE.md`, not `content/**`. The checker confirms the record exists and the id appears in its `## Rulings` table. | — |
| R7 | 2026-12-10 | Q7 — first version's scope | Artifacts: discussion record, ticket file, wave table and fan-out manifest, feature spec, architecture spec, `tasks.md`, `handoff.md` (main fields), `qa_reports/*`, `review_reports/*`, `design/<feature>.md`, `.current/<lane>/*.jsonl` sidecars, `exemptions.json`, `.config.json`. Processes: chain routing with rejection paths and caps; spec-workshop → ticket-reviewer → approval → fan-out; lane lifecycle (start → build → merge/finish, stop, waiting, resume). The map describes `main` as it is when the ticket is cut. | — |
| R8 | 2026-12-10 | Q8 — size cap | The checker fails the build when `docs/agent-map.md` exceeds 40 KB. The figure is an unmeasured estimate (generated skeleton about 10 KB, hand-written about 20 KB); if the first version does not fit, the question is reopened, content is not cut silently. | — |
| R9 | 2026-12-10 | Q9 — ticket split | Three tickets, two waves. Wave 1: E558 (generator, checker, `postbuild` wiring, the map's generated skeleton) and E559 (ticket-reviewer premise duty, R3), in parallel: only E559 changes `content/**` (`docs/lane-protocol.md:36`). Wave 2: E560 (hand-written sections and the `CLAUDE.md` pointer), after E558 and after E557 is merged into `main` (R7). | — |
| R10 | 2026-12-10 | Q10 — how acceptance runs | E560's ticket carries the three fixed questions, their expected answers and a ready-to-paste prompt ("read only `docs/agent-map.md` and the code"). The lane stops at awaiting manual verification; the human runs it in a fresh session or subagent and judges. A wrong answer means the map gains what was missing. | — |
| R11 | 2026-12-10 | Q11 — marking generated blocks | Each generated block sits between `<!-- agent-map:generated:<name> -->` and `<!-- /agent-map:generated -->`. `npm run agent-map` rewrites only what is between the markers; the checker compares it with the generator's output. | — |
| R12 | 2026-12-10 | Q12 — where the checker runs (R4 reopened by spec-workshop) | In `pretest` (`npm run build && npm run check:agent-map`) and as a CI step after the build (`.github/workflows/ci.yml:31-34` calls `node --test` directly). Not in `postbuild`: the image build runs `postbuild` with only sources copied (`Dockerfile:4-17`), and `test/e539-dockerfile-sources.test.mjs:19-21` requires every file `postbuild` reads to be copied. `npm run build` alone no longer checks the map. | R4 (where it runs) |
| R13 | 2026-12-10 | Q13 — the map as a shared generated file | `docs/agent-map.md` joins the shared generated files (`docs/lane-protocol-addendum.md:14`; one lane at a time, `docs/lane-protocol.md:36`). Generated blocks hold names and order, never line numbers. A lane that turns the check red stops and reports; the integrator reruns `npm run agent-map` after the merge and commits it on the integration branch. | — |
| R14 | 2026-12-10 | Q14 — who regenerates a stale map (R13 reopened by ticket review round 1, B3) | At fan-out, `docs/agent-map.md` goes to the lane of the wave that owns a generator source (`tools/registry.ts`, `gates/registry.ts`, `tools/handoff-orchestrator.ts`, the two prompt manifests, `tools/role.ts`); that lane runs `npm run agent-map` and commits it. Two lanes that both need it go to different waves or into one lane. The integrator does not regenerate after a merge: a red lane CI is sent back, not merged (`content/skill-integrator.md:159`). A lane whose edit pushes a cited line past a file's end stops; the next ticket that owns the map fixes it. | R13 (who regenerates) |

## Ticket review

2026-12-10, ticket-reviewer subagent, two rounds plus one confirmation: 7 blocking challenges (B1 overlapping `test/**` in wave 1, B2 CI-wiring pin, B3 R13 unworkable, B4 addendum unverified, B5 no tracked instance for some artifacts, B6 wrong premise about spec sections, B7 wrong source for the wave invariant) and 10 advice items. B3 ruled by the human (R14); B1, B2, B4–B7 fixed; advice A2–A10 handled, A1 (trial manifest base) left for the real manifest at fan-out. Closed with `close`.

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E558 | — |
| 1 | E559 | — |
| 2 | E560 | E558 |

E560 also waits for E557, which belongs to `docs/discussions/2026-12-09-stop-producing-artifacts.md`'s wave table: its ticket's `depends on` names E557, and the batch is not fanned out until E557 is merged into `main` (R7, R9). The wave-table checker accepts only tickets of this table in `depends on` (`WAVE_TABLE_ROW_MALFORMED`, trial run 2026-12-10).

## Tickets

- `docs/tickets/E558.md` — generator, checker, where it runs, the generated skeleton, the shared-file rule.
- `docs/tickets/E559.md` — the ticket reviewer's premise check.
- `docs/tickets/E560.md` — the hand-written sections, `CLAUDE.md` pointers, acceptance by a fresh agent.

## Open questions

None.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-10 | human | Rulings R1–R14 (confirmed as the human's own after accepting every recommendation unchanged), tickets E558, E559, E560, and the wave table (wave 1: E558, E559; wave 2: E560 after E558, fanned out only after E557 is on `main`) | this spec-workshop session, reply "approve" |
