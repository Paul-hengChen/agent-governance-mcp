# e611-design-file

## Problem Statement
After a spec-workshop session a design source has no carrier: a ticket may not hold a design-tool URL, the ticket
format has no design field, and the coordinator detects a design source only in the prompt, ticket or attached files,
so design-auditor is in practice never started. This ticket makes spec-workshop the writer of `design/<name>.md`: it
adds the design format (`docs/design-format.md`), the ticket `design` field with its checker, the spec-workshop
Outputs bullet, routes every design gap (pm, sr-engineer, coordinator) to the human, makes reviewer-visual take its
baselines from `## Visual Baselines`, keeps the extraction method as this repository's `agc-design-extract` skill, and
moves the agent-map citations. design-auditor, its SOP and its gates stay until E612. Not released on its own: ships
with 6.0.0.

## User Stories
- As spec-workshop, I want a documented design format and a ticket `design` field, so that the design file I write with the human reaches the chain.
- As pm, sr-engineer and the coordinator, I want a design gap to stop to the human, so that nobody fills a design value the human never ruled.
- As reviewer-visual, I want the baselines from the design file's `## Visual Baselines` table, so that baseline identity is frozen at the cut.
- As this repository's maintainer, I want the design-extraction method kept as a repository skill, so that spec-workshop's extraction subagents keep it after E612.

## Acceptance Criteria
Ticket: docs/tickets/E611.md

- S1 — check-tickets checks the design field and the files the design file lists
- S2 — The design format has the kept sections only
- S3 — Design gaps stop to the human and the design file is named by the ticket
- S4 — reviewer-visual takes its baselines from Visual Baselines
- S5 — The extraction method is kept in this repository
- S6 — The full suite passes
- S7 — The sr-engineer core test expects the visual structure unspecified row to name human (`## Added during build`)
- S8 — The pm core test expects the change 3 text (`## Added during build`)
- S9 — The integrator test expects the design-extract skill among the tracked paths under .claude/ (`## Added during build`)

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| ticket.design-row | change 2 `design` field-table row, verbatim | docs/tickets/E611.md change 2 |
| ticket.design-resolve | `The paths of a \`design\` field and of the design file it names are resolved from the directory the checker runs in, the repository root.` | docs/tickets/E611.md change 2 |
| template.design-entry | `- design: leave empty unless the work has a design source; then design/<name>.md, or ignored when the human ruled the source ignorable.` | docs/tickets/E611.md change 2 |
| check.design-value | `design "<value>" is not empty, ignored or design/<name>.md` | docs/tickets/E611.md change 2 |
| check.design-missing | `design file <path> does not exist` | docs/tickets/E611.md change 2 |
| check.design-listed-missing | `design file <design path>: <column> <path> does not exist` | docs/tickets/E611.md change 2 |
| pm.vsa-copy | `copy the design file's \`## Visual Structural Assertions\` table` | docs/tickets/E611.md change 3 |
| pm.step2-source | `(written by spec-workshop and named in the ticket's \`design\` field)` | docs/tickets/E611.md change 3 |
| pm.step2-no-design-value | change 3 "Add entries yourself only for strings that carry no design value …" sentences, verbatim | docs/tickets/E611.md change 3 |
| pm.step8-design | `When the ticket's \`design\` field points to a design file, \`active_feature\` is that file's name without \`design/\` and \`.md\`.` | docs/tickets/E611.md change 3 |
| pm.bugfix | `with architect skipped` | docs/tickets/E611.md change 3 |
| sr.row-visual | `visual structure unspecified` row, `next_role` cell `human` | docs/tickets/E611.md change 4 |
| coord.row18 | change 5 routing row, verbatim | docs/tickets/E611.md change 5 |
| coord.detection | change 5 *Design-source detection* paragraph, verbatim, incl. `No design file for this design source — start the \`spec-workshop\` prompt first.` | docs/tickets/E611.md change 5 |
| sw.design-bullet | change 6 **Design file** Outputs bullet, verbatim | docs/tickets/E611.md change 6 |
| rv.step-a0 | change 7 Step A.0 paragraph, verbatim | docs/tickets/E611.md change 7 |
| design-format.* | change 1 section definitions (Mode … Asset manifest), the Visual Baselines and Visual Structural Assertions headers | docs/tickets/E611.md change 1 |
| design-extract.front | `name: agc-design-extract` and a `description` per change 8 | docs/tickets/E611.md change 8 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Deleting design-auditor, its SOP, prompt, template, gates, transitions and the pm Source-Credibility Gate row — E612.
- Commit rules for the design file, export instructions, the `agc feature start` design-file check, new agent-map flow entries and Rulings index lines — E622.
- `scripts/check-tickets.mjs` (unchanged); the module exports of `tools/ticket-file.ts` (unchanged).
- `roleGuides` registration of `agc-design-extract` (not added).
- The CHANGELOG entry and release (6.0.0).
- Any file outside the ticket's `allowed paths` plus `specs/e611-*.md`, `.current/e611/**`, `qa_reports/`, `review_reports/` and the S7–S9 re-baselines `test/e603-sr-engineer-core.test.mjs`, `test/e607-pm-core.test.mjs`, `test/fixtures/e607/expected-core.md`, `test/e178a-integrator-role.test.mjs`.

