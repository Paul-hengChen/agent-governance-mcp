# e535-docs-architecture-schema

Ticket: docs/tickets/E535.md

## Problem Statement
`docs/architecture.md` and `docs/schema-versions.md` describe an older tool. They give the wrong number of `tw_*` tools, quote a file that no longer exists, link to `docs/migration-v5.md` (which E537 deletes), name too few lane files and round counters, say every migration is lossless, and name the wrong function for the migrate-on-read write-back. They also tell history by version label and ticket id. Rulings R1, R6, R11, R15, R16, R18 and R24–R27 of `docs/discussions/2026-12-07-install-pins-e521.md` say both documents are rewritten to describe only the current tool, and may be rewritten from scratch. The per-kind version tables of `docs/schema-versions.md` stay, marked as history (R27).

## User Stories
- As a contributor reading `docs/architecture.md`, I want the tool count, roles, counters and git behaviour to match the code, so that I do not build on wrong facts.
- As a contributor shipping a schema version, I want `docs/schema-versions.md` to name the real lane files, the real write-back function and the real loss rules, so that my migration follows how the runner works today.

## Acceptance Criteria
Ticket: docs/tickets/E535.md

Scenarios: S1, S2, S3. The ticket has no `## Added during build` section, and this cut adds none.

### Verification plan
- R11: no test reads these documents. qa-engineer adds no `test/` file for this ticket.
- **S1** and **S2** are checked by running the ticket's `Verification: command` lines exactly as written, from the worktree root. Before the change both exit 1. Run at cut time on the unchanged documents:
  - S1 exit 1, reporting `tw_void_task`, `skill-coordinator.md`, `arch migration-v5`, `schema migration-v5`, `lane file pending-tickets.md`, `lane file base-sha`, `lane file knowledge-seed.json`.
  - S2 exit 1, matching `v3.20.0` at `docs/architecture.md:232`.
  - After the change, both must exit 0. code-reviewer runs both commands as written.
- **S3** is `device-or-person`. The human reads both documents on the pull request. In this batch lane the ticket runs to code-reviewer PASS, then its `status` becomes `stopped — awaiting manual verification` (`docs/lane-protocol.md` §3 *批次 lane*, *待人工驗收*). The integrator does not merge until the human accepts.
- Regression: the change touches only two `.md` files that no test reads, so `npm test` should stay green. code-reviewer runs the suite once to confirm this, and does not treat it as a scenario.

## Facts checked against the code (the rewrite must state these)
Checked on this branch (base `d79f7275`):

