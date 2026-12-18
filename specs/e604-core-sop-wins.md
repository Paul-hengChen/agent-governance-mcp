# e604-core-sop-wins

## Problem Statement
After E602 and E603 a role's guide is agc's core SOP plus the user's role guide, but four things still let a
user's own text silently outrank or bypass the core SOP: a Task-dispatched Claude Code subagent loads the core SOP
only if its (user-editable) template tells it to call `tw_switch_role`; the Constitution's Document Priority line
ranks "Skill" as one undivided document; the user docs say nothing about the 6.0.0 move from whole-file
`.current/skill-<role>.md` overrides to role guides and the Claude Code subagent / host-loading facts; and
`content/const-04-design-surgical.md` plus the non-normative rationale still point at sr-engineer text that E603
moved out of agc. This ticket adds the brief line, re-ranks Document Priority, writes the user docs and upgrade
note, and retargets the const-04 pointer (rulings R10, R17, R18, R21, R23, R27, R29, R37 of
`docs/discussions/2026-12-16-stack-pack-portability.md`).

## User Stories
- As a coordinator dispatching a Claude Code subagent, I want every brief to tell it to load the core SOP via `tw_switch_role`, so that the core SOP arrives even when the user rewrote the subagent template.
- As an agent reading the Constitution, I want Document Priority to rank the core SOP above the role guide, so that a conflicting role guide never overrides agc's process.
- As an adopter upgrading to 6.0.0, I want the docs to tell me that my whole-file `.current/skill-<role>.md` is no longer read for core-plus-role-guide roles and how to move it, so that my craft keeps reaching the agent.
- As an sr-engineer on a design feature, I want the Self-converge relaxation to refer to my role guide's self-check rather than removed agc text, so that the rule points at something that exists.

## Acceptance Criteria
Ticket: docs/tickets/E604.md

- S1 — Every brief tells the subagent to load the core SOP
- S2 — The constitution ranks core SOP above role guide
- S3 — The docs tell users how to move to role guides
- S4 — The full suite passes

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| brief.role-guide | ``Role guide: after `tw_get_state`, call `tw_switch_role("<role>")` and follow the SOP it returns; where it has a core SOP section, that section wins over any role guide of your own.`` | docs/tickets/E604.md Context item 1 (R17) |
| const.document-priority | ``Workspace `.antigravityrules` / `CLAUDE.md` > Constitution > Skill (its core SOP, then its role guide) > Templates.`` | docs/tickets/E604.md Context item 2 (R10) |
| const04.self-converge | `inside sr-engineer's pre-handoff self-converge loop ONLY, when its role guide has one` | docs/tickets/E604.md Context item 4 (R37) |
| docs.upgrade-6.0.0 | prose of the `docs/install.md` "Upgrading to 6.0.0" section and the `docs/config.md` / `docs/architecture.md` notes | authored-here — the ticket fixes the facts (Context item 3), sr-engineer writes the prose |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The CHANGELOG entry (release-engineer's at release time, per the ticket).
- Any change to the agc subagent templates (`templates/claude-code-agents/**`) — R17 leaves the template body to the user.
- Registering further roles for role guides (E605–E609) and the post-split wording sweep (E610, E618).
- Any file outside the ticket's `allowed paths` plus `specs/e604-*.md`, `.current/e604/**`, `qa_reports/`, `review_reports/`.

## Dependencies / Prerequisites
- E603 merged (base `75b3c64b`, `integ/e601-e622` merged to `main` via PR #410).
- Classification: content/docs change, no schema change, non-design (no `design/e604-core-sop-wins.md`; Visual Structural Assertions omitted, mode = no-design). Routed to qa-engineer (no architect: no new module, data model or API).
- Shared generated files `content/**`, `test/fixtures/compose-golden/**`, `test/context-budget.test.mjs`, `docs/agent-map.md` are owned by this lane in wave 4 (`specs/fanout-e601-e622.md`). Regenerated goldens may differ from the old ones only in the Document Priority line, the const-04 Self-converge line and the brief line (S2). `docs/agent-map.md` line citations are refreshed with `npm run agent-map` and checked with `npm run check:agent-map`.
- Test ownership (Constitution §2): every test and fixture edit is qa-engineer's, done up front in T-E604-01 — the new `test/e604-*.test.mjs`, the brief-template / const-04 / Document Priority pins, the `test/context-budget.test.mjs` caps, the e516/e517/e269 cap and title pins, and the 12 regenerated goldens. Every changed composed line has exact text in the ticket (the rationale file is not composed), so qa computes goldens and caps in a scratch copy (`node bin/agc-init.mjs trial`) with those edits applied and lists every such test in `qa_reports/expected-red_e604-core-sop-wins.txt`. sr-engineer edits only `content/**`, `docs/**` (incl. `docs/agent-map.md`) and runs the build and full suite; the order needs no sr→qa return.
- Resource audit: no URL, design file or external tracker reference in the ticket; the only cited document is the in-repo discussion record `docs/discussions/2026-12-16-stack-pack-portability.md` (read; recorded as `fetched`).
- No open question for the human.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E604 | Core SOP wins — Dispatch Brief role-guide line, Document Priority re-rank, const-04 / rationale pointer, user docs and 6.0.0 upgrade note, goldens / caps / pins re-baselined | E603 | ~26 | `content/coord-02-host-dispatch.md`, `content/const-15-core-tail.md`, `content/const-04-design-surgical.md`, `content/constitution-rationale.md`, `test/e393-builder-judge-core.test.mjs`, `test/fixtures/compose-golden/*`, `docs/install.md`, `docs/config.md`, `docs/architecture.md`, `docs/agent-map.md`, `test/e604-*.test.mjs`, `test/context-budget.test.mjs`, `test/e269-budget-title-sync.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs`, `test/e517-coord-batch-stop-lease.test.mjs`, `test/constitution-deliverable-guard.test.mjs`, `test/e593-red-test-manifest-brief.test.mjs`, `test/e43-test-file-ask-at-dispatch.test.mjs`, `test/subagent-templates.test.mjs`, `test/e392-subagent-templates.test.mjs`, `test/e440-current-rule-wording.test.mjs`, `test/e437-repo-only-paths.test.mjs`, `test/e295-hop-cap-and-sop-halves.test.mjs`, `test/skill-manifest.test.mjs` | — |

