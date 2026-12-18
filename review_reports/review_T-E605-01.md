# Review — T-E605-01

covers: T-E605-01, T-E605-02, T-E605-03, T-E605-04, T-E605-05, T-E605-06

## Round 1 — APPROVED — by code-reviewer

## Summary
E605 cuts the qa-engineer core down to agc's process, registers qa-engineer in `ROLE_GUIDE_REGISTRY` with step 4, and moves the five removed blocks verbatim to `.claude/skills/agc-qa-engineer/SKILL.md` (the `roleGuides` entry). It applies text changes 8 to 15 to the core, updates docs/config.md, docs/install.md and the agent map, and re-baselines the e602, e329, e433, e469, e478 and skill-manifest tests plus e178a AC16 (S10). Diff `1237f9c4...HEAD`: 28 files, 0 outside the allowed paths (`fanout.mjs check`, exit 0).

## AC Completeness
S1 — implemented — content/skill-qa-engineer.md is byte-equal to test/fixtures/e605/expected-core.md. Hand-checked against the base: the five blocks are gone, the Role guide checks bullet is at :41 and changes 8 to 15 are verbatim.
S2 — implemented — prompts/role-guide.ts:24; dist/prompts/role-guide.js rebuilt.
S3 — implemented — .current/.config.json roleGuides qa-engineer entry; host-load block served (E605 S3 test green).
S4 — implemented — ticket-reviewer stays outside the registry; E602 S7 retargeted per change 7.
S5 — implemented — full suite green (see qa_suite_result).
S6 — implemented — content/skill-qa-engineer.md:34 (4e), :47 (manifest parenthesis), :48 (No new test needed).
S7 — implemented — :21 Artifact, :29 step 3, :36 step 4g (threshold, reach, skip; no CI).
S8 — implemented — `## Integrator dispatch` between step 8 and `## Escalation Routes`; Escalation table keeps 2 rows.
S9 — implemented — the awk|diff command is empty, and the fixture is byte-identical to base lines 6-7, 18, 39-41, 43 and 51, one blank line apart.
S10 — implemented — test/e178a-integrator-role.test.mjs AC16 expects both role-guide paths; its title is kept per the ticket's Decisions entry.

## Correctness
recommended — test/e433-test-first-rules.test.mjs:158 — Point (a): the `, (?!`)` split no longer ends a clause at ", `". This narrows the AC1/AC3 pairing scan in one case: a future negated clause followed by ", `<judge term>` …" in the affirmative would be merged and masked. Across today's `content/`, every merged clause is a list continuation, and the merge changes no violation outcome except E605's false positive. The vacuity guard and the 17 pinned AC3 strings are unchanged, so AC3 is not materially weakened. A narrower alternative would exempt only a backticked list ending in "or `…`".
optional — test/e602-role-guides.test.mjs:356 — the E602 S7 title and the `qa*` variable names still say qa-engineer, though the test now uses ticket-reviewer. The title is kept on purpose, because done ticket E602 cites it.
Point (b) verified: CLAUDE.md names no specific roles served as core plus role guide. Its line 123 says "registered roles" generically. Change 6 ("wherever … name the roles") therefore requires no CLAUDE.md edit.
E603/E604 tests: no E603 or E604 test asserts the exact `roleGuides` set or the docs' role list (E604 S3 is stopped awaiting a ruling), so none needed updating.

## Quality
ok

## Architecture
recommended — docs/architecture.md:256 — still says "today `sr-engineer`" for roles served as core plus role guide. The file is not in E605's allowed paths and change 6 does not name it, so this is outside this lane's scope. Fold it into the next role-split ticket's doc change.

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1 to S10 are implemented and verified, the suite and the scenario-test checker are clean, and no finding is required.
