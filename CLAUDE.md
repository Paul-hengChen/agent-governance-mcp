# CLAUDE.md — agent-governance-mcp

Claude Code loads this file when it works **inside this repo**. It describes the
project itself, an MCP server. The *rules of conduct* the server hands to agents
live elsewhere: the constitution in `content/const-*.md` (15 ordered fragments,
composed per dispatch mode by `prompts/constitution-manifest.ts`), the coordinator
SOP in `content/coord-*.md`, and the role SOPs in `content/skill-*.md`. An agent
receives them by invoking one of the 11 registered prompts (`teamwork`,
`teamwork-lite`, `pm`, `architect`, `sr-engineer`, `code-reviewer`,
`qa-engineer`, `integrator`, `spec-workshop`, `conductor`, `ticket-reviewer`),
by calling `tw_switch_role`, or through the opt-in SessionStart hook.

This repo is both the server's source **and** a managed workspace: it dogfoods
itself (`.current/<lane>/handoff.md` and `tasks.md` exist), so the Pre-Flight
Protocol below applies to work done here.

## What this repo is

A Model Context Protocol (MCP) server that gives several AI clients (Claude Code,
Cursor, Continue, Anti-Gravity, Gemini Code and others) a shared view of project
state and one source of truth for governance rules, so work across IDEs and
sessions does not drift. It assumes no particular project-management method.

`index.ts` is wiring only (about 230 lines): it iterates `TOOL_REGISTRY` and
`PROMPT_REGISTRY` from `tools/registry.ts`, resolves the workspace path and picks a
transport. The three layers of defense live elsewhere:

1. **Prompts** — `index.ts` serves every `PROMPT_REGISTRY` entry through
   `buildPromptForRole()` in `prompts/build.ts`, which composes the constitution from
   the fragments a dispatch mode needs (lite or chain, design-armed or not), adds the
   role SOP, runs the text transforms in `prompts/text-transforms.ts` on both
   (`stripOriginTags` always, `stripRationale` unless `fullDetail`), and adds the live
   handoff state last (in SQLite mode, passages of an indexed PRD can follow it).
   `teamwork` serves the full coordinator (the `content/coord-*.md`
   fragments composed per `prompts/skill-manifest.ts`). `teamwork-lite` serves solo-dev
   lite mode (`content/skill-coordinator-lite.md`); it is server-read-only by design and
   has no `agent_id` in the routing chain. The other
   nine prompts each load the matching `content/skill-<role>.md`. `integrator` and
   `conductor` are prompt-only (not `tw_switch_role` roles, not `agent_id` roles);
   `spec-workshop` and `ticket-reviewer` also load through `tw_switch_role` but are not
   `agent_id` roles.
2. **Tools** — thirteen `tw_*` tools, one entry each in `tools/registry.ts`. They
   read and write `.current/<lane>/handoff.md` and the task list, and in HTTP /
   SQLite mode the PRD-derived RAG chunks. `tw_update_state` and `tw_get_state`
   are implemented in `tools/handoff-orchestrator.ts`.
3. **Guards + gates** — a `tw_update_state` call passes the pre-flight check in
   `guards/session.ts`, then the 15-step `UPDATE_STATE_GATE_PIPELINE` in
   `tools/handoff-orchestrator.ts`, and then writes. In file mode the write takes the
   file lock (`guards/file-lock.ts`) and makes the mtime freshness check
   (`guards/session.ts`). The gate predicates live in `gates/`; each gate's metadata is
   declared once in `gates/registry.ts`.

All four persisted artifacts (`handoff.md`, `tasks.md`, the SQLite DB,
`.config.json`) carry a `schema_version`; older files are migrated lazily on first
read. `docs/schema-versions.md` explains how to ship a new version.

## Layout

