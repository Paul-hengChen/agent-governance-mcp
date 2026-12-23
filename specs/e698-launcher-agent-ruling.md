# e698-launcher-agent-ruling

## Problem Statement

When the human does not answer in time, an agent rules on a stopped ticket and the fan-out goes on (`docs/discussions/2026-12-22-unattended-mode.md`, Q1, Q3, Q5, Q9, Q15). The lane launcher cannot carry that out: it accepts only a `人類` ruling, keeps the window of a merged lane that awaits a person, and refuses to send such a lane back. It also has five defects that hurt every repository: it does not find a ruling written while it runs, loses a stop reason that holds a colon, resumes a ticket twice on one ruling row, opens a lane with an old ticket file or none, and opens a dependent lane before the work it depends on has landed.

## User Stories

- As the human who was away, I want a stopped ticket to go on by an agent's ruling and the prompt to say so, so that I can overturn it later.
- As the integrator, I want to queue a resume, name its ruling row and send back a lane that awaits a person, so that no window has to be closed or opened by hand.
- As the owner of a repository without unattended mode, I want a lane to open only with the current ticket and the work it depends on, so that no session builds an old version.

## Acceptance Criteria

Ticket: docs/tickets/E698.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S22, S23, S24

## Persisted state

| what | where | version |
|---|---|---|
| rows that resumed a ticket | new optional `usedRulings: { ticket: string; text: string }[]` on the lane's record (`LaneLaunchRecord`) in `agc-lane-launch.json`, git common directory; one entry per resume, `text` = the row's full manifest line without a trailing `\r` | `LAUNCH_STATE_VERSION` stays 1 (pinned by e550 and e552); same way as `relaunch`, `ruling`, `accepted` |
| the source of a queued resume | optional `resumeRuled.source` in the request file under `agc-lane-launch.requests/` | request files carry no version |

This is none of the four artifacts of `docs/schema-versions.md` (`handoff`, `tasks`, `sqlite`, `config`): no `schema_version` moves and no migration is needed. `isRecord` refuses a malformed `usedRulings`; a file without it loads. `ruling` keeps its exact shape `{ ticket, row }` (e552 and e577 compare it whole). The number of uses is not stored: it is the count of equal entries.

## Design

Two source files: `tools/ticket-file.ts` for S8, `tools/lane-launch.ts` for the rest. The run's config is read once, at the start, as today; "unattended" below means `config.unattendedAfterMinutes !== undefined`.

### Stop reason (S8)

Before `yaml.load`, a line of the field block that starts at column 0 with `status:`, blanks and an unquoted `stopped` (followed by a blank or the line end) is replaced by the same value in single quotes, `'` doubled. A line whose next line is indented and not blank (a folded value) is left alone. Nothing else in the parser changes.

### Ruling rows (S1, S2, S3, S13, S15, S18)

- **Which rows rule on `<ticket>`**: `內容` starts with `裁決 <ticket>：` and `裁決者` is `人類`, or `代理` when unattended. A `代理` row needs no splitting: the prefix is the human row's rule, and the manifest check has already refused a malformed one. Should the build need a part of such a row, it uses `readAgentDecision`.
- **Pick**: the last such row in table order; with `--source`, the last one whose `出處` cell equals the value (both trimmed).
- **Used**: refused when `usedRulings` holds the picked row's text for this ticket at least as often as the ruling rows of the table do. An unused earlier row is never taken instead of a used last one.
- **Record**: `session()` rebuilds the record, so it carries `usedRulings` over in every path (relaunch, acceptance, next ticket, resume); only `resumeRuled` appends, after the window has opened.
- **Legacy**: with no `usedRulings`, a record's `ruling` counts as one use of the row its number points at, when that row still rules on the ticket.
- **Window gone** (`resume`): the row is found by the text of the last used entry for `ruling.ticket`, whatever its number is now and whether or not the mode is still on; `ruling.row` and the prompt get its present number. When no row of that ticket has the text any more, the plain prompt is sent, as e552 pins.
- `--source` may stand before or after `--resume-ruled`. Missing, empty, starting with `-`, given twice, or without `--resume-ruled` is a usage error. A request file whose `source` is not a string is no valid request; the `queued` line repeats the source.

### A ticket that awaits a person (S4, S5, S6, S16, S17)

