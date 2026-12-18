# e602-role-guides

## Problem Statement
A role's served guide today is one file: `content/skill-<role>.md`, or a whole-file override `.current/skill-<role>.md`. A user cannot keep agc's process (the core SOP) and add their own craft for a role without forking the whole guide, and agc's process updates then never reach them. E602 builds the mechanism that serves a registered role as the agc core SOP plus an optional user role guide (a standard Agent Skills `SKILL.md` named per role in the new `.current/.config.json` key `roleGuides`), and registers `sr-engineer` as the first such role. E603 later cuts the sr-engineer file down to its core; until then the sr-engineer core is the whole current guide.

## User Stories
- As an adopter, I want to name my own `SKILL.md` as the sr-engineer role guide, so that my craft rides on top of agc's process without forking it.
- As an adopter on Claude Code whose role guide already lives in `.claude/skills/<dir>/`, I want the host to load it as a skill, so that its official fields are handled by Claude Code and its body is not pasted twice.
- As an adopter, I want a clear warning when my role guide path cannot be read or still looks like a whole old SOP, so that I can fix it while the chain keeps running.
- As an adopter of an unregistered role, I want nothing to change, so that my `.current/skill-<role>.md` override keeps working.

## Acceptance Criteria
Ticket: docs/tickets/E602.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8 (and any scenario under the ticket's `## Added during build`).

## Copy / Strings
All strings are fixed by the ticket's string table (`docs/tickets/E602.md`, *Change*, strings table); copied here verbatim.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| core.heading | `## Core SOP (agc)` | ticket E602 strings table |
| core.sentence | `This section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.` | ticket E602 strings table |
| guide.heading | `## Role guide` | ticket E602 strings table |
| guide.compatibility | `Compatibility: <text>` | ticket E602 strings table |
| guide.folder | ``Role guide folder: `<dir of the path>` — read the files it names from there.`` | ticket E602 strings table |
| guide.host-load | ``Before core step <step>, invoke the skill `<name>` with the Skill tool and follow it as this role guide.`` | ticket E602 strings table |
| warn.unreadable | `Warning: role guide <path> could not be read; this guide carries the core SOP only.` | ticket E602 strings table |
| warn.old-format | `Warning: role guide <path> calls tw_update_state( and looks like a whole role SOP; keep only your role guide in it, agc serves the core SOP.` | ticket E602 strings table |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Cutting `content/skill-sr-engineer.md` down to its core (E603).
- Registering any role other than `sr-engineer` (E605–E609 extend the registry).
- Validating Agent Skills fields (`name`, `description`) or warning on host-executed fields (`allowed-tools`, `hooks`, `model`) (R25, R30).
- Detecting a role guide also listed in a subagent's `skills:` (R27; documented only).
- Changing `scripts/measure-context-cost.mjs` or the `test/context-budget.test.mjs` sr-engineer cap: the cap measures the raw content file, which this ticket does not change. Both stay in allowed paths only in case the suite proves otherwise.
- Release bookkeeping (version, `CHANGELOG.md`, `docs/backlog.md`): integrator / release path.

## Dependencies / Prerequisites
- E601 merged (base `13f15244`).
- Rulings source: `docs/discussions/2026-12-16-stack-pack-portability.md` R4, R5, R10, R13, R15, R16, R19–R30 (in-repo; read, no external references; Resource Audit: zero external hits).
- Planner notes on points the ticket leaves to the build (interface details, not new behaviour):
  - One shared composition function in `prompts/role-guide.ts` is called by both `buildPromptForRole` and `switchRole`, so change 6 (identical role SOP part) holds by construction.
  - The pasted role guide body is inserted verbatim (no partial expansion, no text transforms, no install-root fill); only the core text goes through today's passes.
  - The old-format check (change 8) looks at the role guide file's body (front matter removed), in both the pasted and the host-load case.
  - The model hint for a registered role: `metadata.recommended_model` from the read role guide when it is a model tier, else the core file's top-level `recommended_model`; in `switchRole` this drives both the `instruction` sentence and the `recommended_model` response field.
  - Path safety (change 2): reject absolute paths; resolve with `fs.realpathSync` on both the workspace root and the target, and require the target to sit inside the resolved root; a missing file, a directory, or any read error is unreadable. No file outside the workspace is opened.
  - A registered role's core is composed with the `.current/` whole-file override disabled for its skill file only; partial overrides keep today's resolution.
- Shared generated files this lane owns: `docs/agent-map.md` (this lane owns `tools/role.ts`; run `npm run agent-map`, then fix moved line citations into `tools/config.ts`, `tools/role.ts`, `prompts/build.ts` and pass `npm run check:agent-map`), and `dist/` (rebuild with `npm run build`, commit with the source).
- Test re-baselines named by the ticket's Test impact (all in allowed paths): `test/skill-manifest.test.mjs` (near `:407`), `test/e469-install-path.test.mjs` `rawComposed`, `test/e478-switch-role-install.test.mjs` `rawSop`, `test/skill-frontmatter.test.mjs:139`. Any other red the suite turns up is handled by the ticket format's batch re-baseline rule (scenario under `## Added during build` naming its full path) or a stop.

## Tasks

Ledger `.current/e602/tasks.md`:
- T-E602-01 [P0] qa-engineer: S1–S7 tests in `test/e602-role-guides.test.mjs` + fixtures under `test/fixtures/e602/**`; re-baseline the four Test-impact tests; expected-red list. Covers S1–S7.
- T-E602-02 [P0] sr-engineer: `tools/config.ts` `roleGuides` key; `tools/skill-frontmatter.ts` role-guide fields (`metadata.recommended_model`, `name`, `compatibility`). Covers S2, S3, S6.
- T-E602-03 [P0] sr-engineer: `prompts/role-guide.ts` registry + shared composer (path safety, warnings, core block, role guide block, host-load); wire into `prompts/build.ts` and `tools/role.ts`. Covers S1–S7.
- T-E602-04 [P1] sr-engineer: `docs/config.md` key row + section (R23, R27, R29, R30 facts), `CLAUDE.md` layout line for `prompts/role-guide.ts`, `npm run agent-map` + citation fixes + `npm run check:agent-map`, `npm run build` (`dist/`), full suite. Covers S8.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E602 | Role guides: serve the agc core SOP plus the user's `roleGuides` SKILL.md for registered roles (sr-engineer) | E601 | 16 | `prompts/build.ts`, `prompts/role-guide.ts`, `tools/role.ts`, `tools/config.ts`, `tools/skill-frontmatter.ts`, `docs/config.md`, `docs/agent-map.md`, `CLAUDE.md`, `dist/prompts/*`, `dist/tools/*`, `test/e602-*.test.mjs`, `test/fixtures/e602/**`, `test/skill-manifest.test.mjs`, `test/e469-install-path.test.mjs`, `test/e478-switch-role-install.test.mjs`, `test/skill-frontmatter.test.mjs` | — |
