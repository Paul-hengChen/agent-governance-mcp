# e606-code-reviewer-core

## Problem Statement
E602 built the role-guide mechanism (`prompts/role-guide.ts` registry, `roleGuides` in `.current/.config.json`),
and E603 and E605 cut sr-engineer and qa-engineer to their cores. code-reviewer is still served as one bundled file
that mixes agc's process with this maintainer's craft (Persona, the "Recommended (not enforced)" bullet, the
coverage sentence), its step 6a still prefers a workspace `.current/skill-reviewer-visual.md` over the bundled
sub-skill, and the post-split process review found faults in both the code-reviewer core (Clean context, Artifact,
the `REPRO_MANIFEST_MISSING` claim rejection, step 5c, the step 6 checkpoint, the verdict and design-defect routes,
no Integrator merge-review row) and `content/skill-reviewer-visual.md` (state writes, carry-forward Step B0,
`impl path`, threshold source, error-table routing). This ticket registers code-reviewer for role guides, moves the
craft to this repository's role guide, applies the process fixes to both files, and adds the new quote site to the
error-code mapping comment (changes 1–12 of the ticket).

## User Stories
- As an adopter, I want the code-reviewer role served as agc's core SOP plus my own role guide, so that my review craft replaces the maintainer's without forking agc's process.
- As a code-reviewer agent, I want the core to say what to do when my claim is rejected `REPRO_MANIFEST_MISSING`, how to checkpoint, which two reports I write, and where a design defect goes, so that I never improvise a state write.
- As a code-reviewer agent on a design feature, I want the visual sub-skill read only from the install and to record findings without writing state, so that step 9 is the one place a visual rejection or design-defect stop is written.
- As the integrator, I want a code-reviewer row for a merge review, so that a merge review never runs the full SOP or writes state.
- As this repository's maintainer, I want the removed craft kept verbatim in `.claude/skills/agc-code-reviewer/SKILL.md`, so that this repo's code-reviewer keeps its rules.

## Acceptance Criteria
Ticket: docs/tickets/E606.md

- S1 — The code-reviewer core keeps only process
- S2 — code-reviewer is served as core plus role guide
- S3 — The removed text is this repository's role guide, served by the host
- S4 — The visual sub-skill is read only from the install
- S5 — The full suite passes
- S6 — code-reviewer's claim, checkpoint, reports and design defects follow the review's rulings
- S7 — The integrator's merge review is a row of the code-reviewer core
- S8 — reviewer-visual records findings and leaves the writes to code-reviewer
- S9 — The error-code mapping names the new quote site
- S10 — The role guide body equals the removed text
- S11 — The integrator test expects the sr-engineer, qa-engineer and code-reviewer role guides as the only tracked paths under .claude/ (`## Added during build`, batch-lane re-baseline)

