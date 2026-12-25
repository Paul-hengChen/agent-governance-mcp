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
