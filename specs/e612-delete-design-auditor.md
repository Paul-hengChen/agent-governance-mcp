# e612-delete-design-auditor

## Problem Statement
E611 moved the design file to spec-workshop and took every route to design-auditor out of the SOPs, but the role
still ships: its SOP, prompt and subagent template, its `tw_switch_role` / `next_role` / `dispatch_pins` enum values,
its transitions, the three baseline-selection gates only it fed (`SOURCE_CREDIBILITY_UNVERIFIED`,
`BASELINE_MANIFEST_MISSING`, `BASELINE_PROVENANCE_INCOMPLETE`) and the `pass_budget` row. E612 deletes all of it,
keeps two exit keys so a handoff written before 6.0.0 can still move to pm, and rewrites the Constitution,
coordinator, pm and reviewer-visual text and the docs that named the role.

## User Stories
- As an agc adopter, I want the served prompts, enums and templates to stop offering design-auditor, so that no agent routes to a role that no longer has a job.
- As an adopter with a handoff last written by design-auditor, I want pm to be able to take it over, so that the upgrade does not strand an in-flight feature.
- As a maintainer, I want the gates only design-auditor fed removed while the kept visual gates still fire, so that a design-armed PASS is still checked.

## Acceptance Criteria
Ticket: docs/tickets/E612.md

- S1 — design-auditor is gone from the served surface
- S2 — An old handoff left by design-auditor can still move on
- S3 — The baseline-selection gates are gone and the visual gates still fire
- S4 — Content and templates no longer name the role
- S5 — The full suite passes
- S6 — The pm core fixture expects the pm core without the Source-Credibility Gate row (`## Added during build`)
- S7 — The code-reviewer core test expects reviewer-visual's gate codes without the two BASELINE codes (`## Added during build`)

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| hint.visual-baselines-required | ``Add the Visual Baselines section to the design file (`docs/design-format.md`; spec-workshop writes it) before retrying PASS.`` | docs/tickets/E612.md change 4 |
| hint.visual-assertions-required | ``spec-workshop MUST write it in the design file (`docs/design-format.md`) and PM copy it into the spec; reviewer-visual marks each row pass/fail. Add the section before retrying PASS.`` | docs/tickets/E612.md change 4 |
| const-07.no-silent-pass | `(spec-workshop must add the section to the design file — it is NOT a silent pass-through)` | docs/tickets/E612.md change 5 |
| const-12.chain | `researcher (optional) → pm → architect (if complex) → qa-engineer → sr-engineer → code-reviewer` | docs/tickets/E612.md change 5 |
| reviewer-visual.within-threshold | `the exported baseline` (replaces "the design-auditor's baseline") | docs/tickets/E612.md change 6 |
| reviewer-visual.step-c | `(from the design file)` (replaces "(design-auditor-authored)") | docs/tickets/E612.md change 6 |
| changelog.unreleased | design-auditor is deleted, spec-workshop writes the design file, adopters delete their copy of `~/.claude/agents/design-auditor.md` (wording by sr-engineer) | docs/tickets/E612.md change 7 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `docs/design-format.md:52` ("Design-auditor is the upstream owner…") — not in the allowed paths; already on the
  fan-out manifest's 待人類決定 list.
- `.claude/skills/agc-design-extract/SKILL.md` — outside the allowed paths and outside S4's `content/` and
  `templates/` search.
- History kept unedited: `docs/postmortem-visual-fidelity-gate.md`, `docs/prompt-audit-2026-11-02.md`,
  `docs/retro-2026-12-14-gate-fire.md`, `multi-agent-scripts/*`, discussion records, ticket files, `docs/backlog.md`.
- Comment-only mentions of design-auditor in tests outside the allowed paths (`test/dispatch-log.test.mjs`,
  `test/telemetry.test.mjs`, `test/e128-orchestrator-blocked-repair.test.mjs`, `test/qa-visual-skill-split.test.mjs`,
  `test/visual-evidence-gate.test.mjs`) and the `NEXT_ROLE_ENUM` constant of `test/e394-release-sop.test.mjs` (a
  superset check, stays green).
- No schema migration, no version bump, no `docs/backlog.md` edit.

## Dependencies / Prerequisites
- E611 merged (base `d9c15366`).
- No design file (no `design` field on the ticket): no Visual Structural Assertions section. No external references
  (Resource Audit: zero hits; the `figma` hit in S3 is a fixture `## Mode` value, not a reference).
- Re-baselines (goldens, `test/context-budget.test.mjs` caps, `test/fixtures/e607/expected-core.md`) are measured by
  qa-engineer in a scratch copy with changes 5 and 6 applied before sr-engineer lands them (ticket Decisions).
- Out-of-allowed-path reds found at the cut: only `test/fixtures/e607/expected-core.md` (ticket S6). Grepped `test/`
  for `design-auditor`, `pass_budget`, `SOURCE_CREDIBILITY`, `BASELINE_MANIFEST`, `BASELINE_PROVENANCE`, the deleted
  gate helpers, registry/pipeline/transition symbols and the 16/30/15 counts.
