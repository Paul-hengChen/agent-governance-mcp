# e709-short-form-waves

## Problem Statement

The integrator goes on without a second approval only when its manifest was built from a wave table that the human
approved. The short form of spec-workshop writes no such table, so every fan-out of a ticket cut that way asks the human
again; at night it waits until morning. The short form gets a wave table with one row per ticket, approved in the same
confirmation as the ticket. Only texts change; no tool does.

## User Stories

- As a person who approves a small ticket, I want that one approval to be enough to run it, so that the run does not stop to ask me again.
- As a person with approved tickets from several records, I want one record that plans their waves, so that I approve the joint run once.
- As a person who starts a ticket of the short form, I want the same start as for any other ticket, with `teamwork` as the alternative and its limits said.

## Acceptance Criteria

Ticket: docs/tickets/E709.md

S1, S2, S3, S4, S5, S6.

No scenario was added at this cut.

## Design

The ticket's Context settles the wording, and rulings Q1–Q5 are closed. The texts under *Copy / Strings* are the ticket's,
character for character; build them as they stand.

### Where each text goes

| text | file and place | how |
|---|---|---|
| sop.short-form | `content/skill-spec-workshop.md:27` | replaces the words from "write its scenarios" to "writes no wave table."; what stands before and after them stays |
| sop.several-records | `content/skill-spec-workshop.md:18` | goes in before "Work that fits one or two files", in the paragraph below the list, never as a fifth bullet |
| sop.start | `content/skill-spec-workshop.md:64` | replaces the whole bullet |
| sop.outside-dependency | `content/skill-spec-workshop.md:55` | goes at the end of the bullet *Check* |
| format.merge-ticket | `docs/ticket-format.md:311-312` | replaces the bullet "The ticket runs in a lane, …" |
| readme.manifest | `README.md:71` | replaces "every new fan-out manifest", in the line; do not wrap the paragraph anew |
| readme.diagram | `README.md:41-43` | replaces the three lines; the arrow stays in its column |

No file gains or loses a line, so no citation of the architecture map moves. `dist/` holds none of these texts.

### The architecture map

Three lines of `docs/agent-map.md` change, each inside its line. The quoted words are the ticket's, and S6 looks for them
on that line; the words around them are sr-engineer's.

| line | quoted words it must hold |
|---|---|
| 118, *Wave table and fan-out manifest* | "in the short form too"; the human approves a manifest "only when no approved wave table covers" it |
| 155, *spec-workshop* | "in the short form too"; the record for approved tickets of "several records"; for the short form, `teamwork` "as the alternative" |
| 192, *Spec-workshop → ticket-reviewer → approval → fan-out* | the human approves a manifest "only when no approved wave table covers" it |

The line in the *Rulings index* is there already.

### Tests

- One new file, `test/e709-short-form-waves.test.mjs`, for S1–S4; its creation is authorized here. S5 and S6 are the
  ticket's own commands, which code-reviewer runs.
- S1 and S3 read the SOP both as the prompt serves it and as `tw_switch_role` returns it; S4 reads it as the prompt serves it.
- S2 needs no build work and has no sr-engineer task: `tools/fanout-waves.ts` accepts a table of one row already, as the
  record and the manifest of this ticket show. Its test is green today, does not belong in the expected-red list, and keeps
  that behaviour from now on. It makes its own record, ticket file and manifest in a temporary directory and passes that
  directory as `--primary`.
- The pins that move, with nothing else in their files:

| file | tests | change |
|---|---|---|
| `test/e423-spec-workshop.test.mjs` | AC6, AC9 | they look for the new sentence; the title of AC9 no longer ends with "short form no wave" |
| `test/e480-spec-workshop-sourcing.test.mjs` | S3 and the two whose titles start with "E480" | `COPY.short` and `BASE.shortRest` hold the new text; the check that the oldest sentence is gone stays |
| `test/e481-ticket-reviewer.test.mjs` | S6 | `SW.shortForm` holds the new text |
| `test/context-budget.test.mjs` | AC21 (spec-workshop) | 3936 becomes 4118 in the title, the assertion and the message, whose reason names this ticket and +182 |

