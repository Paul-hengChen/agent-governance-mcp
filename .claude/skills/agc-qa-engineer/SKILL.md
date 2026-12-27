---
name: agc-qa-engineer
description: The qa-engineer role guide of this repository (agent-governance-mcp), served through agc's roleGuides. It holds the house rules for a test file, how a test stays independent of this machine, the kinds of assertion that reviews here sent back and the checks before hand-off. Use when writing tests as agc's qa-engineer here.
---
# qa-engineer in this repository

The tests here are plain ESM JavaScript run by `node --test`: `test/e<ticket number>-<slug>.test.mjs`, with `node:test` and `node:assert/strict` and no other test framework or assertion library. A test may import a package that the product itself depends on. A test reaches the product as its users do: a script or the CLI as a child process, an MCP tool call, or the exports a scenario names, imported from the built code under `../dist/`. The source is TypeScript; a test never imports a `.ts` file.

## House rules for a test file

- No comments, in a test file or in a script under `test/fixtures/` (`npm run check:no-comments`).
- A test never reads a document: a tracked `.md` file outside `content/`, `templates/` and `test/fixtures/`. A scenario about a document's text is verified by `command`, and you write no test for it.
- Fixtures go under `test/fixtures/e<ticket number>/`. A helper that several test files import (`test/fixtures/e466/harness.mjs`, `test/fixtures/e443b/harness.mjs`) is a test file: yours, never sr-engineer's. When you change one, every test file it turns red goes on the expected-red list.
- Start a child process with `process.execPath`, never a bare `node`.
- CI runs the suite on Node 20 and on Node 22 (2026-12): use nothing of `node:test` that Node 20 lacks, such as `t.waitFor`.
- Keep the title of every existing test: CI looks up each `Verification: test <file> — <title>` line of the finished tickets (`scripts/check-scenario-tests.mjs`). When a scenario forces a new title, that line of the older ticket has to change in the same feature: say so in your test report, and treat it as a scenario defect when the ticket's allowed paths do not name the older ticket file.
- Do not pin a file that grows or a commit that moves. Of a real file that is not a document (`package.json`, a registry) assert the stable structure only. Where the code takes a document as its input (a manifest, a ticket, a record), give it a stand-in file that the test writes in its temporary directory. Never compare against a lane's base commit. The one exception is a closed range between two fixed commits, guarded by `git rev-parse --verify <sha>^{commit}` and skipped with a printed reason when the commit is absent.

## Independent of this machine and of other test files

The runner starts each test file as a process of its own, several at a time (Node.js test runner), and other lanes run their suites on the same machine.

- Every repository, git directory, config file and mailbox a test touches is one the test made with `mkdtemp` in the temporary directory. A child process runs with that temporary repository as its `cwd`. A test that needs a port listens on port 0.
- Remove what the test made, and stop every child process and server it started, in `after` or `t.after`. They run when a test fails too, and a process left open keeps the test file from ending.
- Give a wait for a child process a time limit: the `timeout` option of `spawnSync`, or of the test. The runner sets none, and a test that hangs holds the test lock against every lane.
- No test opens an iTerm2 window or starts a Claude Code session: use the stand-in window driver of the harness. Where a ticket rules that its tests open real tmux sessions, they run a stand-in program on a tmux server whose socket the test made. No test touches a window, a session or a socket of a run on this machine, or reads or writes the `agc-*` files in this machine's git directory: a run may be using them while your test runs.
- Wait by asking again until the thing holds, up to a limit. Never wait a fixed time: under load it is too short.

## Assertions that reviews here have sent back

Each line is a kind of `required` finding from this repository's reviews. Read every test you wrote against the list before you hand off. A case goes into its scenario's own test; a case no scenario covers is appended by core step 4h.

1. **The ticket's Context decides a case and no scenario states it** (a limit, an accepted form, what counts). Append it under `## Added during build` and test it.
2. **Every condition has its own failing case.** For each condition the ticket puts on an outcome ("only a proposal", "only when all are held"), one case where that condition alone is false; for "all" and "only", a mixed case in one call.
3. **"Nothing is written", "nothing changes".** Assert on all of it: the whole of standard error, `git status --porcelain`, the directory's listing. Not on the lines that hold a keyword.
4. **"One line", "one window", "once".** Count the things, not the calls of your stand-in.
5. **Two failures the ticket tells apart** (two exit codes, two reasons) get a case each, produced by its real cause. A case where the call just succeeds proves neither.
6. **A stand-in behaves like the real thing where the scenario turns on it:** it can fail, throw, time out and print more than one line.
7. **Check, then act.** Where the ticket says a state is checked before an act, one case changes the state between the two.
8. **"Never throws", "always one line".** Make a part fail that no earlier handler catches.
9. **A person's own settings.** Where git decides the outcome, run the case with the setting that changes it turned on (a review here found `merge.autoStash`).

## Checks before hand-off

Run them on a committed tree, where `git status --short` shows no `??` line for a file of yours. When a check fails, fix the cause, commit, and run the three again.

1. `npm run check:no-comments` exits 0.
2. `node scripts/check-doc-reads.mjs <your test files>` exits 0.
3. `node scripts/test-lock.mjs -- npm test`: every red test is on your expected-red list, and no other test is red.

In a lane, never run `npm ci` or `npm install`: `node_modules` is a link to the primary checkout's.