Notes for the chain:
- Tests may not read tracked docs (`test/e538-no-doc-reads.test.mjs`) or git history (`test/render-structure.test.mjs`, T-E77-02): the expected removed text lives in `test/fixtures/e606/`, and the role guide body is checked by S10's command against `test/fixtures/e606/role-guide-body.txt`.
- S5 and S10 are command-verified (no test); S9 names the existing `test/error-code-contract.test.mjs` c12 test. code-reviewer runs them verbatim. S5's suite runs per `docs/lane-protocol-addendum.md` §3.
- Every re-baseline of an existing pin goes to qa-engineer (Constitution §2 *Test ownership*), never to sr-engineer: the code-reviewer pins (`e118` AC5 + byte cap, `e557` S1 / `CR_ROUNDS_LINE` / S6 caps, `e556` `SOP.artifact` + cap, `e499` S5, `ac-execution` 6 data rows), the reviewer-visual pins (`e434` AC2 / AC5 / AC10 — old and new 6a kept as two constants, `e453` code sets and `rv.row_*`, `e437` multi-value sentence, `pixel-perfect-visual-compare`, `qa-visual-skill-split`), the mapping pin (`e462` `FROZEN_REG_MAPPING_COMMENT`; `error-code-contract` only if a fixed list needs the row), the E602–E605 expectations of `roleGuides`, the docs and the registry role list (code-reviewer added, nothing else), `skill-manifest` / `e469` / `e478` if they do not derive the core heading block from the registry, and `test/e178a-integrator-role.test.mjs` AC16 (S11; title unchanged).
- Byte caps: re-baseline each cap and its comment to the measured size after the sr-engineer build (ticket Test impact); qa writes the cap tests against the expected size and the measured value is confirmed when T-E606-07 lands.
- `docs/agent-map.md` is a shared artifact (`docs/lane-protocol-addendum.md` §2) owned by this lane in wave 6 (the only wave-6 lane). Its `content/skill-code-reviewer.md:14,17-19,17-20,18,20,22-33,25,28,78-79` citations are moved by hand to the lines now holding the same text; an sr-engineer task, `npm run check:agent-map` exit 0. No Rulings index line is added (R37 and R80 are already in it).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| cr.role-guide-checks | ``Role guide checks: run every check your role guide lists on the tests and the diff; each failed check is a finding at the tier the role guide gives it, `required` when it gives none; if it lists none, skip this.`` | docs/tickets/E606.md Context change 3 (R4) |
| cr.performance | the Performance line ending `This is review for *obvious* regressions only.` | docs/tickets/E606.md Context change 4 (R7) |
| cr.step6a | the new step 6a line quoted in the ticket (install path only) | docs/tickets/E606.md Context change 5 (R3) |
| cr.clean-context | ``; and, when step 6a applies, `design/<feature>.md`, the visual checks' records from your own suite run and the images `skill-reviewer-visual` has you read`` | docs/tickets/E606.md Context change 9 (finding R4) |
| cr.artifact | the three Artifact lines quoted in the ticket | docs/tickets/E606.md Context change 9 (finding R3) |
| cr.step2-repro | ``Rejected `REPRO_MANIFEST_MISSING` (a bug ticket whose reproduction manifest `qa_reports/expected-red_<feature>.txt` does not exist yet) → STOP: write no state and reply with the rejection line in place of the Output rule reply, so the coordinator dispatches sr-engineer again.`` | docs/tickets/E606.md Context change 9 (finding R1, R32) |
| cr.step5c | `pm's cut-approving `pm:In_Progress` write, or the ticket file or design file that carries the human's ruling.` | docs/tickets/E606.md Context change 9 (R44) |
| cr.step6-checkpoint | ``checkpoint first (`tw_update_state(status=In_Progress, agent_id="code-reviewer", pending_notes=["checkpoint: awaiting suite"])`)`` | docs/tickets/E606.md Context change 9 (finding R2) |
| cr.step9 | the step 9 line quoted in the ticket | docs/tickets/E606.md Context change 9 (R80, R35) |
| cr.scenario-defect | the scenario defect situation cell quoted in the ticket | docs/tickets/E606.md Context change 9 (R80) |
| cr.design-defect | the design defect row and the Design defect row bullet quoted in the ticket | docs/tickets/E606.md Context change 9 (R80) |
| cr.integrator-dispatch | the `## Integrator dispatch` section (heading, sentence and one-row table) quoted in the ticket | docs/tickets/E606.md Context change 10 (R37, I3) |
| rv.change-11 | every replacement text of change 11 at its anchor | docs/tickets/E606.md Context change 11 (R31, R34, R35, R53, R54, R80, Q3/R24, W8f/R56, X1/R83) |
| reg.repro-row | `//   REPRO_MANIFEST_MISSING          skill-code-reviewer.md, skill-qa-engineer.md, skill-sr-engineer.md` | docs/tickets/E606.md Context change 12 (R32) |
| guide.cr-frontmatter | front matter `name: agc-code-reviewer` and a `description` naming it the code-reviewer role guide of this repository for agc's `roleGuides` | docs/tickets/E606.md Context change 7 (R6); exact description wording authored by sr-engineer, following `.claude/skills/agc-qa-engineer/SKILL.md` |
| docs.cr-registered | the `docs/config.md`, `docs/install.md`, `CLAUDE.md` sentences that name the roles served as core plus role guide, with code-reviewer added; the `docs/config.md` override list without `.current/skill-reviewer-visual.md` and its `skill-reviewer-visual.md` bullet | docs/tickets/E606.md Context change 8 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Step A.0 of `content/skill-reviewer-visual.md` (`:14-16`, finding R16, E611 change 7) and its `:10`, `:67`, `:98-100` (E612 change 6).
- The integrator's brief naming the merge-review row (`content/skill-integrator.md`, finding I3).
- The server's carry-forward exception and hints (`gates/visual.ts`, R34) and every error code (unchanged).
- `templates/claude-code-agents/code-reviewer.md`, `templates/claude-code-agents/reviewer-visual.md`, `content/coord-05-core-visual-drift.md`, Constitution §6's `git stash` line (unchanged, R1).
- Renaming the `test/e178a-integrator-role.test.mjs` AC16 title (E603 S8 and E605 S10 quote it; integrator suggests a later rename).
- CHANGELOG, version bump and `docs/backlog.md` done-marking (release / integrator bookkeeping; 6.0.0 ships after every R40 role is split, R39).
- Any file outside the ticket's `allowed paths` plus `specs/e606-*.md`, `.current/e606/**`, `qa_reports/`, `review_reports/`, except the S11 re-baseline of `test/e178a-integrator-role.test.mjs`.

