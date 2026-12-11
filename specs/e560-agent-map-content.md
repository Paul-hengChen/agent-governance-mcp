# e560-agent-map-content

## Problem Statement
E558 shipped `docs/agent-map.md` with five generated blocks and five empty hand-written headings. Agents that
discuss or cut an agc architecture change still have no index of which artifact carries what, which role reads
which section, which rules the server enforces versus only states, how the chain, the spec-workshop → fan-out
flow and the lane lifecycle move, and which rulings already decided a topic — so tickets get built on wrong
premises (a feature spec "is only a pointer", "the SessionStart hook loads context by default", "a later-wave
ticket runs when its dependency stops"). E560 writes the five hand-written sections as indexes and relations,
every row pointing at its source file, no SOP or constitution text copied, and adds two lines to this repo's
`CLAUDE.md` so spec-workshop, ticket-reviewer and pm read the map first. Rulings R1, R5–R8, R10 of
`docs/discussions/2026-12-10-agent-architecture-map.md` stand.

## User Stories
- As an agent discussing an agc change, I want one map of artifacts, roles, enforcement and processes with sources,
  so that my ticket's premises match what the files and code do today.
- As a ticket-reviewer, I want the rulings index by topic, so that I can tell when a draft reopens a settled ruling.
- As a maintainer, I want `CLAUDE.md` to send architecture discussions to the map, and spec-workshop to keep the
  rulings index current, so that the map is read and does not fall behind the rulings.

## Acceptance Criteria
Ticket: docs/tickets/E560.md

Scenarios: S1, S2, S3, S4, S5, S6, S7. No `## Added during build` scenario at the cut.

S4 is a command scenario (`npm run build && npm run check:agent-map`), run verbatim by code-reviewer. S1–S3, S5–S7
are device-or-person: code-reviewer checks them against the ticket's facts list as far as a reader can (every R7
artifact row has six facts and its instance opens; every prompt id of the generated `prompts` block has a row with
six facts; three processes and sourced invariants; both `CLAUDE.md` lines and `grep -rn agent-map content/` empty;
three rulings index topic lines). S6 is the human's alone (fresh session, the ticket's paste-in prompt, three
expected answers). The ticket ends at code-reviewer PASS, then `stopped — awaiting manual verification`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| map.headings | `## Artifact genealogy`, `## Role responsibilities`, `## Rule enforcement`, `## Process state machines and invariants`, `## Rulings index` | existing headings in `docs/agent-map.md` (E558); kept verbatim, not renamed |
| rulings.line | each line ends with `— docs/discussions/<file>.md <id>` | ticket E560 Context (R6); checker `scripts/check-agent-map.mjs` |
| claude.read-map | a `CLAUDE.md` line: before discussing or cutting a change to agc's architecture (spec-workshop, ticket-reviewer, pm), read `docs/agent-map.md` | ticket E560 Context (1), S5; exact wording authored-here by sr-engineer, no scenario pins the text |
| claude.rulings-line | a `CLAUDE.md` line: spec-workshop working in this repository adds a rulings index line to `docs/agent-map.md` when a ruling changes the architecture (R6), then runs `npm run check:agent-map` | ticket E560 Context (2), S5; exact wording authored-here by sr-engineer |
| map.section-text | row and line wording of the five sections | authored-here — indexes and relations only, each row citing its source; the ticket fixes the facts, not the words |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The generated blocks of `docs/agent-map.md` (never hand-edited; `npm run agent-map` is not needed — no registry
  source changes in this lane).
- `content/**` (nothing under it names the map, S5), `docs/architecture.md` (R5), `docs/lane-protocol.md` (the
  same-wave invariant is stated in the map with its code source, not added there), `AGENTS.md`,
  `.antigravityrules`, `scripts/**`, `package.json`, `dist/**`, `test/**`.
- RAG and HTTP mode beyond the genealogy's mode column.
- Reopening any ruling of the record; cutting content to fit the cap (R8).
- Release bookkeeping (version, CHANGELOG, backlog done-mark): integrator / release-engineer, post-PASS.