| fact | value | source |
|---|---|---|
| `tw_*` tools | 13, including `tw_void_task` | `tools/registry.ts` (13 distinct `name: "tw_…"`) |
| registered prompts | 15 | `tools/registry.ts` PROMPT_REGISTRY |
| `tw_switch_role` roles | pm, researcher, design-auditor, sr-engineer, code-reviewer, qa-engineer, architect, doc-writer, release-engineer, coordinator, ticket-reviewer | `tools/registry.ts:586` |
| chain `agent_id`s | pm, researcher, design-auditor, architect, sr-engineer, code-reviewer, qa-engineer, release-engineer (doc-writer is not one) | `tools/transitions.ts:8-16` |
| prompt-only roles | integrator, spec-workshop, conductor; ticket-reviewer is loaded by `tw_switch_role` but is not an `agent_id` | `tools/registry.ts:1188-1220` |
| gate pipeline | 17 steps, in the order `docs/architecture.md:70-95` already gives | `tools/handoff-orchestrator.ts:229` |
| `GATE_REGISTRY` entries | 33 | `gates/registry.ts:115` onward |
| `gates/*.ts` modules | 14 (including `pipeline.ts` and `registry.ts`) | `ls gates/` |
| constitution fragments | 15 `content/const-*.md` | `ls content/` |
| subagent templates | 13; pm and teamwork are `sonnet`, doc-writer and lite are `haiku`, the rest are `opus` | `templates/claude-code-agents/*.md` frontmatter |
| caps | REVIEW_ROUND_CAP 4, VISUAL_ROUND_CAP 6, HOP_CAP 14, SR_RETURN_CAP 2 | `tools/transitions.ts:392-413` |
| `review_round` | +1 on (code-reviewer, FAIL); 0 on code-reviewer PASS or (pm, In_Progress) | `tools/transitions.ts:650-656` |
| `visual_round` | +1 only on (qa-engineer, FAIL) with a `visual_fail:` note. No edge reaches qa-engineer FAIL or PASS, so the counter is dormant | `tools/transitions.ts:658-671` |
| `hop_count` | +1 on every role change; resets only when `active_feature` changes | `tools/transitions.ts:673-681` |
| `sr_return_count` | +1 on sr-engineer:In_Progress → qa-engineer:In_Progress; 0 on (pm, In_Progress) or a feature change; the third return is rejected (`SR_RETURN_CAP_EXCEEDED`) | `tools/transitions.ts:699-721` |
| cumulative totals | `review_rounds_total`, `visual_rounds_total` (reset only when the feature changes) | `tools/transitions.ts:683-694` |
| git reads | lane registry (`git worktree list`), lane name from the checked-out branch, `git check-ignore -q` for option A; the tools never write to git | `tools/lane-registry.ts:246`, `tools/lane-paths.ts:267`, `tools/tasks-lane-migrate.ts` |
| current schema versions | handoff 17, tasks 2, sqlite 2, config 2 | `schema/versions.ts:7-12` |
| lane files | 9: `handoff.md` (required), `telemetry.jsonl`, `metrics.jsonl`, `usage.jsonl`, `dispatch.jsonl`, `pending-tickets.md`, `tasks.md`, `base-sha`, `knowledge-seed.json`; `tasks.md` and `knowledge-seed.json` have no flat counterpart | `tools/lane-paths.ts:34-44` |
| handoff lock | `.current/<lane>/.handoff.lock` | `tools/lane-paths.ts:93` |
| handoff write-back on read | `readHandoffState` (best effort); `parseHandoff` does not write | `tools/handoff-parse.ts:391,607,617,667` |
| tasks write-back on read | `getNextTaskFromFile` (`tw_get_next_task`) via `atomicWrite`, best effort, with no file lock | `tools/tasks-file.ts:242-252` |
| config write-back on read | `loadConfig` via `atomicWriteConfig` (tmp + rename), best effort, with no file lock | `tools/config.ts:356-546` |
| SQLite migrations | v0→v1 (stamp), v1→v2 (`review_round` column); run at storage construction | `schema/migrations-sqlite.ts:22-40`, `tools/storage-sqlite.ts:248` |
| v16→v17 | drops `chain_path`, `qa_round`, `qa_rounds_total`, the first step that drops fields | `schema/migrations-handoff.ts:211-222` |
| drift and versions | `tw_detect_drift` reports an artifact whose on-disk version is greater than the server's | `tools/drift.ts:266-279` |
| RAG skip | `RAG_SKIP_ROLES` = teamwork, teamwork-lite | `prompts/build.ts:272` |
| reverse runners | `migrateLaneToFlat` and `migratePrimaryReverse` are called by no tool or CLI (described as they are, per R15) | `tools/lane-migrate.ts:450`, `tools/tasks-lane-migrate.ts:577` |
| README pointer | the subagent template copy line is under README `## Install` | `README.md:114,144` |

## Errors to remove
The ticket lists these errors (copied here so the builder has one list):
- A1 `docs/architecture.md:23-29`: 12 tools, no `tw_void_task`.
- A2 `:214`: quotes `skill-coordinator.md`. The quoted sentence no longer appears anywhere in `content/`, so drop the quote rather than move it to another file.
- A3 `:238`: README headings that no longer exist. Point to README *Install*.
- A4 `:307`: "Does NOT touch git". The tools read git and never write to it.
- A5 `:244-247`: two of four counters. Add `hop_count` and `sr_return_count`.
- A6 `:134-136`: only doc-writer and release-engineer listed outside the chain. Add integrator, spec-workshop, conductor and ticket-reviewer.
- A7 `:232`: version note `(v3.20.0+)`.
- A8 `:249`: link to `migration-v5.md`.
- B1 `docs/schema-versions.md:64-66`: five lane files. List all nine.
- B2 `:202-203`: "Lossless". v16→v17 drops three fields.
- B3 `:187-189`: names `parseHandoff` as the writer. It is `readHandoffState`.
- B4 `:50`: link to `migration-v5.md`.