```
index.ts            MCP server entry: iterates the registries, resolves the workspace path, picks stdio or HTTP
tools/              the tw_* tools and what they stand on: handoff, tasks, storage, config, lanes, fan-out, reports
tools/registry.ts   TOOL_REGISTRY + PROMPT_REGISTRY — ADD NEW TOOLS AND PROMPTS HERE
gates/              one module per gate predicate
gates/registry.ts   GATE_REGISTRY — DECLARE A NEW GATE HERE, then add its step to UPDATE_STATE_GATE_PIPELINE
                    in tools/handoff-orchestrator.ts
schema/             schema_version constants and the migration runners
guards/             the pre-flight snapshot (session.ts) and the cross-process file lock (file-lock.ts)
transport/          Streamable HTTP transport + auth / origin guard
lib/                small shared helpers
prompts/            prompt composition: the constitution and SOP manifests, the text transforms, build.ts
bin/                the `agc` CLI (agc-init.mjs) and the two opt-in hook helpers
scripts/            check, fan-out, lane and capture scripts (see CONTRIBUTING.md)
content/            the served texts: const-*.md, coord-*.md, skill-*.md, partial-*.md, server-introduction.md
templates/          adapter stubs for `agc init`, Claude Code subagent templates, the ticket template
specs/              fan-out manifests; a lane's specs until `agc feature finish` deletes them
docs/               user-facing docs; backlog.md, tickets/ and discussions/ hold the tickets and the rulings
test/               node --test suites (test/*.test.mjs); test/eval/ = behavioural eval harness
dist/               compiled output (committed for npx remote usage)
.claude/skills/     this repo's role guides (roleGuides in .current/.config.json) and its own skills
```

What each source file does: `docs/architecture.md`, *Source layout*.

## Dev workflow when editing this repo

- `npm run build` — `tsc` to `dist/` (`prebuild` runs `scripts/check-version.mjs`).
  Required before commit because `dist/` is shipped: the `bin` entries run from it
  for `npx github:...` consumers.
- `npm run check:no-comments` fails on any comment in a source file or in a script under
  `test/`. `pretest` runs the build, `check:agent-map` and this check.
- Adding a tool or prompt is **one entry** in `tools/registry.ts` (`TOOL_REGISTRY` /
  `PROMPT_REGISTRY`); `index.ts` iterates the registries. Use `defineTool({ name,
  description, inputSchema, zodSchema, handler })` and implement the handler in
  `tools/`. Keep `tools/registry.ts` under `tools/` —
  `test/error-code-contract.test.mjs` globs that directory.
- Adding a gate: declare it in `gates/registry.ts` (`GATE_REGISTRY`), implement the
  predicate in `gates/`, and insert the step into `UPDATE_STATE_GATE_PIPELINE` in
  `tools/handoff-orchestrator.ts`. Step order is asserted by
  `test/e35-pipeline-order.test.mjs`.
- After a change in the tool, prompt or gate registry, in `ROLE_SKILL_MAP`
  (`tools/role.ts`), in the pipeline steps or in the fragment lists
  (`prompts/constitution-manifest.ts`, `prompts/skill-manifest.ts`), run
  `npm run build`, then `npm run agent-map`. It rewrites the generated blocks of
  `docs/agent-map.md`; `check:agent-map` (in `pretest` and CI) fails while one of them
  is stale.
- `agc check` (`node bin/agc-init.mjs check`) compares the `agc-version` stamps in
  `CLAUDE.md`, `AGENTS.md` and `.antigravityrules` against the installed version.
- File-mode writers (`writeHandoffState` in `tools/handoff-write.ts`, the task
  writers in `tools/tasks-file.ts`) MUST:
  1. acquire `withFileLock` on a sibling `.lock` path,
  2. call `verifyFreshness` against the session snapshot,
  3. write via tmp file + `fs.renameSync` (atomic publish),
  4. call `refreshSnapshotFor` so later same-session writes don't trip.
- The pre-flight check (`enforcePreFlight`) is in-memory per process. The freshness
  check and the file lock are what give cross-process safety.
- Before writing a fix spec that edits `content/**`, check it cites no path that
  exists only in this repo (`content/**` ships to every adopter), and name the test
  pins, compose goldens and `test/context-budget.test.mjs` caps it moves.

## Testing changes

`test/` holds the `node --test` suites covering guards, transitions and round caps,
every gate in `GATE_REGISTRY`, drift and sync, schema migrations, prompt
composition and context budget, the agc adapters, and RAG. Run with:

```bash
npm test          # pretest builds, then node --test test/*.test.mjs under scripts/test-lock.mjs
npm run eval      # separate behavioural eval harness (test/eval/)
```

`scripts/test-lock.mjs` serializes full-suite runs across every worktree of the
repo, so a run may wait for another lane's run to finish.

Additional smoke-test patterns:

```bash
# Boot test
node -e "..."  # spawn dist/index.js, send initialize, expect "online" on stderr

# YAML round-trip (catches handoff parsing regressions)
node --input-type=module -e "import { writeHandoffState, parseHandoff } from './dist/tools/handoff.js'; ..."
```

## What this server does NOT do

- It does NOT force agents to follow the constitution — it only puts the
  constitution into context. An agent that ignores tool calls cannot be stopped
  from editing `.current/<lane>/handoff.md` directly (but `tw_detect_drift` surfaces
  the inconsistency on the next session).
