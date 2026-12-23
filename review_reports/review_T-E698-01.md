# Review — T-E698-01

covers: T-E698-01, T-E698-02, T-E698-03, T-E698-04, T-E698-05, T-E698-06, T-E698-07, T-E698-08, T-E698-09, T-E698-10, T-E698-11, T-E698-12

## Summary
The lane launcher takes agent rulings, reads the manifest again while it runs, uses a ruling row once, checks a lane's ticket files, row and dependencies right before it opens, and closes or sends back a lane that awaits a person; `tools/ticket-file.ts` reads an unquoted stop reason as it stands. Diff `92278e3d...912ecab2`, two source files, build output and eight new test files.

## AC Completeness
AC S1 — implemented — tools/lane-launch.ts:1041, :144
AC S2 — implemented — tools/lane-launch.ts:1041, :1062
AC S3 — implemented — tools/lane-launch.ts:1062
AC S4 — implemented — tools/lane-launch.ts:1220
AC S5 — implemented — tools/lane-launch.ts:1220
AC S6 — implemented — tools/lane-launch.ts:1073, :1128
AC S7 — implemented — tools/lane-launch.ts:742, :1247
AC S8 — implemented — tools/ticket-file.ts:220
AC S9 — implemented — tools/lane-launch.ts:904, :941, :965
AC S10 — implemented — tools/lane-launch.ts:950
AC S11 — implemented — tools/lane-launch.ts:1006
AC S12 — implemented — tools/lane-launch.ts:915
AC S13 — implemented — tools/lane-launch.ts:1050, :1057, :1062
AC S14 — implemented — tools/lane-launch.ts:599, :611
AC S15 — implemented — tools/lane-launch.ts:1062
AC S16 — implemented — tools/lane-launch.ts:1128
AC S17 — implemented — tools/lane-launch.ts:509
AC S18 — implemented — tools/lane-launch.ts:1050
AC S19 — implemented — tools/lane-launch.ts:915

## Correctness
required — tools/lane-launch.ts:80 (printed at :945) — scenario defect, copy gap: `<branch> shares no commit with the primary checkout` is a new line for the user that the spec's Copy / Strings table does not list; the ticket's decision says only that there is "a line of its own". The planner sources the text.
required — test/e698-start-commit.test.mjs — test defect: no scenario and no test covers an existing worktree whose branch shares no commit with the primary checkout. Returning "fits" at tools/lane-launch.ts:945 leaves every E698 test green, so the lane would open with nothing compared.
required — test/e698-landed-dependency.test.mjs — test defect: no scenario and no test covers a dependency with several tracked finish records. Changing `every` to `some` at tools/lane-launch.ts:621 leaves every E698 test green, and an old record of an abandoned lane then opens the dependent lane before the work has landed, which is what S14 forbids.
required — test/e698-landed-dependency.test.mjs — test defect: no scenario and no test covers a squash after which the target was merged back into the integration branch. Taking the range from the integration branch's merge base at tools/lane-launch.ts:601 leaves every E698 test green, and the dependent lane then waits for ever. The build found this case and went past the spec for it; docs/ticket-format.md has the builder hand such a case to the test author.
required — test/e698-landed-dependency.test.mjs — test defect: S14's squash is tried only onto a target that had not moved since the wave began, where the equal tree is enough. Removing the patch comparison (`git cherry`, tools/lane-launch.ts:599) leaves every E698 test green, while a squash onto a target that had moved, the usual case, then leaves the dependent lane waiting.
required — test/e698-reread-manifest.test.mjs — test defect: S11 has the lane open as the manifest reads by then, and the spec has its dependencies checked again, but no test changes `相依` while the lane waits. Removing the check in `startWaiting` (tools/lane-launch.ts:1006) leaves every E698 test green.
recommended — tools/lane-launch.ts:599 — with untracked finish records a landed dependency still counts as unmet when the target moved before the squash and the integration branch got a commit after it. Merging the target back afterwards does not help, contrary to what the hand-off says; merging it back before that commit does. A rebase merge of a branch with more than one commit onto a moved target has the same result. Accepted: the lane waits instead of opening too early, S14's Given does not include it, the integrator SOP merges with `--merge` and deletes the integration branch, and once that branch is deleted or made again from the target the lane starts (tried). Comparing the patch of each commit between the tip and the integration branch, not only of its end, would close the squash case.
recommended — tools/lane-launch.ts:616 — the decision that a start ref without a commit counts as before has no test either; the opposite answer leaves every E698 test green.
optional — tools/lane-launch.ts:509 — the send-back rule of S17 also holds without `unattendedAfterMinutes`: a lane that was sent back and moves its tickets to awaiting manual verification finishes on its lane report only. Accepted: the spec sets no such condition, the send-back prompt asks for the lane report of lane protocol §6, and the old answer ended the session on its first progress report.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — all 19 scenarios hold and the suite is green, but one user-facing line has no source in the spec and five behaviours can be broken without a test turning red.

