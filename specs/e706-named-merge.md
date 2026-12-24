# e706-named-merge

## Problem Statement

A ticket whose work is a merge, for example an update from an upstream project, cannot go through the chain: only the integrator may run `git merge`, and everything the other side brings in counts as the lane's own change, so the size budget, the rule on test files and the comment check all stop it. After this change a ticket that the human approved may name one commit to merge, sr-engineer merges it once in the ticket's lane, and only what was resolved by hand and the lane's other commits count as the role's own change.

## User Stories

- As a person who approves tickets, I want to approve one named merge as a ticket, so that an upstream update runs through the same tests and the same review as any other work.
- As a reviewer, I want to see only what was resolved by hand and what the lane wrote itself, so that unchanged code from elsewhere does not hide it.

## Acceptance Criteria

Ticket: docs/tickets/E706.md

- S1, S2, S3, S4, S5, S6

### Verification method

| method | scenarios |
|---|---|
| automated test | S1, S2, S3, S4, S6, all in `test/e706-named-merge.test.mjs` |
| command | S5 |

## Design

The ticket's Context is the contract; the texts below are final. Paste them byte for byte: the golden files and `test/fixtures/e606/expected-core.md` compare them whole. Each anchor and each find text occurs exactly once in the current file. The ticket's line numbers are those of an older commit; the ones here are those of this tree.

### Facts the texts rest on

Tried in scratch repositories with git 2.54.

| fact | what git did |
|---|---|
| a merge that is open is not started again | a second `git merge` exits 128 |
| with conflicts left nothing can be committed | `git commit` exits 128 |
| only what was resolved by hand is listed | seven new files, a deleted file, a file that git merged by itself and two conflicts: `git show --remerge-diff` lists the two files with conflicts, `git diff <base>...HEAD` every one |
| the lane's other commits | `git log --first-parent --no-merges` lists the lane's two; without `--first-parent` the merged commit is in the list as well |
| the abort needs the edits staged | `git merge --abort` exits 128 while a file of the merge has an edit that is not staged, and while a file that the merge deletes was created again; with both staged it exits 0 |
| the abort keeps an unstaged state file | the change to it was still there after the abort; after `git add -A` it was lost |
| a merge that git refuses to begin | an untracked file in the way: exit 2, and no merge is open |
| `git diff --name-only <base>...<commit>` misses renamed files | upstream renamed a file: the old name is missing; the lane's side renamed a file that upstream edited: the new name, which the merge changes, is missing; a directory renamed on either side: the same |
| the tree of `git merge-tree` holds the new names, but not every conflict | `git diff --no-renames --name-only <base> <tree id>` was complete for every rename without a conflict. It leaves out a conflict in which the tree keeps the lane's version: a file that upstream deleted and the lane's side edited, a binary file, a file that each side renamed differently. A resolution that takes the other side does change these paths |
| the tree and the paths in conflict together are complete | 14 cases (renames on each side, content, binary, delete against edit both ways, a directory renamed on each side, a file against a directory both ways, two different renames, two added files), each conflict resolved as git left it, to the lane's side and to the other side, and compared with `git diff --no-renames --name-only <base>...HEAD` after the merge. One path was in neither list: the name `x~HEAD`, which git gives the lane's file when a directory of the same name comes in, and which stays only if the resolution keeps it |
| `git merge-tree --write-tree` | exits 1 with a conflict and still prints the tree id; it changes no branch, no index and no file. It is new in git 2.38 (release notes), with `--name-only` and `--no-messages` in the manual of that version |

A merge without a conflict commits itself, and `git commit --amend` is forbidden, so Text 1 has the ticket id given with `-m` at the merge.

### Text 1: `content/const-15-core-tail.md`, section 6

Two new lines directly before the line (line 16 today) that starts with

````
  - **Tool-internal ops** of `agc feature start` / `agc feature finish`
````

that is, directly after the *Integrator-only grant* line. That line does not change. Insert:

````
  - **Ticket-named merge**, the one exception to the integrator-only grant: a ticket that the human approved may name one commit in a `Merge:` line of its Context; an agent ruling never adds, changes or approves that line. In that ticket's lane sr-engineer may run `git merge --no-ff <that commit>` once, with the ticket id in the title (`-m`), resolve every conflict and commit. Every other merge stays forbidden. Start only when no tracked file has an uncommitted change; while the merge is open, stage only its files, never with `git add -A`. Go on with a merge that an earlier session left open; an aborted attempt is not the one merge. When a merge that has begun cannot be finished (the number of conflicts is no reason), stage every file of the merge that still has an unstaged edit, one that it deletes and that was created again included, never a state file, then run `git merge --abort`, allowed for this merge only, and STOP as above. When git refuses to begin, STOP at once. Commit the stopped ticket only when no merge is open.
  - **The role's own change in such a ticket**: *Test ownership* and *Comment discipline*, the comment warnings of `agc check` included, cover only what `git show --remerge-diff <merge commit>` lists and the lane's other commits (`git log --first-parent --no-merges <base>..HEAD`); the *Build gate* and the full suite cover everything. pm cuts the merge as a task of its own, to which the `task_size` budget does not apply, however many files are in conflict. sr-engineer resolves the conflicts in test files too, in the merge commit only; every other change to a test stays with qa-engineer. This overrides by name *sr-engineer never edits a test qa-engineer wrote* and *No other exceptions* (*Test ownership*), and *Never edit a pre-written test* (`skill-sr-engineer`).
````

### Text 2: `content/skill-code-reviewer.md`, step 3

Find:

````
`git diff <base>...HEAD` is the primary artifact. With no ticket file,
````

Replace with:

````
`git diff <base>...HEAD` is the primary artifact. For a ticket with a `Merge:` line the diff, here and in steps 4 to 5d, is instead `git show --remerge-diff <merge commit>` and the lane's other commits (`git log --first-parent --no-merges -p <base>..HEAD`). With no ticket file,
````

Step 5d (the comment check) needs no edit: it judges the comments that "the diff" adds, and step 3 now says what the diff is. No line moves.

### Text 3: `docs/ticket-format.md`

A new section between *Batch summary* and *Example ticket*, directly before the line `## Example ticket`, which occurs once. Insert, with one empty line between the last sentence and `## Example ticket`:

````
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
- The ticket runs in a lane, never in the short form (one ticket without a wave table): the permission to merge
  holds only in a lane.
- `allowed paths` covers every path that the merge changes and every path that the ticket's other work changes. For
  the merge, run `git merge-tree --write-tree --name-only --no-messages <base> <full commit id>` (git 2.38 or later),
  with the branch that the lane starts from as `<base>`. It prints a tree id and, below it, the paths in conflict, if
  any; with a conflict it exits 1. Cover these paths and those that
  `git diff --no-renames --name-only <base> <tree id>` lists. Neither list can hold a path that only the resolution
  of a conflict brings, such as a new name for a file that collides with a directory.
- The pull request is merged with a merge commit, never with a squash: a squash drops the merged commit from the
  history, and the next merge from the same source meets the same conflicts again.

The review reads what was resolved by hand with `git show --remerge-diff`, which needs git 2.36 or later.
````

It stands after every line that `docs/agent-map.md` cites (8-10, 49 and 276-278), so no citation of this file moves.

**Corrected after the first review.** Only the fourth point, on `allowed paths`, differs from the text that T-E706-05 pasted. T-E706-06 replaces that point in `docs/ticket-format.md`, so that the section equals the block above again. Find:

````
- `allowed paths` covers every path that the merge changes, as `git diff --name-only <base>...<full commit id>`
  lists them, and every path that the ticket's other work changes.
````

and replace it with the fourth point of the block above. The old command can leave out a path when either side renamed a file; see the last rows of the facts table.

### Text 4: `docs/lane-protocol.md`

Two lines, each changed in place, so no line moves.

The line on test files (line 37) — find:

````
sr-engineer 也可加較低層的測試，但永遠不改 qa-engineer 寫的測試。
````

Replace with:

````
sr-engineer 也可加較低層的測試，但永遠不改 qa-engineer 寫的測試。另一個例外是票的 `Merge:` 行點名的那次 merge：測試檔裡的衝突由 sr-engineer 在 merge commit 裡解（憲法 §6）。
````

The line that forbids merging (line 55) — find:

````
- 不要 push、不要 merge、不要刪 worktree —— 那些是整合者的事。
````

Replace with:

````
- 不要 push、不要 merge、不要刪 worktree —— 那些是整合者的事。唯一的例外：人類核准的票在 Context 有 `Merge:` 行時，sr-engineer 照憲法 §6 跑那一次 merge。
````