- `docs/agent-map.md` is regenerated with `npm run agent-map` after `dist/` is rebuilt (addendum §2).

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E612-01 | qa-engineer: S1–S4 tests in `test/e612-delete-design-auditor.test.mjs` (S2 handoffs and S3 design file built in temp workspaces; `test/fixtures/e612/` only if needed); expected-red manifest `qa_reports/expected-red_e612-delete-design-auditor.txt` | none | 2 | `test/e612-*.test.mjs`, `test/fixtures/e612/**` |
| T-E612-02 | qa-engineer: load-time failures — delete the three role/gate suites; e384 and e423 drop `checkSourceCredibility` and the deleted SOP; e423 prompt count 14 | none | 5 | `test/design-auditor-volume-guard.test.mjs`, `test/baseline-manifest-gate.test.mjs`, `test/source-credibility-gate.test.mjs`, `test/e384-design-mode-declared.test.mjs`, `test/e423-spec-workshop.test.mjs` |
| T-E612-03 | qa-engineer: raw-text pins on the deleted SOP and edited lines (e391, e437, e438, e439, widget-shape-spec) | none | 5 | `test/e391-prompt-audit-stale-facts.test.mjs`, `test/e437-repo-only-paths.test.mjs`, `test/e438-origin-fenced-labels.test.mjs`, `test/e439-rationale-fenced-stories.test.mjs`, `test/widget-shape-spec.test.mjs` |
| T-E612-04 | qa-engineer: raw-text pins (pixel-perfect-design-coverage, pixel-perfect-visual-compare, skill-evolution-v3.11, e453 incl. reviewer-visual code set and role lists, feature-scope-gate) | none | 5 | `test/pixel-perfect-design-coverage.test.mjs`, `test/pixel-perfect-visual-compare.test.mjs`, `test/skill-evolution-v3.11.test.mjs`, `test/e453-served-text-v5.test.mjs`, `test/feature-scope-gate.test.mjs` |
| T-E612-05 | qa-engineer: e425, e428 coord-01 hash, e434 (hint, codes, templates 13→12, gates, steps, mapping rows), e413 pm row index, e499 pm line count | none | 5 | `test/e425-stop-ticket-batch.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/e413-pm-question-batch-inline.test.mjs`, `test/e499-batch-rebaseline.test.mjs` |
| T-E612-06 | qa-engineer: compose goldens, build-full set and constitution monolith, captured in a scratch copy with changes 5–6 | none | 5 | `test/fixtures/compose-golden/build-full-design.txt`, `test/fixtures/compose-golden/build-full-design-fd.txt`, `test/fixtures/compose-golden/build-full-nondesign.txt`, `test/fixtures/compose-golden/build-full-nondesign-fd.txt`, `test/fixtures/compose-golden/constitution-monolith.txt` |
| T-E612-07 | qa-engineer: compose goldens, build-lite set and hook-lite, same capture | none | 5 | `test/fixtures/compose-golden/build-lite-design.txt`, `test/fixtures/compose-golden/build-lite-design-fd.txt`, `test/fixtures/compose-golden/build-lite-nondesign.txt`, `test/fixtures/compose-golden/build-lite-nondesign-fd.txt`, `test/fixtures/compose-golden/hook-lite.txt` |
| T-E612-08 | qa-engineer: hook-full and coordinator monolith goldens; compose-equivalence and skill-manifest (role lists, golden) | T-E612-06, T-E612-07 | 4 | `test/fixtures/compose-golden/hook-full.txt`, `test/fixtures/compose-golden/skill-coordinator-monolith.txt`, `test/compose-equivalence.test.mjs`, `test/skill-manifest.test.mjs` |
| T-E612-09 | qa-engineer: caps — context-budget (pm, coord, constitution caps and the design vs non-design delta floor to the measured values), e516 caps, e562 index lines | none | 3 | `test/context-budget.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs`, `test/e562-agent-map-index.test.mjs` |
| T-E612-10 | qa-engineer: prompt 15→14, skill-file and template counts (e178a, e466-prompt, e481, skill-frontmatter, subagent-templates) | none | 5 | `test/e178a-integrator-role.test.mjs`, `test/e466-prompt.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/skill-frontmatter.test.mjs`, `test/subagent-templates.test.mjs` |
| T-E612-11 | qa-engineer: gate count 30→27 (error-code-contract, e26, e308, e419, e424) | none | 5 | `test/error-code-contract.test.mjs`, `test/e26-gate-stats.test.mjs`, `test/e308-single-source-tier-enum.test.mjs`, `test/e419-retired-write-mechanisms.test.mjs`, `test/e424-per-scenario-acceptance.test.mjs` |
| T-E612-12 | qa-engineer: gate and step counts, transitions and mapping rows (e431, e432, e433, e448, e462) | none | 5 | `test/e431-test-first-server-path.test.mjs`, `test/e432-judge-report-checks.test.mjs`, `test/e433-test-first-rules.test.mjs`, `test/e448-judge-evidence-checks.test.mjs`, `test/e462-stale-comments-wording.test.mjs` |
| T-E612-13 | qa-engineer: pipeline 16→15 steps and role lists (e509, e591, e592, e35-pipeline-order, e478) | none | 5 | `test/e509-batch-stop-lease.test.mjs`, `test/e591-retire-visual-round.test.mjs`, `test/e592-fold-lease-scope-codes.test.mjs`, `test/e35-pipeline-order.test.mjs`, `test/e478-switch-role-install.test.mjs` |
| T-E612-14 | qa-engineer: role lists and enums (e469, render-structure, e392, dispatch-pins, e139) | none | 5 | `test/e469-install-path.test.mjs`, `test/render-structure.test.mjs`, `test/e392-subagent-templates.test.mjs`, `test/dispatch-pins.test.mjs`, `test/e139-non-reviewer-verdict.test.mjs` |
| T-E612-15 | qa-engineer: transitions and role lists (reviewer-completed-tasks-gate, qa-flow, e446, e38 lookahead, e151 `pm:In_Progress` edge count) | none | 5 | `test/reviewer-completed-tasks-gate.test.mjs`, `test/qa-flow.test.mjs`, `test/e446-doc-writer-close.test.mjs`, `test/e38-next-role-lookahead.test.mjs`, `test/e151-resume-of-rejection-hint.test.mjs` |
| T-E612-16 | qa-engineer: e606 reviewer-visual code set (S7, title unchanged); e607 line count 88 and fixture (S6, title unchanged); eval harness map drops design-auditor | none | 4 | `test/e606-code-reviewer-core.test.mjs`, `test/e607-pm-core.test.mjs`, `test/fixtures/e607/expected-core.md`, `test/eval/lib/bundle.mjs` |
| T-E612-17 | sr-engineer: changes 1–2 — delete the SOP, prompt and template; drop design-auditor from `tools/role.ts` and every `tools/registry.ts` enum and the prompt entry; no test file | T-E612-01, T-E612-02, T-E612-10, T-E612-14 | 5 | `content/skill-design-auditor.md`, `prompts/design-auditor.ts`, `templates/claude-code-agents/design-auditor.md`, `tools/role.ts`, `tools/registry.ts` |
| T-E612-18 | sr-engineer: changes 2–3 — `NEXT_ROLE_VALUES`, `PIN_ROLES`, transitions (only the two exit keys to pm, `isAgent` rejects, comments) and the mirror table; no test file | T-E612-01, T-E612-15 | 4 | `tools/handoff-parse.ts`, `tools/fanout-manifest.ts`, `tools/transitions.ts`, `docs/qa-flow-enforcement-architecture.md` |
| T-E612-19 | sr-engineer: change 4 and `ALL_AGENT_NAMES` — three gates out of the registry, helpers out of `gates/visual.ts`, source-credibility step out of the pipeline (15 steps), two BASELINE codes out of `PASS_VISUAL_SUBGATES`, kept hints and comments reworded; no test file | T-E612-01, T-E612-05, T-E612-11, T-E612-12, T-E612-13 | 3 | `gates/registry.ts`, `gates/visual.ts`, `tools/handoff-orchestrator.ts` |
| T-E612-20 | sr-engineer: change 5 — const-01 `pass_budget` row, const-07 Baseline manifest gate and the no-silent-pass text, const-12 chain, const-13 design chain, rationale actor sites (stories at :154/:247 kept); no test file | T-E612-03, T-E612-06, T-E612-07, T-E612-08, T-E612-09 | 5 | `content/const-01-core-head.md`, `content/const-07-design-chain-gates.md`, `content/const-12-chain-r10-s4.md`, `content/const-13-design-chain-s4.md`, `content/constitution-rationale.md` |
| T-E612-21 | sr-engineer: change 6 and the adapter line of change 7 — coord-01 `pass_budget` clause, coord-03 row, pm Source-Credibility Gate row, reviewer-visual three rows and two word swaps, adapter build-roles line; no test file | T-E612-04, T-E612-05, T-E612-08, T-E612-09, T-E612-16 | 5 | `content/coord-01-core-head.md`, `content/coord-03-core-fallback.md`, `content/skill-pm.md`, `content/skill-reviewer-visual.md`, `templates/agent-adapters/claude.md` |
| T-E612-22 | sr-engineer: change 7 docs — CLAUDE.md (14 prompts, list, 15-step, build roles), CONTRIBUTING 15-step, README, architecture, install (+ upgrade section notice); no test file | T-E612-17, T-E612-19 | 5 | `CLAUDE.md`, `CONTRIBUTING.md`, `README.md`, `docs/architecture.md`, `docs/install.md` |
| T-E612-23 | sr-engineer: `npm run build`, commit `dist/` (deleted prompt output removed); no test file | T-E612-17, T-E612-18, T-E612-19 | 3 | `dist/prompts/*`, `dist/tools/*`, `dist/gates/*` |
| T-E612-24 | sr-engineer: `docs/config.md:572`, CHANGELOG `[Unreleased]` notice, `npm run agent-map` + hand citations (`check:agent-map` exit 0); full suite green (S5); no test file | T-E612-20, T-E612-21, T-E612-22, T-E612-23 | 3 | `docs/config.md`, `CHANGELOG.md`, `docs/agent-map.md` |