Further stale facts found in the sweep (fix these too):
- A9 `docs/architecture.md:31-32` says the AI "cannot edit handoff/tasks directly". That contradicts `:304`. The tools are the only route the server checks; a direct file edit is caught later by `tw_detect_drift`.
- A10 `:46` gives every rejection as `{ error, attempted, allowed, hint }`. That shape belongs only to transition rejections. A gate rejection is text that starts with `⛔ <CODE>`, followed by that gate's JSON envelope (`gates/registry.ts` `GateEnvelope`).
- A11 `:247` describes `visual_round` as active, and gives a cap of 5 with "Round 6 locks". State the real rule: VISUAL_ROUND_CAP is 6, and the counter is dormant because no edge reaches qa-engineer FAIL.
- A12 `:251`: the `visual_split_requested:` token and the "Round 3" early split appear nowhere in code or `content/`. Remove them.
- A13 `:259` says only the coordinator is skipped for RAG. Both teamwork and teamwork-lite are skipped.
- A14 `:271,280` say every artifact is upgraded "on the next read", and that drift reports general "schema-version skew". In fact SQLite migrates when storage is built, and drift reports only an artifact newer than the server.
- A15 `:29` has the ticket-id labels `(R10)` and `(E26 telemetry)`. Remove them (R27).
- B5 `docs/schema-versions.md:187-189` also says the write-back runs "inside `withFileLock`" for every file kind. The tasks and config heal writes take no lock (see the table above). It also names `parseTasks` as the writer; the tasks heal is in `getNextTaskFromFile`.
- B6 `:52,61,97-130` tell history by ticket id in prose outside the tables: `e235a`, `E123`, `E125a`, `E125c`, "pre-E125a servers", "before E125a". Rewrite as current behaviour (R27).
- B7 `:84-95`: the SQLite paragraph tells history (`DR-2`, `D5 DR-5`, "the exact mechanism that added `visual_round`"). Its list of fields not mirrored to SQLite also stops at v11. State the current rule instead. SQLite `handoff_state` holds only the columns in `tools/storage-sqlite.ts:66-80` (counters `qa_round`, `review_round`, `visual_round`, `hop_count`, plus `scope_decision`, `scope_decision_why`, `prd_path`). Every other handoff field lives in the file-mode frontmatter only.
- B8 `:145,193` carry spec labels `(AC-3)` and `(AC-4)`, and `:217-218` carries the task labels `(T28)`–`(T31)`. Remove them.
- B9 The document has no SQLite version table, although the other three kinds have one. Add a short history table for sqlite v1 and v2 from `schema/migrations-sqlite.ts`.
- B10 Tables: the v9 row's `HOP_CAP = 10` and the v12 row's `qa_round` / `qa_rounds_total` are no longer current. The tables stay unchanged, under a heading or line that marks them as history (the migration chain the runner still runs). Do not edit those cells to current values.

## Decisions made at the cut (no human ruling needed)
- Exact strings the code prints that contain a ticket id (for example the `tasks_role: index … (E125a)` notice and the option A advisory, `tools/tasks-lane-migrate.ts:25-30`) may be quoted exactly. They are current output, not history. Prose around them must not tell history.
- Links to `specs/*.md` design documents may stay. They are pointers, not history narrative.
- S2 applies only to `docs/architecture.md`. The history tables in `docs/schema-versions.md` keep their `vN` labels (R27).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | Documentation rewrite. The text is prose with no fixed user-facing string; S3 (human reading) is its acceptance. |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `content/**`, `templates/**` (R8), README (R21), and any other document (R6).
- Removing the reverse lane migrations, or changing how they are described (R15).
- Deleting `docs/migration-v5.md` (E537, R16).
- Any `test/` file (R11). No code change.
- Release bookkeeping: CHANGELOG and version (release-engineer, after PASS).

## Dependencies / Prerequisites
- Depends on E523–E531 (wave 2, merged on `main` @ `d79f7275`, the base of this branch).
- No design file; mode = no-design. Visual Structural Assertions omitted.
- No external references (Resource Audit: the ticket names only repository paths).

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E535 | Rewrite `docs/architecture.md` and `docs/schema-versions.md` to describe only the current tool (errors A1–A15, B1–B10); S1/S2 by one-shot command, S3 human reading → `stopped — awaiting manual verification` after code-reviewer PASS | E523, E524, E525, E526, E527, E528, E529, E530, E531 | 2 | `docs/architecture.md`, `docs/schema-versions.md` | — |
