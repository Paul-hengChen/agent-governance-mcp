# e708-server-introduction

## Problem Statement

A session that has started no agc prompt knows agc only from the names of its tools and prompts and from the block in
the project file. In a repository that uses agc but is not agc's own, that is too little: asked how approved tickets
start, a session answered wrongly. The server can say what it is when a client connects, through the `instructions` of
its answer to `initialize`, and today sends none.

## User Stories

- As a person who works in a repository that uses agc, I want every session to know which prompt fits which stage, so that it does not guess.
- As the owner of a workspace, I want to replace that text or switch it off, as I can every other text agc serves.
- As a person whose repositories do not use agc, I want the server to add nothing to their sessions.

## Acceptance Criteria

Ticket: docs/tickets/E708.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10.

S9 and S10 were added at this cut, under the ticket's *Added during build*. Both extend a sentence of its Context: no
failure in looking the introduction up or in reading it may end the server; it then sends none and says why on stderr.

## Design

Settled by the ticket's Context; the points below are what it leaves open.

- **Text.** `content/server-introduction.md` is the `text` block of the ticket's Context, byte for byte, without the
  fence and with one newline at the end. It names agc's documents only through `<agc install>`.
- **Loader.** `prompts/build.ts` gets one exported function that returns the introduction for a workspace path, or
  nothing. It looks for `.current/` itself; the `managed` value of `resolveWorkspacePath` also accepts a `tasks.md` alone.
  The workspace's `.current/server-introduction.md` wins over the bundled file, and `fillInstallRoot` runs on either.
- **Two traps in `loadContent`.** For a missing bundled file it returns the text `[ERROR: … not found …]`, which must not
  become the introduction (S10). For a directory in place of the file, Node's error is `EISDIR` without the path, so the
  path has to be added to the message (S7). `loadContent` keeps its behaviour for its present callers.
- **Sending.** `index.ts` looks the introduction up and passes it as the `instructions` option of `Server`. When there is
  none, the option is left out, not set to an empty string. The `Server` object is built when the module loads, before
  `--port` is read further down, so the HTTP case has to be known by then: with `--port` nothing is looked up or sent.
- **Failures.** One `try` encloses the lookup of the workspace (`resolveWorkspacePath(undefined)`, which throws when the
  working directory is gone, S9) and the read. The server then writes one line on stderr and starts as usual.
- **Only white space counts as empty.** Decided here: an editor may leave a newline in a file that was meant to be empty.
- **Read once.** The text is read when the server starts, so a change reaches sessions that connect to a server started
  later. `docs/config.md` says so.

### Documents

Places are named by content; the line numbers in the ticket are those of an older commit.

| file | place | what it says afterwards |
|---|---|---|
| `docs/config.md` | first paragraph of *Override files in `.current/`* | the list of texts has the introduction, `server-introduction.md`; an empty file switches it off; it is read when the server starts |
| `README.md` | "Rules load only when you invoke a prompt, …" | rules still load only with a prompt; before that a session of a workspace with `.current/` gets the short introduction, and no rules |
| `docs/install.md` | the note at the head of *SessionStart hook* | the same; the reasons against registering the hook stay. Edit inside the one line |
| `CLAUDE.md` | *Governance context loading*, first paragraph, and the file list under *Layout* | the same, with "only one mode declaration" kept, because the introduction declares no mode; the list has `content/server-introduction.md` |
| `docs/architecture.md` | Layer 1 of *Three layers, one server* | the server sends the introduction when a client connects over stdio, before any prompt; the box keeps its width |
| `docs/agent-map.md` | the invariant "Governance context loads when an agc prompt is invoked" | what a session gets before that, with a citation of the code that sends it |

The block between the agc markers in `CLAUDE.md` is written by `agc init` and stays as it is.

Citations in `docs/agent-map.md` that this change moves, all to be corrected against the final files:

