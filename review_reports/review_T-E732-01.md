# Review — T-E732-01

covers: T-E732-01, T-E732-02, T-E732-03, T-E732-04, T-E732-05, T-E732-06, T-E732-07, T-E732-08

## Summary
The dry run of the release workflow rehearses the release up to its push (`prepare --no-push`), a new script `check-entry.mjs` checks an entry of the change log, and the release skill gets five texts and a pointer in `CLAUDE.md`.

## AC Completeness
S1 — implemented — .github/workflows/release.yml, the thirteen step names
S2 — implemented — .github/workflows/release.yml, the steps from `Start` to `Publish`
S3 — implemented — .claude/skills/agc-release-engineer/scripts/release.mjs:703
S4 — implemented — .claude/skills/agc-release-engineer/scripts/release.mjs, the phase `prepare` runs the same steps with the switch
S5 — implemented — .claude/skills/agc-release-engineer/scripts/release.mjs:698-722
S6 — implemented — .claude/skills/agc-release-engineer/scripts/release.mjs, `parseArgs` and `USAGE_TEXT`
S7 — implemented — .claude/skills/agc-release-engineer/scripts/check-entry.mjs, `findFaults`
S8 — implemented — .claude/skills/agc-release-engineer/scripts/check-entry.mjs, `ticketFaults`, `pathFaults`
S9 — implemented — .claude/skills/agc-release-engineer/scripts/check-entry.mjs, `readDraft`, `pathFaults`
S10 — implemented — .claude/skills/agc-release-engineer/scripts/check-entry.mjs, `parseArgs`
S11 — implemented — the five files are byte-identical to the folder of texts
S12 — implemented — CLAUDE.md, section `## Releasing`
S13 — implemented — the four new paths are tracked under `.claude/`
S14 — implemented — .claude/skills/agc-release-engineer/scripts/release.mjs:703
S15 — implemented — .claude/skills/agc-release-engineer/scripts/check-entry.mjs, `namedTickets`
S16 — implemented — .claude/skills/agc-release-engineer/scripts/check-entry.mjs, `changedFiles`, `pathFaults`
S17 — implemented — .claude/skills/agc-release-engineer/scripts/check-entry.mjs, `parseArgs`

S18 to S21, which stand only in the ticket, are implemented too.

