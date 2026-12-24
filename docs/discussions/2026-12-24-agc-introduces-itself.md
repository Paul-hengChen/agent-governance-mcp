# agc tells every session what it is

Spec-workshop run, 2026-12-24. Source: the human's question in this session, why agents in other repositories that use agc
seem to know so little about it, and ruling Q11 of
`docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md`. Line numbers are those of `main` @ `e3ddd02d`.

## Survey

- **Before a prompt, a session knows almost nothing about agc.** It has the names of the tools and prompts and the block
  that `agc init` writes, which says to follow the constitution and names `/teamwork` and `teamwork-lite`
  (`templates/agent-adapters/claude.md:8-15`). The server itself says nothing when a client connects: it passes no
  `instructions` (`index.ts:88-91`), and the answer of the built server to `initialize` holds none.
- **In this repository that does not show.** Here agents have agc's own `CLAUDE.md`, source and documents in the working
  directory, and an architecture map that the workspace names (`architectureMap`, `docs/config.md:61`). Another repository
  has none of these: the `spec-workshop` prompt of the built server has the map's index here and not there.
- **There is a channel for it.** An MCP server may answer `initialize` with `instructions`; a client may add them to the
  model's system prompt, as a hint (the comment on `instructions` in the MCP SDK's types). Claude Code loads them at the
  start of every session and cuts them after 4,096 characters
  ([documentation](https://code.claude.com/docs/en/mcp), *For MCP server authors*). Other clients were not checked.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-24 | Does agc tell every session, when the server connects, what it is, which prompt belongs to which stage and where its documents are? (Q11 of the earlier record) | Yes, in a ticket of its own. | In part the human's decision of 2026-07-15 (E19, `docs/backlog.md:141`) that agc's context loads only when a prompt is invoked: one short text without rules now needs no prompt |

## Settled while cutting

Nobody ruled on these; the approval covers them.

- **Only a workspace with `.current/` gets it.** The question said that a repository without agc would pay for the text
  too, because the server is often registered for the user. That is not needed: the server can tell the two apart. The
  test it already has (`index.ts:57-59`) also accepts a `tasks.md` alone. A project may have such a file of its own, and it
  stays after `agc eject`, so the introduction looks for `.current/` only.
- **What it costs.** About 1,390 characters, plus the install path three times, in every session of such a workspace and in
  every subagent there. The limit is 2,048 characters with a long install path, half of what Claude Code shows.
- **Not over HTTP.** One server answers there for many workspaces, and its own working directory says nothing about the
  workspace of the client.
- **The SessionStart hook stays optional.** Two reasons were given for that: it puts its text into every session, and it
  contradicts a later `/teamwork` (`docs/install.md:382`). The first comes back here in a small form, about 1,390
  characters instead of the constitution and the lite role. The second does not: the introduction holds no rules, declares
  no mode, and says that a role, or a subagent's brief, decides once there is one.
- **A direct request stays direct.** The text says so, so that an agent does not send the human to a prompt for a small fix.
- **A workspace can replace the text**, as it can every other text of `content/` (`docs/config.md:563`). An empty file
  switches the introduction off, and one that cannot be read does not stop the server, although it is read at the start.
- **E707 stays.** It names three of the same prompts in the project file, which also reaches a client that ignores
  `instructions`. The introduction reaches a repository where nobody has run `agc init` again, and it names the documents.
  A test keeps the prompt names of the two together.
- **E707 gets one correction.** It offered `teamwork-lite` for "one or two files". That role stops at a second source file,
  a new public API, a needed test or a design decision (`content/skill-coordinator-lite.md:26`), and `README.md:136` says
  "one-file edits". Both texts now name one source file without a new test. The correction is in the record of E707 too.
- **When.** After the run of E703–E707. E703 changes the same part of `index.ts` and makes the last sentence of the text
  true, E707 writes the lines that the test compares, and E706 is the last wave of that run; all of them change
  `docs/agent-map.md` or `CLAUDE.md`.

## Trial

Built on a copy of `main` with E703–E707 in it. The whole suite ran 5,322 tests; none failed, one was
skipped, as before the change. No existing test had to change.

Fresh Claude Code sessions (2.1.358) were asked in an otherwise empty workspace that uses agc, one session for each answer:

| what the session had | question | models | answer |
|---|---|---|---|
| today's project-file block | how do approved tickets start? | Opus | wrong: `/teamwork`, after 13 turns |
| today's project-file block | how do conductor and integrator differ? | Opus | right, after 15 turns in agc's source |
| the block with E707's lines | how do approved tickets start? | Opus | right: `conductor`, then the path |
| the block with E707's lines | how do conductor and integrator differ? | Opus | right, after 15 turns in agc's source |
| today's block and the introduction | how do approved tickets start? | Opus | right, with the start conditions still unmet |
| today's block and the introduction | how do conductor and integrator differ? | Opus | right, after 4 turns, from `README.md` |
| E707's block and the introduction | how do approved tickets start? | Sonnet, Opus, Haiku, twice each | right, all six |
| E707's block and the introduction | a vague idea, how do I begin? | Sonnet, Opus, Haiku | right, all three: `spec-workshop` |
| E707's block and the introduction | a small change in two files with a test, how do I begin? | Sonnet, Opus | right, both: `teamwork`, not `teamwork-lite` |
| E707's block and the introduction | fix a typo; write a small function | Sonnet, Opus, Haiku | done directly, all six |
| E707's block and the introduction | how do conductor and integrator differ? | Opus | right, after 4 turns, from `README.md` |

The six answers on approved tickets were given with the final wording. The other rows with the introduction had one sentence
that differed: where the conductor runs. Sonnet and Haiku had read it the wrong way round, so it was rewritten and the
question asked again. A typo was also fixed directly, by all three models, with E707's block alone.

A subagent gets the text as well, after its first tool call: one that listed a directory first quoted it, and in the local
session records all 336 subagents of this repository had received the instructions of their servers that way. (Those records
are on the human's machine, not in this repository.)

## Tickets

| ticket | what it does | rulings |
|---|---|---|
| E708 | the server sends a short introduction when it connects to a workspace that uses agc | Q1 |

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E708 | — |

The run starts after E703–E707 are merged; they are in the wave table of
`docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md`. No checker looks for this: `fanout.mjs waves`
compares only the tickets of this table, and `precheck` (E704) does not read `depends on`. Whoever hands over the start
says it again.

## Review

2026-12-24, ticket-reviewer as a subagent, 3 rounds, 16 challenges (4 blocking, 12 advice), all closed by changes. The four
blocking ones were: the text offered `teamwork-lite` for two files, which that role refuses (E707 had the same words); the
command for the documents accepted an architecture map that nobody had changed; a `tasks.md` alone counted as a workspace
that uses agc; and the second task was over the `task_size` budget. The review also corrected a wrong statement of this
record: subagents do get the text. Round 3 replied `close`; its one point, that looking up the workspace may fail at the
start as well, was added to E708 afterwards and needed no further round.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-24 | human | Ruling Q1 as the human's own, the ticket file E708, the wave table (1 wave, after E703–E707 are merged), and the points under *Settled while cutting* | this spec-workshop session ("核准") |
