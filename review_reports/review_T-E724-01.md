# Review — T-E724-01

covers: T-E724-01, T-E724-02, T-E724-03

## Summary
Adds the subcommand `agc conductor`, which hands its arguments to the conductor's script, with its usage entry, a part in the install guide and four tests (3 files outside the lane's records); scope is S1 to S6 of `docs/tickets/E724.md`.

## AC Completeness
S1 — implemented — bin/agc-init.mjs:4203-4215, bin/agc-init.mjs:4249-4260
S2 — implemented — bin/agc-init.mjs:4250 (the arguments go to the script unread)
S3 — implemented — bin/agc-init.mjs:4200-4201, bin/agc-init.mjs:4284
S4 — implemented — docs/install.md:421-434
S5 — implemented — the ticket's command exits 0 against the merge base
S6 — implemented — bin/agc-init.mjs:4205-4213

## Correctness
required — test/e724-agc-conductor.test.mjs:78-79 — test defect: the assertion "an empty argument is not dropped" cannot fail when an empty argument is dropped. The script prints the same usage line and exits 2 for `precheck --record ""` and for `precheck --record`, so both sides are equal either way. In a scratch copy where `agc conductor` drops empty arguments (`process.argv.slice(3).filter(Boolean)`) all four tests stayed green. `state ""` tells the two apart: the script answers it with its usage line and exit 2, and `state` with exit 0. With `const empty = ["state", ""];` in a scratch copy, the code as built is green and the variant that drops empty arguments turns S1 red. `qa_reports/tests_e724-agc-conductor.md` names this case as covered, which holds only after the fix.

## Quality
optional — bin/agc-init.mjs — line coverage was not measured, because the tests run the file in child processes; eight broken variants of the new code in a scratch copy each turned a test red instead.
optional — — — test author, builder and judge run on the same model tier, so they can share blind spots.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — the code and the install guide meet S1 to S6, but one assertion of the S1 test passes on the wrong result it names.

## Round 2 — APPROVED — by code-reviewer

### Summary
Since round 1 only the S1 test and the test author's report changed (the lane's state files apart); `bin/agc-init.mjs`, `docs/install.md`, the ticket and the spec did not. The whole diff against the base was read again.

### Finding of round 1
- The empty argument: closed. `test/e724-agc-conductor.test.mjs:78-80` now runs `state ""` and first checks that the script answers it differently from `state`. In a scratch copy where `agc conductor` drops empty arguments, S1 fails.

### AC Completeness
S1 — implemented — bin/agc-init.mjs:4203-4215, bin/agc-init.mjs:4249-4260
S2 — implemented — bin/agc-init.mjs:4250 (the arguments go to the script unread)
S3 — implemented — bin/agc-init.mjs:4200-4201, bin/agc-init.mjs:4284
S4 — implemented — docs/install.md:421-434; the ticket's command exits 0
S5 — implemented — the ticket's command exits 0 against the merge base
S6 — implemented — bin/agc-init.mjs:4205-4213

### Correctness
optional — test/e724-agc-conductor.test.mjs:63-68 — no argument of the S1 test begins or ends with a space, so a variant that trims each argument stays green. The code hands the arguments over as they are, so nothing is wrong today.

Twelve broken variants of the subcommand were tried in scratch copies (arguments dropped, trimmed, split, cut off or one too many, another folder, the exit code lost, `--help` answered by `agc`, the usage entry missing or misplaced, the load error uncaught or printed whole); all but the trimming one turn at least one of the four tests red.

### Quality
optional — bin/agc-init.mjs — line coverage was not measured, because the tests run the file in child processes; the variants above stand in for it.
optional — — — test author, builder and judge run on the same model tier, so they can share blind spots.

### Architecture
ok

### Security
ok

### Performance
ok

### Verdict
APPROVED — S1 to S6 are implemented and held by a test or a command, and the finding of round 1 is closed.
