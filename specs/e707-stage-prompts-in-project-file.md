# e707-stage-prompts-in-project-file

## Problem Statement

The block that `agc init` writes into a project's `CLAUDE.md` or `CLAUDE.local.md` is the only text on agc that every session of that project reads. It says to follow the constitution, but not which prompt plans a change, which one runs approved tickets and which one takes a small edit. An agent that is asked to start one of these has to search agc's own files. After this change the block names the prompt for each of the three stages.

## User Stories

- As a person who works in a project that uses agc, I want every session to know which prompt belongs to which stage, so that I get the right prompt named without a search.
- As the owner of a project that already has the block, I want to get the lines by running `agc init` again, so that I edit nothing by hand.

## Acceptance Criteria

Ticket: docs/tickets/E707.md

- S1, S2, S3
- Added during build: none

### Verification method

| method | scenarios |
|---|---|
| automated test | S1, S2, both in `test/e707-stage-prompts-in-project-file.test.mjs` |
| command | S3 |

## Design

### The two files

The three lines `stage.plan`, `stage.run` and `stage.small` under *Copy / Strings* go into `templates/agent-adapters/claude.md` and into the block of this repository's `CLAUDE.md`, byte for byte the same, in this order. They stand directly after the line `- Follow all rules in the constitution (MCP server: agent-governance-mcp).`, in the same list, with no blank line and no new lead-in; the blank line before `## Execution Profile — Claude Code` stays. Each is one physical line. Nothing else in either file changes, the version stamp included.

`bin/agc-init.mjs` needs no change: it writes the template whole, and on a second run replaces everything between the markers.

### Tests

New file `test/e707-stage-prompts-in-project-file.test.mjs`, no comments. It runs `bin/agc-init.mjs` in temporary directories and reads only what `agc init` wrote there and, where needed, the template. It never reads this repository's `CLAUDE.md`, which is a document; S3 is the ticket's command and gets no test.

- S1: an empty git repository, once with `agc init --adapter=shared` (block in `CLAUDE.md`) and once with `agc init --adapter=local` (block in `CLAUDE.local.md`). The text between the markers holds each of the three lines exactly once, and under the *Agent Governance* heading, before the next `## ` heading.
- S2: a repository whose `CLAUDE.md` holds text of the project before and after the earlier block. The earlier block is a fixed text in the test, without the three lines and with an older version stamp; it is not derived from the template by removing lines, so that the test does not depend on the change it checks. After `agc init` the block holds each of the three lines once, there is one pair of markers, and the text before and after the block is byte-identical.
- Both are red before the build. `qa_reports/expected-red_e707-stage-prompts-in-project-file.txt` lists them.

### Existing tests and citations, checked on the branch

- Five existing test files read the template: `test/agc-adapters.test.mjs`, `test/e393-builder-judge-core.test.mjs`, `test/e435-remove-old-path.test.mjs`, `test/e444-claude-local-adapter.test.mjs` and `test/e617-hook-install-root.test.mjs`. They look for single lines or banned words, or stamp the template and compare; none counts its lines. No test reads this repository's `CLAUDE.md`.
- With the three lines in both files of a scratch copy, the 1,110 tests of every file that names `CLAUDE`, `agent-adapters` or `agc-init` passed, `check:agent-map` and `check:no-comments` exited 0, and the command of S3 went from exit 1 to exit 0. No test needs a re-baseline.
- In `CLAUDE.md` only the lines after 264 move. The citations that `docs/agent-map.md` holds (lines 214 and 221-233) and those of the open ticket E708 (lines 221-224) stand before that. Citations of later lines, and of the template, stand only in done tickets, the backlog and discussion records, which describe an earlier commit.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| stage.plan | ``- To plan a change and cut it into tickets, start the `spec-workshop` prompt.`` | docs/tickets/E707.md, Context |
| stage.run | ``- To run approved tickets, start the `conductor` prompt, then send the path of their discussion record as the next message.`` | docs/tickets/E707.md, Context |
| stage.small | ``- For a small edit of one source file that needs no new test, start the `teamwork-lite` prompt.`` | docs/tickets/E707.md, Context |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- The adapters for other tools (`AGENTS.md`, `.antigravityrules`): the conductor runs in Claude Code only.
- A longer guide in the block, and a warning of `agc check` for a block of the same version without the lines.
- The introduction that the server sends (ticket E708); its test keeps the prompt names of the two texts together.

## Dependencies / Prerequisites

- None open. Ruling Q6 of `docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md` and the ticket decide the behaviour.
- Chain: qa-engineer → sr-engineer → code-reviewer, dispatch mode `feature`. No architect hop: two Markdown files change, with no module, data model or interface.
- No external reference. Visual Structural Assertions are left out: the ticket has no design.
- No tracked file holds an absolute path of a machine.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E707-01 | qa: the new test file for S1 and S2, and the list of expected red tests | — | 1 | `test/e707-stage-prompts-in-project-file.test.mjs` |
| T-E707-02 | sr: the three lines in the template and in this repository's own block (S1, S2, S3) | T-E707-01 | 2 | `templates/agent-adapters/claude.md`, `CLAUDE.md` |
