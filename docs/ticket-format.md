# Ticket file format

A ticket is one Markdown file. It says what will change, which files may change, and how each expected
behaviour will be checked. Anyone can work from the file alone: it needs no tool, account or tracker to read.

A ticket file has three parts, in this order:

1. a **field block** at the very top,
2. optional free prose (for example a `## Context` section),
3. a `## Scenarios` section, and, when scenarios were added during the work, an `## Added during build`
   section at the end.

## Field block

The file starts with a line holding only `---`. The field block ends at the next line holding only `---`.
The block is YAML front matter: between the two `---` lines, each line is `name: value`. Field names are plain
lower-case words. Values are not converted to numbers or true/false: `no` stays the word `no`, and `007` stays
`007`. A list is written in square brackets, entries separated by commas: `[first, second]`; an empty list is
`[]`. Every entry of a list must be non-empty text: a nested list, a `name: value` pair or a blank entry such as
`''` is reported by its position in the list.

Many characters have a meaning of their own in YAML, so write each value, and each entry of a list, like this:

- A value made only of letters, digits, spaces and the characters `.` `/` `_` `-` `—` may be written as it
  is, as long as it does not start with `-`.
- Anything else goes in single quotes `'…'`. When in doubt, quote it: quoting is always allowed and never
  changes the value.

Inside single quotes every character stays exactly as written, including `\`, `#`, `:`, brackets and commas.
The one exception is the single quote itself, which is written twice: `it's` becomes `'it''s'`. Do not use
double quotes `"…"`: inside them a backslash starts an escape, so `\n` silently turns into a line break.
Without quotes, ` #` starts a comment that silently drops the rest of the line, and other characters make the
field block invalid or change the value. For example:

```
title: 'Retry 3 times #flaky on C:\temp\new'
allowed paths: ['**/*.md', 'app/[id]/page.tsx', src/export/csv.ts]
status: 'stopped — vendor''s firmware: late'
```

| field | required | what to write |
|---|---|---|
| `id` | yes | The ticket's short identifier, for example `E900`. Unique among the ticket files. |
| `title` | yes | One line that names the change. |
| `priority` | yes | How urgent the ticket is, for example `P0` (most urgent) to `P3`. The format does not fix a scale; use the one your team uses. |
| `depends on` | yes | A list of ticket ids that must be finished before this one starts. Write `[]` when there are none. |
| `allowed paths` | yes | A list of the repository paths (or glob patterns such as `src/export/*.ts`) this ticket may change. Paths are relative to the repository root. The list must not be empty. |
| `needs device or person` | yes | `yes` or `no`; any other value, such as `Yes` or `maybe`, is refused. It is `yes` exactly when at least one scenario is verified by `device-or-person` (see below), so a reader can tell at a glance that the ticket cannot be finished by automation alone. |
| `status` | yes | One of the status values below. |
| `source` | no | Leave it out or empty, unless the ticket was cut from an issue-tracker item. Then it is a list of `<item number> rev <revision>` entries, for example `[1234 rev 7]`: the tracker's item number and the item's revision when the ticket was written. Both are digits only; the checker refuses anything else, such as a hash or a date. Write the number only, never a link. Leave it empty in a public repository. |
| `design` | no | Leave it out or empty when the work has no design source. When it has one, the path `design/<name>.md` of its design file (format: `docs/design-format.md`), relative to the repository root like `allowed paths`; `<name>` has no `/`. Write `ignored` when the human ruled the design source ignorable; the ticket is then handled as one with no design. The checker refuses any other value, a design file that does not exist, and a design file whose `## Visual Baselines` `baseline path` or `## Asset manifest` `exported file path` names a file that does not exist. |

A required field written with no value counts as missing.

### Status values

| value | meaning |
|---|---|
| `not started` | Nobody has started the work. |
| `done` | Every scenario is met and verified. |
| `stopped — <reason>` | Work stopped before it was done. The reason follows an em dash (`—`) on the same line, for example `stopped — vendor firmware not available yet`. A bare `stopped` with no reason is not valid. |

