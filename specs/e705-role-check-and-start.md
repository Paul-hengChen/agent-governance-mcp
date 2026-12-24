# e705-role-check-and-start

## Problem Statement

A ticket can pass every check of the ticket review and still ask for work that no role of the chain may do: a git operation that nobody is granted, a hand-off that does not compile, tests that nobody may write, a piece of work over the size budget. And once the human has approved the tickets, the spec-workshop SOP does not say how the run starts. After this change both SOPs ask for every ticket whether the chain's roles can carry it out, and spec-workshop checks the start conditions and hands the human the command and the messages that start the run.

## User Stories

- As a person who approves tickets, I want both the author and the reviewer to check them against what the roles may do, so that a lane does not stop on a rule that was known all along.
- As a person with approved tickets, I want the start ready to paste, with every unmet condition and its fix, so that I need not read agc's documents or source to begin.

## Acceptance Criteria

Ticket: docs/tickets/E705.md

- S1, S2, S3, S4

### Verification method

| method | scenarios |
|---|---|
| automated test | S1, S2, S3, all in `test/e705-role-check-and-start.test.mjs` |
| command | S4 |

## Design

The ticket's Context is the contract; the texts below are final. Paste them byte for byte: several tests compare them whole. `<agc install>` stays in the source as it is, and the prompt render and `tw_switch_role` both fill it with agc's install directory (`fillInstallRoot` in `prompts/install-root.ts`).

### Facts the texts rest on

| fact | where it was read |
|---|---|
| `precheck` prints one `not ready — <reason>` line per unmet condition on stderr and exits 1; with none it prints the ready line on stdout and exits 0; wrong arguments or a record that cannot be read print the usage and exit 2 | `conductorPrecheck` and `runConductorCli` in `tools/conductor.ts` |
| some reasons carry `; fix: …`, others only name the problem, so the role adds the fix where the line has none | `CONDUCTOR_OUT` and `LAUNCHER_FIX` in `tools/conductor.ts` |
| the window command, and that the setting needs Claude Code 2.1.319 or later | `docs/config.md`, *The windows refuse instead of asking* and *A window that you open yourself* |
| an argument of a prompt that looks like a path is taken for the workspace path, and a record's or a ticket's path does look like one | `looksLikePath` and `resolveWorkspacePath` in `index.ts` |
| the SOPs of the roles are in `content/skill-<role>.md` of the install directory, in every install | `prompts/install-root.ts`, `content/` |

### Text 1: `content/skill-spec-workshop.md`, step 5

Anchor: directly after the sentence that ends with

````
a ticket with any device-or-person scenario sets `needs device or person: yes`.
````

and before "Before asking for approval, in the full steps and the short form alike", on the same line, one space before and one after. Insert:

````
The work is ready only when the chain's roles can carry out every ticket under the constitution and their SOPs (`<agc install>/content/skill-<role>.md`): each git operation it needs is granted to the role that would run it, the code compiles at every hand-off that the *Build gate* covers, the work divides into tasks within the `task_size` budget, and each file, tests included, has a role that may write it.
````

### Text 2: `content/skill-spec-workshop.md`, the last section

Anchor: the end of the file, after the last paragraph of *Governance state* and one empty line. The file ends with one newline after the last sentence. Append (the inner fence is part of the text):

````
## Start of the run

Only in the session with the human; a subagent skips this section. After the approval of a wave table, give the human what starts the run:

- **Get the record** — wait until it is on the target branch, by a direct push or by its pull request, whose state the pull-request host or the human tells. Then run `git -c pull.rebase=false pull --ff-only` on `main` in the primary checkout; before that the record may not be in the checkout.
- **Check** — there, run `node <agc install>/scripts/conductor.mjs precheck --record <record>`; it opens nothing. On exit 1, pass every `not ready — <reason>` line on to the human with its fix, and check again once they are fixed.
- **Hand over** — on exit 0, give the human this command to paste in the primary checkout:

  ```bash
  claude --permission-mode bypassPermissions --settings '{"permissions":{"denyInsteadOfPrompting":true}}'
  ```

  Say that its window runs commands without asking and refuses any that would still need a Yes / No answer (Claude Code 2.1.319 or later). For that window give two messages: `/mcp__agent-governance-mcp__conductor` (`/agent-governance-mcp:conductor` where the first is unknown), then the record's path.
- **When a condition cannot be met on this machine** — give two other messages: the `integrator` prompt, then `fan-out <record>`.
- **For a ticket of the short form** — no check; two messages: the `teamwork` prompt, then the ticket's path.

Never put the second message on the line of the prompt: the text after a prompt's name is taken for the workspace path, and the session loads the wrong workspace.
````

### Text 3: `content/skill-ticket-reviewer.md`

*What you read* — find:

````
the design file each ticket's `design` field names, and the code; never
````

Replace with:

````
the design file each ticket's `design` field names, the constitution, the SOPs of the chain's roles, and the code; never
````

*Checks* — in the opening sentence, `Then check seven things:` becomes `Then check eight things:`.

*Checks* — a new line directly after check 7 and before the empty line above `## Blocking and closing`:

