# Tests — e614-release-skill (qa-engineer, 2026-12-19)

Placement: dispatch brief `Test-file placement` line — new `test/e614-release-skill.test.mjs` for S1–S4 (no fixture
files needed; the e405 runner fixture is built in-test), re-pins in the existing release tests T-E614-02..06 name,
S8 re-baseline in `test/e178a-integrator-role.test.mjs` (AC16 expected list only, title unchanged).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e614-release-skill.test.mjs | S1 — The release tooling lives in the release skill |
| S2 | test/e614-release-skill.test.mjs | S2 — The start phase writes no governed state |
| S3 | test/e614-release-skill.test.mjs | S3 — The record and close-out phases are gone |
| S4 | test/e614-release-skill.test.mjs | S4 — A whole release still runs start, prepare and publish |
| S5 | — (command; the judge runs the ticket's grep) | — |
| S6 | — (command; the judge runs the ticket's git grep) | — |
| S7 | — (command; `node scripts/test-lock.mjs -- npm test`) | — |
| S8 | test/e178a-integrator-role.test.mjs | AC16: interim `.claude/commands/integrator.md` retired; the only path tracked under .claude/ is the E603 sr-engineer role guide |

Re-pins (Test impact): e405-release-runner, e405-release-docs, e405-release-workflow, e394-release-script,
e394-release-sop, e463-release-gh-checks, e432-judge-report-checks, verify-release, release-staging, e158, e320, e326,
e548, e567, e130, e435, e164-e167, e166, e297, e336. `render-structure` (`:482`, `:622` are comments naming
`test/verify-release.test.mjs`, not a moved path), `e226`, `e355`, `e562` and `test/fixtures/e463/` need no change.

Deleted (behaviour the ticket removes): e405-release-runner — the three AC-R2 opening-write tests (incl. O1), AC-R9
closing triple / read-back, AC-R14 record --dry-run; e394-release-script — AC-S8 ×4, L:E144, L:E84 (and their ids
leave AC-L1's S_IDS: 69 → 67); e463 — the close-out lookup tests (AC1 close-out, AC4 pre-3 / 13a-5 / 13a-6);
verify-release — VR-9c, VR-24, VR-25, VR-26.

## Open Interface Details

- Moved-module loading: tests import the moved runner through `.catch(e => Proxy)`, so a missing module reds each test
  with the load error instead of the whole file at load (keeps manifest entries per test). Not an interface change.
- 51 LANE_UNRESOLVED: with close-out gone its only phase is `start`, so the runner-only filter (`phases ⊆ RUNNER_PHASES`)
  selects it. `e405-release-docs` therefore expects 10 runner-only codes `[51, 60, 63, 64, 70–75]`, not the 9 the
  ticket's Test-impact survey implies; `e405-release-runner` AC-R10 drives 51 from `start` (lane resolver throws).
  The SOP-parity tests (`e394-release-sop` AC-P4, `release-staging` E53/E163) keep the SOP's 51 row by adding 51 to
  the manual set; the SOP's 50, 52–56 rows are left out until E615 deletes the SOP.
- Exit table size: 41 − 8 = 33 classes; every class's phases ⊆ {start, prepare, publish}.
- Allow-list: `node .claude/skills/agc-release-engineer/scripts/verify-release.mjs` with `--ci-check`,
  `--ci-check --strict --sha <sha>` or `vX.Y.Z`; the old `scripts/verify-release.mjs` path and `--close-out` are refused.
- gh too-old stop hint (change 1, `gh-compat.mjs:38`): `… — upgrade gh; see .claude/skills/agc-release-engineer/references/release-cd.md, Manual fallback`.
- verify-release.mjs runs `scripts/check-version.mjs` from the repository root (it stays in `scripts/`); fixtures place
  check-version at `scripts/` and verify-release at the skill depth.
- Workflow failure-issue `PHASE`: `${{ steps.start.outcome == 'failure' && 'start' || steps.prepare.outcome == 'failure' && 'prepare' || steps.publish.outcome == 'failure' && 'publish' || 'setup' }}`.
- `record` / `close-out` argv: exit 2 `USAGE` (unknown phase), no child call.

## Red Reasons

266 entries in `qa_reports/expected-red_e614-release-skill.txt`, grouped per file with a `#` reason line. In short:
every test that loads or copies `release.mjs`, `verify-release.mjs` or `gh-compat.mjs` is red because
`.claude/skills/agc-release-engineer/scripts/` does not exist (T-E614-07); the re-pinned assertions additionally need
T-E614-08/09 (no opening write, record and close-out deleted, 33 classes), T-E614-10 (workflow) and T-E614-11
(tracked SKILL.md for S8).