## Dependencies / Prerequisites
- E605 merged into `integ/e601-e622` (base `main` `b9460c36`, PR #412). E601 and E603 edit `content/skill-code-reviewer.md` first without changing its line count; every site is located by the text quoted in the ticket.
- Classification: content/prompt-registry/docs change plus one comment line in `gates/registry.ts`, no schema change, non-design (no `design/e606-code-reviewer-core.md`; Visual Structural Assertions omitted, mode = no-design). Routed to qa-engineer, no architect: the ticket fixes every interface (one registry entry, one config entry, exact text edits), no new module, data model or API.
- Batch-lane re-baseline survey (cut time): `test/e178a-integrator-role.test.mjs` AC16 goes red when `.claude/skills/agc-code-reviewer/SKILL.md` is tracked → S11 added under `## Added during build` (e606 is the only wave-6 lane; e178a is not a forbidden token nor a shared artifact). `test/release-staging.test.mjs` `NON_SOURCE_DIRS` already holds `.claude/` (E603) → no scenario. Tests outside the allowed paths that read the two SOPs stay green per the ticket's Test impact survey, spot-checked at cut time: `e258a` (Comment discipline kept), `e380` (PASS row kept), `e416` (tiers kept), `e424` AC12 (step 8 kept), `repro-first-gate` S3 (Expected-Red Diff branch kept), `e391` (one install-path pointer in code-reviewer, none left in reviewer-visual), `e425`, `e426`, `e433` (insert follows the test-author list; new rows follow the contract defect row; "Adversarial" pinned only in the template), `e360`, `e438`, `e439`, `e393`, `widget-shape-spec`, `skill-evolution-v3.11`, `e448`, `render-structure`, `subagent-templates`, `compose-equivalence` and the compose goldens (no code-reviewer or reviewer-visual text), `context-budget` (no cap on either file). No test outside the allowed paths pins "Recommended (not enforced)", "micro-benchmarking", "Coverage: ≥ 80%", `.current/skill-reviewer-visual.md`, `user-supplied baseline` or the reviewer-visual `impl path` sites except allowed ones (`e451`, `e452` use `impl path` only as a design-file column header, not SOP text).
- Resource audit: no URL, design file or external tracker in the ticket; the in-repo discussion records `docs/discussions/2026-12-16-role-guide-code-reviewer.md`, `docs/discussions/2026-12-16-stack-pack-portability.md`, `docs/discussions/2026-12-16-role-guide-qa-engineer.md` and `docs/discussions/2026-12-17-post-split-process-review.md` exist (recorded as `fetched`).
- No open question for the human.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E606 | code-reviewer core — register code-reviewer for role guides, cut the three craft blocks to `.claude/skills/agc-code-reviewer/SKILL.md`, step 6a install-only, process fixes 9–10, reviewer-visual fixes 11, mapping row 12, docs, agent-map citations, pins re-baselined | E605 | ~30 | `content/skill-code-reviewer.md`, `content/skill-reviewer-visual.md`, `prompts/role-guide.ts`, `dist/prompts/*`, `gates/registry.ts`, `dist/gates/*`, `.claude/skills/agc-code-reviewer/SKILL.md`, `.current/.config.json`, `docs/config.md`, `docs/install.md`, `docs/agent-map.md`, `CLAUDE.md`, `test/e606-*.test.mjs`, `test/fixtures/e606/**`, `test/e602-*.test.mjs`, `test/e603-*.test.mjs`, `test/e604-*.test.mjs`, `test/e605-*.test.mjs`, `test/e118-reviewer-ac-completeness.test.mjs`, `test/e557-short-review-report.test.mjs`, `test/e556-fields-schema.test.mjs`, `test/e499-batch-rebaseline.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/ac-execution.test.mjs`, `test/e453-served-text-v5.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/error-code-contract.test.mjs`, `test/e437-repo-only-paths.test.mjs`, `test/pixel-perfect-visual-compare.test.mjs`, `test/qa-visual-skill-split.test.mjs`, `test/skill-manifest.test.mjs`, `test/e469-install-path.test.mjs`, `test/e478-switch-role-install.test.mjs`, `test/e178a-integrator-role.test.mjs` | — |
