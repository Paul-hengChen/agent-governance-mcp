# Review — T-E707-01

covers: T-E707-01, T-E707-02

## Summary
Adds three list items that name the prompt for planning, for running approved tickets and for a small edit to the Claude Code template and to this repository's own block, with one new test file (S1, S2).

## AC Completeness
S1 — implemented — templates/agent-adapters/claude.md:9-11, test/e707-stage-prompts-in-project-file.test.mjs:80
S2 — implemented — templates/agent-adapters/claude.md:9-11, test/e707-stage-prompts-in-project-file.test.mjs:92
S3 — implemented — CLAUDE.md:265-267, the ticket's command exits 0

## Correctness
ok

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — the three lines match the spec byte for byte, stand in the stated order directly after the constitution line in both files, and no finding blocks the change.

Notes: the block of this repository differs from the template only in the version stamp. In a scratch copy without the `conductor` line both tests fail. Line coverage does not apply: only two Markdown files change. Tests, build and review all ran on the same model tier, so shared blind spots are possible.
