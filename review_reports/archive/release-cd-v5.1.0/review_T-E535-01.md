# Review — T-E535-01

covers: T-E535-01, T-E535-02, T-E535-03

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
- Rewrites `docs/architecture.md` and `docs/schema-versions.md` to describe the current tool (spec errors A1–A15, B1–B10), plus a correction of where the SQLite version lives (`schema_meta` row `kind='sqlite'`, not a PRAGMA), which matches `schema/migrations-sqlite.ts`.
- S1 and S2 run as written from the worktree root: both exit 0. Every count and claim checked against the code holds (13 tools, 15 prompts, 33 `GATE_REGISTRY` entries, 14 `gates/` modules, four counters with caps 4/6/14/2 and their increment/reset rules, nine `LANE_FILES` with the two no-flat-counterpart entries, `.handoff.lock` per lane, `readHandoffState` write-back via `writeHandoffState`, tasks/config heal writes with no lock, v16→v17 drop, SQLite v1/v2 steps and column list, the three git reads, 13 subagent templates and their tiers, `RAG_SKIP_ROLES`).
- No edit outside the two documents besides lane bookkeeping, the spec and the qa artifacts.
- Verdict: CHANGES_REQUESTED — one `required` information-hygiene finding in a qa artifact this diff adds; the documents themselves are sound.

## AC Completeness
- S1 — implemented — ticket command exit 0 (`docs/architecture.md:27,79-80,260-261`; `docs/schema-versions.md:89-99`; no `migration-v5`, no `skill-coordinator.md`).
- S2 — implemented — ticket command exit 0; no `v3.`/`v4.` label in `docs/architecture.md`.
- S3 — device-or-person — listed for the human's reading on the pull request; not blocking here.

## Correctness
- **required** (test defect, information hygiene, Constitution §6) — `qa_reports/tests_e535-docs-architecture-schema.md:5` names the worktree root as an absolute local path that includes the home directory and username. `agc check` reports it as a `home-path` hygiene hit. The rule covers qa reports with no exemption. Replace it with a class description (e.g. "the lane worktree root").
- Tests: per ruling R11 no test file reads these documents; S1/S2 are one-shot commands copied verbatim (`qa_reports/no-new-test_e535-docs-architecture-schema.txt`), S3 is device-or-person. Accepted.
- **recommended** — `docs/schema-versions.md:164,172-173`: "copies the root `tasks.md` body" and "Nothing is lost, because the whole body is also in the ledger" are not exact when the root carries a `## Closed Lanes` section: `migratePrimaryForward` (`tools/tasks-lane-migrate.ts:265-277`) copies the body without that section, which stays in the index only. Nothing is lost (the index keeps it), but the "whole body" wording is wrong for that case.
- **recommended** — `docs/schema-versions.md:302-303` (unchanged text): "this is the file that uses `_clearRegistryForTests`" — five test files call it (`test/schema-versions.test.mjs`, `test/cut-approval-gate.test.mjs`, `test/dispatch-pins.test.mjs`, `test/e23-evidence-schema.test.mjs`, `test/success-metrics.test.mjs`). Pre-existing, not introduced by this diff.

## Quality
- No findings in the two documents. Version-history tables are marked as history (`docs/schema-versions.md:22-29`), with the stale v9/v12 cells left unchanged as the spec asks. Ticket ids in prose appear only inside code-printed strings quoted verbatim (`(E125a)`, `(E125a option A)`), which the spec's cut decisions allow. `npm run check:md-tables`: 0 malformed.

## Architecture
- No architecture spec for this feature. The documents' layering description matches `tools/registry.ts`, `tools/handoff-orchestrator.ts` and `gates/registry.ts` (`GateEnvelope` = transition-json / orchestrator-json / plain-text; rejection text `⛔ <CODE>` at `tools/handoff-orchestrator.ts:256` onward).

## Security
- See the `required` hygiene finding above. The two documents contain no absolute local path; every cited repository path is tracked.

## Performance
- No findings. Documentation only; no code changed.

## Verdict
CHANGES_REQUESTED — the documents meet S1/S2 and every checked fact, but the qa artifact committed in this diff carries an absolute home path, which Constitution §6 forbids in qa reports.

## Round 2 — APPROVED — by code-reviewer

## Summary
- Round-2 delta (`git diff f1df0c7f..HEAD`): the qa report names the worktree by class instead of an absolute path; `docs/schema-versions.md` takes both round-1 recommended notes.
- Round-1 document review carries over unchanged for every other line of `docs/architecture.md` and `docs/schema-versions.md`.
- S1 and S2 rerun verbatim from `docs/tickets/E535.md`: both exit 0. Full suite: 5234 tests, 5231 pass, 0 fail, 3 skipped.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — ticket command exit 0.
- S2 — implemented — ticket command exit 0.
- S3 — device-or-person — listed for the human's reading on the pull request; not blocking here.

## Correctness
- Round-1 `required` finding resolved: `qa_reports/tests_e535-docs-architecture-schema.md:4-5` now reads "from the lane worktree root". `node bin/agc-init.mjs check` reports no hygiene hit for the branch's files (only placeholder-username hits skipped), and a grep of every file the branch adds or changes (base `d79f7275`) for `/Users/`, `/home/<name>` and the username finds nothing.
- Round-1 recommended note 1 resolved: `docs/schema-versions.md:164-166,174-176` now say a root `## Closed Lanes` section is left out of the ledger copy and stays in the index only, and a body without one is copied verbatim. Matches `migratePrimaryForward` (`tools/tasks-lane-migrate.ts:265-277`: `peelClosedLanes`, verbatim copy when `closedLanes.length === 0`, index keeps the full body).
- Round-1 recommended note 2 resolved: `docs/schema-versions.md:305-307` no longer says one file uses `_clearRegistryForTests`; it says several suites that register their own migrations call it, and gives the grep. Checked: the grep lists five files, and each of the four besides `test/schema-versions.test.mjs` registers migrations.
- Tests: unchanged from round 1 (no test file per R11; S1/S2 one-shot commands; S3 device-or-person). Accepted.

## Quality
- No findings. The new wording states no count that could go stale. `npm run check:md-tables`: 0 malformed.

## Architecture
- No architecture spec for this feature; round-1 finding carries over (no findings).

## Security
- No findings. Hygiene finding from round 1 resolved (see Correctness).

## Performance
- No findings. Documentation only.

## Verdict
APPROVED — the round-1 hygiene defect is fixed, both recommended notes are taken and match the code, S1/S2 exit 0 and the full suite has no failure.