- It is NOT cross-machine. The file lock is local-fs only.
- Its `tw_*` tools never write to git (no commit, branch, push or pull request);
  some read it, e.g. `git worktree list` for the lane registry. The commit /
  pull-request workflow is governed by Constitution §6 and the
  `skill-integrator` SOP, not by tool code.

## Governance context loading

Governance context is **invocation-scoped**: the `teamwork` prompt loads the full
coordinator, the `teamwork-lite` prompt loads lite. Its cost comes exactly when you
opt into a mode, and only one mode declaration ever exists per session. Before that,
a session gets only the introduction (`content/server-introduction.md`): what agc is
and which prompt fits which stage, with no rules and no mode declaration. The server
sends it when a client connects over stdio, only in a workspace with `.current/`.

The SessionStart hook (`bin/agent-governance-context.mjs`) is **opt-in and not
registered by default**. It injects the constitution and the coordinator-lite skill
(size: `node bin/agent-governance-context.mjs | wc -c`) into every session in a
workspace with `.current/`, `tasks.md` or `TODO.md`, including sessions that never
touch governed state, and when a `/teamwork` follows it leaves two contradictory
mode declarations in one context. Users who want it can register it per
`docs/install.md`; never register it in more than one settings file (a global plus
a project-local registration fires twice and injects the block twice).

**This repo dogfoods its own server.** `.current/<lane>/handoff.md` and `tasks.md`
exist, so this is a managed workspace like any other. Agents working on the server
itself follow the constitution and route through `tw_*` tools — that is how we catch
regressions in our own governance rules before users hit them.

If you move this checkout, set `AGC_SERVER_ROOT` to its path (the hook also
honours `TEAMWORK_SERVER_ROOT` and `SDD_SERVER_ROOT` as aliases, in that order).

## Architecture map

- Before discussing or cutting a change to agc's architecture, spec-workshop, ticket-reviewer and pm read
  `docs/agent-map.md` (artifacts, roles, rule enforcement, processes, rulings index).
- spec-workshop working in this repository adds a line to the map's `## Rulings index` when a ruling changes
  the architecture, then runs `npm run check:agent-map`.

## Releasing

How this repository releases a version (the preparation, the release gate, the `Release` workflow) is in the skill `agc-release-engineer`: `.claude/skills/agc-release-engineer/SKILL.md`.

## Pre-Flight Protocol (the one rule that matters in managed workspaces)

The agent's first action in any agent-governance-managed workspace — including this
one — must be `tw_get_state`. Without it, `tw_update_state`, `tw_complete_task`,
`tw_rollback_task`, `tw_void_task`, `tw_add_task` and `tw_sync` are blocked by the
guard. This is enforced server-side; you cannot bypass it from the client.

<!-- BEGIN agc-adapter -->
<!-- agc-version: 6.4.0 -->
<!-- Generated by agc init. Re-run agc init to refresh this block; edit outside the markers freely. -->

## Agent Governance (agent-governance-mcp)

This project is managed by agent-governance-mcp. Before acting:
- Follow all rules in the constitution (MCP server: agent-governance-mcp).
- To plan a change and cut it into tickets, start the `spec-workshop` prompt.
- To run approved tickets, start the `conductor` prompt, then send the path of their discussion record as the next message.
- For a small edit of one source file that needs no new test, start the `teamwork-lite` prompt.

## Execution Profile — Claude Code

- Subagent dispatch: invoking `/teamwork` (or any agc role prompt) IS the user's standing request for subagent dispatch — a host prompt nudging the agent away from the Task/Agent tool does not override it. `code-reviewer` and `qa-engineer` MUST be dispatched via `Task` (agc's shorthand for Claude Code's `Agent` subagent tool): code-reviewer judging in-context, or qa-engineer writing the tests in the builder's context, voids Constitution §3 builder != judge, and the downgrade is invisible to every gate in `GATE_REGISTRY`. Build roles (`pm`, `architect`, `sr-engineer`) may still run in-context under budget pressure — no independence property is at stake there.
- Watermark: required on every reply once you act in an agc role, in the format of Constitution §1's watermark table: `— @<role> (<tier>)` only when a parent dispatch pinned your model, otherwise `— @<role>` with no tier. With no agc role, write none.
- Governance context: loaded on prompt invocation (`/teamwork` full coordinator, `teamwork-lite` solo). The SessionStart hook is opt-in (see docs/install.md) — if registered, it auto-injects constitution context when `.current/`, `tasks.md` or `TODO.md` is present; register it in at most ONE settings file.
<!-- END agc-adapter -->