No other value is valid; "in progress" is deliberately not a status, because who is working on what is not
recorded in the ticket.

Two reasons have a fixed wording, so that a summary can read them. `stopped — waiting on <id>`: this ticket
depends, directly or through other tickets, on ticket `<id>`, which stopped with an open question; when more
than one such ticket stopped, list every id, separated by `, `. `stopped — awaiting manual verification`:
every scenario that automation can check passed, and a `device-or-person` scenario is still to be checked. Any
other stop states its question in an `## Open question` section (see *Batch summary*).

### Field names that are not allowed

A ticket describes the work, not the tools that move it along. These field names belong to orchestration
tooling and are refused:

- `next_role`
- `agent_id`
- `handoff`
- `lane`
- `round`
- `evidence`
- `dispatch`

A field name is refused when, after lower-casing it and splitting it into words on spaces, `_` and `-`, it
contains one of the names above as consecutive words. So `next role`, `Review-Round` and
`dispatch mechanism` are refused, while `id` is fine. Any other name that is not in the field table is refused
as an unknown field, so that every field in every ticket is one this document explains.

## Scenarios

`## Scenarios` holds at least one scenario; one under `## Added during build` does not count. Each scenario
starts with a heading `### <scenario id> — <short title>`. The heading must hold ` — ` (a space, an em dash and
a space) between the scenario id and the title; a heading without it is reported, because its title would be
empty. The scenario id starts with a letter, then letters, digits or `-` (for example `S1`, `csv-header`), and
is unique in the file.

The heading is followed by:

- at least one `Given` line (the starting situation), one `When` line (the action) and one `Then` line (the
  observable result); `And` lines may continue any of them;
- exactly one verification line.

Each of these lines may be written as a list item (`- Given ...`) so that it shows on its own line when the
Markdown is rendered.

Lines inside a fenced code block (opened and closed by a line starting with three backticks or three tildes)
are not read as part of a scenario: a heading, a `Given`, `When`, `Then` or `And` line, a verification line or
an `Added:` line written there is only quoted text, so it neither counts for the scenario nor breaks it.

### Verification forms

A verification line says how the scenario will be checked. Each scenario has exactly one:

| verification line | meaning |
|---|---|
| `Verification: automated test` | An automated test will check this scenario; its name is not known yet. |
| `Verification: test <test file path> — <test title>` | The automated test that checks this scenario: the test file's repository path, an em dash, and the test's title. |
| `Verification: command <command>` | A command anyone can run from the repository root; it passes when it exits with status 0. |
| `Verification: device-or-person` | A real device or a person must check it. Add what to check after a colon: `Verification: device-or-person: <what to check>`. |

A command verification never contains `rm` or `rmdir`: the agent's host may stop and ask before a shell
removal, and the checker reports such a command as a problem. For a check on an edited scratch copy of the
committed tree, use `agc trial`: it makes the copy, edits the named files, runs the command in it and removes
the copy itself.

### Tests never read documents

A test that verifies a scenario never reads a document. A document is a file tracked by git whose name ends
in `.md`, outside `content/` and `templates/`; files under `test/fixtures/` are test input, not documents. A
test that pins a document's lines, positions or hash breaks whenever the document is reworded, and checks the
wording rather than the behaviour. A test of code that takes a document as input gives the code a stand-in
file in a temporary directory instead. The rule covers test files only: a `command` or `device-or-person`
verification may read a document. The check is named under *Checking with this repository's tooling*.

### Scenarios state the change only

A scenario states what the change does. It never requires text outside the change to stay as it was: no line
count, no byte-for-byte comparison with an earlier version, no hash of a file or of a section. Such a check
outlives the ticket: it stays in the suite and fails on the next change to the same file, while protecting no
rule. Whether the work stayed inside its allowed paths is checked on the diff instead, by the code reviewer and,
when the work runs as lanes, by the fan-out check of the lane's diff.

### Every decided case has a scenario