- `doneElsewhere`: when unattended, `stopped — awaiting manual verification` counts like `done`. With `"knowledge": "local"` the primary checkout's copy is what is read there today, and the same holds.
- `relaunch`, when unattended and every stopped ticket awaits a person: (1) a `type: reply` to the last report → the send-back; (2) else `acceptanceRows` for all of them → the acceptance session; (3) else today's refusals for no report, no reply, or `close`. Any other stopped ticket → today's stopped refusal. Not unattended: today's order. `acceptanceRows` is not changed.
- `probeFinished`: a lane running on a send-back (`relaunch` in its record), with no `sessionTickets`, every ticket settled, at least one awaiting a person and none stopped otherwise, finishes on a lane report only. Without this the first progress report of the session would end it, because its tickets read as settled from the start.

### Reading the manifest again (S7, S11, S23)

- One method reads the file, runs `manifestRefusals` on the text and, when it passes, replaces every value derived from it together: manifest, text, integration branch, mailbox root. When it does not pass, or the file cannot be read, the old copy stays in use and the reasons are returned. Host checks are not repeated.
- `drain` calls it before each request; reasons are printed as refusal lines, as at a start, and the polling goes on.
- `fill` calls it before each lane that has no record. Then, for the row as it reads now: still in this `波次`, `approval` not `human`, dependencies met as its `相依` reads now (else the `waiting` line, S23), ticket files present, then the start commit. A lane that fails is dropped from this run's queue with one line; the next run tries it again.
- Running lanes never depend on the new text: the run keeps polling, and counting against the limit, every lane it polled before, also when its row has changed `波次` or is gone. For a lane whose row is gone the last row read is used.

### Where a lane starts (S9, S10, S12, S19, S20)

All git calls go through `deps.git`, never `deps.ancestry`: e443b and e487 assert that every ancestry call names the start ref. Each ref is resolved to a commit once. With `"knowledge": "local"` this whole section is skipped.

1. **The primary checkout is up to date (S12)**, for a new lane and for an existing worktree alike. Ref: `origin/<target>` when `refs/remotes/origin/<target>` exists, else the local target; no ref → skipped. For the lane's row and each ticket file compare the version there with the one on the merge base of that ref and `HEAD`: equal → nothing changed. Otherwise the primary checkout lacks the change, unless its present version, or a version its branch has held since the merge base, equals the target's (S19: a squashed pull request brings back what the branch already had). A removed row or file is a change. The whole row is compared here, every cell, because every cell reaches the prompt.
2. **Existing worktree**: compare with the merge base of its branch and the primary `HEAD`. Fits → opens as today, with today's base in record and prompt. No other commit is tried. When the two share no commit there is nothing to compare, and the lane does not open (S20).
3. **New lane**: candidates in order `startRefFor`, the target branch, and, only under `waveDoneAt` `merged`, the manifest's integration branch (`integrationRef`: local, else origin). The same commit twice is tried once; a ref that does not resolve is skipped. The first that fits is the base of `agc feature start`, the record and the prompt. `feature start` gets the ref's name as today, and the commit when the integration branch exists on origin only.

A commit **fits** when each ticket file of the lane is there, at the primary checkout's path, with the same content, and its manifest, when it has one that lists the lane, has the same `approval`, `擁有`, `波次` and `票`. Same content: the bytes git would check out (`cat-file --filters`) equal the working file, or the working file hashes to the same blob (`hash-object --path`); either is enough. An unreadable row there counts as not listed.

Dependencies are judged against the usual commit only, as the ticket says, not against the candidate.

### Landed dependencies (S14, S21, S22, S24)

In `dependencyMet`, `waveDoneAt` `merged` only. `pr-open` keeps today's rules, and so does a depended-on branch that still exists. For a branch that is gone, or under `"knowledge": "local"` once the finish record exists, the dependency is unmet with the existing `depNotMerged` text when:

