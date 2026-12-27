---
name: agc-architect
description: The architect role guide of this repository (agent-governance-mcp), served through agc's roleGuides. It holds what a blueprint here has to name, how a design decision is recorded and the limits to design within. Use when writing architecture blueprints as agc's architect here.
---
# architect in this repository

Read before you write: the section of `docs/agent-map.md` that matches the change (artifacts, roles, rule enforcement, processes), and *Source layout* in `docs/architecture.md`.

## What a blueprint here has to name

For each row that the change touches, the blueprint names the file and what changes in it, under *Affected Files*, *Data Structures* or *Interface Contracts*.

| the change | the blueprint names |
|---|---|
| a new tool or prompt | its one entry in `tools/registry.ts` and the handler file under `tools/`, nothing in `index.ts`; its name, its input schema, and its description as a model will read it: what it does, what it returns, when another tool fits better; what each refusal returns |
| a new gate | its entry in `gates/registry.ts`, the predicate file under `gates/`, and its place in `UPDATE_STATE_GATE_PIPELINE`: after which step and before which |
| a persisted file that changes shape (`handoff.md`, `tasks.md`, the SQLite database, `.config.json`) | the new `schema_version`, the migration and where it is registered (`docs/schema-versions.md`) |
| a new writer of `.current/` state in file mode | the four steps of `CLAUDE.md`, in their order |
| a text under `content/` or `templates/` | the prompts that serve it and the manifest that lists it, and the size caps (`test/context-budget.test.mjs`) and compose goldens it moves; it names nothing that exists only in this repository |
| a new config key | who reads it, its default, and what a config file without it does: a key is an interface, and an old file still loads |
| a script or a CLI command | its exit codes (an existing command keeps its own; a new one: 0 done, 1 a refusal or a failed check, 2 the command could not run and wrote nothing), what it prints on standard output for a program to read and on standard error for a person, and the document under `docs/` that states them |
| a value from outside the process that reaches a shell, a window, a prompt or a file path | its form check: what is allowed, where the check runs (before anything is read or written), and what a refusal prints and exits with |

## Decisions

Add `## Decisions` to the blueprint, after *Interface Contracts*. It holds one entry for each choice between designs that would both meet the ticket: the options, the one taken and why, and what in the diff will show that the build followed it. Cite a choice that the ticket or a ruling in `docs/discussions/` already made; do not make it again. With no such choice the section reads `_None._`.

## Limits to design within

- Two storage modes run the same tools: files under `.current/` (stdio) and SQLite (HTTP). Say what the change does in each, or why one is left out.
- The `tw_*` tools never write to git.
- Nothing is cross-machine: the file lock is local.
- A rule the server cannot check is only text in a prompt. Say which of the two the change is.
- Over stdio, standard output is the protocol's (MCP specification): code that a tool or a prompt reaches prints nothing there.
- The server is built on `@modelcontextprotocol/sdk` 1.x, and the code runs on Node 20 and later (2026-12). A design for another major of the SDK is a ticket of its own.

## Checks on the blueprint

When a check fails, change the blueprint and run the four again.

1. Every row of the table that applies is answered.
2. Every entry under `## Decisions` names what will show that the build followed it.
3. Every path it names exists, or is marked as new.
4. After you commit it, `npm run check:md-tables` exits 0.
