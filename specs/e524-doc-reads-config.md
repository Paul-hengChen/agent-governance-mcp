# e524-doc-reads-config

## Problem Statement

Eleven test files compare the wording or structure of `docs/config.md` (and, through it, the facts the code states) against hard-coded text, so the wave-3 rewrite of `docs/config.md` (E533) would turn them red. The human ruled (`docs/discussions/2026-12-07-install-pins-e521.md` R11, R12, R14, R20, R28) that no test reads a document (a git-tracked `*.md` outside `content/`, `templates/` and `test/fixtures/`), and that a done ticket whose verification line names a removed or renamed test is updated in a fixed shape. This feature deletes those reads from the owned test files and updates the three done-ticket verification lines that name the affected tests.

## User Stories

- As a doc-writer rewriting `docs/config.md`, I want no test to pin its wording, so that a doc edit never turns the suite red.
- As a maintainer, I want every assertion that reads no document kept exactly as it is, so that the deletion loses no behaviour coverage.
- As the CI named-test check, I want each done ticket's verification line to name a test that exists, or to state that E524 removed it, so that `scripts/check-scenario-tests.mjs` stays green.

## Acceptance Criteria

Ticket: docs/tickets/E524.md

Scenarios: S1, S2, S3.

## Survey (this branch, base `735d77ea`)

`node scripts/check-doc-reads.mjs <file>` on every owned test file today: each exits 1 and names exactly one document, `docs/config.md`. The ticket's survey (on `main` @ `fd387d58`) still matches this branch; the per-file detail is below. "Delete" means the test or assertion block, together with the constants and helpers only it used; everything else in the file stays byte-identical.

| file | delete | stays | title change |
|---|---|---|---|
| `test/e289-config-key.test.mjs` | test `AC-E289-3 docs/config.md has exactly one laneProtocolAddendum section naming the codes` (whole test); `ROOT` (then unused) and the `fileURLToPath` import if it becomes unused | AC-E289-1 (2 tests), AC-E289-2 | none |
| `test/e291-start-link-locations.test.mjs` | test `AC-E291-13: docs/config.md has a nodeModulesLinks section stating every required point` (whole test); the section comment above it may drop its `docs/config.md` mention | every other test, including `Copy e291.usage-start: the feature usage names the nodeModulesLinks key` (code output) | none |
| `test/e292-config-sister-repos.test.mjs` | the `AC-E292-3` block: module-level `DOC` read, `HEADING`, and test `AC-E292-3 docs/config.md has one sisterRepos section after laneProtocolAddendum, before the next ---`; `ROOT` if then unused | AC-E292-1 (6 tests), AC-E292-2 | none |
| `test/e342-config-doc-wording.test.mjs` | module-level `DOC` read, `ADDENDUM_INVALID`, `RENDER_FROM_PRIMARY`, `section()`, and the two tests `AC-E342-1 the ADDENDUM_INVALID bullet equals the spec copy, once` and `AC-E342-1 the Where-the-generic-rules-come-from bullet ends with the run-from-primary copy` | test `AC-E342-1 the documented rule matches the code: …` — it reads only `test/fixtures/e177a/fanout-wave7.md` (a fixture, R28) and writes a fake `docs/lane-protocol.md` into a temp install root; it is a behaviour test and names no document, so the file survives | none |
| `test/e422-ticket-dir-config.test.mjs` | test `AC9 docs/config.md has exactly one ticketDir section stating the default, the usable-value rule, optional and unchanged schema_version` (whole test) | the other eight AC9 tests, including `AC9 package.json carries the check:tickets script line` (JSON, not a document) | none |
| `test/e443b-config-ancestry.test.mjs` | in test A2-24: every line from `const doc = fs.readFileSync(… "docs", "config.md" …)` to the end of the test, and the `CONFIG_SECTION` constant | A2-23; the `loadConfig` / `getConfigError` / `CURRENT_VERSIONS` half of A2-24 | A2-24 drops `; docs/config.md has its one section` (suggested: `A2-24: loadConfig surfaces laneLaunchLimit only as a positive integer, no default, schema 2`) |
| `test/e465-config.test.mjs` | test `S7: docs/config.md documents waveDoneAt with both values and the default, right after the laneLaunchLimit section` (whole test) and the `WAVEDONE_SECTION` constant with its re-pin comment | the three S1 tests and the two other S7 tests (usage line / script header; usage on bad argv) — they read `scripts/lane-launch.mjs` and code output | none |
| `test/e490-wave-done-host.test.mjs` | in test E490 S8: the `docs/config.md` block (from `const doc = …` to the end of the test), and `DOCS_LATER_WAVE`, `DOCS_LATER_WAVE_BEFORE`, `DOCS_CONDUCTOR` | the conductor-SOP half of S8 (`content/skill-conductor.md`), S1–S7, S11 | S8 drops `, and docs/config.md holds docs.conductor and docs.later-wave` (suggested: `E490 S8: the conductor SOP's Loop Start step holds sop.no-remote and its fact-unmet bullet holds sop.unverifiable`) |
| `test/e498-pr-auto-merge.test.mjs` | test `S5: docs/config.md holds the prAutoMerge section right after the prHost section's closing ---` (whole test), its section comment, and `COPY.docsHeading` | S1–S4, the `Copy loadConfig filter` test and the four `Interface:` tests | none |
| `test/e512-config-key-cleanup.test.mjs` | both S4 tests; no other test remains, so the whole file is deleted. Nothing else in the repo names this file except closed history (`.current/history/**`, old `qa_reports/`, `review_reports/`, `specs/`), and `docs/tickets/E512.md` S4 says only `Verification: automated test` | — | — |
| `test/e434-reviewer-visual.test.mjs` | in test AC11: the `docs/config.md` block (`const cfg = read("docs/config.md")` through the `afterList` assertion), and `COPY.configOverrideRow`, `COPY.configMigration` | the eval-bundle half of AC11; every other test. AC13's `FROZEN_PATHS` includes `CLAUDE.md` but reads only blob ids at the fixed `LANE_END_SHA` via `git ls-tree` (no document text, and E534's rewrite of `CLAUDE.md` cannot move it); the checker does not flag it and the ticket does not list it, so it stays | AC11 drops `docs/config.md override list + config.migration directly under it; ` (suggested: `AC11: eval bundle maps reviewer-visual (offline load)`) |

