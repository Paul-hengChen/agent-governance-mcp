# e721-usage-report

## Problem Statement

agc's one record of usage is written only while a brake setting is on, and it holds subagents only. No main session is in it: not a
lane's coordinator, an integrator's window, a conductor's or a spec-workshop's. Claude Code already keeps every request of every
session on the machine that ran it. This feature adds one script that reads those records after a run and adds up the tokens of
every window and every subagent. No hook is added or changed.

## User Stories

- As the person who starts a run of tickets, I want the tokens of every window and subagent added up after the run, so that I see
  where the usage went.
- As a person who changes how windows and subagents work, I want the figures for each kind, part and model in a fixed JSON form, so
  that I can compare two runs.

## Acceptance Criteria

Ticket: docs/tickets/E721.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11.

Each scenario is one acceptance criterion. No scenario was added at this cut.

| scenario | test task | build task |
|---|---|---|
| S1, S2, S3, S4 | T-E721-01 | T-E721-04 |
| S5, S6, S11 | T-E721-02 | T-E721-05 |
| S7, S8 | T-E721-03 | T-E721-06 |
| S9, S10 | none, verified by the ticket's command | T-E721-07 |

## Design

The ticket's Context fixes what the script reads, the command, the report, the JSON form, the exit codes and the content of the new
guide section. Follow its wording; nothing in it is decided again here.

### For the tests

- The tests build their records in a temporary directory and pass it as the projects directory. No test reads the records of the
  machine it runs on, and no test reads `docs/install.md`.
- The script exports its functions for the tests. The ticket gives them no names: qa-engineer chooses the names and parameters once,
  in T-E721-01, and the later test files use the same ones. The report object has the shape of the ticket's JSON form.
- Only files named `test/e721-*.test.mjs` may be added, so there is no shared helper file: each test file builds its own records.
- S4 compares the script's list with the names of `PROMPT_REGISTRY`, imported from the built registry in `dist/`.
- Every new test goes into `qa_reports/expected-red_e721-usage-report.txt`: the script does not exist yet.

### How three sentences of the ticket are read

Each is the plain reading of the ticket's words, written down so that tests and script agree.

1. **A prompt is in the text of a `user` line.** The text is `message.content` when it is a string, and the `text` blocks when it is a
   list. The content of a tool result is not the line's text: a session that prints another session's record does not take that
   session's kind. On this machine 10 tool results of this repository's sessions hold the marker.
2. **Lines left out are those of the records the report reads through**: the records of the sessions that belong to the report, of
   their subagents and of their model calls. A session of another directory is read only as far as its first `cwd`. The number of files
   left out covers the whole projects directory, as the ticket says; subagent and meta files are opened only for sessions that belong
   to the report.
3. **The text form prints each figure in plain digits**, without separators or rounding, because S7 looks for each figure of the JSON
   form in it.

The rule that no absolute path is printed holds for the error messages too: the message for a missing projects directory does not
name the path.

### For the guide section

`## Usage report (Claude Code only)` goes after the last section of `docs/install.md`, *SubagentStop usage hook*. No line above it
changes: the architecture map cites `docs/install.md:272` and `docs/install.md:387-389`. The section holds the literal words that the
command of S9 looks for, `session records`, `call:compact`, `cacheWrite1h`, `leftOut` and `usage hook` among them.

### Checked at this cut

| check | result |
|---|---|
| command of S9 on the base commit | exit 1, the section does not exist yet |
| command of S10 on the base commit | exit 0; it must stay 0 |
| `node scripts/check-tickets.mjs docs/tickets/E721.md` | 11 scenarios, 0 problems |
| 520 session records of this repository on this machine | each record's requests stand in the order of their times, so the first request by line and by time are the same |
| `package.json` | has no list of shipped files, so the script ships without a change there |

### No architecture step

One self-contained script that imports only Node's own modules, and one guide section. No module of agc uses it, no data model
changes, and the ticket already fixes the command and the JSON form. The next role is qa-engineer.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| guide.heading | `## Usage report (Claude Code only)` | ticket E721, *Documents* |
| cli.usage | the command block under *The command* in the ticket, on standard error with exit 64 | ticket E721, *The command* |
| json.fields | the field names of the ticket's example | ticket E721, *The JSON form* |
| text.none | `no session matched` | authored-here — the ticket asks the report to say it (S8); its own words |
| text.left-out | `left out: <n> files, <n> lines` | authored-here — the ticket asks for both numbers and gives no wording |
| error.projects | `usage-report: the projects directory does not exist or cannot be read` | authored-here — error message for exit 1, names no path |

The rest of the text form's wording is sr-engineer's: tests check the figures and names that S7 lists, not the layout.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Prices or a cost in money; a budget, a warning or any use of the figures by a role.
- Any change to the usage hook, to `tools/usage-accounting.ts`, to `tw_gate_stats` or to the brake.
- A record written during the run; other hosts than Claude Code.
- Every file outside the ticket's allowed paths, `dist/`, `package.json` and `docs/agent-map.md` included.

## Dependencies / Prerequisites

- No other ticket has to be merged first.
- No external reference is open: the ticket names only files of this repository and the record format it describes itself.
- Visual Structural Assertions omitted: the ticket's `design` field is empty and there is no design file.

## Gate Summary

No design source, no schema change, no external reference, no open question.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E721-01 | qa-engineer: tests of S1–S4 (requests, sessions, kinds); choose the names of the exported functions; start the red-test list | none | 1 | `test/e721-sessions.test.mjs` |
| T-E721-02 | qa-engineer: tests of S5, S6 and S11 (subagents, time range, model calls); add them to the red-test list | T-E721-01 | 1 | `test/e721-parts.test.mjs` |
| T-E721-03 | qa-engineer: tests of S7 and S8 (the command, both output forms, exit codes); finish the red-test list | T-E721-02 | 1 | `test/e721-command.test.mjs` |
| T-E721-04 | sr-engineer: the script's reading of session records, the choice and kind of sessions, and the report of the main sessions; tests of S1–S4 pass | T-E721-03 | 1 | `scripts/usage-report.mjs` |
| T-E721-05 | sr-engineer: subagents, model calls, the time range and the totals; tests of S5, S6 and S11 pass | T-E721-04 | 1 | `scripts/usage-report.mjs` |
| T-E721-06 | sr-engineer: the command with its options, exit codes, text form and JSON form; tests of S7 and S8 pass | T-E721-05 | 1 | `scripts/usage-report.mjs` |
| T-E721-07 | sr-engineer: the guide section after the last one; commands of S9 and S10 exit 0 | T-E721-06 | 1 | `docs/install.md` |