The prose of a ticket, which is all of it outside the field block and the scenarios, decides what the change does;
the scenarios check it. Every case that the prose decides has a scenario whose `Then` or `And` line fails when the
finished change behaves otherwise in that case. The prose decides a case when it fixes something that a person or a
program can observe after the change: a value, an output, a refusal, an exit code, an order, a limit, which of two
sources wins, or what happens when something is missing, empty, repeated, wrong or fails.

- A sentence that gives one rule for several actions, inputs or sources decides a case for each of them.
- A value that is taken from somewhere decides a second case: what holds when it is not there.
- Several cases of one rule may share a scenario. A scenario that only touches the same topic covers none of them.
- Not a case: a reason, background, what was tried, which file holds the code, how the work is divided, what another
  ticket does, what the ticket itself says is not checked, and whatever stays as it was before the change.

Before a ticket is agreed, its prose is held against its scenarios sentence by sentence, best by someone who has read
nothing but the ticket. A decided case that gets no scenario, for example because an existing test holds it, has a
reason that is written down where the ticket was discussed. A case that turns up later is handled as *Scenarios added
during the work* says.

### Filling in the test name later

Whoever writes the ticket may write `Verification: automated test` before the test exists. Once the test
exists, that line is replaced by `Verification: test <test file path> — <test title>`. This edit touches only
the verification line; it does not change the scenario.

### Scenarios added during the work

The scenarios are agreed before the work starts. If a new scenario turns up while the work is being done, it is
appended at the end of the file under the last section, `## Added during build`, in the same shape as any other
scenario plus one line saying who added it, when and why:

```
Added: <who>, <YYYY-MM-DD>, <reason>
```

The date must be a real calendar date: `2026-02-30` or `2026-13-01` is refused. `## Added during build` is the
last section of the file: any `##` section after it is reported as a problem, and the scenarios under such a
section are not read.

Existing scenarios are never edited or removed while the work is under way. If one has to change or go, the
ticket is stopped (`stopped — <reason>`) and re-agreed instead.

A case that turns up during the work is sorted three ways. When it extends behaviour that the ticket or the
existing code already decides, it is appended as a scenario, with its verification line. When it would decide
new behaviour, it is not appended: the ticket is stopped with the question (see *Batch summary*). When it is
only an interface detail the ticket leaves open, such as a name, a parameter, an exit code or an output
format, the test author decides it and records it in their report. Scenarios are appended only by whoever
plans the work, when it is cut, and by the test author, while writing the tests; whoever builds or reviews the
work and finds such a case hands it to the test author instead. One exception: a test that needs only a
re-baseline gets its scenario from whoever finds it first (see *Batch summary* below).

## Where ticket files are listed

The project's backlog stays the index of all work. A backlog entry for a ticket that has a ticket file points
at it by the ticket file's path relative to the repository root. Older backlog entries without a ticket file
are not converted.

## Tracker mirror

The ticket file is the record. A team that also wants its tickets on an issue tracker may ask for a one-way
mirror; nothing is mirrored unless a person asks for it.

- Direction is fixed, repository to tracker. Content edited on the tracker is never read back into a ticket
  file; when an item and its ticket file differ, the file wins and the difference is reported to a person.
- A ticket file gets at most one tracker item created for it: a mirror item, or, for a ticket cut from
  items, one child item under one of them, chosen by the person who asks for it. The items a ticket was
  cut from (its `source`) are not counted, and a ticket cut from an item gets no mirror item.
- The title of an item created for a ticket, a mirror item or a child item, is `<id>: <title>`: the ticket's id, a
  colon, a blank and the ticket's title, for example `E899: Export the report as CSV`. A program that follows the
  tracker finds the ticket by the id before the first colon, so that part of the title stays as it is. The items a
  ticket was cut from keep their own titles. No tool renames an item: one that was created with another title keeps
  it until a person changes it.
- A ticket file holds tracker item numbers only in its `source` field, never a link; in a public repository
  it holds none. Every other number, and in a public repository the source items too, goes in the tracker map.
