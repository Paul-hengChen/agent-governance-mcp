# Review — T-E638-01

covers: T-E638-01, T-E638-02, T-E638-03, T-E638-04, T-E638-05, T-E638-06, T-E638-07, T-E638-08, T-E638-09, T-E638-10

## Summary
Test-only stale-test cleanup across the 29 owned test files plus the 8 done-ticket Verification lines (R19–R21), with AC8 in `test/compose-equivalence.test.mjs` kept and retitled per ruling R18; scope computed against merge-base `895283fe` with origin/main; no product code touched.

## AC Completeness
AC1 (S1, suite passes) — implemented — full suite run green via test-lock with the scenario-results reporter; `node scripts/check-scenario-tests.mjs --results <file>` exit 0
AC2 (S2, no duplicated count/version pin in the 29 files) — implemented — the ticket's `! grep -nE …` over all 29 files exits 0
AC3 (S3, copied migration chains gone) — implemented — no `_clearRegistryForTests` in cut-approval-gate / dispatch-pins / e23; the three files pass on the real chain
AC4 (S4, no dependency on commit 121ddc8) — implemented — no `121ddc8` in e130; `node --test test/e130-lane-default.test.mjs` reports `# skipped 0`
AC5 (S5, release staging tests stay) — implemented — both `AC11 [E394 re-pin AC-S6]` tests present (count 2)

## Correctness
ok — every per-file action on the ticket list is applied (checked file by file against `git diff 895283fe HEAD`): ac-execution, agc-adapters, agc-feature-lifecycle, compose-equivalence, constitution-deliverable-guard, cut-approval-gate, dispatch-pins, drift-baseline, e114, e115, e118, e128, e130, e137, e178a, e178b-cut-prereview, e178b-lane-watch, e18, e20-e21, e22, e23, e26, e28, e284, e285, e289, e291, e292-config-sister-repos, e292-external-deps-validate.
ok — R18: AC8 is kept with exactly the ruled title; the assertion message says "raw fragment snapshot"; the `readGolden("constitution-monolith.txt")` line is unchanged; the fixture, `test/e90-golden-capture-completeness.test.mjs`, `test/e604-core-sop-wins.test.mjs` and the capture script are untouched.
ok — R19–R21: each of E603, E605, E606, E607, E609, E611, E614, E617 changes exactly one line, its `Verification: test` line, to the new title; the new titles match tests that exist (check-scenario-tests exit 0); `node scripts/check-tickets.mjs` on the 8 files: 0 problems.
ok — orphaned imports/constants removed where they lost every user (crypto in e118, execFileSync + helpers in e130, SCRIPT_SOURCE in e115, FANOUT_MANIFEST_TS in e178a, FANOUT in e285, schema/versions imports in dispatch-pins, drift-baseline, e23, e289, e291, e292-config); kept where still used (CURRENT_VERSIONS in cut-approval-gate and e22, runMigrations in e114).

## Quality
optional — test/compose-equivalence.test.mjs:139 — the AC8 section comment also drops the "15" count (`cat(15 fragments)` → `cat(fragments)`), one word beyond the ruling's literal "retired monolith → raw fragment snapshot". Kept: it matches the ruled title, which itself drops "15", and removes a hard-coded fragment count in the R4 sense; no test or assertion changes.
optional — test/compose-equivalence.test.mjs:5 — the file-header line describing AC8 now says "raw fragment snapshot" instead of "retired monolith". Not named in the ruling, but it is a comment (the "列表外的測試與斷言不動" rule covers tests and assertions), it describes the AC8 test the ruling keeps, and leaving "retired monolith" would contradict the renamed test. Kept.
optional — test/cut-approval-gate.test.mjs:4 — the header comment's "QA-FAIL" wording also changed to "judge FAIL"; same R5/R9 wording fix the ticket lists for 293–296/301. Kept.
optional — docs/tickets/E638.md — the `## Open question` section added at the batch-lane stop is now answered by R18 but still reads as open; a resolution note at close-out would help later readers (not on this ticket's allowed-path list, so not asked for here).
optional — docs/tickets/E606.md, E607.md, E609.md, E611.md, E614.md — their `Then` lines still say "the AC16 test title is unchanged"; left as is because R19 limits the edit to the Verification line.

## Architecture
ok — test-only; no product file (`tools/`, `gates/`, `schema/`, `prompts/`, `bin/`, `scripts/`, `content/`, `dist/`) in the diff; every changed path outside lane bookkeeping is on the ticket's allowed-paths list, none of it missing.

## Security
ok

## Performance
ok — deletions only remove work (git subprocess calls in e130, copied migration chains).

## Verdict
APPROVED — every listed action and the R18–R21 rulings are applied within the allowed paths, S1–S5 pass, and no finding blocks.