````
8. The chain's roles can carry out the ticket under the constitution and their SOPs (`<agc install>/content/skill-<role>.md`): each git operation it needs is granted to the role that would run it, the code compiles at every hand-off that the *Build gate* covers, the work divides into tasks within the `task_size` budget, and each file, tests included, has a role that may write it. A ticket that fails this check is a blocking challenge.
````

### Text 4: `docs/agent-map.md`

Text 1 and Text 2 move no line of `content/skill-spec-workshop.md` that the map cites. Check 8 moves every line of `content/skill-ticket-reviewer.md` from 25 on by one. These seven replacements are all the edits; each find text occurs once. M2, M4, M5 and M7 re-point every citation that moved. The map's other citations of the two SOPs (lines 116, 117, 118, 133, 186, 194) point at lines that stay.

**M1 — line 155, entry of spec-workshop.** Find:

````
`fanout.mjs waves`, ticket-reviewer `close` (`content/skill-spec-workshop.md:22`). SOP:
````

Replace with:

````
`fanout.mjs waves`, ticket-reviewer `close`, and its own check that the chain's roles can carry out every ticket: git grants, *Build gate*, `task_size` budget, who may write each file (`content/skill-spec-workshop.md:22`). After the approval: runs `conductor.mjs precheck` and gives the human the command that opens the conductor's window and the messages that start the run (`content/skill-spec-workshop.md:50-66`). SOP:
````

**M2 — line 157, entry of ticket-reviewer, *An agent ruling*.** Find:

````
at most five replies (`content/skill-ticket-reviewer.md:42`,
````

Replace with:

````
at most five replies (`content/skill-ticket-reviewer.md:43`,
````

**M3 — line 157, what it reads and the new check.** Find:

````
Reads: source, design source, record, tickets, the design file, code only (`content/skill-ticket-reviewer.md:12`).
````

Replace with:

````
Reads: only the source, the design source, record, tickets, the design file, the constitution, the SOPs of the chain's roles and the code (`content/skill-ticket-reviewer.md:12`). Checks: eight, the last whether the chain's roles can carry out each ticket (`content/skill-ticket-reviewer.md:18-25`).
````

**M4 — line 157, what it produces and *Governance state*.** Find:

````
`close` when none blocks (`content/skill-ticket-reviewer.md:16-38`). Fields: none, writes no file (`content/skill-ticket-reviewer.md:46`)
````

Replace with:

````
`close` when none blocks (`content/skill-ticket-reviewer.md:16-39`). Fields: none, writes no file (`content/skill-ticket-reviewer.md:47`)
````

**M5 — line 192, *Blocking and closing*.** Find:

````
`content/skill-spec-workshop.md:22`, `content/skill-ticket-reviewer.md:26-38`)
````

Replace with:

````
`content/skill-spec-workshop.md:22`, `content/skill-ticket-reviewer.md:27-39`)
````

**M6 — line 192, the start between the approval and the conductor.** Find:

````
(`content/skill-spec-workshop.md:37-38`) → conductor opens
````

Replace with:

````
(`content/skill-spec-workshop.md:37-38`) → once the record is on the target branch, spec-workshop brings `main` up to date, runs `conductor.mjs precheck` and gives the human the start messages (`content/skill-spec-workshop.md:50-66`) → conductor opens
````

**M7 — line 219, *Governance state* of ticket-reviewer.** Find:

````
`content/skill-conductor.md:53`, `content/skill-ticket-reviewer.md:46`.
````

Replace with:

````
`content/skill-conductor.md:53`, `content/skill-ticket-reviewer.md:47`.
````

After the edit, compare each of the new line ranges with the SOP by reading it: `check:agent-map` only checks that a cited line exists. `content/skill-spec-workshop.md:50-66` is the whole of *Start of the run*; `content/skill-ticket-reviewer.md` has the checks in 18-25, *Blocking and closing* in 27-39, the paragraph of *An agent ruling* in 43 and the one of *Governance state* in 47. No generated block changes, and the rulings index already has the line for Q3, Q4 and Q10.

### Pins to move (qa-engineer)

Found by building Texts 1 to 4 on a scratch copy and running the whole suite. Seven tests go red; no test outside the ticket's allowed paths needs an edit.