## Dependencies / Prerequisites
- E609 merged (`main` at `3af4ad8d`, PR #416); E601 (stack field gone), E603, E606, E607 are in this base. `content/skill-pm.md` is the 89-line E607 core; the change 3 sites hold the quoted text (lines 27, 43, 49, 51). `content/skill-sr-engineer.md:33` is the `visual structure unspecified` row. `content/coord-01-core-head.md:18,74,76`, `content/skill-spec-workshop.md` (44 lines, Ticket files bullet before Wave table) and reviewer-visual Step A.0 hold the ticket's quoted text.
- Classification: content/docs change plus one checker extension in `tools/ticket-file.ts`; no schema change, no new module, non-design (no `design/e611-design-file.md`; Visual Structural Assertions omitted, mode = no-design). Routed to qa-engineer (no architect).
- Decisions recorded in the ticket's `## Decisions made during the work`: S3's pm check covers the change 3 sites (the Source-Credibility row stays until E612); step 8's sentence goes before "Loop counters:"; the design check sits in `runCheckTicketsCli` after each file's parse.
- Shared generated files (addendum §2) owned by this lane in wave 10 (the only wave-10 lane): `content/**` (the five content files), `test/fixtures/compose-golden/skill-coordinator-monolith.txt`, `test/context-budget.test.mjs`, `docs/agent-map.md` (citations by hand per change 9; `npm run check:agent-map` exit 0).
- Batch-lane re-baselines found at the cut, each outside the allowed paths, owned by no other wave-10 lane, not a forbidden token, not a shared artifact: S7 `test/e603-sr-engineer-core.test.mjs`, S8 `test/e607-pm-core.test.mjs` + `test/fixtures/e607/expected-core.md`, S9 `test/e178a-integrator-role.test.mjs` (test titles unchanged). Survey of other outside tests: `qa-flow` T-E53-03(e) tests the transition, not the SOP text (unchanged until E612); `e606` S8 keeps the Step A.0 error row and the gate-code set (Step A.0 quotes no code after change 7, the table rows still do); `e437` site 7 and `e438` anchor on the kept heading and "(§3 builder ≠ judge provenance.)"; `e453`, `e480`, `e481`, `e497` do not read the changed spans; `pixel-perfect-visual-compare` reads `content/skill-design-auditor.md` (unchanged).
- Measured values (context-budget pm/spec-workshop/bundle caps, e428 hashes, e462 lines, e516 caps, e562 count 45, compose golden) are computed by qa-engineer from the ticket's verbatim change text applied to a scratch copy, as earlier lanes did.
- Resource audit: no URL, design file or external tracker reference in the ticket ("design-tool URL", "Figma URL" appear only as class names and quoted test text); cited records are in-repo (`docs/discussions/2026-12-17-role-guide-design-auditor.md`, `docs/discussions/2026-12-17-post-split-process-review.md`). `external_refs` omitted.
- Tasks (`.current/e611/tasks.md`, each within `task_size` ≤ 5 files / 300 lines). qa-engineer T-E611-01..07 come first; sr-engineer T-E611-08..11 touch no test file (Constitution §2).
- No open question for the human.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E611-01 | qa-engineer: S1 fixture repository root, the five ticket files (`design: design/demo.md`, `ignored`, `design/gone.md`, `specs/demo.md`, `design/broken.md`) | none | 5 | `test/fixtures/e611/repo/tickets/design-ok.md`, `test/fixtures/e611/repo/tickets/design-ignored.md`, `test/fixtures/e611/repo/tickets/design-gone.md`, `test/fixtures/e611/repo/tickets/design-wrong.md`, `test/fixtures/e611/repo/tickets/design-broken.md` |
| T-E611-02 | qa-engineer: S1 design-side fixtures (demo design file with an existing baseline and asset; broken design file listing one missing baseline and one missing asset) and S5's `design-extract-body.txt` (change 8 body, R91 rewrites applied) | none | 5 | `test/fixtures/e611/repo/design/demo.md`, `test/fixtures/e611/repo/design/demo/home.png`, `test/fixtures/e611/repo/design/demo/assets/logo.svg`, `test/fixtures/e611/repo/design/broken.md`, `test/fixtures/e611/design-extract-body.txt` |
| T-E611-03 | qa-engineer: S1, S3, S4 tests in `test/e611-design-file.test.mjs` (S2, S5, S6 are command-verified); expected-red manifest `qa_reports/expected-red_e611-design-file.txt` covering T-E611-03..07 | T-E611-01, T-E611-02 | 1 | `test/e611-*.test.mjs` |
| T-E611-04 | qa-engineer: S7–S9 re-baselines — e603 EXPECTED_CORE row next_role `human`; e607 expected-core fixture per change 3 and S7 Bugfix string `with architect skipped. Bugfix mode`; e178a AC16 expected list gains `.claude/skills/agc-design-extract/SKILL.md` (sorted); titles unchanged | none | 4 | `test/e603-sr-engineer-core.test.mjs`, `test/e607-pm-core.test.mjs`, `test/fixtures/e607/expected-core.md`, `test/e178a-integrator-role.test.mjs` |
| T-E611-05 | qa-engineer: raw-text pins per Test impact — e423 AC13 (coord-01 sentences per change 5), e426 `FROZEN.SR_ESCALATION` row next_role, qa-visual-skill-split Step A.0 (Visual Baselines, no Source manifest, design source), repro-first-gate pm Bugfix string; e455 only if a problem-line set moves | none | 5 | `test/e423-spec-workshop.test.mjs`, `test/e426-ticket-scenarios-fixed.test.mjs`, `test/qa-visual-skill-split.test.mjs`, `test/repro-first-gate.test.mjs`, `test/e455-ticket-checker-strict.test.mjs` |
| T-E611-06 | qa-engineer: ticket-format and whole-file pins — e422-ticket-file field list and optional fields gain `design`; e422-ticket-format-doc template with empty `design:`; e428 spec-workshop and coord-01 hashes; e462 spec-workshop lines; e445 Outputs section | none | 5 | `test/e422-ticket-file.test.mjs`, `test/e422-ticket-format-doc.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/e445-spec-workshop-questioning.test.mjs` |
| T-E611-07 | qa-engineer: counts, caps and golden — e516 Outputs section and caps; e562 spec-workshop 45 lines and pm step 2 text; skill-manifest + compose golden `skill-coordinator-monolith.txt` (coord-01); context-budget pm, spec-workshop and teamwork bundle caps to measured size | none | 5 | `test/e516-spec-workshop-git-grant.test.mjs`, `test/e562-agent-map-index.test.mjs`, `test/skill-manifest.test.mjs`, `test/fixtures/compose-golden/skill-coordinator-monolith.txt`, `test/context-budget.test.mjs` |
| T-E611-08 | sr-engineer: change 2 — `design` field in `tools/ticket-file.ts` (TicketFieldKind, TICKET_FIELDS after `source`, parse value check, `runCheckTicketsCli` file checks; exports unchanged), `docs/ticket-format.md` row and resolve sentence, `templates/ticket.md` line and entry; `npm run build`; no test file | T-E611-03, T-E611-06 | 4 | `tools/ticket-file.ts`, `docs/ticket-format.md`, `templates/ticket.md`, `dist/tools/*` |
| T-E611-09 | sr-engineer: change 1 `docs/design-format.md` (S2 command exits 0) and change 8 `.claude/skills/agc-design-extract/SKILL.md` (S5 command exits 0); no test file | T-E611-02, T-E611-04 | 2 | `docs/design-format.md`, `.claude/skills/agc-design-extract/SKILL.md` |
| T-E611-10 | sr-engineer: changes 3–7 in place — pm (VSA bullet, step 2, step 8 sentence before "Loop counters:", Bugfix mode; 89 lines kept), sr row next_role `human`, coord-01 row 18 and the merged :74/:76 paragraph, spec-workshop Design file bullet, reviewer-visual Step A.0 paragraph; no test file | T-E611-03, T-E611-04, T-E611-05, T-E611-06, T-E611-07 | 5 | `content/skill-pm.md`, `content/skill-sr-engineer.md`, `content/coord-01-core-head.md`, `content/skill-spec-workshop.md`, `content/skill-reviewer-visual.md` |
| T-E611-11 | sr-engineer: change 9 agent-map citations by hand (spec-workshop `:32` on down +1, other moved lines); `npm run check:agent-map` exit 0; full suite green (S6); no test file | T-E611-08, T-E611-09, T-E611-10 | 1 | `docs/agent-map.md` |