### Text 5: `docs/agent-map.md`

Text 1 moves every line of `content/const-15-core-tail.md` from 16 on by two. Two citations are affected; the other citations of the four changed files point at lines that stay, and each was read against its line.

**M1 — line 177, git operations and information hygiene.** Find:

````
prompt (`content/const-15-core-tail.md:12,18`)
````

Replace with:

````
prompt (`content/const-15-core-tail.md:12,20`)
````

**M2 — line 178, the external-reference policy** (it points at an empty line today; the policy is on line 45, and on line 47 after Text 1). Find:

````
the audit itself is prompt (`content/const-15-core-tail.md:46`)
````

Replace with:

````
the audit itself is prompt (`content/const-15-core-tail.md:47`)
````

No generated block changes, and the rulings index already has the line for Q5, Q8 and Q9.

### Pins to move (qa-engineer)

Found by applying Texts 1 to 5 to a scratch copy and running the whole suite: 19 tests go red. No test outside the ticket's allowed paths needs an edit, and no done ticket names a changed title.

| file | red test | pin to move |
|---|---|---|
| `test/context-budget.test.mjs` | `AC2: lean always-on bundle …` | 6228 → 6681 |
| `test/context-budget.test.mjs` | `AC8/AC-P2-7: rationale-stripped (design-arm) constitution …` | 9611 → 10064 |
| `test/context-budget.test.mjs` | `AC8/AC-P2-7: teamwork coordinator bundle …` | 20308 → 20761 |
| `test/context-budget.test.mjs` | `AC8/AC-P2-7: non-design (design-only + rationale stripped) constitution …` | 7921 → 8374 |
| `test/e556-fields-schema.test.mjs` | `S18: the served code-reviewer text tells the judge to pass the fields …` | 16811 → 17019 bytes, in the assertion and its message |
| `test/fixtures/e606/expected-core.md` | `E606 S1: content/skill-code-reviewer.md keeps only process …` in `test/e606-code-reviewer-core.test.mjs` | the replacement of Text 2, so that the file equals `content/skill-code-reviewer.md` |
| `test/fixtures/compose-golden/**` | the ten `compose-equivalence: …` tests in `test/compose-equivalence.test.mjs` | ten files captured again, two new lines in each; `skill-coordinator-monolith.txt` stays |
| none | `S1: a capture on a scratch copy of the checkout leaves every committed golden byte-identical` in `test/e573-capture-stand-in.test.mjs` | green again with the golden files |
| none | `S5: The context caps move by the measured amount only …` in `test/e516-spec-workshop-git-grant.test.mjs` and `E517 S3: the coordinator bundle cap moves by the measured amount only …` in `test/e517-coord-batch-stop-lease.test.mjs` | both compare the caps with the measured size and the title with the assertion: every cap must be exactly the measured size, with no headroom |

Each of the four caps stands in the title, the assertion and its message; the message names E706 and the reason (+453 ~tok: the merge that a ticket names), the measured size and the old value.

**Capturing the golden files.** `node scripts/capture-constitution-golden.mjs` writes them from the tree it runs in, and `content/` is not qa-engineer's to change. So run it in a scratch copy: `node bin/agc-init.mjs trial --file content/const-15-core-tail.md -- node <script>`, where `<script>`, kept outside the repository, inserts Text 1, runs the capture and copies `test/fixtures/compose-golden/*.txt` back into the worktree. `dist/` is committed and current, so the copy needs no build. Once Text 1 is in the tree, the same command run in the worktree changes no file.

### New tests

`test/e706-named-merge.test.mjs`, one test or more per scenario, no comments. No test reads `docs/`.

- S1 and S2 read section 6 as it is served, in all four dispatch modes (chain or lite, design or not). They look inside the two new lines, and S1 also checks that the *Integrator-only grant* line still gives `git merge --no-ff` to the integrator only.
- S3 builds a scratch repository in a temporary directory, with its own git identity, and removes it with `fs.rmSync`.
- S4 looks inside step 3, through the prompt and through `tw_switch_role`.
- S6 writes a ticket into a temporary directory and runs the ticket checker on it.