## Correctness
required — test/e732-check-entry.test.mjs — test defect: a citation marked `(context, not changed)` that points out of the repository (`../<file>`, a file that exists there) is refused by `pathFaults` in `check-entry.mjs`, and the ticket decides it ("has to exist in the repository"), but no scenario states it and no test notices when the check is taken out (all of the file's tests stay green).
required — test/e732-check-entry.test.mjs — test defect: three refusals of `check-entry.mjs` have no scenario, and every test stays green when each is taken out: `--tickets` or `--file` given twice; an option followed by a value that begins with `--` (for example `--tickets none --has --also`, which without the check looks for the text `--also` and exits 1, not 2); a run outside a git repository (exit 2, the git error on standard error). `release.mjs` already decides the first two in its own `parseArgs`.
required — test/e732-prepare-no-push.test.mjs — test defect: `--no-push` given twice is refused (`parseArgs` in `release.mjs`, `!noPush`), as a repeated `--dry-run` is; no scenario states it and the file's tests stay green when the check is taken out.
optional — — — correction to the judge report: it says every scenario test was seen red with its line taken out. That was not tried for S1 and S13 (both compare a whole list for equality), nor for S11 and S12, which are commands.
optional — .claude/skills/agc-release-engineer/scripts/check-entry.mjs, `ticketFaults` — a list with a space (`E1, E2`) is not refused as `release.mjs` refuses it; it ends in a fault line `ticket  E2 is not named in the entry`, exit 1. It fails on the safe side.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — the implementation holds and needs no change, but five refusals in the new code have no scenario and no test that fails without them; qa-engineer adds them under `## Added during build` with a test each.

## Round 2 — CHANGES_REQUESTED — by code-reviewer

covers: T-E732-01, T-E732-02, T-E732-03, T-E732-04, T-E732-05, T-E732-06, T-E732-07, T-E732-08

### Summary
Since round 1 only tests and evidence changed: S22 to S26 with one test each. No source file changed. This round broke `check-entry.mjs`, `release.mjs` and `release.yml` in 46 ways, one at a time, in a scratch copy, and ran the two `test/e732-*.test.mjs` files and `test/e405-release-workflow.test.mjs` against them, each file against its own source.

### AC Completeness
S1 to S17 — implemented — as in round 1; the source is the same. S18 to S26, which stand only in the ticket, are implemented too.

### Correctness
The five findings of round 1 are closed: S22 to S26 each go red with their refusal taken out.

required — test/e732-check-entry.test.mjs:108 (S10) — test defect: the test of an unknown option does not hold the refusal of an unknown option. It passes `--nonsense` as the last word, so with the refusal taken out (`parseArgs` in `check-entry.mjs`, the first `throw`) the next refusal, an option without its value, answers in its place, and all 14 tests of the file stay green. Without the refusal an unknown option with a value (`--tickets none --nonsense x`) would be taken in silence and the script would print OK. Give the unknown option a value, or add a second run that does. S10 as it stands covers it; no new scenario is needed.
required — test/e732-check-entry.test.mjs:112 (S15) — test defect: the ticket decides that two ids name a range only "when neither has a letter". S15 tries a letter on the first id (`E5a–E7`) and not on the second. With the check of the second id taken out (`next[2]` in `namedTickets`) all tests stay green; `E5–E7a` would then name `E6`. It needs a scenario under *Added during build* and a test.
recommended — test/e732-check-entry.test.mjs:117 (S16) — the run from a subdirectory cites, as context, only a file that exists nowhere. With context citations resolved from the current directory instead of the root of the repository all tests stay green. A context citation of a file that exists, run from a subdirectory, would hold it; it fits in the same scenario as the finding above or in one of its own.
optional — — — the first two findings were there in round 1 and that review missed them; its judge report says more than was tried.

The other 43 changes each turned at least one test red. The code itself does the right thing in all three cases (tried on the script as it is).

### Quality
ok

### Architecture
ok

### Security
ok

### Performance
ok

### Verdict
CHANGES_REQUESTED — the implementation holds and needs no change, but one refusal and one condition that the ticket decides can be taken out of `check-entry.mjs` with every test still green.

## Round 3 — APPROVED — by code-reviewer

covers: T-E732-01, T-E732-02, T-E732-03, T-E732-04, T-E732-05, T-E732-06, T-E732-07, T-E732-08

### Summary
Since round 2 only tests and evidence changed: the test of S10 gives its unknown option a value, and S27, S28 and S29 are new with one test each. No source file changed. This round read the whole diff again and broke the new code in 74 ways, one at a time, in a scratch copy: `check-entry.mjs`, `release.mjs`, `release.yml` and the list of tracked skill files.

### AC Completeness
S1 to S17 — implemented — as in round 1; the source is the same. S18 to S29, which stand only in the ticket, are implemented too.

### Correctness
The three findings of round 2 are closed: the refusal of an unknown option taken out turns S10 red, the check of a letter on the second id turns S27 red, and context citations resolved from the current directory turn S28 red.

71 of the 74 changes turn at least one test red. No check, refusal or condition that was taken out stays unnoticed. The three that stay green change what a line does and take nothing out; the code as it stands is right in the first two, and the ticket does not decide the third:

recommended — test/e732-check-entry.test.mjs — a separator that allows other words beside the dash (`E1) - see E4` read as a range) turns no test red. S15 and S27 have no pair of ids with a dash and a word between them.
optional — test/e732-check-entry.test.mjs — a `--has` text compared without regard to upper and lower case turns no test red; S20 holds only that a text is no pattern.
optional — test/e732-check-entry.test.mjs — a relative `--file` is read from the current directory, as usual; no scenario says so and no test uses a relative path.
optional — — — the new dry run has not run on a GitHub runner; the tests read the workflow file and run the script on a fixture repository.

### Quality
ok

### Architecture
ok

### Security
ok

### Performance
ok

### Verdict
APPROVED — every scenario is implemented and held by a test or a command that passes, and no finding blocks it.
