# Review — T-E609-01

covers: T-E609-01, T-E609-02, T-E609-03, T-E609-04, T-E609-05, T-E609-06

## Round 1 — APPROVED — by code-reviewer

## Summary
Cuts `content/skill-architect.md` to agc's process (46 lines). Registers architect for role guides with load step 2. Moves the craft to `.claude/skills/agc-architect/SKILL.md` and the six Visual Harness sub-bullets, with the W8e threshold line, to the qa-engineer role guide. Also updates the roleGuides config, the docs and the agent map, and re-pins the tests (32 files).

## AC Completeness
S1 — implemented — content/skill-architect.md:1-46. Every "written exactly" string of changes 4, 5, 10 and 11 matches a full line (checked by grep -xF against the ticket). Every kept base line is still present.
S2 — implemented — prompts/role-guide.ts:27 (`"architect": 2`), dist/prompts/role-guide.js rebuilt; test/e609-architect-core.test.mjs S2
S3 — implemented — .current/.config.json:18 roleGuides entry; test/e609-architect-core.test.mjs S3
S4 — implemented — full suite clean (see qa_suite_result)
S5 — implemented — the S5 command exits 0. The fixtures were also checked on their own: base lines 6-7, 17-18, 37 and 40-67 are byte-identical to architect-body.txt. Base lines 21-26, with the W8e line, are byte-identical to qa-guide-tail.txt.
S6 — implemented — test/e178a-integrator-role.test.mjs AC16: the expected value gains agc-architect and the title is unchanged

## Correctness
ok

## Quality
optional — docs/config.md:561-577 — change 8 says the override list "drops architect as E605 to E607 did". The code block at base still lists skill-code-reviewer.md, skill-pm.md, skill-qa-engineer.md and skill-sr-engineer.md, so E605–E607 did not remove their entries. They added the role to the "Not for …" bullet instead, and architect follows that precedent (docs/config.md:580). This is consistent with the ticket's "as E605 to E607 did". The code block still advertising files that are not read is a pre-existing wording issue shared by all five roles, not something this diff introduced.

## Architecture
ok — CLAUDE.md:122-123 names no per-role list ("core SOP + roleGuides role guide for registered roles"), so leaving it unchanged is correct. The agent-map citations :29, :31, :34 and :9-24 match the cut file.

## Security
ok

## Performance
ok

## Verdict
APPROVED — all six scenarios are met and verified. Every written-exactly string is byte-exact. The tests assert the scenarios on the public interface. Out-of-scope edits are limited to the S6 test re-baseline and the lane's own state and qa files.