| file | red test | pin to move |
|---|---|---|
| `test/context-budget.test.mjs` | `AC21 (spec-workshop): skill-spec-workshop stripped token count meets ≤ 3432 cap` | 3432 → 3936 in the title, the assertion and its message; the message names E705 and the reason, +504 ~tok, zero headroom |
| `test/e481-ticket-reviewer.test.mjs` | `S1: ticket-reviewer is the last prompt, …` | `S4.readOnly` gets the new read list |
| `test/e481-ticket-reviewer.test.mjs` | `S4: the served ticket-reviewer SOP reads only sources, …` | `SOP_COPY` (read list, "eight", check 8), `S4.readOnly`, `S4.why`, `S4.checks` (check 8 added), the message "exactly the seven checks", and the title: "checks seven things" → "checks eight things" |
| `test/e481-ticket-reviewer.test.mjs` | `S6: served spec-workshop step 5 dispatches the ticket reviewer before approval …` | Text 1 stands between `SW.anchor` and the four sentences: add it to `SW` and to the joined list, through `standInPlaceholder`; the message says so; the title stays |
| `test/e559-premise-check.test.mjs` | `S1: the served Checks list has seven items, the opening says seven, …` | `TR_OPENING`, the count 8, the numbers 1 to 8, the messages, and the title: "has seven items, the opening says seven" → "has eight items, the opening says eight" |
| `test/e622-ticket-reviewer-docs.test.mjs` | `S3: tw_switch_role and the ticket-reviewer prompt both hold the design read list …` | `TR.readOnly`, `TR.opening`, `TR.checks` (check 8 added), the message, and the title: "exactly seven checks" → "exactly eight checks" |
| `test/e516-spec-workshop-git-grant.test.mjs` | `S5: The context caps move by the measured amount only …` | none: it compares the cap in `test/context-budget.test.mjs` with the measured size. It is green again once the cap is exactly the measured size, so the cap has no headroom |

The three `Verification:` lines that name a changed title: `docs/tickets/E481.md` (its S4), `docs/tickets/E559.md` (its S1), `docs/tickets/E622.md` (its S3). Only the words of the title change there; every other line of the three tickets stays, those that say "seven" included.

### New tests

`test/e705-role-check-and-start.test.mjs`, one test or more per scenario, no comments. The tests read what is served, never a document: the expected window command is a literal in the test, and code-reviewer compares it with `docs/config.md`.

- S1 and S2 go through the rendered prompt and through `tw_switch_role`; S3 through the rendered prompt.
- S1 looks inside step 5 only; S2 checks the read list, the word "eight", eight numbered checks and that the eighth names the four points and a blocking challenge.
- S3 looks at the last `## ` section of the SOP part of the prompt: the pull stands before `precheck`, the install directory is filled in, and all three pairs of messages, the rule on two messages and the rule for a subagent are there.

After the pins have moved and before the SOPs change, these are red: the new tests, the tests of the table except AC21 (3432 is below the new cap, so it is green), and the one of `test/e516-spec-workshop-git-grant.test.mjs`. All of them go into `qa_reports/expected-red_e705-role-check-and-start.txt`, with the titles as changed.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sw.roles-check | Text 1 | authored-here — docs/tickets/E705.md, Context 1 and S1; no tracked file holds the trial's wording |
| sw.start | Text 2 | authored-here — docs/tickets/E705.md, Context 2 and S3; the window command is that of `docs/config.md` |
| tr.read, tr.opening, tr.check8 | Text 3 | authored-here — docs/tickets/E705.md, Context 1 and S2 |
| map.* | Text 4 | authored-here — docs/tickets/E705.md, S4 |

Wording decided here: both SOPs name where the roles' SOPs are, because neither reader has them in context; the ticket-reviewer names the place in check 8 and not in the read list; the start is a list of bullets, not numbered steps, so that the SOP keeps its six numbered steps.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- A script that checks whether a ticket can be carried out.
- Starting the conductor without the human.
- The short form's own text and unattended mode: in both, the check is the ticket-reviewer's.
- `docs/config.md`, `tools/conductor.ts` and every other file outside the ticket's allowed paths.

## Dependencies / Prerequisites

- E703 (the constitution arrives with every role) and E704 (`precheck`) are in this tree. No open question: rulings Q3, Q4 and Q10 of `docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md` decide the behaviour. No external reference.
- Chain: qa-engineer → sr-engineer → code-reviewer, dispatch mode `feature`. No architect hop: no source code changes.
- Tried on a scratch copy of the tree: with the four texts alone the seven tests above failed and 5,328 of 5,336 passed (one skipped, as on the unchanged tree); with the pins and the three verification lines moved as well none failed, and `check-scenario-tests` and the command of S4 exited 0. The spec-workshop SOP measured 3936 ~tok.
- `check:agent-map` and `check:no-comments` exit 0 at the end. `dist/` does not change. Visual Structural Assertions are left out: the ticket has no design.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E705-01 | qa: the new test file for S1, S2 and S3, and the list of expected red tests | — | 1 | `test/e705-*.test.mjs` |
| T-E705-02 | qa: the pins of the four test files, three titles included (S1, S2) | T-E705-01 | 4 | `test/context-budget.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/e559-premise-check.test.mjs`, `test/e622-ticket-reviewer-docs.test.mjs` |
| T-E705-03 | qa: the three verification lines that name a changed title (S2) | T-E705-02 | 3 | `docs/tickets/E481.md`, `docs/tickets/E559.md`, `docs/tickets/E622.md` |
| T-E705-04 | sr: Texts 1, 2 and 3 in the two SOPs (S1, S2, S3) | T-E705-03 | 2 | `content/skill-spec-workshop.md`, `content/skill-ticket-reviewer.md` |
| T-E705-05 | sr: Text 4 in the architecture map, every moved citation compared with the SOP (S4) | T-E705-04 | 1 | `docs/agent-map.md` |