## Round 2 — APPROVED — by code-reviewer

covers: T-E698-01, T-E698-02, T-E698-03, T-E698-04, T-E698-05, T-E698-06, T-E698-07, T-E698-08, T-E698-09, T-E698-10, T-E698-11, T-E698-12, T-E698-13, T-E698-14, T-E698-15

### Summary
Answers round 1: the spec sources the line for a worktree without a shared commit, S20 to S24 and one S14 subtest are added, and a start ref that is only on origin, or nowhere, no longer makes a dependency landed (`tools/lane-launch.ts:615-616`). The whole lane diff `92278e3d...87b0df43` was judged again.

### AC Completeness
AC S1 — implemented — tools/lane-launch.ts:1041, :144
AC S2 — implemented — tools/lane-launch.ts:1041, :1062
AC S3 — implemented — tools/lane-launch.ts:1062
AC S4 — implemented — tools/lane-launch.ts:1220
AC S5 — implemented — tools/lane-launch.ts:1220
AC S6 — implemented — tools/lane-launch.ts:1073, :1128
AC S7 — implemented — tools/lane-launch.ts:742, :1247
AC S8 — implemented — tools/ticket-file.ts:220
AC S9 — implemented — tools/lane-launch.ts:904, :941, :965
AC S10 — implemented — tools/lane-launch.ts:950
AC S11 — implemented — tools/lane-launch.ts:1006
AC S12 — implemented — tools/lane-launch.ts:915
AC S13 — implemented — tools/lane-launch.ts:1050, :1057, :1062
AC S14 — implemented — tools/lane-launch.ts:599, :611
AC S15 — implemented — tools/lane-launch.ts:1062
AC S16 — implemented — tools/lane-launch.ts:1128
AC S17 — implemented — tools/lane-launch.ts:509
AC S18 — implemented — tools/lane-launch.ts:1050
AC S19 — implemented — tools/lane-launch.ts:915
AC S20 — implemented — tools/lane-launch.ts:945
AC S21 — implemented — tools/lane-launch.ts:621
AC S22 — implemented — tools/lane-launch.ts:601
AC S23 — implemented — tools/lane-launch.ts:1006
AC S24 — implemented — tools/lane-launch.ts:615

### Correctness
The six required findings of round 1 are closed. The copy row `not-started.no-shared` equals the printed line. Each of the five breakages of round 1, repeated in a scratch copy, now turns one test red: no shared commit S20, several finish records S21, target merged back S22, squash onto a moved target S14, changed dependencies S23. For S24, counting a missing ref as landed and not reading origin each turn it red.
recommended — test/e698-reread-manifest.test.mjs — a running lane keeps its mailbox when `mailbox:` changes, and S7 and S11 test this for a lane that this run started. For a lane that an earlier run started, tools/lane-launch.ts:742 has a branch of its own that no test reaches: without it every E698 test stays green. The code is right there (tried: such a lane finishes on its report in the old mailbox, and without the branch it never does). Round 1 did not see this, because its breakage of that line only broke the file.
recommended — tools/lane-launch.ts:599 — the squash case with a later commit on the integration branch still waits; the spec now lists it under Out of Scope with the way out. Accepted as in round 1.
optional — tools/lane-launch.ts:965 — with `"knowledge": "local"` and the target branch on origin only, a landed dependency no longer holds the lane, but the start then ends with `render failed: BASE_INVALID`, as before this change: nothing is compared there, so no other commit is tried.

### Quality
ok

### Architecture
ok

### Security
ok

### Performance
ok

### Verdict
APPROVED — S1 to S24 are implemented and tested, the required findings of round 1 are closed, and no finding blocks.