With the pins moved and Texts 1 to 5 not yet in the tree, these are red: the new tests of S1, S2 and S4, the ten of `test/compose-equivalence.test.mjs`, and the ones named above in `test/e573-capture-stand-in.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs`, `test/e517-coord-batch-stop-lease.test.mjs` and `test/e606-code-reviewer-core.test.mjs`. All of them go into `qa_reports/expected-red_e706-named-merge.txt`. The tests of S3 and S6 are green from the start: git and the checker already behave that way, and the texts rely on it. The four caps and the byte limit are green too, since the old texts are below the new limits.

### Second round (after the first review)

- qa-engineer: nothing to write. S5 is a command scenario and no test reads `docs/`; the pins, the golden files and the tests stay as they are. Add to `qa_reports/tests_e706-named-merge.md` that this round records no new test, and why, and hand over to sr-engineer. `qa_reports/expected-red_e706-named-merge.txt` stays unchanged as the record of the first round: all its tests are green now, and the judge compares the suite with it again.
- sr-engineer: T-E706-06 only.
- code-reviewer: the command of S5 exits 0 with the old point as well, so it does not show the correction. Compare the section with Text 3, and run its two commands in a scratch repository with a file renamed on each side.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| const15.merge, const15.own-change | Text 1 | authored-here — docs/tickets/E706.md, Context 1 to 3, S1 and S2; no tracked file holds the trial's wording |
| cr.step3 | Text 2 | authored-here — docs/tickets/E706.md, Context 4 and S4 |
| tf.merge-section | Text 3 | authored-here — docs/tickets/E706.md, Context 5 and S5 |
| lp.tests, lp.no-merge | Text 4 | authored-here — docs/tickets/E706.md, Context 6 and S5 |
| map.* | Text 5 | authored-here — docs/tickets/E706.md, last paragraph on the map, and S5 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- A check of the `Merge:` line by the ticket checker, a server gate, and an abort for the integrator's merges.
- `content/const-05-core-standards.md`, `content/skill-sr-engineer.md` and `docs/lane-protocol-addendum.md`: Text 1 overrides their sentences by name, so the files stay.
- The hygiene warnings of `agc check` on files that only the merge brought: they are advice.

## Dependencies / Prerequisites

- E705 is in this tree. No open question: rulings Q5, Q7, Q8 and Q9 of `docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md` decide the behaviour. No external reference.
- Chain: qa-engineer → sr-engineer → code-reviewer, dispatch mode `feature`. No architect hop: no source code changes.
- Tried on a scratch copy of the tree, 5,339 tests, one skipped in every run: with the five texts alone 19 failed; with the pins moved as well none failed; with the pins moved and the texts not yet in the tree 14 failed, the ones listed under *New tests*. The command of S5 exited 0 with the texts. Section 6 grows by 453 ~tok; the ticket expected about 420.
- `check:agent-map` and `check:no-comments` exit 0 at the end. `dist/` does not change. Visual Structural Assertions are left out: the ticket has no design.
- Task size: the golden files are generated by one command and never edited by hand, so T-E706-03 counts them as one generated set: ten files, two new lines each.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E706-01 | qa: the new test file for S1, S2, S3, S4 and S6, and the list of expected red tests | — | 1 | `test/e706-*.test.mjs` |
| T-E706-02 | qa: the four size limits, the byte limit and the copy of the code-reviewer SOP (S1, S2, S4) | T-E706-01 | 3 | `test/context-budget.test.mjs`, `test/e556-fields-schema.test.mjs`, `test/fixtures/e606/expected-core.md` |
| T-E706-03 | qa: the golden files captured again with Text 1 (S1, S2) | T-E706-02 | 1 generated set (10 files) | `test/fixtures/compose-golden/**` |
| T-E706-04 | sr: Texts 1 and 2 in the constitution and the code-reviewer SOP (S1, S2, S4, and S3, whose command they name) | T-E706-03 | 2 | `content/const-15-core-tail.md`, `content/skill-code-reviewer.md` |
| T-E706-05 | sr: Texts 3, 4 and 5 in the three documents (S5, and S6, whose line Text 3 defines) | T-E706-04 | 3 | `docs/ticket-format.md`, `docs/lane-protocol.md`, `docs/agent-map.md` |
| T-E706-06 | sr: the corrected fourth point of Text 3, how the author finds the paths that the merge changes (S5) | T-E706-05 | 1 | `docs/ticket-format.md` |
