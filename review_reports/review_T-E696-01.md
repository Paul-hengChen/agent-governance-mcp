# Review — T-E696-01

covers: T-E696-01, T-E696-02, T-E696-03, T-E696-04, T-E696-05

## Summary
`release.mjs start` and `prepare` stop with `DONE_MARK` while a ticket is at `stopped — awaiting manual verification`, and the named-test check reads such tickets; two scripts, three documents and two new test files, judged against S1 to S10.

## AC Completeness
S1 — implemented — `.claude/skills/agc-release-engineer/scripts/release.mjs:1075`
S2 — implemented — `.claude/skills/agc-release-engineer/scripts/release.mjs:1155`
S3 — implemented — `.claude/skills/agc-release-engineer/scripts/release.mjs:1067` (exact status match)
S4 — implemented — `scripts/check-scenario-tests.mjs:139`
S5 — implemented — `scripts/check-scenario-tests.mjs:139`
S6 — implemented — `docs/ticket-format.md:227`
S7 — implemented — `.claude/skills/agc-release-engineer/SKILL.md:69`
S8 — implemented — `.claude/skills/agc-release-engineer/scripts/release.mjs:1088`
S9 — implemented — `scripts/check-scenario-tests.mjs:144`
S10 (ticket only, added after the spec) — implemented — `.claude/skills/agc-release-engineer/scripts/release.mjs:1062`

## Correctness
recommended — `.claude/skills/agc-release-engineer/scripts/release.mjs:1066` — a ticket whose field block is not valid YAML (for example an unquoted colon in the title) or whose status is misspelled (a hyphen for the dash) has no readable status, so neither program treats it as unchecked and neither says so. Not blocking: the spec defines unchecked as an exact status, the check already ignored such tickets before this change, `scripts/check-tickets.mjs` reports both cases, and all 185 ticket files at this commit have a readable status. E700, which first merges unchecked tickets, is where a stop on an unreadable ticket would belong.

## Quality
optional — `scripts/check-scenario-tests.mjs:139` — the status text is a literal here and again in `release.mjs:1051`; one exported constant would keep them equal, but the release script may not import statically from `dist/`.
recommended — `docs/agent-map.md:184` — still says that only a done ticket's named tests are checked. The spec puts the file outside this lane and leaves it to E700.

## Architecture
ok

## Security
ok

## Performance
ok

Negative controls, in a scratch clone: 12 single changes to the two scripts (each of the three calls removed, the `prepare` call moved after step 7a, wider and narrower status matches, `README.md` read, `ticketDir` ignored, the load failure swallowed, the format-problem label) each turned the matching scenario test red. Line coverage of `release.mjs` is 96% with the new test file and `test/e394-release-script.test.mjs`; the checker runs as a child process, so its coverage was not measured. The writers and the judge ran on the same model tier, so a shared blind spot is possible.

## Verdict
APPROVED — S1 to S10 are implemented and tested, and no finding blocks them.
