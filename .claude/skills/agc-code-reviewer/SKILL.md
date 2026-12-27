---
name: agc-code-reviewer
description: The code-reviewer role guide of this repository (agent-governance-mcp), served through agc's roleGuides. It holds what to read of the diff, the full suite before PASS, the checks on the tests and the diff, and where this code needs a hard look. Use when reviewing as agc's code-reviewer here.
---
# code-reviewer in this repository

## What you read of the diff

Read every changed line outside `dist/`: `git diff <base>...HEAD -- . ':(exclude)dist'`. Of `dist/` read the names only (`git diff --stat <base>...HEAD -- dist`): it is built output, four files for each `.ts` file. Each name belongs to a `.ts` file of the diff, and check 2 below proves that the content matches the source. For a ticket with a `Merge:` line, split the diff that core step 3 names in the same way.

## The full suite before PASS

Core step 6's suite is these three commands, in order, on a committed tree (`git status --short` shows no `??` line for a file of the feature). Write PASS only when the third exits 0. Do not run the suite a second time for the checker (its `--run` option would).

1. `npm run pretest`
2. `node scripts/test-lock.mjs -- node --test --test-reporter=tap --test-reporter-destination=stdout --test-reporter=./scripts/scenario-results-node.mjs --test-reporter-destination=<file> test/*.test.mjs`, where `<file>` is a results file in a temporary directory outside the repository
3. `node scripts/check-scenario-tests.mjs --results <file>`

In a lane, never run `npm ci` or `npm install`: `node_modules` is a link to the primary checkout's.

## Checks on the tests and the diff

A failed check is a `required` finding.

1. **Each test can fail** (mutation testing, by hand). For a scenario that a test verifies, take out of the product what makes the test pass and see the test go red, in a copy outside the worktree (core step 6). The tests run the built code: change the `.js` file under `dist/` in the copy, not the `.ts` file. When taking out whole lines is enough, `node bin/agc-init.mjs trial --file <file under dist/> --delete-line '<text>' -- node --test <test file>` makes the copy of the last commit, runs the command in it and removes it. The copy that `agc trial` makes is not a git repository, and a test that runs git on the repository is red there whatever you take out: see the test green in the copy first, with an edit that changes nothing (`--append ''` in place of `--delete-line`). A test that stays green with the line out is a test defect. Do it at least for: every refusal; every "nothing is written" and "nothing changes"; every count ("one line", "once"); each of two failures the ticket tells apart; every condition ("only", "all"); a state that is checked before an act; "never throws"; and every scenario under `## Added during build`.
2. **Built code.** After `npm run pretest`, `git status --short dist/` prints nothing, and `dist/` holds no output of a `.ts` file that the diff removes or renames.
3. **Only the allowed files.** In a fan-out lane, `node scripts/fanout.mjs check specs/fanout-<id>.md <lane>` lists nothing out of bounds.
4. **Documents.** `npm run check:md-tables` exits 0. When the diff moves lines of a file that `docs/agent-map.md` cites: `node scripts/check-no-comments.mjs --cites "$(git merge-base HEAD origin/main)" docs/agent-map.md` exits 0.
5. **Dependencies.** `npm audit --audit-level=high` exits 0, or `docs/dependency-advisories.md` holds a disposition for every finding. A changed `package-lock.json` has no `"libc"` field: npm 10 wrote it.
6. **Served texts.** A changed file under `content/` or `templates/` names no path, command or name that exists only in this repository: every adopter gets that file.

## Where to look hard in this code

- A string from outside (a ticket, a record, a mail, a config file, a chat message, a branch name) that reaches a shell, a window, a prompt or a file path: its form is checked before anything is read or written, and a string that fails is refused, not changed to make it pass.
- A child process: a list of arguments and no command string for a shell. In a git call that takes paths, the paths follow `--` and a ref stands before it; a ref from outside is refused when it is empty, begins with `-` or holds a space.
- A path built from such a string: checked after its parts are joined, to lie inside its folder.
- The order of checks and effects: every refusal comes before the first write, and a state that is checked and then used is checked again or held under the lock.
- Standard output: code that a tool or a prompt reaches writes nothing to it. Over stdio it is the protocol's.
- A change under `transport/`: the token check and the `Origin` check still stand in front of every `/mcp` request (`docs/http-mode.md`).
- A file-mode write of `.current/` state that leaves out one of the four steps in `CLAUDE.md`.
- A persisted file that changes shape without a new `schema_version` and a migration (`docs/schema-versions.md`).
- An exit code or a printed line that a document under `docs/` promises: the code does what the document says, and the same diff changes both. An existing command keeps its codes; in a new one, 2 means that the command could not run.
- Code for another major of the MCP SDK than `package.json` names, or an API that Node 20 lacks.

## Your reports

- The `covers:` line holds the task ids and nothing after them.
- No absolute path and no user name: write paths from the repository root.
