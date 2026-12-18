# e607-pm-core

## Problem Statement
After E602–E606 the sr-engineer, qa-engineer and code-reviewer SOPs are served as agc's core plus the user's role
guide, but pm is still served as one bundled file that mixes agc's process with the maintainer's craft (Persona,
Problem Statement / User Stories / Out of Scope sections, an example spec), and the post-split process review found
process faults in it: an outdated output rule, Figma-specific source wording, ad-hoc `tw_update_state(status=Blocked`
stops, a pm-written `.current/feature-split.md`, a pm-planned lane template, a deleted Integrator Stage 0 row and a
lite mention in the Cut-Approval dispatch branch. This ticket registers pm for role guides (load step 2), cuts the
core to process, moves the five craft blocks verbatim to this repository's `.claude/skills/agc-pm/SKILL.md`, fixes
the process faults and routes every pm stop through one Escalation Routes table (rulings R1–R5, R7 of
`docs/discussions/2026-12-16-role-guide-pm.md`; R15, R17, R18, R19, R36, R48, R52, R56, R69, R74, R75, R84, R86,
R90 of `docs/discussions/2026-12-17-post-split-process-review.md`).

## User Stories
- As an adopter, I want pm served as agc's core plus my own role guide, so that my spec conventions reach the agent without agc's process being overridden.
- As this repository's maintainer, I want the removed pm craft kept verbatim in `.claude/skills/agc-pm/SKILL.md`, so that pm here keeps writing specs the way it did.
- As a coordinator, I want every pm stop to use one Escalation Routes table, so that each block reaches the human with a known note and no stray `next_role="design-auditor"`.
- As an integrator, I want pm to leave lanes, splits and Stage 0 cuts to their owners, so that the fan-out plan has one author.

## Acceptance Criteria
Ticket: docs/tickets/E607.md