| citation today | what it cites |
|---|---|
| `index.ts:80-85` | the handler of `GetPromptRequestSchema` |
| `prompts/build.ts:132` | `renderArchitectureMapBlock` |
| `prompts/build.ts:382` | `buildPromptForRole` |
| `CLAUDE.md:214`, in two places | "tools never write to git" |
| `CLAUDE.md:221-233` | *Governance context loading*, up to the end of the paragraph on the hook |

`docs/config.md:21`, `docs/install.md:265` and `docs/install.md:380-382` stay right as long as those two files are edited
inside their lines. No other citation in the map names a file of this change.

### Tests

- One new file, `test/e708-server-introduction.test.mjs`, for S1–S7, S9 and S10; its creation is authorized here. S8 is
  the ticket's own command.
- S1–S3, S6, S7, S9 and S10 start the built server as a process of its own and read its answer to `initialize`. Set or
  clear `CLAUDE_PROJECT_DIR` for that process explicitly: a session of Claude Code sets it.
- S9: the working directory has to be deleted after the process that starts the server has entered it, and the server's
  entry file has to be given as an absolute path.
- S10: a copy of `dist/`, `content/` and `package.json` in a temporary directory, with a link to `node_modules`, serves as
  the install directory.
- S2 and S3 are true before the change too. They are not red at the hand-off and do not belong in the expected-red list.

### What existing tests say about it

Searched for tests that scan `content/`, that read one of the six documents or that look at `instructions`: seven
scans cover every file in `content/` (`e385`, `e434`, `e438`, `e440`, `e453`, `e514`, `e92`), and they look for old
wording that the introduction does not have. None pins a sentence that this change moves.

Tried on a scratch copy of `c83b6ef4` with the text, the code and rough edits of all six documents: the whole suite ran
5,344 tests, none failed and one was skipped; the S8 command, `check:agent-map` and `check:no-comments` exited 0. The
`instructions` and the stderr lines of S2, S6, S7, S9 and S10 were as written, those of S1 with the working directory
only, and with an install path of 200 characters the text had 1,989 characters (S5). S1 with `CLAUDE_PROJECT_DIR`, S3,
S4 and the lists of tools and prompts were not tried. No existing test needs a new baseline, so the cut names none.

### No architecture step

The change touches two modules, adds one function and no data model, and the ticket settles its design. The next role is
qa-engineer.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| introduction | the `text` block in the Context of docs/tickets/E708.md, byte for byte; not repeated here, so that there is one original | ticket E708, Context |
| introduction.failed | `agc introduction not sent: <reason>`, where `<reason>` starts with the path of the file when a file could not be read | authored-here — a line on stderr for whoever looks into the server's log; the ticket fixes its content, not its wording |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- The introduction over HTTP, a text for each client or language, and a client that starts the server outside the workspace without `CLAUDE_PROJECT_DIR`.
- The block that `agc init` writes, and the SessionStart hook.
- `docs/backlog.md` and `CHANGELOG.md`: the integrator's.

## Dependencies / Prerequisites

E703, E706 and E707 are done and on `main`. No question was open. The one external source, Claude Code's documentation
of MCP, was read on 2026-12-25: a server's instructions load at the start of a session and are cut after 4,096
characters, as the ticket says. Visual Structural Assertions omitted: no design file.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E708-01 | qa-engineer: tests for S1–S7, S9 and S10, the expected-red list, and the test names in the ticket's verification lines | none | 1 | `test/e708-server-introduction.test.mjs` |
| T-E708-02 | sr-engineer: the introduction's text, the code that reads and sends it, and the paragraph on override files (S1–S7, S9, S10; S8 for `docs/config.md`) | T-E708-01 | 4 | `content/server-introduction.md`, `prompts/build.ts`, `index.ts`, `docs/config.md`, `dist/index.*`, `dist/prompts/build.*` |
| T-E708-03 | sr-engineer: the other five documents say what loads without a prompt, and every citation in the map that this change moves is right (S8) | T-E708-02 | 5 | `README.md`, `docs/install.md`, `CLAUDE.md`, `docs/architecture.md`, `docs/agent-map.md` |
