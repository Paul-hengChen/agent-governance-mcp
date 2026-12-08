# Review — T-E524-01

covers: T-E524-01, T-E524-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Removes every `docs/config.md` read from the eleven owned test files (ticket `docs/tickets/E524.md`, spec `specs/e524-doc-reads-config.md` Survey table); deletes `test/e512-config-key-cleanup.test.mjs` (both of its S4 tests read `docs/config.md`, no test left).
- Renames three half-kept tests (A2-24, E490 S8, AC11) to drop the document name; rewrites the three done-ticket verification lines (E465 S7, E490 S8, E498 S5) per R14.
- Scope: `git diff --stat 735d77ea...HEAD` touches only the 11 owned tests, the 3 owned ticket files, `specs/e524-doc-reads-config.md`, `.current/e524/**` and `qa_reports/` — inside the lane's allowed set.
- S1, S2, S3 all exit 0 as run by the judge; full suite green.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — `scripts/check-doc-reads.mjs` on the 10 remaining owned files exits 0.
- S2 — implemented — `node --test` on them: 94/94 pass; diff review below confirms every non-document assertion byte-unchanged.
- S3 — implemented — `docs/tickets/E465.md:79-81`, `docs/tickets/E490.md:129`, `docs/tickets/E498.md:85-87`; check-tickets 0 problems, check-scenario-tests `--run` exit 0.

## Correctness
No findings. Per-file diff review against the Survey table:
- e289: AC-E289-3 removed whole; `ROOT` and `fileURLToPath` import removed (no other use). AC-E289-1/2 unchanged.
- e291: AC-E291-13 removed whole; section comment trimmed. `Copy e291.usage-start` (code output) unchanged.
- e292: module-level `DOC`, `HEADING`, AC-E292-3 removed; `ROOT` / `fileURLToPath` removed as unused. AC-E292-1/2 unchanged.
- e342: `DOC`, `ADDENDUM_INVALID`, `RENDER_FROM_PRIMARY`, `section()` and both doc-wording tests removed; the behaviour test (fixture + temp fake `docs/lane-protocol.md`, R28) unchanged; `ROOT` still used by it.
- e422: the `ticketDir` docs test removed whole; `package.json` test (JSON) unchanged.
- e443b: `CONFIG_SECTION` and the doc half of A2-24 removed; loadConfig half unchanged; title drops the doc clause.
- e465: S7 docs test and `WAVEDONE_SECTION` removed; the other two S7 tests and the S1 tests unchanged.
- e490: doc half of S8 and `DOCS_LATER_WAVE`, `DOCS_LATER_WAVE_BEFORE`, `DOCS_CONDUCTOR` removed; `content/skill-conductor.md` half unchanged (content/** stays per ticket); title renamed.
- e498: S5 and `COPY.docsHeading` removed; S1-S4, Copy and Interface tests unchanged.
- e434: doc block of AC11 and `COPY.configOverrideRow` / `COPY.configMigration` removed; eval-bundle half unchanged; AC13 untouched.
- e512: file deleted; judge confirmed at base both tests (lines 72, 98) read `docs/config.md` through the module `DOC` path.
- Tickets (R14): E465 S7 and E498 S5 lines read exactly `- Verification: automated test`, blank line, `Its named test was removed by E524 because it read a document.`; E490.md:129 names `E490 S8: the conductor SOP's Loop Start step holds sop.no-remote and its fact-unmet bullet holds sop.unverifiable`, byte-equal to the test title. No other ticket line changed (2 removed / 4 added lines total).
- Named tests (4a): E490 S8 named title exists in `test/e490-wave-done-host.test.mjs` and still asserts the SOP half of the scenario.

## Quality
No findings. Header and section comments that described removed checks were trimmed to stay accurate; no dead constants remain (ROOT / helpers still referenced where kept).

## Architecture
No architecture spec (none needed: test-only deletions plus three ticket lines). No source or dist change.

## Security
No findings. No code paths, inputs or secrets touched.

## Performance
No findings. Suite shrinks by the removed tests; no new work.

## Verdict
APPROVED — every document read in the owned set is gone, every non-document assertion is byte-unchanged, and S1-S3 plus the full suite pass.
