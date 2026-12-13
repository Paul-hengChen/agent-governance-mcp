# e576-addendum-scenario-check

## Problem Statement
CI checks that every test a `done` ticket names still exists and passed (`.github/workflows/ci.yml`, steps
`Test` and `Check ticket scenario tests`), but no lane rule runs that check before code-reviewer's PASS. In
wave 1 of the delete-specs-at-finish fan-out, lane e564 renamed a test that the done ticket E547 names, and the
failure showed only in the lane's CI run after the lane had reported. Ruling R7
(`docs/discussions/2026-12-12-wave1-observations.md`) adds one bullet to this repository's lane addendum §3 so
code-reviewer runs the suite with the scenario reporter and then the scenario checker, in one suite run.

## User Stories
- As a code-reviewer in a lane of this repository, I want the addendum to name the exact pre-PASS suite command and the scenario check that follows it, so that a renamed or failing named test is caught before PASS instead of in CI after the lane reports.

## Acceptance Criteria
Ticket: docs/tickets/E576.md

- S1

S1 is a `Verification: command` scenario (`grep -q 'scenario-results-node.mjs' docs/lane-protocol-addendum.md && grep -q 'check-scenario-tests.mjs --results' docs/lane-protocol-addendum.md`), run verbatim by code-reviewer from the worktree root.

**qa-engineer on a command-only scenario.** `docs/ticket-format.md` (*Tests never read documents*) forbids a test file that reads a `.md` document, and allows a `command` verification to read one; *Named tests checked in CI* puts `command` verifications out of scope of the CI named-test check. So qa-engineer writes no new test file for S1: it records that decision (no test, S1 is verified by its command), and, because S1's command is red before the edit, lists nothing in an expected-red manifest (the feature is not bugfix mode; no `qa_reports/expected-red_e576-addendum-scenario-check.txt` is required). qa-engineer then hands off to sr-engineer.

### Content the bullet must carry (verified against the repository at base 66d6216c)
The new §3 bullet (Traditional Chinese, matching the addendum) says that code-reviewer's full-suite run before PASS is, in order:
1. `npm run pretest` (`package.json`: `npm run build && npm run check:agent-map`; the explicit command below bypasses npm's `pretest` hook, so it is run first);
2. `node scripts/test-lock.mjs -- node --test --test-reporter=tap --test-reporter-destination=stdout --test-reporter=./scripts/scenario-results-node.mjs --test-reporter-destination=<file> test/*.test.mjs` (the two reporter pairs of CI's `Test` step, `.github/workflows/ci.yml`, with `<file>` in place of `"$RUNNER_TEMP/test-results.xml"`);
3. `node scripts/check-scenario-tests.mjs --results <file>`;

and that code-reviewer passes only when the checker exits 0. It also says no extra suite run is made (not `--run`, which runs the suite again, `docs/ticket-format.md` *Checking with this repository's tooling*). All cited paths exist: `scripts/test-lock.mjs`, `scripts/scenario-results-node.mjs`, `scripts/check-scenario-tests.mjs` (usage `(--results <file> [--adapter <module>] | --run) [--tickets <dir>]`).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| addendum.s3.scenario-check | the §3 bullet text (wording left to sr-engineer; must carry the three commands above verbatim and the exit-0 rule) | docs/tickets/E576.md S1 + ruling R7 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- agc's generic `docs/lane-protocol.md`.
- `content/skill-code-reviewer.md` (the code-reviewer SOP).
- CI (`.github/workflows/ci.yml`).
- The §5 bullet `node scripts/test-lock.mjs -- npm test` (integrator's full suite); unchanged.
- Any test file: no test reads the addendum's text (`test/e290-lane-protocol-generic.test.mjs` only checks it exists).

## Dependencies / Prerequisites
None. No external references beyond in-repo files (Resource Audit: zero external hits). No design file (mode = no-design; Visual Structural Assertions omitted). Fan-out manifest `specs/fanout-wave1-observations.md`, lane row e576, wave 1, depends on nothing. Allowed files: `docs/lane-protocol-addendum.md`, `specs/e576-*.md`, `.current/e576/**`, `qa_reports/`, `review_reports/`.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E576 | T-E576-01: add one §3 bullet to the lane addendum naming code-reviewer's pre-PASS run (pretest, suite with the scenario reporter writing a results file, scenario checker on that file, PASS only on exit 0); qa records no new test (command scenario S1) | none | 1 | `docs/lane-protocol-addendum.md` | — |