- The expected-red list, `qa_reports/expected-red_e709-short-form-waves.txt`, holds S1, S3 and S4 of the new file, the six
  moved tests of the first three files, with AC9 under its new title, and one test of a file that nobody edits: S5 of
  `test/e516-spec-workshop-git-grant.test.mjs`. It demands that the size limit equals the size of the SOP, so it is red from
  the moment the limit is raised until the SOP has the new text. AC21 itself stays green in between. qa-engineer takes the
  list from a run, not from this paragraph.

### Tried

On a scratch copy of `f923b5d7` with the wording below, both README places and a draft of the three map lines, the 217 test
files that mention one of the changed files or `content/` ran 2,643 tests. Eight failed: the six pins, AC21, and S5 of
`test/e516-spec-workshop-git-grant.test.mjs`, which runs the file of AC21 again. With the limit at 4118 the last two pass;
at 4117 AC21 fails. The commands of S5 and S6, `check:agent-map` included, exited 0. No test outside the allowed paths
needs an edit.

### No architecture step

Texts only: no interface, no data model. The next role is qa-engineer.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.short-form | block 1 below | ticket E709, Context 1 |
| sop.several-records | block 2 below | ticket E709, Context 2 |
| sop.start | block 3 below | ticket E709, Context 3 |
| sop.outside-dependency | block 4 below | ticket E709, Context 4 |
| format.merge-ticket | block 5 below | ticket E709, Context 5 |
| readme.manifest | `a fan-out manifest that no approved wave table covers` | ticket E709, Context 6 |
| readme.diagram | block 6 below, its leading spaces included | ticket E709, Context 6 |

Block 1, sop.short-form:

````text
write the ticket file with its scenarios and their verifications, and a wave table in the record, one row per ticket, run the checks of step 5, then ask for one confirmation, which approves both; when the human declines, delete the ticket file.
````

Block 2, sop.several-records:

````text
Approved tickets of several records that are to run together fit too: compare their allowed paths, then write a new record that plans their waves in one table, which the human approves once; for that run it replaces the tables of their own records.
````

Block 3, sop.start:

````text
- **For a ticket of the short form** — the same start, and after it the alternative, two messages: the `teamwork` prompt, then the ticket's path. Say that there pm's cut usually needs an approval of its own and that `teamwork` does not merge. It works without a remote too; never offer it for a ticket with a `Merge:` line.
````

Block 4, sop.outside-dependency:

````text
It does not read the tickets: when one depends on a ticket outside the wave table that is not `done`, say with the start that the run has to wait for it.
````

Block 5, format.merge-ticket:

````text
- The ticket runs in a lane, because the permission to merge holds only there. Start it with the conductor or the
  integrator, in the short form too, and not with `teamwork`, which does not always open a lane.
````

Block 6, readme.diagram:

````text
 (goes to the human only                                  files, waves; no file overlap
  when no approved wave       │
  table covers it)            ▼
````

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Any change of `fanout.mjs`, `conductor.mjs` or the integrator SOP.
- A warning of `precheck` about a record without a wave table (Q4).
- Records that were approved before this change: their fan-out still asks the human.
- `docs/backlog.md` and `CHANGELOG.md`: the integrator's.

## Dependencies / Prerequisites

E705 and E706 are done and on `main`. No question is open, and there is no external reference. Visual Structural Assertions
omitted: no design file.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E709-01 | qa-engineer: tests for S1–S4 | none | 1 | `test/e709-short-form-waves.test.mjs` |
| T-E709-02 | qa-engineer: move the pins and the size limit that the new wording changes, and write the expected-red list from a run (S1, S3, S4) | T-E709-01 | 4 | `test/e423-spec-workshop.test.mjs`, `test/e480-spec-workshop-sourcing.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/context-budget.test.mjs` |
| T-E709-03 | sr-engineer: the four texts of the spec-workshop SOP (S1, S3, S4) | T-E709-02 | 1 | `content/skill-spec-workshop.md` |
| T-E709-04 | sr-engineer: the ticket format, the README and the architecture map say the same (S5, S6) | T-E709-03 | 3 | `docs/ticket-format.md`, `README.md`, `docs/agent-map.md` |
