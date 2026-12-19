# Review — T-E614-01

covers: T-E614-01, T-E614-02, T-E614-03, T-E614-04, T-E614-05, T-E614-06, T-E614-07, T-E614-08, T-E614-09, T-E614-10, T-E614-11, T-E614-12, T-E614-13

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
Moves the three release scripts and the release guide into `.claude/skills/agc-release-engineer/`, adds its SKILL.md manual, drops the runner's opening write and the `record` and `close-out` phases, retargets the workflow and agc's docs, and re-pins 22 test files (base c3ca66ca, 46 files).

## AC Completeness
AC S1 — implemented — the old top-level script and guide paths are gone; `.claude/skills/agc-release-engineer/scripts/{release,verify-release,gh-compat}.mjs` exist; every `node` run in `.github/workflows/release.yml` names the skill path
AC S2 — implemented — `.claude/skills/agc-release-engineer/scripts/release.mjs` `PHASES.start` no longer holds `stepOpeningWrite`; `loadOrchestrator`, `stateCall` and `runner.state` are deleted
AC S3 — implemented — `RUNNER_PHASES` is `["start"]`; `FLAGS` has only start, prepare, publish; `EXIT_CLASSES` has 33 rows without 50, 52-56, 61, 62
AC S4 — implemented — start, prepare and publish keep their step lists; `VERIFY_RELEASE` names the moved verify script in the allow-list and the call sites
AC S5 — implemented — `.claude/skills/agc-release-engineer/SKILL.md` front matter `name: agc-release-engineer`; body equals `content/skill-release-engineer.md:4-106` with exactly the change-5 edits (line diff checked)
AC S6 — implemented — the S6 `git grep` finds nothing (exit 1, negated to 0)
AC S7 — partial — the suite passes (5327/5329, 0 failed, 2 skipped), but `node scripts/check-scenario-tests.mjs --results <file>` exits 1 (see Correctness)
AC S8 — implemented — `test/e178a-integrator-role.test.mjs` AC16 expects the 12 tracked paths with the title unchanged; it passes

## Correctness
required — test/e394-release-script.test.mjs — the test titled `AC-R10 one exit code per manual-phase failure class (AC-S2)` was retitled with an `[E614 re-pin]` tag. Done ticket `docs/tickets/E567.md` S9 names that exact title on its Verification line, so `check-scenario-tests.mjs` reports "E567 S9: test not found" and exits 1 (lane-protocol addendum §3: no PASS unless the checker exits 0). `docs/tickets/E567.md` is outside this lane's allowed paths, so restore the original title exactly. Keep `[E614 re-pin]` out of any title that a done ticket's Verification line cites.
required — docs/tickets/E614.md — the `## Decisions made during the work` section sits after `## Added during build`. `node scripts/check-tickets.mjs docs/tickets/E614.md` fails ("`## Added during build` must be the last section"), and so `node scripts/fanout.mjs check specs/fanout-e601-e622.md e614 --base c3ca66ca…` lists the ticket file as OUT ("does not parse"), next to the sanctioned e178a re-baseline. Move the section, with its text unchanged, so that it comes before `## Added during build` (between `## Scenarios` and `## Added during build`, as in E605 and E606). The lane may edit that section: it is one of the five implicit lane-bookkeeping parts.

## Quality
optional — .claude/skills/agc-release-engineer/references/release-cd.md:24,40 — the wait list (bookkeeping merge) and the Identity line (bookkeeping commit) are edited although change 6 does not list them. The edits are kept: they remove statements about the deleted close-out, which would otherwise be false (the same class as change 6's "drops the phases that no longer exist").
optional — test/e614-release-skill.test.mjs:1 and the release test headers — `agc check — comments` warns on long-block headers (e614 13 lines; e394-release-script, e405-release-runner, e463, verify-release) and on the e130 / e164 comment ratio. These are kept: they are the repository's test-file WHY-header convention, mostly older text with a 2-3 line E614 re-pin note added. `.claude/skills/agc-release-engineer/scripts/verify-release.mjs:2` was already a 9-line block at base, with only its usage line retargeted.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — the implementation meets changes 1-7, but a retitled test breaks done ticket E567's named-test check, and the misplaced Decisions section makes the lane's own ticket file unparseable and puts it out of scope. Both are test-side or bookkeeping fixes for qa-engineer.

## Round 2 — APPROVED — by code-reviewer

## Summary
Re-review after round 1: 7953ad73 restores the AC-R10 manual-phase test title verbatim and moves the ticket's Decisions section above `## Added during build`; implementation is unchanged since c5d3d7ec (the c0b0a14d..HEAD diff touches only the test title, its manifest line, the ticket section order and lane state).

## AC Completeness
AC S1-S6, S8 — implemented — unchanged from round 1; S5 and S6 commands re-run, both exit 0
AC S7 — implemented — the suite passes (5327/5329, 0 failed, 2 skipped) and `node scripts/check-scenario-tests.mjs --results <file>` exits 0 (425 named tests in 137 done tickets)

## Correctness
ok — round-1 finding 1 fixed: test/e394-release-script.test.mjs:299 matches `docs/tickets/E567.md:160` exactly; the manifest line is updated (266 entries). Round-1 finding 2 fixed: `node scripts/check-tickets.mjs` reports 0 problems, and the fan-out check reports 60 files, 0 out of bounds.

## Quality
ok — the two round-1 optional findings stand as written.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — both round-1 required findings are fixed with no other change, and every check is clean.