Header and section comments in these files that describe a removed check may be trimmed to stay accurate; this is in the owned files and changes no assertion.

The manifest's "replace behaviour tests that take a document as input with fake files (R11)" has no case in this lane: the only behaviour test with a document-shaped input (`e342` third test) already uses a fixture and a fake `docs/lane-protocol.md` in a temp directory.

### Done-ticket verification lines (R14 wording, ticket *How to change them*)

| line | today names | after |
|---|---|---|
| `docs/tickets/E465.md:79` (S7) | `S7: docs/config.md documents waveDoneAt …` — deleted | `- Verification: automated test`, then after S7's bullets a blank line and `Its named test was removed by E524 because it read a document.` |
| `docs/tickets/E490.md:129` (S8) | the S8 title — test stays, renamed | `- Verification: test test/e490-wave-done-host.test.mjs — <the new S8 title, exactly as qa-engineer writes it>` |
| `docs/tickets/E498.md:85` (S5) | `S5: docs/config.md holds the prAutoMerge section …` — deleted | `- Verification: automated test`, then after S5's bullets a blank line and `Its named test was removed by E524 because it read a document.` |

No other line of those tickets changes. No other done ticket names a test this lane deletes or renames (grep of `docs/tickets/` for every owned file: E518, E519, E511a and E490:136 run whole files that still exist; E512 S4 is unnamed).

Ownership: the test edits are qa-engineer's (T-E524-01); the three ticket-file lines are sr-engineer's (T-E524-02). Between the two hops S3 is red (the renamed E490 S8 title and the two deleted tests are named by the old lines); qa-engineer lists it in `qa_reports/expected-red_e524-doc-reads-config.txt`.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| r14.sentence | `Its named test was removed by E524 because it read a document.` | docs/tickets/E524.md, *How to change them* (R14) |
| r14.verification | `- Verification: automated test` | docs/tickets/E524.md, *How to change them* (R14) |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Rewriting any document, `docs/config.md` included (E532–E537).
- The test that runs `scripts/check-doc-reads.mjs` over all of `test/` (E538).
- Old wording-lock tests on `content/**` and code (R15), e.g. the conductor-SOP half of E490 S8 and the AC13 frozen-blob digest in `e434`.
- Any scenario text, title or other line of `docs/tickets/E465.md`, `E490.md`, `E498.md` beyond the three verification lines (and the two added sentences).

## Dependencies / Prerequisites

- E522 (`scripts/check-doc-reads.mjs`) is on this branch (wave 1 merged).
- No architect: one module (tests), no data model or API change.
- No external references.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E524 | T-E524-01 qa-engineer: delete the document reads in the eleven owned test files per the Survey table (whole tests, half-tests, their only-used constants/helpers; drop document names from the A2-24, E490 S8 and AC11 titles; delete `test/e512-config-key-cleanup.test.mjs`); S1 and S2 green; write `qa_reports/expected-red_e524-doc-reads-config.txt` listing the S3 command. T-E524-02 sr-engineer: rewrite `docs/tickets/E465.md:79`, `docs/tickets/E490.md:129`, `docs/tickets/E498.md:85` per the verification-line table (E490 names qa's new S8 title verbatim); S3 green | none | 14 | `test/e289-config-key.test.mjs`, `test/e291-start-link-locations.test.mjs`, `test/e292-config-sister-repos.test.mjs`, `test/e342-config-doc-wording.test.mjs`, `test/e422-ticket-dir-config.test.mjs`, `test/e443b-config-ancestry.test.mjs`, `test/e465-config.test.mjs`, `test/e490-wave-done-host.test.mjs`, `test/e498-pr-auto-merge.test.mjs`, `test/e512-config-key-cleanup.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `docs/tickets/E465.md`, `docs/tickets/E490.md`, `docs/tickets/E498.md` | — |

## Scenario → task map

| scenario | task |
|---|---|
| S1 | T-E524-01 |
| S2 | T-E524-01 |
| S3 | T-E524-02 |
