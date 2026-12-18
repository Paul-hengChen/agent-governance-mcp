# e603-sr-engineer-core

## Problem Statement
Since E602, sr-engineer is served as the agc core SOP plus an optional role guide, but the core is still the whole old guide: it carries this maintainer's craft (persona, geometry and render self-checks, visual fidelity rules, type/lint commands, security checklist) that adopters cannot drop without forking it, and it has process faults the post-split review found (no claim write, missing `agent_id`, a stale step 7a, `impl path` reads, Figma reads, a reply written into the review report). E603 cuts `content/skill-sr-engineer.md` down to agc's process with the ticket's eight process fixes, moves the removed craft verbatim (with three rewrites) to this repository's own role guide `.claude/skills/agc-sr-engineer/SKILL.md` registered under `roleGuides`, and rewords the two other guides that pointed at the removed steps.

## User Stories
- As an adopter, I want the bundled sr-engineer guide to hold only agc's process, so that my own craft in a role guide is not contradicted or duplicated by the maintainer's.
- As the agc maintainer, I want my sr-engineer craft kept as this repository's role guide, so that my own lanes keep it while adopters do not get it.
- As a chain participant, I want sr-engineer's state writes to claim the hop and name `agent_id`, so that gates see who wrote and a missing red-test manifest stops the build before any edit.

## Acceptance Criteria
Ticket: docs/tickets/E603.md