- Before work starts and again before acceptance, a source item's current revision is compared with the
  recorded one; a change is reported to a person, never copied into the ticket file.
- Writing to a source item (its state, stop reason and pull-request number) is off unless the tracker map
  turns it on. A stop's open question is never posted to a tracker item by a tool: it is drafted for a person
  to post or not.
- Without a mirror request nothing is written to a tracker. Reading an item and comparing its revision stay
  allowed.

### Tracker map

The tracker map is a local file named `agc-tracker-map.md`, directly in the directory that
`git rev-parse --git-common-dir` prints. That directory is git's own storage, so git never tracks the file
and no ignore rule is needed, and every linked worktree of the repository reads the same file. It does not
travel with a clone. Never keep it in the working tree. For example:

```
write-back: off

| ticket | item | kind | revision |
|---|---|---|---|
| E900 | 1234 | source | 7 |
| E899 | 1240 | mirror | — |
```

- `write-back` is `on` or `off`. A missing file, a missing line or any other value means `off`; only a
  person turns it on.
- Each table row pairs one ticket id with one tracker item number, never a link. `kind` is `source` (an
  item the ticket was cut from), `mirror` (the item created for the ticket) or `child` (the item created
  for the ticket under its source item). `revision` is a source item's revision when the ticket was written,
  and `—` for the other kinds.
- A ticket has at most one `mirror` or `child` row.

## Named tests checked in CI

A project may check, on every push and pull request, that the tests its finished tickets name exist and
passed, using the test runner's own result file rather than anyone's report. The check reads every ticket whose status
is `done` or `stopped — awaiting manual verification`; `not started` and other `stopped — <reason>` tickets are not checked,
since their tests may not exist yet. Within a checked ticket it checks only scenarios verified by
`Verification: test <test file path> — <test title>`. An unnamed `automated test`, a `command` and a
`device-or-person` verification are out of scope: they name no test to look up.

A named test is found when both halves match one test in the result file:

- the test file path equals the file the runner recorded for the test, relative to the repository root
  (a leading `./` is ignored);
- the test title equals the test's full nested title: the names of its enclosing groups (for example
  `describe` blocks, or a parent test that holds subtests), from the file's top level down to the test itself,
  joined by ` > ` (a space, `>` and a space). A test at the top level of its file has its own name as full
  nested title. Case and spaces count. A name that resolves to a group matches the group as a whole.

The check fails for a named test that is not found, was skipped (a todo test counts as skipped) or failed,
and for a checked ticket whose own format has problems. When no checked ticket names a test, it passes without
reading the result file.

Another project that uses a different test runner supplies one function, `readResults(resultsPath)`. It reads
the runner's result file at `resultsPath` and returns a list with one entry per test (and per group), each an
object `{ file, title, status }`: `file` is the test file path as described above, `title` the full nested
title, and `status` one of `passed`, `failed` or `skipped`. When the same test appears more than once, the
worst status counts: failed, then skipped, then passed.

Renaming a test that a checked ticket names makes the check report it as not found. A change that renames such
a test therefore updates the ticket's verification line in the same change.

## Batch summary

When tickets run as a batch, nobody is asked anything while the batch runs. A ticket stops in only two cases:
a scenario is wrong (contradictory, missing a case that changes behaviour, impossible to build, or needing a
change or removal), or the work needs something the ticket did not authorise (a file outside `allowed paths`,
a schema change, an external contract, or any other decision only a person may make). Everything else, whoever
does the work decides and records. A test that turns red only because the ticket's own change moved what it
compares is not a stop when updating it is only a re-baseline: only the test file, or a fixture or golden file
it compares, changes; the kind of assertion and what it checks stay the same; and the new expected value is
exactly what the ticket's change produces, such as a line count, one more or one fewer list entry, a
regenerated golden file or a new frozen hash. Deleting or skipping a test, loosening an assertion, or changing
what it checks is not a re-baseline. When tickets run as lanes of a fan-out, it is still a stop when another
lane of the same wave owns the file (any other lane when the plan has no waves), when this lane's forbidden
paths name it exactly, or when the lane rules list it as a shared generated file. Otherwise the work goes on,
with no limit on the number of such files: whoever finds one first adds a scenario under
`## Added during build` that names its full path in backticks, before the cut is checked when found at the
cut; the test is updated by whoever writes tests; and the code reviewer checks the three conditions. The
summary lists the added scenario. At the end one summary lists, for the person who rules on the batch:

