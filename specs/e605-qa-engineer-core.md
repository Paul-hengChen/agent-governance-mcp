# e605-qa-engineer-core

## Problem Statement
E602 built the role-guide mechanism (`prompts/role-guide.ts` registry, `roleGuides` in `.current/.config.json`)
and E603 cut sr-engineer to its core. qa-engineer is still served as one bundled file that mixes agc's process
with this maintainer's craft (Persona, "Tests verify intent", Security smoke cases, Resident-test hygiene, CI
Runnability), and its process text is wrong in places: it says `REPRO_MANIFEST_MISSING` rejects qa's own hand-off
(the server checks sr-engineer's first write after it), names an sr-engineer append that E603 removed, omits the
`## Visual Checks` report section and the design-file read, leaves the visual threshold, reach mechanism and
no-design-file behaviour unstated, and has no row for the integrator's regeneration dispatch. This ticket registers
qa-engineer for role guides, moves the craft to this repository's role guide, and applies the process fixes
(changes 1–15 of the ticket).

## User Stories
- As an adopter, I want the qa-engineer role served as agc's core SOP plus my own role guide, so that my test craft replaces the maintainer's without forking agc's process.
- As a qa-engineer agent, I want the core to say where `REPRO_MANIFEST_MISSING` lands and who appends to the manifest, so that I write the manifest before hand-off and do not expect a rejection on my own write.
- As a qa-engineer agent on a design feature, I want the core to tell me to read the design file and its baselines and to state the threshold, reach mechanism and skip rule, so that my visual checks follow one contract.
- As the integrator, I want a qa-engineer row for regeneration-only dispatches, so that a regeneration never runs the full SOP or writes state.
- As this repository's maintainer, I want the removed craft kept verbatim in `.claude/skills/agc-qa-engineer/SKILL.md`, so that this repo's qa-engineer keeps its rules.

## Acceptance Criteria
Ticket: docs/tickets/E605.md

- S1 — The qa-engineer core keeps only process
- S2 — qa-engineer is served as core plus role guide
- S3 — The removed text is this repository's role guide, served by the host
- S4 — A role outside the registry is still served whole
- S5 — The full suite passes
- S6 — The qa core says where the manifest check lands and who appends to it
- S7 — The qa core reads the design file and states the visual checks' threshold, reach mechanism and skip rule
- S8 — The qa core has the Integrator regeneration row
- S9 — The role guide body equals the removed text
- S10 — The integrator test expects the sr-engineer and qa-engineer role guides as the only tracked paths under .claude/ (`## Added during build`, batch-lane re-baseline)

Notes for the chain:
- Tests may not read tracked docs (`test/e538-no-doc-reads.test.mjs`) or git history (`test/render-structure.test.mjs`, T-E77-02): the expected removed text lives in `test/fixtures/e605/`, and the role guide body is checked by S9's command.
- S5 and S9 are command-verified (no test); code-reviewer runs them verbatim. S5's suite runs per `docs/lane-protocol-addendum.md` §3.
- Every re-baseline of an existing pin goes to qa-engineer (Constitution §2 *Test ownership*), never to sr-engineer: `test/e329-integrator-sop-followups.test.mjs` AC-E327-1 (4f line), E602 S7's unregistered role (→ `ticket-reviewer`, change 7), the E603 S2 / E604 S3 expectations of `roleGuides` and the docs (change 6, qa-engineer added, nothing else), `test/skill-manifest.test.mjs` / `test/e469-install-path.test.mjs` / `test/e478-switch-role-install.test.mjs` if they do not derive the core heading block from the registry, and `test/e178a-integrator-role.test.mjs` AC16 (S10).
- `docs/agent-map.md` is a shared artifact (`docs/lane-protocol-addendum.md` §2) owned by this lane in wave 5. Its citation fixes (ticket Test impact: the `content/skill-qa-engineer.md:31,33,44,55,59` citations moved by hand to the lines holding the same text, "CI Runnability" dropped from the tests-report readers and `Visual Checks` added, the design-file readers name qa's reading step, the qa role entry's REPRO_MANIFEST_MISSING wording) are an sr-engineer task and must pass `npm run check:agent-map`. No Rulings index line is added.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| qa.role-guide-checks | ``   - **Role guide checks**: before handoff, run every check your role guide lists; if it lists none, skip this bullet.`` | docs/tickets/E605.md Context change 4 (R3) |
| qa.repro-lands | ``Write one of the two files before step 7: with neither, the server rejects sr-engineer's first write after your hand-off with `REPRO_MANIFEST_MISSING`; on a bug ticket it also rejects code-reviewer's claim with the same code while the manifest is missing.`` | docs/tickets/E605.md Context change 8 (Q1) |
| qa.4e-tail | `list them in the manifest, which the server checks on sr-engineer's first write after your hand-off and again on code-reviewer's claim (step 6).` | docs/tickets/E605.md Context change 9 (Q1) |
| qa.manifest-append | `(on a bug ticket where you wrote the no-new-test record, sr-engineer appends its reproduction test)` | docs/tickets/E605.md Context change 10 (Q4, R25) |
| qa.artifact-visual-checks | ``## Red Reasons` (one line per test: why it is red now), and when step 4g applies `## Visual Checks` (where the diff check's record is).`` | docs/tickets/E605.md Context change 11 (Q2) |
| qa.step3-design | ``When `design/<feature>.md` exists, read it and the exported baseline images its `## Visual Baselines` rows name in `baseline path`.`` | docs/tickets/E605.md Context change 12 (W8d, R56) |
| qa.4g-threshold | ``the metric (tool output), the threshold (the row's `threshold` column, `0` when the cell is empty or the column is absent), `within` or `over`` | docs/tickets/E605.md Context change 13 (Q3, R24) |
| qa.4g-reach | ``The mechanism that drives a surface to its canonical state (e.g. a route parameter) is an open interface detail (step c) unless the Baseline Reachability Matrix of `specs/<feature>-architecture.md` gives it: decide it, list it under `## Open Interface Details`, and sr-engineer builds it to the test.`` | docs/tickets/E605.md Context change 13 (R51) |
| qa.4g-skip | ``Each capture, diff and isolation test skips and prints the reason when `design/<feature>.md` does not exist when it runs (any checkout without the knowledge files); while that file exists, a missing baseline file still fails the capture check.`` | docs/tickets/E605.md Context change 14 (R76) |
| qa.integrator-dispatch | the `## Integrator dispatch` section (heading, sentence and one-row table) quoted in the ticket | docs/tickets/E605.md Context change 15 (R37, I4) |
| guide.qa-frontmatter | front matter `name: agc-qa-engineer` and a `description` naming it the qa-engineer role guide of this repository for agc's `roleGuides` | docs/tickets/E605.md Context change 5 (R6); exact description wording authored by sr-engineer, following `.claude/skills/agc-sr-engineer/SKILL.md` |
| docs.qa-registered | the `docs/config.md`, `docs/install.md`, `CLAUDE.md` sentences that name the roles served as core plus role guide, with qa-engineer added | docs/tickets/E605.md Context change 6 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- reviewer-visual's side of Q3 (`content/skill-reviewer-visual.md:40`) and the `gates/registry.ts:85` comment map (E606).
- The `threshold` column of the design format (E611) and the threshold sentence moved from the architect guide (E609, W8e).
- The integrator's brief naming the regeneration row (`content/skill-integrator.md`).
- Constitution §2 *Test strategy* (unchanged, R1); any other role's registration.
- CHANGELOG, version bump and `docs/backlog.md` done-marking (release / integrator bookkeeping; 6.0.0 ships after every R40 role is split, R39).
- Any file outside the ticket's `allowed paths` plus `specs/e605-*.md`, `.current/e605/**`, `qa_reports/`, `review_reports/`, except the S10 re-baseline of `test/e178a-integrator-role.test.mjs`.

## Dependencies / Prerequisites
- E604 merged (base `main` `1237f9c4`, PR #411). E601 already restored the qa core text of `8ea7111c`; the ticket's line numbers (at `6c59c6ff`) match the file in this worktree (`:6-7`, `:18`, `:23`, `:33`, `:39-41`, `:42`, `:43`, `:44`, `:51`, `:55`, `:56` checked).
- Classification: content/prompt-registry/docs change, no schema change, non-design (no `design/e605-qa-engineer-core.md`; Visual Structural Assertions omitted, mode = no-design). Routed to qa-engineer, no architect: the ticket fixes every interface (one registry entry, one config entry, exact text edits), no new module, data model or API.
- Batch-lane re-baseline survey (cut time): `test/e178a-integrator-role.test.mjs` AC16 goes red when `.claude/skills/agc-qa-engineer/SKILL.md` is tracked → S10 added under `## Added during build`. `test/release-staging.test.mjs` `NON_SOURCE_DIRS` already holds `.claude/` (E603) → no scenario. Other tests outside the allowed paths that read the qa core or the role-guide registry were checked and stay green: `e20-e21-crash-resilience`, `e122-state-render-injection`, `e295`, `e308`, `e376-render-omits-tier`, `e380`, `e391` (byte caps ≤ 18500), `e407` (first Hard rules bullet kept), `e425-stop-ticket-batch` AC13/AC14 (C-QA stays last in step 6), `e431`, `e43`, `e438`, `e439`, `e440`, `e462` (comment map unchanged), `render-structure`, `subagent-templates`, `context-budget` (no qa cap), `phase-0-5-sop`. No test outside the allowed paths pins any of the five removed blocks (grep of `test/*.mjs` for each block's label: only `e329`, which is allowed).
- Resource audit: no URL, design file or external tracker in the ticket; the in-repo discussion records `docs/discussions/2026-12-16-role-guide-qa-engineer.md`, `docs/discussions/2026-12-16-stack-pack-portability.md` and `docs/discussions/2026-12-17-post-split-process-review.md` exist (recorded as `fetched`).
- No open question for the human.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E605 | qa-engineer core — register qa-engineer for role guides, cut the five craft blocks to `.claude/skills/agc-qa-engineer/SKILL.md`, process fixes 8–15, docs, agent-map citations, pins re-baselined | E604 | ~22 | `content/skill-qa-engineer.md`, `prompts/role-guide.ts`, `dist/prompts/*`, `.claude/skills/agc-qa-engineer/SKILL.md`, `.current/.config.json`, `docs/config.md`, `docs/install.md`, `docs/agent-map.md`, `CLAUDE.md`, `test/e605-*.test.mjs`, `test/fixtures/e605/**`, `test/e602-*.test.mjs`, `test/e603-*.test.mjs`, `test/e604-*.test.mjs`, `test/e329-integrator-sop-followups.test.mjs`, `test/skill-manifest.test.mjs`, `test/e469-install-path.test.mjs`, `test/e478-switch-role-install.test.mjs`, `test/e178a-integrator-role.test.mjs` | — |
