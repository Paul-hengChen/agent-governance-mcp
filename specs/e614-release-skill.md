# e614-release-skill

## Problem Statement
agc stops governing releases (discussion `docs/discussions/2026-12-17-role-guide-release-engineer.md`, R7). This
repository still ships through its own GitHub Actions `Release` workflow, whose runner and guide live in agc's
`scripts/` and `docs/` and whose runner still makes governed state writes (an opening write, a `record` phase and a
`close-out` phase). E614 moves the release scripts and guide into this repository's release skill
`.claude/skills/agc-release-engineer/`, adds the skill's manual, removes the runner's governed writes with the
`record` and `close-out` phases, and drops the moved tools from agc's own docs. It lands before E615, which removes
the `release-engineer` agent id the opening write would otherwise hit.

## User Stories
- As this repository's maintainer, I want the release tooling to live in my own release skill, so that agc no longer ships release machinery as if it were governance.
- As an agc adopter, I want agc's docs to stop citing this repository's release scripts, so that I do not follow leads that are not mine.

## Acceptance Criteria
Ticket: docs/tickets/E614.md

S1, S2, S3, S4, S5, S6, S7, S8 (S8 under `## Added during build`).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| skill.output-rule | Final reply `Done. Released <tag>.` — only after the publish phase printed `release: publish OK`. Never claim it speculatively. | docs/tickets/E614.md change 5 |
| skill.step17-tail | About every five releases, run the gate retro per `docs/gate-retro-procedure.md`. | docs/tickets/E614.md change 5 (step 14's last sentence) |
| skill.step1 | Before step 4 | docs/tickets/E614.md change 5 (R29) |
| arming.writer | Sanctioned writer: the user, after the judge's PASS. | docs/tickets/E614.md change 7 |
| addendum.ci-check | `node .claude/skills/agc-release-engineer/scripts/verify-release.mjs --ci-check --sha <sha>` | docs/tickets/E614.md change 7 |
| other text | every other changed sentence is the ticket's change 1–7 text (moved paths, deleted rows and sentences); nothing else is reworded | docs/tickets/E614.md changes 1–7 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `content/skill-release-engineer.md`, `prompts/release-engineer.ts`, `templates/claude-code-agents/release-engineer.md` and the `release-engineer` agent id (E615).
- Historical files: `docs/discussions/`, `docs/tickets/`, `docs/backlog.md`, released `CHANGELOG.md` entries, `docs/prompt-audit-2026-11-02.md`.
- `scripts/check-version.mjs` and `scripts/check-bookkeeping.mjs` (do not move).
- Renaming the e178a AC16 test (manifest wave notes: deferred until after E614).
- A version bump or release (6.0.0 ships E601–E622 together).

## Dependencies / Prerequisites
- E613 merged (wave 12, `integ/e601-e622`).
- No external references (Resource Audit: zero hits). No design file; `## Mode` n/a (Visual Structural Assertions omitted).
- Re-baseline survey at cut time (grep of `test/`, `package.json`, `.github/workflows/ci.yml`): `package.json` and `ci.yml` cite none of the moved files; outside the allowed paths only `test/e178a-integrator-role.test.mjs` AC16 turns red (new tracked files under `.claude/`), added as S8. `test/e404-release-engineer-template.test.mjs:63`, `test/e564-*`, `test/e565-*`, `test/fixtures/e125c-frozen/*` and `test/fixtures/e177a/*` name the old paths only in comments, fixture text or `specs/release-cd-*` file names, and stay green. A further red found during build that meets the batch-lane re-baseline conditions is appended under the ticket's `## Added during build` by whoever finds it.
- CHANGELOG `[Unreleased]` lines are ticket change 7 work (no version bump), cut onto sr-engineer as in E612/E613.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| E614 | move the release scripts and guide into `.claude/skills/agc-release-engineer/`, add its SKILL.md manual, drop the runner's opening write and the `record` and `close-out` phases, retarget the workflow and agc's docs, re-baseline the release tests and e178a AC16 (T-E614-01..13) | E613 | 44 | `scripts/release.mjs`, `scripts/verify-release.mjs`, `scripts/gh-compat.mjs`, `docs/release-cd.md`, `.claude/skills/agc-release-engineer/SKILL.md`, `.claude/skills/agc-release-engineer/scripts/*`, `.claude/skills/agc-release-engineer/references/release-cd.md`, `.github/workflows/release.yml`, `docs/lane-protocol-addendum.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `docs/arming.md`, `docs/dependency-advisories.md`, `docs/agent-map.md`, `CHANGELOG.md`, `test/e614-*.test.mjs`, `test/fixtures/e614/**`, `test/release-staging.test.mjs`, `test/verify-release.test.mjs`, `test/e394-release-script.test.mjs`, `test/e394-release-sop.test.mjs`, `test/e405-release-runner.test.mjs`, `test/e405-release-docs.test.mjs`, `test/e405-release-workflow.test.mjs`, `test/e463-release-gh-checks.test.mjs`, `test/fixtures/e463/**`, `test/e548-release-removes-reports.test.mjs`, `test/e567-release-spec-removal.test.mjs`, `test/e130-lane-default.test.mjs`, `test/e158-range-subject.test.mjs`, `test/e164-e167-content.test.mjs`, `test/e166-template-defers-staging.test.mjs`, `test/e297-main-protected-sop.test.mjs`, `test/e320-ci-check-sha.test.mjs`, `test/e326-empty-branch-run-poll.test.mjs`, `test/e336-portable-pull.test.mjs`, `test/e435-remove-old-path.test.mjs`, `test/e432-judge-report-checks.test.mjs`, `test/render-structure.test.mjs`, `test/e562-agent-map-index.test.mjs`, `test/e178a-integrator-role.test.mjs` |

## Tasks
Lane ledger `.current/e614/tasks.md`:

- T-E614-01 [P0] qa-engineer: S1–S4 in `test/e614-release-skill.test.mjs` (S2/S4 reuse the e405 runner stubs; fixtures only under `test/fixtures/e614/**`), S5–S7 command-verified; expected-red manifest `qa_reports/expected-red_e614-release-skill.txt` covering T-E614-01..06 (est. 2 files) | depends_on: none
- T-E614-02 [P1] qa-engineer: runner tests — `test/e405-release-runner.test.mjs` (opening write, `record`, read-back, close-out tests go; script path retargeted), `test/e405-release-docs.test.mjs` (runner-only list loses 61, 62; `RUNNER_PHASES` `["start"]`), `test/e405-release-workflow.test.mjs` (moved script; no Record / Close out steps; failure-issue `PHASE`), `test/e562-agent-map-index.test.mjs` only if red (est. 4 files) | depends_on: none
- T-E614-03 [P1] qa-engineer: `test/e394-release-script.test.mjs` (retarget; opening write / record / close-out cases go), `test/e394-release-sop.test.mjs` (EXIT_CLASSES parity without 50, 52–56, 61, 62; `:129` close-out filter), `test/e463-release-gh-checks.test.mjs` and `test/fixtures/e463/**` (retarget; record / close-out cases go), `test/e432-judge-report-checks.test.mjs` (`:385` import path) (est. 5 files) | depends_on: none
- T-E614-04 [P1] qa-engineer: `test/verify-release.test.mjs` (retarget; `--close-out` cases go), `test/release-staging.test.mjs` (retarget; close-out staging goes; `NON_SOURCE_DIRS` comment), `test/e158-range-subject.test.mjs`, `test/e320-ci-check-sha.test.mjs`, `test/e326-empty-branch-run-poll.test.mjs` (fixture repos place the scripts at the moved depth) (est. 5 files) | depends_on: none
- T-E614-05 [P1] qa-engineer: script-path retargets — `test/e548-release-removes-reports.test.mjs`, `test/e567-release-spec-removal.test.mjs`, `test/e130-lane-default.test.mjs` (`:240-257`), `test/e435-remove-old-path.test.mjs` (`:240`), `test/render-structure.test.mjs` (`:482`, `:622`) (est. 5 files) | depends_on: none
- T-E614-06 [P1] qa-engineer: SOP-pin tests that also read a moved script — `test/e164-e167-content.test.mjs`, `test/e166-template-defers-staging.test.mjs`, `test/e297-main-protected-sop.test.mjs`, `test/e336-portable-pull.test.mjs` retargeted (SOP pins unchanged); S8 re-baseline of `test/e178a-integrator-role.test.mjs` AC16 expected list (title unchanged) (est. 5 files) | depends_on: none
- T-E614-07 [P0] sr-engineer: change 1 — `git mv` the three scripts to `.claude/skills/agc-release-engineer/scripts/` and `docs/release-cd.md` to `references/release-cd.md`; `ROOT` / root resolution in all three scripts, the `verify-release.mjs` allowed-command rule, its call sites and the usage text name the moved path; `gh-compat.mjs` hint names the moved guide; no test file (est. 4 files) | depends_on: T-E614-01, T-E614-02, T-E614-03, T-E614-04, T-E614-05, T-E614-06
- T-E614-08 [P0] sr-engineer: change 2 in `release.mjs` — drop `stepOpeningWrite` from `start`; delete `record` (`preRecord`, `stepMergeSha`, `stepClosingWrite`, `stepReadBack`, `PHASES.record`), `loadOrchestrator`, `stateCall`, classes 61 and 62; `RUNNER_PHASES` `["start"]`; `FLAGS`, phase check, `PHASE_OF`, `EXIT_CLASSES` phase letters without `r`; no test file (est. 1 file) | depends_on: T-E614-07
- T-E614-09 [P0] sr-engineer: change 3 — delete the `close-out` phase and helpers (`CLOSE_OUT_REMEDY` …) from `release.mjs`, keeping `laneDir` for `start`; classes 50, 52–56 go, 51 stays; phase letters without `c`; `verify-release.mjs --close-out` and its usage line go; no test file (est. 2 files) | depends_on: T-E614-08
- T-E614-10 [P1] sr-engineer: changes 4 and 6 — `.github/workflows/release.yml` (moved script, Record / Close out steps gone, `PHASE` expression, header comment); `references/release-cd.md` edits per change 6; no test file (est. 2 files) | depends_on: T-E614-09
- T-E614-11 [P1] sr-engineer: change 5 — new `.claude/skills/agc-release-engineer/SKILL.md` (front matter `name: agc-release-engineer` + description, no `recommended_model`; body `content/skill-release-engineer.md:4-106` with exactly the change 5 edits; not in `roleGuides`); S5 command exits 0; no test file (est. 1 file) | depends_on: T-E614-07
- T-E614-12 [P1] sr-engineer: change 7 docs — `docs/lane-protocol-addendum.md` (`:30`, `:31`), `CLAUDE.md` stamps sentence, `CONTRIBUTING.md` (stamps sentence, Releases bullet), `docs/arming.md`, `docs/dependency-advisories.md`; no test file (est. 5 files) | depends_on: T-E614-07
- T-E614-13 [P0] sr-engineer: `npm run agent-map` + hand edits to `docs/agent-map.md` (release sentences and citations, Release block, release-engineer row, `docs/release-cd.md:35` citation), `npm run check:agent-map` exit 0; CHANGELOG `[Unreleased]` line (no version bump); S5, S6 commands exit 0; full suite green (S7); no test file (est. 2 files) | depends_on: T-E614-08, T-E614-09, T-E614-10, T-E614-11, T-E614-12
