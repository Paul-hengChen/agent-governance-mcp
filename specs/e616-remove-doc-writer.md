# e616-remove-doc-writer

## Problem Statement
doc-writer is never started by the routed flows: it is not in the transition table, no coordinator fragment or other
SOP names it, it writes no governed state, and nothing reads what it writes. Doc edits that belong to a change are
listed in the ticket's allowed paths and made by sr-engineer inside the chain; doc work after PASS is the user's own
process. The role leaves agc entirely (discussion `docs/discussions/2026-12-17-role-guide-doc-writer.md` R1 to R6):
its SOP, prompt and subagent template are deleted, its `tw_switch_role` and prompt registrations go, the PASS
open-task check loses the doc-writer row exemption, and the docs and the 6.0.0 upgrade notice say so.

## User Stories
- As an agc user, I want the served surface to hold only roles the flows use, so that I am not offered a role nothing routes to.
- As a judge, I want every open ledger row to count at PASS, so that no row is silently exempt.
- As an adopter upgrading to 6.0.0, I want the upgrade notice to say what to delete and what changes, so that I can clean up my install.

## Acceptance Criteria
Ticket: docs/tickets/E616.md

Scenarios: S1, S2, S3, S4 (no `## Added during build` scenario; see Dependencies).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| hint.PASS_TASKS_INCOMPLETE | `A code-reviewer PASS must account for every open task in the feature's lane ledger: add each listed id to completed_tasks with its QA evidence (a covers: line counts), or void a dropped task with tw_void_task, then retry the PASS.` | docs/tickets/E616.md Context item 3 (the existing hint with its last sentence deleted) |
| changelog.unreleased.e616 | the `[Unreleased]` notice: the `/doc-writer` prompt and `tw_switch_role("doc-writer")` are removed, list doc edits in the ticket's allowed paths; delete `~/.claude/agents/doc-writer.md`; `.current/skill-doc-writer.md` is no longer read; an open ledger row starting `doc-writer` is no longer exempt from the PASS open-task check; handoffs are not affected | docs/tickets/E616.md Context item 5 (wording is sr-engineer's, content fixed by the ticket) |
| install.upgrade.e616 | the same notice in `docs/install.md` "Upgrade / pin a version" | docs/tickets/E616.md Context item 5 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `docs/backlog.md`, `docs/prompt-audit-2026-11-02.md`, `docs/qa-flow-enforcement-architecture.md:607`, discussion records, ticket files (except the two E615 S5 lines, see Dependencies), released CHANGELOG entries, `index.ts:3` (kept as history / not edited, per the ticket).
- `AgentName`, `next_role`, `dispatch_pins`, `PIN_ROLES` (doc-writer is in none).
- Frozen fixtures `test/fixtures/e125c-frozen/*-tasks.md` (they mention doc-writer inside a voided release-engineer row; not affected).
- Any cleanup command; any version bump (6.0.0 is not released on its own).

