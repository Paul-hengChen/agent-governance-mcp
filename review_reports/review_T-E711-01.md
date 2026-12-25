# Review — T-E711-01, T-E711-02

covers: T-E711-01, T-E711-02

## Summary
`agc feature start` copies the override files and `exemptions.json` of the primary checkout into a new lane, and three messages of the command-line tool are corrected (1 source file, 3 test files). Reviewed: the lane's diff up to the build commit 25a99eb2.

## AC Completeness
S1 — partial — bin/agc-init.mjs:1576: holds when `.current/` can be listed; see the first finding under Correctness
S2 — implemented — bin/agc-init.mjs:1628
S3 — implemented — bin/agc-init.mjs:1574
S4 — implemented — bin/agc-init.mjs:1592
S5 — implemented — bin/agc-init.mjs:1586
S6 — partial — bin/agc-init.mjs:1581: a file that fails to copy is reported; a failed listing is not
S7 — implemented — bin/agc-init.mjs:32, bin/agc-init.mjs:683, bin/agc-init.mjs:3821

## Correctness
required — test/lane-override-copy.test.mjs — test defect: no test covers the one behaviour in which the build departs from the approved patch. With the patch's own `overrideNames` put back in a scratch copy, all 70 tests of the four related files stay green, although `agc feature start` then exits 1 after the branch and the worktree exist, when `.current/` cannot be listed (tried: mode 0311, mode 0000, and `.current` as a plain file). S6 decides that behaviour (a failing copy does not stop the start), so the case belongs under `## Added during build` with a test.
required — bin/agc-init.mjs:1581 — implementation defect: the bare `catch { return []; }` hides every listing error, not only a missing folder. Tried with `.current/` in mode 0311 (it can be searched, not listed) and an override `skill-pm.md`: the primary checkout reads the override, `.config.json` is copied, the lane gets no override, the exit code is 0 and no message says so. That is the silent difference between lane and primary checkout that this ticket removes, against S1 and the "is reported" half of S6. The departure itself is justified: the patch as written does end the start with exit code 1. Only its silence is not. A way that needs no new message: do not list `.current/`, but check each candidate name (the `.md` names of `content/`, `skill-coordinator.md`, `exemptions.json`) with the existing per-file copy, and accept an install whose `content/` is absent, which `AC-E291-1/D4` in test/e291-start-link-locations.test.mjs uses. A new warning text instead would need a row in the spec's Copy / Strings table.

The other tests are sound. Fault runs in a scratch copy, S7 included, which the test report had checked by reading only: each fault turned the expected test red — help without the `--knowledge=local` case and help without "in agc's repository" (`E711 S7`), `eject` help without `docs/backlog.md` or without the place of the guide (AC22), the note without the place of the guide (AC3, AC5), no ignore check (S4), no `skill-coordinator.md` (S3), no `exemptions.json` (S1, S2, S6), no output line (S2), no warning (S6), everything copied (S5). Dropping the "lane already has it" check alone turns nothing red, because `git check-ignore` already excludes tracked files; that is no gap.

## Quality
optional — qa_reports/tests_e711-lane-override-copy.md — it says that the test on `agc init --help` also checks the mention of `docs/install.md` under `eject`; that output does not contain the `eject` part. AC22 checks that mention, so S7 stays covered.

Copy audit: the six strings of the spec's Copy / Strings table match `E711.diff` word for word. No comment was added.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — a `.current/` that cannot be listed loses the overrides without a message, and no test holds the behaviour that the build added for it.

## Round 2 — APPROVED — by code-reviewer

covers: T-E711-01, T-E711-02

## Summary
The build no longer lists the primary checkout's `.current/`; it tries each candidate name. Two scenarios, S8 and S9, were added with one test each. Reviewed: the whole diff of the lane up to 52747924, and the rework since the first review. Both required findings of round 1 are closed.

## AC Completeness
S1 — implemented — bin/agc-init.mjs:1576, bin/agc-init.mjs:1582
S2 — implemented — bin/agc-init.mjs:1621
S3 — implemented — bin/agc-init.mjs:1574
S4 — implemented — bin/agc-init.mjs:1585, bin/agc-init.mjs:1586
S5 — implemented — bin/agc-init.mjs:1579
S6 — implemented — bin/agc-init.mjs:1613
S7 — implemented — bin/agc-init.mjs:32, bin/agc-init.mjs:683, bin/agc-init.mjs:3814
S8 (added in the ticket) — implemented — bin/agc-init.mjs:1576
S9 (added in the ticket) — implemented — bin/agc-init.mjs:1585

## Correctness
recommended — bin/agc-init.mjs:1578 — an agc install whose `content/` exists but cannot be listed ends `agc feature start` with exit code 1 after the branch and the worktree exist, and a second start then refuses because the branch exists. Tried with `content/` in mode 0311 and 0000; the error names the folder. It does not block: no scenario covers a damaged install, an ordinary install does not give that one folder other rights than the rest, and the failure is loud. The patch as written would not have listed `content/`. Reading the names before the worktree is created would leave nothing half made.
optional — bin/agc-init.mjs:1585 — a primary `.current/` that cannot be searched (mode 0000) gives no copy and no warning, with exit code 0; tried. The lane is not worse off than the primary checkout, which cannot read its overrides there either, and `.config.json` behaved the same way before this change. An override that is a dangling link is skipped without a message for the same reason.

The tests, judged on their own although their author had read the build code: S8 first proves its own precondition (the folder cannot be listed, and the primary checkout is served the override and the exemption) and then asserts what the lane is served; S9 asserts the exit code and the checked-out worktree. Neither names a function or a message of the build. Fault runs in a scratch copy, on the test file of this ticket and the two older files on `agc feature start`: a listing with a swallowed error turns S8 red; a listing that throws turns S8 and S9 red; no `exemptions.json` turns S1, S2, S6 and S8 red; no `skill-coordinator.md` S3; no names from `content/` S1, S2, S6 and S8; no ignore check S4; no warning S6; no output line S2; two extra names S5; an absent `content/` not accepted turns AC-E291-1/D4 in test/e291-start-link-locations.test.mjs red. The faults on S7 were run in round 1, and neither its texts nor its tests changed since.

## Quality
ok

Copy audit: against `E711.diff` the build differs only in `overrideNames` and its call; the six strings of the spec's Copy / Strings table are unchanged. No comment was added. No tool measures line coverage here.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario holds, both findings of round 1 are closed, and no open finding blocks.