| summary item | where it is recorded |
|---|---|
| done | `status: done` |
| stopped, with its question | `status: stopped — <reason>`, and the question in an `## Open question` section |
| waiting, with the ticket it waits on | `status: stopped — waiting on <id>` |
| awaiting manual verification | `status: stopped — awaiting manual verification`; the summary names each `device-or-person` scenario |
| scenarios added during the work | the `## Added during build` section |
| decisions made during the work | a `## Decisions made during the work` section, one list item per decision: `- <who>, <YYYY-MM-DD>: <decision> — <reason>` |
| interface details the test author decided | the test author's report, outside the ticket file (location: *Checking with this repository's tooling*) |
| accepted visual differences | the visual review's report, outside the ticket file (location: *Checking with this repository's tooling*) |

`## Open question` and `## Decisions made during the work` are free prose: like `## Context`, they go between
the field block and `## Scenarios`. Writing them, changing `status` and filling in a test name do not change a
scenario.

In a fan-out batch the integrator runs the summary once over the whole batch, in the final report, and once per
lane, with `--reports` naming that lane worktree's `qa_reports/` and with the lane's ticket files: before a merged
lane's finish, and at the final report for a stopped lane, which keeps its worktree. A stopped lane's ticket files
are read from its worktree, every other one from the integration branch. The final report carries the whole-batch
output first, then each lane's.

## A ticket that merges

The work of a ticket may be a merge, for example an update from an upstream project. Its `## Context` then holds
one line of this form:

```
Merge: <full commit id> — <what it is, by class>
```

The line lets the role that builds the ticket merge that commit once, in the ticket's lane, and resolve every
conflict. What the merge brings in unchanged does not count as that role's own change. Which commit is merged is a
person's decision only: an agent ruling never adds, changes or approves the line. The checker does not read the
line, so the author sees to five points:

- The commit is in the repository already: `git cat-file -e <full commit id>^{commit}` exits 0.
- One ticket names one commit. A second merge is a second ticket.
- The ticket runs in a lane, because the permission to merge holds only there. Start it with the conductor or the
  integrator, in the short form too, and not with `teamwork`, which does not always open a lane.
- `allowed paths` covers every path that the merge changes and every path that the ticket's other work changes. For
  the merge, run `git merge-tree --write-tree --name-only --no-messages <base> <full commit id>` (git 2.38 or later),
  with the branch that the lane starts from as `<base>`. It prints a tree id and, below it, the paths in conflict, if
  any; with a conflict it exits 1. Cover these paths and those that
  `git diff --no-renames --name-only <base> <tree id>` lists. Neither list can hold a path that only the resolution
  of a conflict brings, such as a new name for a file that collides with a directory.
- The pull request is merged with a merge commit, never with a squash: a squash drops the merged commit from the
  history, and the next merge from the same source meets the same conflicts again.

The review reads what was resolved by hand with `git show --remerge-diff`, which needs git 2.36 or later.

## Example ticket