## Dependencies / Prerequisites
- E558 (map skeleton, checker, `pretest` wiring) and E557 are on `main`; lane base `883227a2`.
- Rulings R1, R5–R8, R10 in `docs/discussions/2026-12-10-agent-architecture-map.md` stand; not reopened.
- Manifest `specs/fanout-agent-architecture-map.md`, lane e560, wave 2; latest `人類` Decisions row 2026-12-10.
- No `design/e560-agent-map-content.md`: mode = no-design; no Visual Structural Assertions.
- Resource Audit: the ticket greps zero external references (http, figma, URL, link, JIRA …); `external_refs` omitted.
- **Architect hop: none.** Documentation in two owned files; no module, data model or API. Route pm → qa-engineer.
- **Chain**: v5. qa-engineer writes `qa_reports/expected-red_e560-agent-map-content.txt` (no expected red; see test
  placement); sr-engineer writes the map and `CLAUDE.md`; code-reviewer judges, runs S4 verbatim, writes PASS,
  `tw_complete_task`; then the lane stops at awaiting manual verification. No `chain_path` field.
- **Test placement — no new test file.** `test/**` is in the lane's forbidden column, and tests may not read
  repository documents (`docs/ticket-format.md:125-132`, `test/e538-no-doc-reads.test.mjs:29-32`, R4). The
  automatable part of the contract is the existing checker `npm run check:agent-map` (citations, rulings index
  lines, 40,960-byte cap, generated blocks unchanged), which `pretest` runs; the rest is device-or-person. qa-engineer
  records in the manifest that no new test file is warranted and why.
- **Checker quirks (wave 1 review)**: outside generated blocks, any backticked `word:N` (regex
  `` `[A-Za-z0-9_./-]+:\d+…` ``) is read as a file citation and must resolve — put no non-path `x:N` in backticks
  (a `<sha>:<path>` instance is safe as long as the path does not start with a digit). Every non-empty line under
  `## Rulings index` must be a valid index line: no intro prose, no list header there. `## Rulings index` is the last
  section, so nothing may follow it except index lines.
- **Ticket citations verified at the cut (base `883227a2`)**: `tools/fanout-manifest.ts:943-945` (same-wave 相依
  rejection), `tools/lane-launch.ts:81` (launcher refuses a same-wave dependency), `tools/fanout-waves.ts:248-266`
  (two dependent tickets in one lane kept in ticket order), `content/skill-integrator.md:91` (hard constraints),
  `content/skill-pm.md:16-35` (Spec Schema) all hold. sr-engineer re-checks each line it cites; the checker only
  proves the line exists, not that it says the thing.
- **Rulings index candidates** (sr-engineer verifies the id against each record's `## Rulings` table; the checker
  accepts any first-cell id, `Q<n>` included): feature spec contents and the paused plan to stop producing it —
  `docs/discussions/2026-12-09-stop-producing-artifacts.md` (R1, R6, R7); governance context loading / the opt-in
  SessionStart hook — `docs/discussions/2026-11-30-e478-e479.md` Q1, `docs/discussions/2026-12-07-readme-v5.1.0.md`
  R10; wave and lane dependencies — `docs/discussions/2026-12-01-insertion-lane-waves.md` Q1/Q2 and whatever record
  rules the same-wave rule (search `docs/discussions/`). Also lines for the map's own rulings (R5, R6, R8, R13, R14 of
  `2026-12-10-agent-architecture-map.md`).
- **Genealogy instances**: a tracked path where one exists; for `qa_reports/*`, `review_reports/*`, `design/*`,
  `exemptions.json` (untracked), a `<sha>:<path>` from history (`git log --all --diff-filter=D --name-only --
  qa_reports/ review_reports/`) that `git show` opens, or the writing code (`tools/evidence-file.ts`, `tools/exemptions.ts`).
- **Size**: map 8,883 bytes at base; cap 40,960 (R8). If R7's scope does not fit, sr-engineer stops with
  `status: Blocked` naming the byte count, the lane stops and the human reopens R8 — content is not cut silently.
