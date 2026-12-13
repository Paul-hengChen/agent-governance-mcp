# Review — T-E574-01

## Round 1 — APPROVED — by code-reviewer

## Summary
Appends const15.trial ("To try an edit and discard it, use `agc trial`, …") to the end of the one-line §6 *Sanctioned git operations* bullet in `content/const-15-core-tail.md`, recaptures the 11 compose goldens that hold it, re-baselines the four const-15 context-budget caps with E574 history comments, and adds the E574 S1 test to `test/e516-spec-workshop-git-grant.test.mjs`. Every changed file is in the e574 lane row's owned set; the ticket file edit is S1's `Verification:` line only.

## AC Completeness
AC1 (S1) — implemented — content/const-15-core-tail.md:12 (sentence appended after "… never a local branch or the working tree).", same line, no `git stash`, no repo-only path, no origin/rationale fence); test/e516-spec-workshop-git-grant.test.mjs E574 S1 green.
AC2 (S2) — implemented — 11 goldens under test/fixtures/compose-golden/ (skill-coordinator-monolith.txt unchanged); build + capture + `git diff --exit-code` exit 0.
AC3 (S3) — implemented — test/context-budget.test.mjs caps 6253 / 9727 / 20134 / 7815, each title and assertion moved together with one `E574 re-baseline:` comment; the four S3 test files 65/65 pass (e516 S5, e517 S3 equality checks and e269 title sync green).

## Correctness
ok
optional — test/e516-spec-workshop-git-grant.test.mjs — the "names no git stash" assertion runs on the constant; it binds the served text only through the `endsWith(" " + E574_TRIAL)` check, which is sufficient.

## Quality
ok

## Architecture
ok — pinned spans (e297, e178a, e438, release-staging single-line regex) are untouched by the end-of-line append; those suites pass (131/131).

## Security
ok

## Performance
ok — +30/31 ~tok per composed constitution, the measured and capped amount.

## Verdict
APPROVED — S1–S3 hold, the full suite is clean, and no file is outside the lane's owned set.