## Dependencies / Prerequisites
- E615 merged (base `ba777a51`). Sites were re-located by text against this tree; the ticket's line numbers are those at `083ad9aa`.
- Current sites (production): `tools/role.ts:29-33` (comment + `"doc-writer"` entry); `tools/registry.ts:635` (zod enum), `:1161` (JSON-schema enum), `:1280-1285` (PROMPT_REGISTRY entry); `gates/open-tasks.ts:15-17` (comment + `POST_PASS_ROW_RE`), its use in `listOpenFeatureTasks` and the docstring words "skipping post-sign-off role rows"; `gates/registry.ts:509` comment clause "; post-PASS role rows are exempt" and the hint's last sentence `:524`.
- Current sites (docs): `CLAUDE.md:8-10` (12 prompts, list), `:37` and `:130` ("ten" → "nine"); `README.md:93` ("13 MCP prompts" → 11); `CONTRIBUTING.md:132` (12 → 11); `docs/architecture.md:18-21` (count + list), `:140-141` side-channel block, `:244` ("10 templates", "`doc-writer` and `lite` on `haiku`" → 9, "`lite` on `haiku`"); `docs/install.md:439` (12 → 11), `:448` prompt line, `## Upgrade / pin a version` (`:460`) notice; `docs/config.md:574` override entry; `docs/agent-map.md` generated Prompts / role blocks via `npm run agent-map`, by hand `:122`, `:131`, `:146`, `:153` (role entry goes), `:192`, and the `gates/open-tasks.ts:29,48` citation at `:130` follows the new line numbers. The Rulings index lines `:260-261` already carry R1 and R3 and stay.
- Scratch run (this cut): the production change applied in a scratch copy, then `node --test test/*.test.mjs`: 59 red, every red file in the allowed paths except `e522-check-doc-reads`, `e538-no-doc-reads`, `release-staging` Partition and `e178a` AC16, which fail only because the scratch copy has no `.git` (they call `git ls-files`) and are green in the worktree. So no baseline-only test outside the allowed paths changes, and no scenario is appended. Red files: e178a (AC3), e247 (AC3), e391 (G2-08), e392 (AC4), e408 (AC6), e423 (AC1), e433 (AC7), e434 (AC1), e437 (site 9), e446 (whole file), e448 (AC19), e453 (AC25, AC27), e466 (S1), e469 (S1), e478 (S1), e481 (S1, S2, S7), e510 (S2 and the two context tests), e612 (S1), e613 (S1), e615 (S1, S5), render-structure (cross-SOP sweep), skill-evolution-v3.11 (4), skill-frontmatter, skill-manifest (4), subagent-templates (9). `test/e594-stack-pack.test.mjs` no longer exists (removed by E601); `test/eval/lib/bundle.mjs` and `error-code-contract` are not red but carry the name (`bundle.mjs:25,39` edited; `EDGE_RE` may keep the name).
- Resource Audit: no external reference in the ticket (repository paths only); `external_refs` omitted.
- No design file (no `design` field); Visual Structural Assertions omitted, mode = no-design.
- Revision cut (2026-12-19, human ruling 裁決 E616, option (a), recorded in `docs/tickets/E616.md` `## Decisions made during the work` and the manifest Decisions row): code-reviewer round 1 failed because `node scripts/check-scenario-tests.mjs` exits 1 — done ticket `docs/tickets/E615.md` S5 heading (:170) and Verification line (:175) still name the old e615 S5 test title, which T-E616-03 renamed to `S5 — No role row is exempt from the open-task check`. `docs/tickets/E615.md` joins E616's allowed paths for those two lines only; no other line of E615.md changes and its status stays. One qa task added (T-E616-12); T-E616-01..11 (done through `da531446`) are not redone.
- Routing: next role qa-engineer (no new module, data model or cross-cutting API; a removal).

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| E616 | remove doc-writer: delete SOP, prompt, template; drop its `tw_switch_role` and prompt registrations and the open-task post-PASS exemption; docs, agent map and 6.0.0 upgrade notice; tests re-pinned; E615 S5 two lines (ruling 裁決 E616) | E615 | 46 | `content/skill-doc-writer.md`、`prompts/doc-writer.ts`、`templates/claude-code-agents/doc-writer.md`、`dist/prompts/*`、`dist/tools/*`、`dist/gates/*`、`tools/role.ts`、`tools/registry.ts`、`gates/open-tasks.ts`、`gates/registry.ts`、`CLAUDE.md`、`README.md`、`CONTRIBUTING.md`、`CHANGELOG.md`、`docs/architecture.md`、`docs/install.md`、`docs/config.md`、`docs/agent-map.md`、`test/e616-*.test.mjs`、`test/fixtures/e616/**`、`test/e446-doc-writer-close.test.mjs`、`test/e433-test-first-rules.test.mjs`、`test/e437-repo-only-paths.test.mjs`、`test/e391-prompt-audit-stale-facts.test.mjs`、`test/skill-evolution-v3.11.test.mjs`、`test/subagent-templates.test.mjs`、`test/e408-*.test.mjs`、`test/e247-*.test.mjs`、`test/e510-*.test.mjs`、`test/e448-judge-evidence-checks.test.mjs`、`test/error-code-contract.test.mjs`、`test/e481-ticket-reviewer.test.mjs`、`test/e178a-integrator-role.test.mjs`、`test/e466-prompt.test.mjs`、`test/e423-spec-workshop.test.mjs`、`test/e469-install-path.test.mjs`、`test/e392-subagent-templates.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`test/skill-frontmatter.test.mjs`、`test/e453-served-text-v5.test.mjs`、`test/render-structure.test.mjs`、`test/skill-manifest.test.mjs`、`test/e478-switch-role-install.test.mjs`、`test/e612-*.test.mjs`、`test/e613-*.test.mjs`、`test/e615-*.test.mjs`、`test/eval/lib/bundle.mjs`、`docs/tickets/E615.md` |

## Tasks
- T-E616-01 [P0] qa-engineer: S1–S3 in `test/e616-remove-doc-writer.test.mjs` (S1 prompt list 11 / enums / `ROLE_SKILL_MAP` / templates / `tw_switch_role("doc-writer")` rejected at the tool boundary / three files absent; S2 real `tw_update_state` judge PASS on a scratch lane ledger with an open `[P2] doc-writer: docs` row → `PASS_TASKS_INCOMPLETE` naming it, hint without an exempt sentence; S3 `content/` + `templates/` scan); fixtures only under `test/fixtures/e616/**`; S4 command-verified; expected-red manifest `qa_reports/expected-red_e616-remove-doc-writer.txt` covering T-E616-01..07.
- T-E616-02 [P1] qa-engineer: SOP pins — delete `test/e446-doc-writer-close.test.mjs` (R5); e433 AC7 doc-writer part; e437 site 9 + its bundle entry; e391 G2-08; skill-evolution-v3.11 doc-writer parts (AC-10, AC-10/11, schema checks, c9 file count).
- T-E616-03 [P1] qa-engineer: open-task re-pins (R3) — e247 AC3 (a `doc-writer` row is open and blocks), e510 S2 + both context tests (listed; hint shortened), e448 AC19 hint text, e615 S5 reversed to S2's behaviour and e615 S1 prompt list; error-code-contract `EDGE_RE` only if chosen.
- T-E616-04 [P1] qa-engineer: prompt counts — e481 (S1, S2, S7), e178a AC3, e466 S1, e423 AC1, e469 S1 lower bound.
- T-E616-05 [P1] qa-engineer: role/template/skill counts — e392 AC4 (8 → 7), e453 AC25 (`BASE_CONTENT_FILES`) + AC27 (enum), e434 AC1 (templates), subagent-templates (10 → 9, `HAIKU_ROLES`), skill-frontmatter (12 → 11).
- T-E616-06 [P1] qa-engineer: role loops — render-structure sweep, skill-manifest (4), e478 S1, e408 AC6, `test/eval/lib/bundle.mjs` (:25 comment, :39 entry).
- T-E616-07 [P1] qa-engineer: E612/E613 pins listing prompts / roles — e612 S1, e613 S1.
- T-E616-08 [P0] sr-engineer: changes 1–2 — delete `content/skill-doc-writer.md`, `prompts/doc-writer.ts`, `templates/claude-code-agents/doc-writer.md`; `tools/role.ts` entry + comment; `tools/registry.ts` both `tw_switch_role` enums + PROMPT_REGISTRY entry.
- T-E616-09 [P0] sr-engineer: change 3 — `gates/open-tasks.ts` (`POST_PASS_ROW_RE`, its comment, its use, the docstring clause); `gates/registry.ts` comment clause + hint's last sentence.
- T-E616-10 [P1] sr-engineer: change 4 (part) — `CLAUDE.md`, `README.md`, `CONTRIBUTING.md`, `docs/architecture.md`, `docs/config.md`.
- T-E616-11 [P0] sr-engineer: changes 4–5 rest + build — `docs/install.md` (count, prompt line, upgrade notice), `CHANGELOG.md` `[Unreleased]`, `npm run agent-map` + hand edits to `docs/agent-map.md` (`npm run check:agent-map` exit 0), `npm run build`, delete `dist/prompts/doc-writer.*`; S4 full suite green.
- T-E616-12 [P0] qa-engineer: `docs/tickets/E615.md` — change only the S5 heading line and the S5 Verification line to the renamed test title `S5 — No role row is exempt from the open-task check` (ruling 裁決 E616 option (a)); no other line of E615.md, status unchanged; `node scripts/check-scenario-tests.mjs` exit 0.
