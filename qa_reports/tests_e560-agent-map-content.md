# Tests — e560-agent-map-content (T-E560-01)

Ticket: `docs/tickets/E560.md` (S1–S7). Spec: `specs/e560-agent-map-content.md`. Lane base `883227a2`.

## Test-file placement (decision disclosed)

No new test file, and no existing test file edited. Branch acted on: the dispatch brief's `Test-file placement`
line ("no new test file"), which matches the cut (T-E560-01, spec Dependencies "Test placement"):

- the lane's allowed paths are `docs/agent-map.md` and `CLAUDE.md`; `test/**` is forbidden;
- tests may not read repository documents (`docs/ticket-format.md:125-132`, `test/e538-no-doc-reads.test.mjs`, R4),
  so no test can assert the content of `docs/agent-map.md` or `CLAUDE.md`;
- the automatable part of the contract (S4) is already the existing checker `scripts/check-agent-map.mjs`, run by
  `pretest`; it is run verbatim as a command scenario;
- S1–S3, S5–S7 are `device-or-person` in the ticket and get no test (SOP step 4b).

The red-test manifest `qa_reports/expected-red_e560-agent-map-content.txt` therefore has zero entries and a `#`
reason; the judge's Expected-Red Diff counts `manifest_entries: 0`.

## Scenario → Test Map

| scenario | kind | proof |
|---|---|---|
| S1 | device-or-person | reader checklist S1 below |
| S2 | device-or-person | reader checklist S2 below |
| S3 | device-or-person | reader checklist S3 below |
| S4 | command | `npm run build && npm run check:agent-map`, run verbatim; pass = exit 0 |
| S5 | device-or-person | reader checklist S5 below |
| S6 | device-or-person (human only) | reader checklist S6 below |
| S7 | device-or-person | reader checklist S7 below (includes the S4 command) |

### S4 — command

Run from the repository root: `npm run build && npm run check:agent-map`. Pass = exit 0. The checker covers:
citations outside generated blocks resolve (file exists, line range exists), every non-empty line under
`## Rulings index` ends `— docs/discussions/<file>.md <id>` with an id present in that record's rulings table,
the file is at most 40,960 bytes, and the generated blocks equal what `npm run agent-map` would write. It proves a
cited line exists, not that it says what the map claims (S1–S3 checklists cover that by spot-check).

Also run for the tracked docs (lane hygiene, spec Dependencies): `npm run check:md-tables` exit 0.

### Reader checklists (code-reviewer, then the human)

S1 — Artifact genealogy (`## Artifact genealogy`):

- [ ] One row for each R7 artifact: discussion record; ticket file; wave table and fan-out manifest; feature spec;
      architecture spec; `tasks.md`; `handoff.md` main fields; `qa_reports/*`; `review_reports/*`;
      `design/<feature>.md`; `.current/<lane>/*.jsonl` sidecars; `exemptions.json`; `.config.json`.
- [ ] Each row names all six facts: writer; sections; reader per section, each with a source; gate or script that
      reads it; when it is deleted; an instance.
- [ ] Each instance opens: a tracked path exists (`git ls-files <path>`); a `<sha>:<path>` opens with
      `git show <sha>:<path>`; or the named writing code exists (e.g. `tools/evidence-file.ts`, `tools/exemptions.ts`).
- [ ] Untracked artifacts (`qa_reports/*`, `review_reports/*`, `design/*`, `exemptions.json`) use a history instance
      or writing code, not a tracked path.
- [ ] A mode column or note (file / SQLite) where the artifact differs by mode.
- [ ] Spot-check at least three cited line ranges: the line says what the row claims.

S2 — Role responsibilities (`## Role responsibilities`):

- [ ] One row for each prompt id of the generated `prompts` block: sr-engineer, researcher, pm, qa-engineer,
      teamwork, teamwork-lite, architect, design-auditor, code-reviewer, doc-writer, release-engineer, integrator,
      spec-workshop, conductor, ticket-reviewer (15).