- `docs/agent-map.md` and `CLAUDE.md` are tracked `.md`: they must pass `npm run check:md-tables` and
  `scripts/check-doc-reads.mjs`; no absolute paths (home directory, system temp) in either file or in evidence.
- **PM probe**: exit 0, no red test (details in Gate Summary).

## Gate Summary
- Visual State-Count Split / Geometric-Density Split: not triggered (no design).
- Parallel-Lane Cut: not triggered inside the lane (the lane is one ticket of the approved fan-out).
- Scope Decision: `single-feature` — one ticket; the map's five sections split over four sr tasks so each stays
  within `task_size` (≤ 5 files / 300 lines); they share `docs/agent-map.md` and run serially.
- Resource Audit: zero external references. Question Batch: none. Ambiguity: none.
- Cut-Approval: manifest tier (Constitution §3.1); `cut_approved` is set by the coordinator, not by PM.
- Scenario → implementation task: S1 → T-E560-02; S2 → T-E560-03; S3 → T-E560-04 (rule enforcement written with
  it); S7 → T-E560-05; S5 → T-E560-05; S4 → T-E560-02..05 (each task ends with `npm run check:agent-map` exit 0) and
  T-E560-05's final full run; S6 → T-E560-05 (the map must carry what the three answers need; judged by the human).
- Scenario → test task: T-E560-01 (qa-engineer) — no new test file (forbidden `test/**`, no-doc-reads rule); S4 is
  proven by the existing checker run verbatim; S1–S3, S5–S7 are device-or-person. Manifest written with no entries.
- PM probe (`node scripts/test-lock.mjs -- npm test`, base `883227a2`, `pretest` incl. `check:agent-map`): exit 0 —
  5320 pass / 5323 tests, 0 fail, 3 skipped, 0 cancelled, 0 `not ok` lines; no red test in any file, forbidden or owned.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E560-01 | qa-engineer: confirm no new test file is warranted (lane forbids `test/**`; tests may not read docs); map S4 to `npm run build && npm run check:agent-map`, S1–S3, S5–S7 to device-or-person; write `qa_reports/expected-red_e560-agent-map-content.txt` with no entries and the reason | none | 0 | — | — |
| T-E560-02 | sr-engineer: `## Artifact genealogy` — one row per R7 artifact: writer, sections, readers per section with sources, gate/script that reads it, deletion point, instance (tracked path, `<sha>:<path>`, or writing code); mode column (file / SQLite); `check:agent-map` exit 0 (S1, S4) | T-E560-01 | 1 | `docs/agent-map.md` | — |
| T-E560-03 | sr-engineer: `## Role responsibilities` — one row per prompt id of the generated `prompts` block (incl. spec-workshop, ticket-reviewer, integrator, conductor, teamwork-lite): entry, reads, produces, handoff fields, gates, SOP path; note the two role maps that differ (`PROMPT_REGISTRY` vs `tw_switch_role`); `check:agent-map` exit 0 (S2, S4) | T-E560-02 | 1 | `docs/agent-map.md` | — |
| T-E560-04 | sr-engineer: `## Rule enforcement` (per constitution rule: server gate + error code or prompt-only, by mode: lite/chain, design-armed, file/SQLite) and `## Process state machines and invariants` (chain routing with rejection paths and caps; spec-workshop → ticket-reviewer → approval → fan-out; lane lifecycle start/build/merge+finish/stop/waiting/resume; invariants one per line with source, incl. same-wave and shared-lane rules); `check:agent-map` exit 0 (S3, S4) | T-E560-03 | 1 | `docs/agent-map.md` | — |
| T-E560-05 | sr-engineer: `## Rulings index` (one line per topic ending `— docs/discussions/<file>.md <id>`; covers the three acceptance topics and the map's own rulings); `CLAUDE.md` two lines in this repo's own sections; dry-read the three acceptance questions against the map; `npm run build && npm run check:agent-map`, `npm run check:md-tables`, full `npm test` (S4, S5, S6, S7) | T-E560-04 | 2 | `docs/agent-map.md`, `CLAUDE.md` | — |