Scenarios: S1, S2, S3, S4, S5, S6, S7 (and any scenario under the ticket's `## Added during build`).

## Copy / Strings
All served strings are fixed by the ticket (`docs/tickets/E603.md`, *Context*, revision changes 1–9); the role guide body is the removed text verbatim except change 9. Listed here verbatim for the new or changed lines.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sr.step5 | `5. **Role guide checks**: before handoff, run every check your role guide lists; if it lists none, skip this step.` | ticket E603 Context, "Added (R14)" |
| sr.step1a | `` 1a. **Claim**: before any file edit, `tw_update_state(status=In_Progress, agent_id="sr-engineer", pending_notes=["sr-engineer: building <task-ids>"])`. A claim rejected with `REPRO_MANIFEST_MISSING` means qa-engineer handed over neither the red-test manifest nor the no-new-test record: stop, edit no file, write no further state, and report the rejection so qa-engineer is dispatched again to write one of them. `` | ticket E603 revision change 1 |
| sr.agent-id | `tw_update_state(status=In_Progress, agent_id="sr-engineer", next_role="code-reviewer", ` | ticket E603 revision change 2 |
| sr.3b.format | `per line, the format qa-engineer uses)` | ticket E603 revision change 3 |
| sr.3b.block | ``The server BLOCKS code-reviewer's claim of your hand-off (`sr-engineer:In_Progress → code-reviewer:In_Progress`) with `REPRO_MANIFEST_MISSING` until that manifest exists`` | ticket E603 revision change 3 |
| sr.3b.escape | `**No reproduction possible**:` | ticket E603 revision change 3 |
| sr.3a.item3 | ``3. Read every `baseline path` declared in `## Visual Baselines` for the surfaces this task touches.`` | ticket E603 revision change 4 |
| sr.step4 | ``the ticket's `## Scenarios` and `## Added during build`, and `qa_reports/tests_<feature>.md`.`` | ticket E603 revision change 5 |
| sr.round-reply.2 | ``2. Address each CHANGES_REQUESTED finding in code only; write nothing in the review report. A note code-reviewer's round needs goes in your own `pending_notes` in step 3.`` | ticket E603 revision change 7 |
| sr.oversized | `` `sr-engineer: task oversized — <id>: recommend PM split` `` | ticket E603 revision change 8 |
| guide.render | ``take a screenshot, then **Read both your screenshot and the row's `baseline path` image and iterate in-context**`` | ticket E603 revision change 9 |
| guide.flag | `you MUST STOP and escalate per *Escalation Routes: visual structure unspecified*.` | ticket E603 revision change 9 |
| guide.assets | ``For any design-sourced icon, logo, or illustration in the design file's Asset manifest (`design/<active_feature>.md`), you MUST use the exported file that manifest lists under `design/<active_feature>/assets/`: copy each one you use to the product asset path the ticket's allowed paths name, import it from there, and commit the copy with the implementation.`` | ticket E603 revision change 9 |
| arch.line24 | `consumed by the sr-engineer render self-check, when its role guide has one, and by the code-reviewer/reviewer-visual verdict` | ticket E603 Context (R34) |
| cr.security | `- **Security** — injection vectors, hardcoded secrets, unvalidated boundaries.` | ticket E603 Context (R35): parenthesis and preceding space deleted |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any TypeScript change: the role guide mechanism (E602, `prompts/role-guide.ts`) is used as-is. `dist/` is not in the owned set and must not change; `npm run build` must leave `git status -- dist/` clean (content files are read from `content/` at runtime, not compiled into `dist/`).
- Registering any other role for role guides (E605–E609); this ticket registers no new role, so `test/skill-manifest`, `e469`, `e478`, `skill-frontmatter` fixed lists stay `{sr-engineer}`.
- Moving step 7a to the role guide: it is deleted (revision change 6, R25).
- Editing other process text in the kept core beyond revision changes 1–8.
- Release bookkeeping (version, `CHANGELOG.md`, `docs/backlog.md`): integrator / release path.

## Dependencies / Prerequisites
- E602 merged (`integ/e601-e622`, base `8695f070`); `content/skill-sr-engineer.md` at base equals `8ea7111c` (checked: empty diff), so the ticket's line numbers hold.
- Rulings source: `docs/discussions/2026-12-16-stack-pack-portability.md` (R3, R6–R9, R14, R15, R31, R32, R34, R35) and `docs/discussions/2026-12-17-post-split-process-review.md` (R25, R27, R28, R30, R49, R78, R83 X1). Both in-repo. Resource Audit: zero external references (the "Figma" hits in the ticket name text being removed, not a design source).
- Line arithmetic checked against the ticket's agent-map edits: after the cut (Persona block `:6-8` out, step 1a in, `:18-28`, `:34-38`, `:40` out, new step 5 in) step 3a is `:12`, items 1–3 `:13-15`, 3b `:16`, step 4 `:17`, `## Code-Review Round Reply` `:38` — matching the ticket's `:17`, `:14`, `:12-15`, `:38`, `:16`.
- Role guide body (S7): the three removed blocks in file order (`:6-8`, `:18-28`, `:34-38`) separated by one blank line, no heading added, with the change 9 rewrites; it contains no `tw_update_state(`, so E602's old-format warning does not fire. Front matter: `name: agc-sr-engineer`, `description` naming it as this repository's sr-engineer role guide for agc's `roleGuides`. `.current/.config.json` gains `"roleGuides": { "sr-engineer": ".claude/skills/agc-sr-engineer/SKILL.md" }`; `host` is already `"claude-code"`, so E602 serves the host-load line (S2).
- Planner notes on interface details left to the build: the S1/S2/S3/S5 tests go in `test/e603-*.test.mjs`; the S7 fixture is `test/fixtures/e603/role-guide-body.txt` (qa-engineer writes it from the ticket text, since tests may not read git history or tracked docs, `test/e538-no-doc-reads.test.mjs`); S2 composes in a scratch workspace mirroring this repo's config and role guide path, or in this repository, at qa-engineer's choice.
- Shared generated files this lane owns in this wave: `content/**` (the three named files only), `test/context-budget.test.mjs`, `docs/agent-map.md` (citations fixed by hand per the ticket, then `npm run check:agent-map` exit 0; it runs in `pretest`).
- Test re-baselines named by the ticket's Test impact (all in allowed paths): `test/context-budget.test.mjs` (`SR_RULE_MARKERS`; stripped-shorter check loses the sr rationale fences; sr cap only gains headroom), `test/e20-e21-crash-resilience.test.mjs` (SR-E21-3), `test/e434-reviewer-visual.test.mjs` (AC4, AC9), `test/e393-builder-judge-core.test.mjs` (AC-B, AC-C), `test/e438-origin-fenced-labels.test.mjs` (sites on removed lines, the architect line, site 41), `test/e439-rationale-fenced-stories.test.mjs` (sites 9, 10), `test/phase-0-5-sop.test.mjs`, `test/e557-short-review-report.test.mjs` (code-reviewer security line), `test/e426-ticket-scenarios-fixed.test.mjs` (`FROZEN.SR_ESCALATION` new oversized cell); `test/e118-reviewer-ac-completeness.test.mjs`, `test/e556-fields-schema.test.mjs` byte caps only gain headroom. Any other red the suite turns up is handled by the ticket format's batch re-baseline rule (scenario under `## Added during build` naming its full path) or a stop.

## Tasks

Ledger `.current/e603/tasks.md`:
- T-E603-01 [P0] qa-engineer: S1, S2, S3, S5 tests in `test/e603-sr-engineer-core.test.mjs`; S7 fixture `test/fixtures/e603/role-guide-body.txt`; re-baseline the Test-impact tests; expected-red list. Covers S1, S2, S3, S5, S7.
- T-E603-02 [P0] sr-engineer: cut `content/skill-sr-engineer.md` to its core with revision changes 1–8 and the new step 5. Covers S1, S5.
- T-E603-03 [P0] sr-engineer: `.claude/skills/agc-sr-engineer/SKILL.md` (removed text + change 9) and `.current/.config.json` `roleGuides`. Covers S2, S6, S7.
- T-E603-04 [P1] sr-engineer: architect line 24 and code-reviewer line 29 rewords; `docs/agent-map.md` citations + `npm run check:agent-map`; `npm run build` with `dist/` unchanged; full suite `node scripts/test-lock.mjs -- npm test`. Covers S3, S4.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E603 | sr-engineer core: cut the bundled guide to agc's process with process fixes 1–8, move the craft to this repo's role guide `agc-sr-engineer` (`roleGuides`), reword the architect and code-reviewer pointers | E602 | 19 | `content/skill-sr-engineer.md`, `content/skill-architect.md`, `content/skill-code-reviewer.md`, `.claude/skills/agc-sr-engineer/SKILL.md`, `.current/.config.json`, `docs/agent-map.md`, `test/e603-*.test.mjs`, `test/fixtures/e603/**`, `test/context-budget.test.mjs`, `test/e20-e21-crash-resilience.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/e393-builder-judge-core.test.mjs`, `test/e438-origin-fenced-labels.test.mjs`, `test/e439-rationale-fenced-stories.test.mjs`, `test/phase-0-5-sop.test.mjs`, `test/e557-short-review-report.test.mjs`, `test/e118-reviewer-ac-completeness.test.mjs`, `test/e556-fields-schema.test.mjs`, `test/e426-ticket-scenarios-fixed.test.mjs` | — |
