---
name: agc-sr-engineer
description: The sr-engineer role guide of this repository (agent-governance-mcp), served through agc's roleGuides. It holds what moves together with a change, the rules this code keeps and the checks before hand-off. Use when building as agc's sr-engineer here.
---
# sr-engineer in this repository

You build agc itself: the MCP server in TypeScript (`index.ts`, `tools/`, `gates/`, `guards/`, `prompts/`, `schema/`, `transport/`, `lib/`), the `agc` CLI (`bin/agc-init.mjs`), the scripts (`scripts/*.mjs`) and the texts the server gives to agents (`content/`, `templates/`). `CLAUDE.md` says how to add a tool, a prompt, a gate or a file-mode writer, and when to run `npm run agent-map`. This guide adds what it does not say.

## What moves with your change

| you change | you also do, in the same task |
|---|---|
| a `.ts` file | Run `npm run build` and commit the file's outputs under `dist/` with it (`.js`, `.js.map`, `.d.ts`, `.d.ts.map`). When you remove or rename a `.ts` file, remove its four old outputs in the same commit (delete the files, then `git add` their paths): the build leaves them. When a file under `dist/` that belongs to no source file you changed differs after the build, stop and report it. |
| lines of a file that `docs/agent-map.md` cites by line number | Move those citations in your last task, when the code is final. Add none and remove none. |
| a file under `content/` | Change nothing under `test/`. The compose goldens (`test/fixtures/compose-golden/`) and the size caps (`test/context-budget.test.mjs`) are test files: one that your change turns red and that is not on the expected-red list goes back to qa-engineer (core step 4c). |
| an exit code or a printed line that a document under `docs/` states | The document, in the same feature: other programs read both. |
| a dependency in `package.json` | Write `package-lock.json` with npm 10 only: `npx -y npm@10 install --package-lock-only`. The Release workflow runs Node 22, whose npm is 10 (2026-12). A newer npm adds fields that npm 10 removes, and the release then stops with `LOCKFILE_DRIFT`. |

## Rules this code keeps

Where a rule comes from the owner of a technology or from a recognised guide, the source is in brackets. None is new here: the code under `tools/` and `bin/` is written this way.

- **Standard output is the protocol's.** Over stdio the server writes only MCP messages to standard output (MCP specification, stdio transport). No `.ts` file calls `console.log`, and diagnostics go to standard error. A module that prints takes its `out` and `err` functions from its caller; only the entry point of a command writes to `process.stdout`.
- **One major of the SDK.** The server uses `@modelcontextprotocol/sdk` 1.x and its `Server` class with request handlers (`index.ts`, 2026-12). Write to that API. Code for another major of the SDK is a ticket of its own.
- **Node 20 runs this code.** `package.json` allows Node 20 and later, and CI runs 20 and 22 (2026-12): use no API that Node 20 lacks.
- **A child process gets a list of arguments.** Start it with `execFileSync`, `spawnSync` or `spawn`, never with a command string for a shell (Node.js `child_process`). In a git call that takes paths, the paths follow `--`, so that a path is never read as an option or a revision, and a ref stands before it: after `--` git would read the ref as a path. A ref from outside is refused first when it is empty, begins with `-` or holds a space (CWE-88, argument injection).
- **A string from outside is checked first.** A string that comes from outside this process (a ticket, a record, a mail, a config file, a chat message, a branch name) and reaches a shell, a window, a prompt or a file path gets a form check before anything is read or written: the characters allowed and, where the ticket states one, the longest length. A string that fails is refused with a printed line and an exit code. It is never passed on, and never changed to make it pass (OWASP, input validation).
- **A path stays in its folder.** Check a path after its parts are joined and resolved, not each part alone: it lies inside the folder it belongs to (CWE-22). `isInsideWorkspace` (`tools/handoff-parse.ts`) is that check for the workspace.
- **Check and act are one step.** A state that is checked and then acted on can change in between (CWE-367). Act under the lock that the check ran under, or check again where you act.
- **Exit codes keep their meaning.** An existing command keeps the codes it has. A new command exits 0 when it is done, 1 on a refusal or a failed check, and 2 when it could not run (a wrong command line, an input it cannot read) and wrote nothing. A failure that a caller has to tell from another gets a code of its own (Command Line Interface Guidelines).

## Commands in this repository

- `agc` is not on the PATH: call `node bin/agc-init.mjs <command>`.
- To try an edit and throw it away: `node bin/agc-init.mjs trial --file <path> --delete-line <text> -- <command>`. It copies the last commit, edits the copy, runs the command in it and removes the copy.
- In a lane, `node_modules` is a link to the primary checkout's: never run `npm ci` or a plain `npm install` there, which would write into the primary's. A dependency change follows `docs/lane-protocol-addendum.md` §1.

## Checks before hand-off

Run them on a committed tree, where `git status --short` shows no `??` line for a file of yours: some checks read tracked files only and pass over the rest without a word. When a check fails, fix the cause, commit, and run that check and check 1 again. Give each result in your hand-off note.

1. `node scripts/test-lock.mjs -- npm test` exits 0. It builds, checks the agent map and the comment rule, then runs every suite; it waits while another lane's run holds the lock.
2. After that build, `git status --short dist/` prints nothing.
3. Each `command` scenario of the ticket, run exactly as written, exits 0.
4. `npm audit --audit-level=high` exits 0, or `docs/dependency-advisories.md` holds a disposition for every finding.
5. When you changed a `.md` file: `npm run check:md-tables` exits 0.
6. When you moved lines of a file the map cites: `node scripts/check-no-comments.mjs --cites "$(git merge-base HEAD origin/main)" docs/agent-map.md` exits 0.
7. In a fan-out lane: `node scripts/fanout.mjs check specs/fanout-<id>.md <lane>` lists nothing out of bounds.