- S1 — The pm core keeps only process
- S2 — pm is served as core plus role guide
- S3 — The removed text is this repository's role guide, served by the host
- S4 — Every pm stop goes through its Escalation Routes table
- S5 — pm takes design only from the design file
- S6 — pm leaves lanes, splits and the integrator's cut to their owners
- S7 — The reworded lines hold the new text
- S8 — The full suite passes
- S9 — The role guide body equals the removed text
- S10 — The integrator test expects the sr-engineer, qa-engineer, code-reviewer and pm role guides as the only tracked paths under .claude/ (Added during build)

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| pm.spec-schema-head | ``Every spec MUST contain these H2 sections, in order; sections your role guide adds may go before, between or after them:`` | docs/tickets/E607.md Context change 3 (R4) |
| pm.step6 | ``6. Write `specs/<feature>.md` using the Spec Schema, then run every check your role guide lists on the spec; if it lists none, skip this.`` | docs/tickets/E607.md Context change 3 (R3) |
| pm.output-rule | ``Final reply: `Done. Spec in specs/<feature>.md, tasks in the lane ledger.` A Gate Summary row that sets its own final reply takes precedence.`` | docs/tickets/E607.md Context change 9 (P1) |
| pm.copy/tokens/widgets/vsa/deps/cut/step2/step7/step8/bugfix | the in-place rewrites of `:25`, `:28`, `:31`, `:32`, `:34`, `:35`, `:85`, `:90`, `:91`, `:93` | docs/tickets/E607.md Context change 9, quoted there verbatim |
| pm.gate-rows | the rewritten clearing actions of Visual State-Count Split, Geometric-Density Split Gate, Parallel-Lane Cut, Scope Decision Gate, the **Design sources** insert in Resource Audit Gate, Ambiguity Gate, the Cut-Approval same-context parenthesis; Integrator Stage 0 cut row deleted | docs/tickets/E607.md Context change 9, quoted there verbatim |
| pm.escalation-routes | the `## Escalation Routes` section (call-shape sentence + six-row table) | docs/tickets/E607.md Context change 10, quoted there verbatim |
| agc-pm.skill | front matter `name: agc-pm` + a `description` naming it the pm role guide of this repository for agc's `roleGuides`; body = the five removed blocks verbatim | docs/tickets/E607.md Context change 5 (R5); description prose authored-here by sr-engineer, modelled on `.claude/skills/agc-code-reviewer/SKILL.md` |
| docs.role-lists | `pm` added wherever `docs/config.md`, `docs/install.md`, `CLAUDE.md` list the core-plus-role-guide roles | docs/tickets/E607.md Context change 6 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The CHANGELOG entry and release (6.0.0 ships once every R40 role is split, R39).
- The rest of R52 (step 2's "Add additional entries only for…" sentence) and step 2's second and third sentences — E611.
- The design-link passage of the Cut-Approval Gate row and the cut-table header — E608.
- The Constitution half of the P13 fix — E610; `content/skill-integrator.md:78` and the integrator's Stage 0 — E620.
- P14 sites (`bin/agc-init.mjs`, `scripts/release.mjs`, `docs/lane-protocol.md`) — kept unchanged.
- `templates/claude-code-agents/pm.md`, `content/const-01-core-head.md:27` — unchanged.
- Any file outside the ticket's `allowed paths` plus `specs/e607-*.md`, `.current/e607/**`, `qa_reports/`, `review_reports/` and the S10 re-baseline `test/e178a-integrator-role.test.mjs`.

## Dependencies / Prerequisites
- E606 merged (`integ/e601-e622` merged to `main`, PR #413, `d41a0c6d`).
- Classification: content/docs change plus one registry entry, no schema change, non-design (no `design/e607-pm-core.md`; Visual Structural Assertions omitted, mode = no-design). Routed to qa-engineer (no architect: no new module, data model or cross-cutting API).
- Line numbers in the ticket are verified against `content/skill-pm.md` at this base (119 lines; unchanged since `fdad7aaa`). Result is 89 lines: 119 − 42 (change 2) − 1 (change 9, Integrator Stage 0 row) + 13 (change 10: one blank line plus the 12-line block).
- `docs/agent-map.md` is a shared generated file owned by this lane in wave 7 (the only wave-7 lane); every current `content/skill-pm.md:` citation in it (`:13`, `:13-14`, `:14`, `:16-35`, `:20`, `:34`, `:85`, `:91`, `:97`) is covered by change 8; `npm run check:agent-map` must exit 0.
- Batch-lane re-baseline found at the cut: `test/e178a-integrator-role.test.mjs` AC16 (manifest line 115) — added as ticket S10. Survey of tests outside the allowed paths that pin changed pm text or the roleGuides set found no other (repro-first-gate S1, e164 AC7, e437, e440, e391, e453 AC25, e434, render-structure, subagent-templates pin kept text or are registry-agnostic).
- Resource audit: no URL, design file or external tracker reference in the ticket; the cited documents are the in-repo discussion records `docs/discussions/2026-12-16-role-guide-pm.md`, `docs/discussions/2026-12-16-stack-pack-portability.md` and `docs/discussions/2026-12-17-post-split-process-review.md` (read; recorded as `fetched`).
- Tasks (`.current/e607/tasks.md`, each within `task_size` ≤ 5 files): qa-engineer T-E607-01 (S1–S7 tests, fixtures, expected-red manifest), 02 (e426, e499, e562, e413 line pins), 07 (pixel-perfect-design-coverage, e288, context-budget), 03 (skill-frontmatter, e478, skill-manifest, e469), 04 (e602, e603, e604 role lists), 08 (e605, e606 role lists, e178a S10); sr-engineer T-E607-05 (role-guide.ts, skill-pm.md, dist/prompts/*), 06 (agc-pm SKILL.md, .config.json, CLAUDE.md), 09 (docs/config.md, docs/install.md, docs/agent-map.md).
- No open question for the human.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E607 | pm core — register pm (load step 2), cut the core to process, move the five craft blocks to this repo's role guide, fix P1–P14 / R36 / R48 / R52 / W8c / W8f / R74 / Y1, add Escalation Routes; docs, agent map, pins re-baselined | E606 | ~30 | `content/skill-pm.md`, `prompts/role-guide.ts`, `dist/prompts/*`, `.claude/skills/agc-pm/SKILL.md`, `.current/.config.json`, `docs/config.md`, `docs/install.md`, `docs/agent-map.md`, `CLAUDE.md`, `test/e607-*.test.mjs`, `test/fixtures/e607/**`, `test/e602-*.test.mjs`, `test/e603-*.test.mjs`, `test/e604-*.test.mjs`, `test/e605-*.test.mjs`, `test/e606-*.test.mjs`, `test/e426-ticket-scenarios-fixed.test.mjs`, `test/e499-batch-rebaseline.test.mjs`, `test/e562-agent-map-index.test.mjs`, `test/e413-pm-question-batch-inline.test.mjs`, `test/context-budget.test.mjs`, `test/skill-frontmatter.test.mjs`, `test/skill-manifest.test.mjs`, `test/e469-install-path.test.mjs`, `test/e478-switch-role-install.test.mjs`, `test/e288-integrator-stage0.test.mjs`, `test/pixel-perfect-design-coverage.test.mjs`, `test/e178a-integrator-role.test.mjs` | — |
