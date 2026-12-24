# Review — T-E706-01 to T-E706-05

covers: T-E706-01, T-E706-02, T-E706-03, T-E706-04, T-E706-05

## Summary
Two new lines in section 6 (the one merge that a ticket names; what counts as the role's own change), step 3 of the code-reviewer SOP, three documents, and the tests, size limits and golden files that move with them; no source code.

## AC Completeness
S1 — implemented — content/const-15-core-tail.md:16
S2 — implemented — content/const-15-core-tail.md:17
S3 — implemented — test/e706-named-merge.test.mjs, S3; the same result in a scratch repository of this review
S4 — implemented — content/skill-code-reviewer.md, step 3
S5 — partial — docs/ticket-format.md:295-318; the command of S5 exits 0, but the point on the allowed paths names a command that does not list what it says (see Correctness)
S6 — implemented — test/e706-named-merge.test.mjs, S6

## Correctness
required — docs/ticket-format.md, section *A ticket that merges*, fourth point (Text 3 of specs/e706-named-merge.md, pasted unchanged) — The text says that `git diff --name-only <base>...<full commit id>` lists every path that the merge changes. It does not when a file was renamed, on either side. (1) Upstream renamed `ren.txt` to `renamed.txt`: git detects the rename by default and lists only `renamed.txt`, while the merge also deletes `ren.txt`. The ownership check of the fan-out runs `git diff --no-renames --name-only` (tools/fanout-manifest.ts:1740) and lists both. Tried in a clone of this branch with one renamed test file: the documented command listed the new name only, and `scripts/fanout.mjs check` reported the old name as out of bounds, exit 1. (2) The ticket's own side renamed `old.txt` to `ours.txt` and upstream edited the file: the documented command lists `old.txt`, the merge changes `ours.txt`. With `--no-renames` it still lists `old.txt`. An author who follows the text cuts a ticket whose approved merge then leaves its allowed paths, which stops the lane after the merge is done; point 5 of the ticket's Context asks for every path that the merge changes. Of the commands tried, this one listed the right paths in both cases, conflicts included: `git diff --no-renames --name-only <base> <tree>`, where `<tree>` is the first line that `git merge-tree --write-tree <base> <full commit id>` prints. `--no-renames` alone corrects case 1 only.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — the document gives the author a command that leaves out paths of the merge when a file was renamed; the wrong text stands in the spec, so pm corrects it there first. The tests are sound and need no change.

## Round 2 — APPROVED — by code-reviewer

covers: T-E706-01, T-E706-02, T-E706-03, T-E706-04, T-E706-05, T-E706-06

### Summary
The fourth point of *A ticket that merges* in docs/ticket-format.md now names two commands that together list the paths a merge changes; only that point, the spec and the test report changed since the first review. The whole feature was judged again.

### AC Completeness
S1 — implemented — content/const-15-core-tail.md:16
S2 — implemented — content/const-15-core-tail.md:17
S3 — implemented — test/e706-named-merge.test.mjs, S3
S4 — implemented — content/skill-code-reviewer.md, step 3
S5 — implemented — docs/ticket-format.md, section *A ticket that merges*; docs/lane-protocol.md:37,55; docs/agent-map.md:177-178
S6 — implemented — test/e706-named-merge.test.mjs, S6

### Correctness
The required finding of the first review is resolved. Own trial, git 2.54: 400 random scratch repositories (files and directories renamed on either or both sides, edits, deletions, additions, binary files, a file against a directory). In 399 the two documented commands were compared with `git diff --no-renames --name-only <base>...HEAD` after the merge, 167 of them with conflicts, each merge resolved as git left it, to the lane's side and to the other side. The only path that neither command listed was `x~HEAD`, the new name git gives a file that collides with a directory, which the text names as its exception. The old command left out a path in 789 of the 1,197 comparisons. The remaining repository is the note below; its list was complete too.
optional — docs/ticket-format.md, section *A ticket that merges*, fourth point — `git merge-tree` can exit 1 and print no path in conflict (a directory whose files were renamed to several places, a "directory rename split"). The list is still complete, and "if any" covers it; no change is needed.

### Quality
ok

### Architecture
ok

### Security
ok

### Performance
ok

### Verdict
APPROVED — the corrected point holds in the trial, the six scenarios are met, and no finding blocks it. No coverage figure: no source code changed.
