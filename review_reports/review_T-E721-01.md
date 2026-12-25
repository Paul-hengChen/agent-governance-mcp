# Review — T-E721-01 to T-E721-07 (e721-usage-report)

covers: T-E721-01, T-E721-02, T-E721-03, T-E721-04, T-E721-05, T-E721-06, T-E721-07

## Summary
Adds the script `scripts/usage-report.mjs`, which sums the tokens of a run from Claude Code's session records, three test files for it and a last section in `docs/install.md`; scope is S1–S11 of `docs/tickets/E721.md`.

## AC Completeness
S1 — implemented — scripts/usage-report.mjs:126, :208, :256; test/e721-sessions.test.mjs:55
S2 — implemented — scripts/usage-report.mjs:208; test/e721-sessions.test.mjs:82
S3 — implemented — scripts/usage-report.mjs:85, :102; test/e721-sessions.test.mjs:100
S4 — implemented — scripts/usage-report.mjs:11, :133; test/e721-sessions.test.mjs:157
S5 — implemented — scripts/usage-report.mjs:163, :179, :242, :288; test/e721-parts.test.mjs:53
S6 — implemented — scripts/usage-report.mjs:208, :268; test/e721-parts.test.mjs:107
S7 — implemented — scripts/usage-report.mjs:380-422; test/e721-command.test.mjs:74
S8 — implemented — scripts/usage-report.mjs:76, :358, :429; test/e721-command.test.mjs:192
S9 — implemented — docs/install.md, section "Usage report (Claude Code only)"; the ticket's command exits 0
S10 — implemented — the ticket's command exits 0
S11 — implemented — scripts/usage-report.mjs:189, :250; test/e721-parts.test.mjs:167

## Correctness
recommended — scripts/usage-report.mjs:96 — directories are compared as written: with `--workspace` given through a symbolic link, the script says "no session matched" and exits 0, although the sessions exist. The default (current directory) is not affected. The ticket does not decide this case, and neither the guide nor the output warns of it; one sentence in the guide would do.
optional — docs/install.md, "What was left out" — the guide does not say that the number of lines covers only the records of sessions in the report, while the number of files covers the whole projects directory.
optional — docs/install.md, "Exit codes" — a missing value and `--since` later than `--until` also give 64; the guide names only a wrong option and an unreadable time.
optional — test/e721-command.test.mjs:192 — no test fails when lines that are no JSON in a session of another directory are counted (tried in a scratch copy); the spec states that reading, no scenario does.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario is implemented and tested on the public interface, and no finding blocks it.
