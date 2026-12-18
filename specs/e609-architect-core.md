# e609-architect-core

## Problem Statement
The bundled architect SOP (`content/skill-architect.md`, 90 lines) still mixes agc's process with this maintainer's
craft (Persona, Sequence Diagram and Decision Records bullets, the six Visual Harness sub-bullets, the Pre-build
reachability self-check, the worked example), carries a visual-harness duty architect no longer owns (the Task
ordering rule, step 4a and its escalation row), cross-checks external references against the spec's
*Dependencies / Prerequisites* instead of the handoff's `external_refs` ledger, and reads acceptance criteria from the
spec instead of the ticket's scenarios. This ticket registers architect for role guides (load step 2), cuts the core
to 46 lines of process, moves the craft verbatim to this repository's `.claude/skills/agc-architect/SKILL.md` (the
Visual Harness sub-bullets go to the end of `.claude/skills/agc-qa-engineer/SKILL.md`, with the W8e threshold line),
adds the `baseline unreachable` route, and updates config, docs, the agent map and the tests that pin the old text.
Not released on its own: ships with 6.0.0.

## User Stories
- As an adopter running architect, I want the served architect SOP to hold only agc's process, so that my own craft comes from my role guide and never conflicts with a bundled one.
- As architect, I want to read external references from the `external_refs` ledger and scenarios from the ticket file, so that my checks use the same records pm and the server use.
- As this repository's maintainer, I want the removed craft kept verbatim in this repository's role guides, so that nothing I relied on is lost.

## Acceptance Criteria
Ticket: docs/tickets/E609.md

- S1 — The architect core keeps only process
- S2 — architect is served as core plus role guide
- S3 — The removed craft is this repository's role guides, served by the host
- S4 — The full suite passes
- S5 — The role guide bodies hold the moved craft
- S6 — The integrator test expects the sr-engineer, qa-engineer, code-reviewer, pm and architect role guides as the only tracked paths under .claude/ (`## Added during build`)

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| arch.schema-head | `Every architecture artifact MUST contain these H2 sections; sections your role guide adds may go before, between or after them:` | docs/tickets/E609.md change 5 |
| arch.matrix-bullet | change 4 Matrix bullet, verbatim | docs/tickets/E609.md change 4 |
| arch.gate-precondition | change 4 Gate precondition sub-bullet, verbatim | docs/tickets/E609.md change 4 |
| arch.co-location | change 4 Reach-hook co-location rule sub-bullet, verbatim | docs/tickets/E609.md change 4 |
| arch.without-architect | change 4 Without architect sub-bullet, verbatim | docs/tickets/E609.md change 4 |
| arch.deferred-resources | change 10 Deferred Resources bullet, verbatim | docs/tickets/E609.md change 10 |
| arch.step2 / step3 / step4 / step5 | changes 11, 10 and 5 step text, verbatim | docs/tickets/E609.md changes 5, 10, 11 |
| arch.row-unreachable | pending note `Architect blocked: baseline '<id>' — the product cannot be driven into its capture state` (row `baseline unreachable`, Blocked, `human`) | docs/tickets/E609.md change 5 |
| arch.call-shape | change 5 call-shape line, verbatim | docs/tickets/E609.md change 5 |
| qa-guide.diff-threshold | change 7 `Diff library + threshold` line (W8e), verbatim | docs/tickets/E609.md change 7 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The CHANGELOG entry and release (6.0.0 ships once every R40 role is split).
- The ticket `design` field and the `## Visual Baselines` `threshold` column the new text names — E611.
- Constitution §7's R48 exception (`content/const-15-core-tail.md`) — E610.
- `templates/claude-code-agents/architect.md`, `test/eval/scenarios.mjs` — unchanged.
- Renaming the e178a AC16 test title — integrator's open item, not this ticket.
- `docs/architecture.md:256` — not in the allowed paths.
- `CLAUDE.md`: it names no role-guide role list today, so it is not edited unless the build finds one.
- Any file outside the ticket's `allowed paths` plus `specs/e609-*.md`, `.current/e609/**`, `qa_reports/`, `review_reports/` and the S6 re-baseline `test/e178a-integrator-role.test.mjs`.

