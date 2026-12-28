# Review — T-E733-01

covers: T-E733-01, T-E733-02, T-E733-03, T-E733-04

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
Adds `scripts/check-dist.mjs` with its `check:dist` entry, two CI steps (built output, document tables), two lines of the architecture map and two items of the contributing guide, with seven new tests and one changed test (7 files outside the lane's records); scope is S1 to S11 of `docs/tickets/E733.md`.

## AC Completeness
S1 — implemented — .github/workflows/ci.yml:47-53
S2 — implemented — package.json:28
S3 — implemented — scripts/check-dist.mjs:36-39
S4 — implemented — scripts/check-dist.mjs:21-26
S5 — implemented — scripts/check-dist.mjs:31, scripts/check-dist.mjs:35
S6 — implemented — the ticket's command exits 0 and leaves `dist/` unchanged
S7 — implemented — docs/agent-map.md:184, docs/agent-map.md:187 (word for word the ticket's text)
S8 — implemented — CONTRIBUTING.md:26-27 (word for word the ticket's text)
S9 — implemented — scripts/check-dist.mjs:32
S10 — implemented — scripts/check-dist.mjs:32
S11 — implemented — scripts/check-dist.mjs:30-32

## Correctness
required — scripts/check-dist.mjs:48-53 — scenario defect: the script has a third outcome that no scenario, no line of the ticket's Context and no row of the spec's Copy / Strings table names. When git cannot be run or refuses, it prints `check:dist: could not run: <message>` and exits 2. The spec lists every other line this script prints, so this one is a coverage gap of that table. No test holds the outcome: in scratch copies, exit 0 in place of 2, and no message at all, each left every test green, so the check could pass in CI without having looked at anything. Exit code 2 itself is right, because this repository's rule for a new command already decides it (2 = could not run). Fix: the planner adds the string to the table and appends a scenario under `## Added during build` (for example: a copy of the script in a folder that is no git repository exits 2, prints no OK line, and names the reason on standard error); the test author writes its test.
recommended — scripts/check-dist.mjs:51 — the message is two lines when git runs and refuses (`Command failed: git ls-files -z`, then git's own `fatal: …`) and one line only when git is not installed. The new table row should say which form is meant, and the code should match it.
recommended — scripts/check-dist.mjs:32 — no test holds `--no-renames`: without it every test stays green, but a staged rename under `dist/` is then read as one entry and a path that has lost its first three characters. A state with a staged rename in the S4 test would hold it.
optional — scripts/check-dist.mjs:31 — for a file with none of the four endings the lookup becomes `undefined.ts`, so a tracked root file of that name would hide the fault.
optional — scripts/check-dist.mjs:21-26 — a built file that is removed from the index alone and still on disk gets two lines, "differs" and "not tracked"; the exit code is right.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — S1 to S11 are met and their tests fail on wrong results, but the script's could-not-run outcome is in no scenario, no string row and no test.

## Round 2 — APPROVED — by code-reviewer

covers: T-E733-01, T-E733-02, T-E733-03, T-E733-04, T-E733-05

## Summary
Judged on the whole diff. Since round 1: scenario S12, its string row and its test, and a staged-rename state in the S4 test; no source, workflow or document outside the lane's records changed.

## AC Completeness
S1 to S11 — implemented — as in round 1; the files they cite are unchanged
S12 — implemented — scripts/check-dist.mjs:48-53; test/e733-check-dist.test.mjs, the S12 test

## Correctness
ok — the required finding of round 1 is closed: the spec has the string row, the ticket has S12, and its test goes red in scratch copies when the exit code is 0 or 1, the message is gone, the reason is gone or cut to its first line, the message goes to standard output, or the closing line for a fault is printed too.
ok — the two recommended findings of round 1 are closed: the string row says that the message is not joined into one line, which is what the code does, and the S4 test goes red without `--no-renames`.
optional — scripts/check-dist.mjs:31 — stands from round 1: for a file with none of the four endings the lookup becomes `undefined.ts`, so a tracked root file of that name would hide the fault.
optional — scripts/check-dist.mjs:21-26 — stands from round 1: a built file that is removed from the index alone and still on disk gets two lines; the exit code is right.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1 to S12 are met, each automated scenario has a test that fails on a wrong result, and no finding blocks it.