- the start ref names no commit, neither by its own name nor as `refs/remotes/origin/<start ref>` (S24); the commit it does name, its own name first, is the *start commit* below; or
- git tracks at least one of its finish records (in the primary checkout's index, or on the integration branch) and the directory of one of the tracked ones is not on the start commit. All of them have to be there: an older record under the same name says nothing about the later work (S21). This alone decides where a record is tracked, with or without a recorded tip; or
- none is tracked, the recorded tip is on the integration branch and not on the start commit, and the integration branch has not been squashed into it.

**Squashed** is true in either of two cases:

- *Equal tree*: the tip, or a commit on the path from the tip to the integration branch, has the same tree as a commit the start commit added since the merge base of **the tip** and the start commit. The range does not begin at the integration branch's merge base: once the target is merged back into the integration branch that range is empty, and the lane would wait for ever (S22).
- *Equal patch*: `git cherry` marks as present a commit made by `commit-tree` from the integration branch's tree on the merge base of **the integration branch** and the start commit. This serves a squash onto a target that had moved (S14), where no tree is equal.

Tried in a scratch repository: `+` before the squash, `-` after it, also after a later edit of the same file. `commit-tree` gets a fixed identity by `-c user.name` and `-c user.email`; the object stays unreferenced. Otherwise today's answers stand, among them a finish record without any integration branch (e465 S4).

`heldLanes` and `laneStoppedTickets` keep signature and meaning: the conductor imports them, and E699 edits it in this wave.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| usage | `usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished \| --relaunch <lane> \| --resume-ruled <lane> <ticket> [--source <出處>]]` (the backslashes belong to this table, not to the text) | docs/tickets/E698.md, S15 |
| prompt.agent-ruling | `裁決：人類沒有及時回答停下的票 <ticket> 的問題，由代理裁決，人類之後可能推翻；裁決記在 <manifest> 的 Decisions 表第 <n> 列；這個 session 以下面這一列的全文為準，不以 worktree 裡的清單副本或信箱的信為準：` then the row and the last line of today's ruling paragraph; a human row keeps today's paragraph byte for byte | authored-here — S1 fixes what it says, not the words |
| refuse.no-ruling | not unattended: today's line. Unattended: `the manifest has no 人類 or 代理 Decisions row whose 內容 begins 裁決 <ticket>：; record the ruling there, then re-run` | authored-here — today's line would be wrong there |
| refuse.used | `Decisions row <n> has already resumed <ticket>; record a new ruling row or name another one with --source` | authored-here — S13 |
| refuse.no-source | `no ruling row of <ticket> has the 出處 <source>; --source takes the cell as it stands` | authored-here — S15 |
| refuse.unreadable | `cannot read <manifest>: <why>` | authored-here — the manifest can be gone in the middle of a run |
| not-started.fit | `not started <lane> — <what> is missing on <ref>` or `… differs on <ref>`, one part for each commit tried, joined by `; ` | docs/tickets/E698.md, S9 |
| not-started.what | `ticket <id>`, or `the manifest row of <lane> (<cells that differ>)` | authored-here — S9 wants the ticket or the row named |
| not-started.shared-ref | `the commit <branch> shares with the primary checkout (<7-character sha>)` as `<ref>` | authored-here — an existing worktree has no ref to name |
| not-started.no-shared | `not started <lane> — <branch> shares no commit with the primary checkout` | docs/tickets/E698.md, S20 |
| not-started.behind | `not started <lane> — <what> changed on <ref> and the primary checkout does not have the change; bring <ref> into its branch first` | docs/tickets/E698.md, S12 |
| not-started.moved | `not started <lane> — its row is no longer in wave <n>` | authored-here — S11 |
| not-started.manifest | `not started <lane> — <the first reason a start would give>` | docs/tickets/E698.md, S11 |

Reused as they are: `approval is human`, `no ticket file for <id>`, the `waiting` line with `<lane>'s work has not merged into <ref>`, the kept, closed, ruled, relaunched and accepted lines.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- E694 (`代理` rows, `unattendedAfterMinutes`) and E695 (`heldLanes`) are on the base.
- No architect hop: two modules, no new data model (one optional field in a file that already grew this way three times), no API another module must follow; *Design* settles how S9–S14 work together.
- Tests that hold launcher output word for word outside the allowed paths were looked through for this cut, some only by title, and no prototype was run against them: `test/e443b-*`, `test/e465-dependency`, `test/e487-launcher-target`, `test/e518-*`, `test/e575-*`, `test/e577-*`, `test/e583-*`, `test/e695-launcher`. None is expected to turn red, and the ticket's own trial turned none red. One that does is judged by *Batch summary* in `docs/ticket-format.md`.
- Test data goes into each test file; `test/fixtures/**` is not touched (reading the e443b and e465 helpers is fine).
- `serial — shared layer`: T-E698-08 to T-E698-12 and T-E698-15 edit one file. Each task stays within 300 changed source lines; build output is not counted.
- Review round 1 (`review_reports/review_T-E698-01.md`) added T-E698-13 to T-E698-15:
  - Two findings touch existing scenarios. A squash onto a target that had moved is S14's "with a merge commit or squashed": a subtest of the S14 test, with untracked finish records, because only they reach the comparison. A changed `相依` is S11's "as the manifest reads by then", but S11 names neither the case nor its `waiting` line, so S23 states it.
  - The other cases had no scenario: S20 (no shared commit), S21 (several finish records), S22 (target merged back).
  - The recommended missing test for a start ref without a commit is taken in, and it is a defect: with the target branch on `origin` only, the dependency counts as landed and the lane then opens from the integration branch before the pull request has merged, which S14 forbids. S24 states it.
  - The recommended squash case (untracked records, a target that moved before the squash, a later commit on the integration branch) is left out, see *Out of Scope*.
  - Green or red: the tests of S20 to S23 and the S14 subtest pass on the present build. qa-engineer keeps them, lists them in the test report as green from the start, and adds no line for them to the expected-red file. For S24 only the red tests get lines: the parent and each red subtest. No existing line changes.
  - The planner ran each case once against the present build, outside the repository, with the result stated here. For S24 a trial build with the rule of *Landed dependencies* gave the wanted answer, and the 359 tests of the launcher files (e443b, e465, e487, e518, e55x, e575, e577, e583, e695, e698) stayed green on it. The full suite was not run.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E698-01 | qa-engineer: S1, S2, S3 as launcher tests and S8 as a parser and launcher test, with the expected-red file | none | 2 | `test/e698-agent-ruling.test.mjs`, `test/e698-stop-reason.test.mjs` |
| T-E698-02 | qa-engineer: S13, S15, S18; the usage-line constant in the three tests that hold it, titles unchanged | none | 4 | `test/e698-used-ruling.test.mjs`, `test/e465-config.test.mjs`, `test/e550-relaunch-after-sendback.test.mjs`, `test/e552-resume-ruled-ticket.test.mjs` |
| T-E698-03 | qa-engineer: S4, S5, S6, S16, S17 | none | 1 | `test/e698-awaiting-person.test.mjs` |
| T-E698-04 | qa-engineer: S7, S11 | none | 1 | `test/e698-reread-manifest.test.mjs` |
| T-E698-05 | qa-engineer: S9, S10 | none | 1 | `test/e698-start-commit.test.mjs` |
| T-E698-06 | qa-engineer: S12, S19 in one file, S14 in another | none | 2 | `test/e698-target-change.test.mjs`, `test/e698-landed-dependency.test.mjs` |
| T-E698-07 | sr-engineer: S8 — an unquoted stop reason is read as it stands, with the build output | T-E698-01 | 5 | `tools/ticket-file.ts`, `dist/tools/ticket-file.*` |
| T-E698-08 | sr-engineer: S1, S2, S3, S13, S15, S18 — which rows rule, used rows, `--source`, the agent prompt, with the build output | T-E698-01, T-E698-02 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |
| T-E698-09 | sr-engineer: S4, S5, S6, S16, S17 — close, send-back and finish of a lane that awaits a person, with the build output | T-E698-03, T-E698-08 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |
| T-E698-10 | sr-engineer: S7 — the manifest is read again before each queued request, and running lanes do not depend on the new text, with the build output | T-E698-04, T-E698-09 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |
| T-E698-11 | sr-engineer: S9, S10, S11 — the check of a lane right before it opens and the choice of its start commit, with the build output | T-E698-05, T-E698-10 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |
| T-E698-12 | sr-engineer: S12, S14, S19 — the target branch's changes and landed dependencies, with the build output | T-E698-06, T-E698-11 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |
| T-E698-13 | qa-engineer: S20 beside S9, S23 beside S11, both green from the start | none | 2 | `test/e698-start-commit.test.mjs`, `test/e698-reread-manifest.test.mjs` |
| T-E698-14 | qa-engineer: S21, S22 and the S14 subtest for a squash onto a target that had moved, all green from the start; S24, red, with its lines in the expected-red file | none | 1 | `test/e698-landed-dependency.test.mjs` |
| T-E698-15 | sr-engineer: S24 — a start ref that is only on origin, or nowhere, with the build output; S20, S21, S22, S23 confirmed on the build | T-E698-12, T-E698-13, T-E698-14 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |

## Out of Scope

- `docs/config.md` and `docs/agent-map.md`, which still say that a finish record alone is enough (E700), and the quoting rule in `docs/ticket-format.md`, which stays right as advice.
- Who writes agent rulings and when (E697, E700); the conductor's commands (E699).
- A changed `.current/.config.json` during a run: it is read at the start, as today.
- A squashed pull request under `waveDoneAt` `pr-open`, and a dependency whose branch still exists after a squash: today's answer stays.
- A lane that has already started: whether its ticket file is current is not checked (E700).
- Untracked finish records, a target that moved before the squash (or a rebase merge of several commits onto it), and a later commit on the integration branch: the dependent lane keeps waiting. It never opens too early, and it starts once the integration branch is deleted, as the integrator does after a merge, or made again from the target. Closing it needs a patch comparison of every commit on the way, for a case S14 does not give.
- Which commit a lane starts from when the target branch is on `origin` only: S10's order stays, and the launcher does not fetch.