## Dependencies / Prerequisites
- E608 merged (`integ/e601-e622` merged to `main`, PR #415, `51421562`); E603 to E607 are in this base, so `content/skill-architect.md` holds E603's Per-region structural numbers wording and `.claude/skills/agc-qa-engineer/SKILL.md` exists.
- Line numbers in the ticket verified against `content/skill-architect.md` at this base (90 lines, same text as `6c59c6ff`). Result: 46 lines (ticket change 6).
- Classification: content/docs change plus one registry entry, no schema change, non-design (no `design/e609-architect-core.md`; Visual Structural Assertions omitted, mode = no-design). Routed to qa-engineer (no architect: no new module, data model or cross-cutting API).
- `docs/agent-map.md` is a shared generated file owned by this lane in wave 9 (the only wave-9 lane). Its `content/skill-architect.md:` citations (`:72` at the Problem Statement line and the role entry, `:74`, `:78`, `:12-27`) are updated by hand per change 9; the generated Prompts block does not change; `npm run check:agent-map` must exit 0.
- Batch-lane re-baseline found at the cut: `test/e178a-integrator-role.test.mjs` AC16 (manifest line 119) — added as ticket S6, assigned to qa-engineer. Survey of other tests outside the allowed paths that name architect, `roleGuides`, the registered-role list or architect SOP text found none that turns red: `render-structure` (zero glue findings for every role; architect's remaining rationale fence is symmetric), `context-budget` (step-1 partial line only, no architect cap), `e433` (step 7, kept), `e453` (no gate codes in the architect text), `skill-evolution-v3.11` (no `next_role:` colon token), `subagent-templates` and `skill-frontmatter` (`opus` front matter kept), `release-staging` (`.claude/` already non-source), `teamwork-lite`, `e394`, `e446`, `e118` (other roles' Persona).
- Resource audit: no URL, design file or external tracker reference in the ticket; the cited documents are in-repo discussion records (`docs/discussions/2026-12-16-role-guide-architect.md`, `docs/discussions/2026-12-16-stack-pack-portability.md`, `docs/discussions/2026-12-17-post-split-process-review.md`). `external_refs` omitted.
- Tasks (`.current/e609/tasks.md`, each within `task_size` ≤ 5 files): qa-engineer T-E609-01 (S1–S3 tests, fixtures, expected-red manifest), 02 (architect text pins and the e605 fixture), 03 (registered-role recomputations and e178a S6); sr-engineer T-E609-04 (core cut, registration, build), 05 (role guides, config), 06 (docs, agent map, full suite). sr-engineer tasks touch no test file (Constitution §2).
- No open question for the human.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E609-01 | qa-engineer: S1, S2, S3 tests in `test/e609-architect-core.test.mjs`; fixtures `test/fixtures/e609/architect-body.txt` and `qa-guide-tail.txt` (for S5's command), the removed/deleted-text fixture (changes 2 and 3) and the expected 46-line core; expected-red manifest `qa_reports/expected-red_e609-architect-core.txt` | none | 5 | `test/e609-*.test.mjs`, `test/fixtures/e609/**` |
| T-E609-02 | qa-engineer: re-pin architect text per Test impact — phase-0-5 (Matrix bullet, Gate precondition, co-location wording; Visual Harness labels, Task ordering rule, 4a, Pre-build self-check removed or inverted), e438 (step-4a site and Per-region site dropped), e439 (site 3 and AC-E439-3 seam dropped), e603 S3 (architect half deleted), e605 `role-guide-body.txt` (one blank line plus the six change 7 sub-bullets appended) | none | 5 | `test/phase-0-5-sop.test.mjs`, `test/e438-origin-fenced-labels.test.mjs`, `test/e439-rationale-fenced-stories.test.mjs`, `test/e603-*.test.mjs`, `test/fixtures/e605/**` |
| T-E609-03 | qa-engineer: add `skill-architect.md` / `architect` to the registered-role sets in skill-manifest, e469 `rawComposed`, e478 `rawSop`; e178a AC16 expected value per S6 (title unchanged) | none | 4 | `test/skill-manifest.test.mjs`, `test/e469-install-path.test.mjs`, `test/e478-switch-role-install.test.mjs`, `test/e178a-integrator-role.test.mjs` |
| T-E609-04 | sr-engineer: cut `content/skill-architect.md` per changes 2–6 and 10–12 (46 lines); register `architect` with load step 2 in `prompts/role-guide.ts`; `npm run build`; no test file | T-E609-01, T-E609-02, T-E609-03 | 3 | `content/skill-architect.md`, `prompts/role-guide.ts`, `dist/prompts/*` |
| T-E609-05 | sr-engineer: write `.claude/skills/agc-architect/SKILL.md` (change 7 front matter, four blocks verbatim); append the six Visual Harness sub-bullets with the W8e line to `.claude/skills/agc-qa-engineer/SKILL.md`; add the `architect` `roleGuides` entry; S5 command exits 0; no test file | T-E609-04 | 3 | `.claude/skills/agc-architect/SKILL.md`, `.claude/skills/agc-qa-engineer/SKILL.md`, `.current/.config.json` |
| T-E609-06 | sr-engineer: docs per change 8 (`docs/config.md` role lists and override list, `docs/install.md`); agent map per change 9 by hand; `npm run check:agent-map`; full suite green (S4); no test file | T-E609-05 | 3 | `docs/config.md`, `docs/install.md`, `docs/agent-map.md` |
