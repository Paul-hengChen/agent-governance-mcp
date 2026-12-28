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