- [ ] Each row names all six facts: entry; reads; produces; handoff fields written; gates that check it; SOP path.
- [ ] The two differing role maps are noted (`PROMPT_REGISTRY` vs `tw_switch_role`'s map: integrator,
      spec-workshop, conductor and teamwork-lite are prompt-only; ticket-reviewer is a `tw_switch_role` role).
- [ ] Rows hold indexes and pointers, not copied SOP text.

S3 — Processes and invariants (`## Rule enforcement`, `## Process state machines and invariants`):

- [ ] The chain routing is present, with its rejection paths and caps.
- [ ] The spec-workshop → ticket-reviewer → approval → fan-out flow is present.
- [ ] The lane lifecycle is present: start → build → merge and finish; stop; waiting; resume.
- [ ] Every invariant is one line and cites a source.
- [ ] The invariant "a lane never depends on a lane of its own wave" is present, citing
      `tools/fanout-manifest.ts:943-945` and/or `tools/lane-launch.ts:81`.
- [ ] The invariant "two dependent tickets may share one lane, run in ticket order, and the lane takes the later
      wave" is present, citing `tools/fanout-waves.ts:248-266` and/or `content/skill-integrator.md:91`.
- [ ] Rule enforcement: per listed constitution rule, server-enforced (gate and error code) or prompt-only, and in
      which modes (lite / chain, design-armed, file / SQLite).

S5 — `CLAUDE.md`:

- [ ] A line telling spec-workshop, ticket-reviewer and pm to read `docs/agent-map.md` before discussing or
      cutting a change to agc's architecture.
- [ ] A line telling spec-workshop working in this repository to add a rulings index line when a ruling changes
      the architecture, then run `npm run check:agent-map`.
- [ ] Both lines sit in this repository's own sections of `CLAUDE.md`.
- [ ] `grep -rn agent-map content/` prints nothing (exit 1); nothing under `content/` names the map.

S6 — Fresh-agent acceptance (the human only):

- [ ] A fresh session or subagent that has not seen the discussion gets the paste-in prompt from the ticket's
      Context verbatim.
- [ ] Answer 1 matches: the spec is not only a pointer; it names the Spec Schema sections
      (`content/skill-pm.md:16-35`), says only Acceptance Criteria is reduced to ticket pointer plus scenario ids,
      mentions pm's own sections (PM probe, sometimes Mechanism), and gives a sourced reader per section.
- [ ] Answer 2 matches: C is never dispatched; its later-wave lane is never launched; the integrator marks C
      `stopped — waiting on B` on the integration branch. No answer in which C runs alongside B.
- [ ] Answer 3 matches: no; the SessionStart hook is opt-in and not registered by default; context loads when an
      agc prompt is invoked (`teamwork`, `teamwork-lite`, or a role prompt).
- [ ] Each answer cites the source it used. A wrong answer: the map gains what was missing and the check reruns.

S7 — Rulings index (`## Rulings index`):

- [ ] It is the last section; every non-empty line under it is an index line (no intro prose, no list header).
- [ ] A line for each acceptance topic: what a feature spec holds and the paused plan to stop producing it; wave and
      lane dependencies; how governance context loads.
- [ ] Each line ends `— docs/discussions/<file>.md <id>`, and the id is in that record's rulings table.
- [ ] `npm run check:agent-map` exits 0 (the S4 command).

## Open Interface Details

None. The map headings, the rulings-line format and the checker are fixed by E558 and the spec's Copy / Strings;
the `CLAUDE.md` wording is authored by sr-engineer and no scenario pins its text.

## Red Reasons

None: no new or updated test. S4 is already green at base `883227a2` (`npm run build && npm run check:agent-map`
exit 0 with the five hand-written headings empty, map 8,883 bytes), so S4 is a must-stay-green check after the
build, not a red-to-green proof; the content scenarios are proven by the reader checklists above.

## CI Runnability

`npm test` runs headlessly; its `pretest` runs `npm run build && npm run check:agent-map`, so S4 is also exercised
by every full suite run. S1–S3, S5–S7 are not CI-runnable by design (device-or-person).