```markdown
---
id: E900
title: CSV export adds a header row
priority: P2
depends on: [E899]
allowed paths: [src/export/csv.ts, test/export-csv.test.ts]
needs device or person: yes
status: not started
source:
---

## Context

Exported CSV files have no header row, so spreadsheet users cannot tell the columns apart.
Column order and quoting rules do not change.

## Scenarios

### S1 — Header row comes first

- Given a report with the columns date, amount and note
- When the report is exported as CSV
- Then the first line is date,amount,note
- And every later line is a data row
- Verification: test test/export-csv.test.ts — first line is the header row

### S2 — Empty report still has a header

- Given a report with no rows
- When the report is exported as CSV
- Then the file holds exactly one line, the header row
- Verification: automated test

### S3 — Opens cleanly in a spreadsheet application

- Given an exported CSV file with 3 rows
- When it is opened in a desktop spreadsheet application
- Then the header row shows as the first row and the columns line up
- Verification: device-or-person: open the file and compare the columns

## Added during build

### S4 — Header names are quoted when needed

- Given a column named "amount, net"
- When the report is exported as CSV
- Then that header cell is written in double quotes
- Verification: command npm test -- export-csv
- Added: the test author, 2026-01-15, a column name with a comma broke the header row
```

## Checking with this repository's tooling

In this repository, `node scripts/check-tickets.mjs [<file or directory> ...]` (also `npm run check:tickets`)
checks ticket files against this format. With no argument it checks every `.md` file directly inside the
ticket directory, except `README.md`; the directory is the `ticketDir` key of `.current/.config.json`, default
`docs/tickets`. It prints one line per problem, or `check-tickets: ok <file> (<n> scenarios)` per valid file,
then a summary line. The paths of a `design` field and of the design file it names are resolved from the
directory the checker runs in, the repository root. Exit status: 0 when every file is valid, 1 when any problem is
found, 2 when it cannot run.

In a ticket at `not started` it also reports a scenario that is verified by a test, in either form, and has a
document read (*Tests never read documents*): a line from its first `When` up to its first `Then` says `is read` or
`are read`, and a line before that `Then` names a `.md` file outside `content/`, `templates/` and `test/fixtures/`
that exists or that `allowed paths` lists by its name. When the test reads no document after all, word the `When`
line for what runs.

The CI check of named tests is `node scripts/check-scenario-tests.mjs (--results <file>
[--adapter <module>] | --run) [--tickets <dir>]`. It reads the same ticket directory, and reads the results through the default
adapter `scripts/scenario-results-node.mjs`, whose `readResults` reads Node's JUnit output; `--adapter` loads
another module that exports `readResults`, resolved from the working directory. The same file is also a Node
test reporter that writes that JUnit output with each test's file recorded. `--run` takes the place of
`--results`: it runs `test/*.test.mjs` under the working directory through `node --test` with that reporter
writing into a temporary file, which it makes and removes itself, then checks that file as `--results` does.
In `.github/workflows/ci.yml` the `Test` step runs the suite with that reporter writing
`$RUNNER_TEMP/test-results.xml`, and the next step, `Check ticket scenario tests`, runs the checker on it even
when `Test` failed. It prints one line per problem
naming the ticket id, scenario id and test, then a summary line. Exit status: 0 when every named test of every
`done` or `stopped — awaiting manual verification` ticket passed or there is none, 1 when any problem is found, 2 when it cannot run (usage error,
unreadable ticket directory, unreadable or unparseable results, adapter without `readResults`).

The rule that tests never read documents is checked by `node scripts/check-doc-reads.mjs <test file>...`.
It reads each named test file without running it and reports the reads whose target is a document as defined
above. Exit status: 0 when no named file reads a document, 1 when any does (one line per offending file on
standard output, naming the file and each document it reads), 2 when no file is named or a named file cannot
be read.

The batch summary is `node scripts/batch-summary.mjs [--reports <dir>] [<file or directory> ...]`. It
summarises the given ticket files (no argument: every ticket file in the ticket directory, as above) and reads
reports from `--reports` (default `qa_reports`): the `## Open Interface Details` section of each
`tests_<feature>.md` and the `## Allowed Differences` section of each `visual_<task id>.md` whose file name
holds a summarised ticket's id as a whole word (bounded by the start or end of the name, `_`, `-` or `.`; case
ignored). A missing reports directory means no reports. It writes nothing. A ticket file with format problems
is listed under `unreadable tickets` with its problem count and not summarised. Exit status: 0 when it printed
the summary, 2 when it cannot run (unknown option, `--reports` without a directory, unreadable ticket file,
directory or reports directory).
