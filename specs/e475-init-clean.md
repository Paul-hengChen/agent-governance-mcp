# e475-init-clean

## Problem Statement

`agc init` scaffolds a v1 root `tasks.md` (no sentinel, the `# Tasks` / `## Completed` template) and no
`.current/_primary/` files. In a workspace where `.current/_primary/tasks.md` is not git-ignored (every
`--artifacts=repo` workspace), the server's first task-ledger read runs the E125a `_primary` forward
migration (`tools/tasks-lane-migrate.ts` `migratePrimaryForward`): it rewrites `tasks.md` as a v2 index and
creates `.current/_primary/tasks.md` and `.current/tasks-index-receipt.json`. A repository that was just
initialised and committed is therefore dirty right after its first state read. `agc init` should write the
post-migration layout itself, so the server finds nothing to migrate.

PM investigation (2026-11-30, fresh `git init` + `node bin/agc-init.mjs init --artifacts=repo` + commit,
then the real stdio server `dist/index.js` over JSON-RPC):

| read | effect on a fresh, committed `--artifacts=repo` workspace |
|---|---|
| `tw_get_state` alone | no file written (`exists:false`; `readHandoffState` with no handoff writes nothing) — `git status --porcelain` empty |
| `tw_detect_drift` (the Pre-Flight's second call) | ` M tasks.md`, `?? .current/_primary/tasks.md`, `?? .current/tasks-index-receipt.json` |
| `tw_get_next_task` | same as `tw_detect_drift` (every `parseTasksFromFile` / `getNextTaskFromFile` caller runs `ensureTasksMigrated`) |
| default `--artifacts=local` | migration skipped (lane path git-ignored → option A, root `tasks.md` stays the ledger); nothing changes |

So the files the ticket's Context names come from the first **task-ledger** read of the Pre-Flight read
sequence (`tw_get_state` → `tw_detect_drift`), not from `tw_get_state` itself. Seeding the post-migration
trio below, committing it and running `tw_get_state`, `tw_detect_drift` and `tw_get_next_task` left
`git status --porcelain` empty (verified by hand, same harness).

The post-migration bytes for the init template body `B` (the current `tasksTemplate` in `bin/agc-init.mjs`,
`B` = `# Tasks\n\n<!-- Append via tw_add_task. -->\n\n## Completed\n\n<!-- tw_complete_task will move items here -->\n`):

| file | exact bytes the server writes |
|---|---|
| `tasks.md` | `<!-- schema_version: 2 -->\n` + `<!-- tasks_role: index — the tw_* ledger for lane _primary is .current/_primary/tasks.md (E125a); tw_* never writes this file -->\n` + `B` |
| `.current/_primary/tasks.md` | `<!-- schema_version: 2 -->\n` + `B` |
| `.current/tasks-index-receipt.json` | `{"bodySha256":"<sha256 hex of B>"}\n` (`B` is already canonical, so `normalizeIndexBody(B)` = `B`; today `391a6cb26585015e0463bcc32184fd351ffa79fc2b7b2005dd5f6fe23769593d`) |

## User Stories

- As an integrator adopting agc with `--artifacts=repo`, I want `agc init` to write the exact layout the
  server expects, so that the first state read after committing the scaffold leaves the working tree clean
  and no unrelated pull request has to carry the migration.
- As an existing adopter, I want re-running `agc init` to leave my `tasks.md` and `.current/` alone, so that
  a re-init never rewrites my ledger.

## Acceptance Criteria

Ticket: docs/tickets/E475.md

- **S1** — The first read leaves no change.
  proof: `node --test test/e475-init-clean.test.mjs` (the S1 test)
- **S2** — Init on an existing workspace changes nothing new.
  proof: `node --test test/e475-init-clean.test.mjs` (the S2 test)

Interpretation recorded for S1 (batch lane: decided and recorded, not stopped): "the first `tw_get_state`"
is tested as the Pre-Flight read sequence an agent actually runs on its first read — `tw_get_state`, then
`tw_detect_drift` (and `tw_get_next_task`), all against the real server — because `tw_get_state` alone
already leaves the tree clean today (table above) and the files the ticket's Context names are written by
the task-ledger read. The S1 test must also assert the literal `tw_get_state`-only case. The test must run
in a workspace where the `_primary` lane path is not git-ignored (`--artifacts=repo`), which is where the
defect shows; qa may add the `--artifacts=local` case as a second assertion. Test file name, harness
(stdio server spawn vs. direct `dist/` import) and exact assertions are qa-engineer's interface choice.

## Implementation notes (for sr-engineer)

- The fix lives only in `bin/agc-init.mjs`, in the `tasks.md` scaffolding step.
- Write the trio (the three files above, exact bytes) only when **all** of these hold, so the scaffold
  matches what the server would migrate to and nothing else changes:
  1. `tasks.md` does not exist yet (fresh scaffold), and neither `.current/_primary/tasks.md` nor
     `.current/tasks-index-receipt.json` exists;
  2. `.current/_primary/tasks.md` is **not** git-ignored in the workspace after init's own exclude step
     (the server's predicate, `isLanePathIgnored`: `git check-ignore -q -- .current/_primary/tasks.md`
     exit 0 = ignored; any error or no git = not ignored). When it is ignored (default `--artifacts=local`)
     the server never migrates, so init keeps today's v1 `tasks.md` and writes no `.current/_primary/`
     file — scaffold content for local-mode workspaces stays byte-identical to today.
  Otherwise (any of the trio already present) keep today's skip-if-exists behaviour and write none of them.
- Compute the receipt from the template body with `node:crypto` sha256 (do not hard-code the hex); the
  sentinel version is `CURRENT_VERSIONS.tasks` = 2 — a literal in `bin/agc-init.mjs` is acceptable (the S1
  test fails if the server's version moves), importing from `dist/` is also acceptable if `bin/agc-init.mjs`
  already does so elsewhere. No `.ts`, `dist/` or other file may change.
- Keep the `Created:` line ordering so `tasks.md` still directly follows `.current/.config.json`
  (`test/p0-onboarding-lite-default.test.mjs` matches `Created: .current/.config.json, tasks.md`); the new
  paths, if listed, go after `tasks.md`.
- Workspace prefix (init from a subdirectory, E239): all three paths are relative to the init `cwd`, the
  same directory the server is given as `workspace_path`.
- Do not change any other scaffold content (the ~45 existing tests that read `bin/agc-init.mjs` are
  forbidden to this lane).

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| tasks.index-notice | `<!-- tasks_role: index — the tw_* ledger for lane _primary is .current/_primary/tasks.md (E125a); tw_* never writes this file -->` | authored-here — copied byte-for-byte from `TASKS_INDEX_NOTICE` in `tools/tasks-lane-migrate.ts`; must match the server, not new copy |
| tasks.sentinel | `<!-- schema_version: 2 -->` | authored-here — the server's `currentSentinel()` for `CURRENT_VERSIONS.tasks` = 2 |

No user-facing CLI output string is added or changed (beyond listing new paths in the existing `Created:` line, if sr-engineer lists them).

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Changing what the server writes on a read (ticket Out of scope): no edit to `tools/tasks-lane-migrate.ts`,
  `tools/handoff-parse.ts` or any `.ts` / `dist/` file.
- Migrating already-initialised v1 workspaces (S2: re-init leaves them byte-identical; their first read still
  migrates as today).
- Linked worktrees / feat-lane ledgers (`agc feature start`); only the `_primary` trio of a fresh init.
- Release bookkeeping (version bump, CHANGELOG, backlog) — release-engineer / integrator, post-PASS.

## Dependencies / Prerequisites

None blocking. Resource Audit: the ticket and manifest row contain no external references (no URL, Figma,
JIRA or ticket links outside this repo). No question batch: the one interpretation (S1 read sequence) is
recorded above under Acceptance Criteria. Mode = no-design (no `design/e475-init-clean.md`).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E475 | `agc init` writes the post-migration `_primary` task layout (v2 index `tasks.md`, `.current/_primary/tasks.md`, receipt) when the lane path is not git-ignored, so the first read changes nothing; re-init stays byte-identical | none | 2 | `bin/agc-init.mjs`, `test/e475-init-clean.test.mjs` | — |
