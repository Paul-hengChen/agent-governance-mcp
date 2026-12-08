<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E548-01 [P0] qa-engineer: write docs/tickets/E548.md S1, S1a, S2, S3, S4, S5 as tests in test/e548-release-removes-reports.test.mjs (S1/S1a/S2/S3 drive `scripts/release.mjs prepare` on a fixture repo; S4/S5 read the SOP and docs/release-cd.md); red until T-E548-07/08 | depends_on: none
- [x] T-E548-02 [P0] qa-engineer: re-baseline test/release-staging.test.mjs :944-980 (exit-20 EMPTY_BASELINE stop and its Escalation Routes row) and :1153-1340 (step 7a archive/derivation pins) to the removal behaviour (S2, S4, S6) | depends_on: T-E548-01
- [x] T-E548-03 [P0] qa-engineer: re-baseline test/release-staging.test.mjs :1341-1600 (step 7a <CODES> derivation and archive-move pins) to the removal behaviour (S1, S2, S6) | depends_on: T-E548-02
- [x] T-E548-04 [P0] qa-engineer: re-baseline test/release-staging.test.mjs :1601-1862 (step 7a guard/step-order pins :1703, :1730, planArchiveMoves/deriveCodes class assertions) to the removal behaviour (S1, S2, S3, S6) | depends_on: T-E548-03
- [x] T-E548-05 [P0] qa-engineer: re-baseline test/e394-release-script.test.mjs (:133, :251, :404-409, :595-608, :951-1009, :1076-1152, :1244 — archive moves, <CODES>, EMPTY_BASELINE) to the removal behaviour (S1, S2, S6) | depends_on: T-E548-04
- [x] T-E548-06 [P0] qa-engineer: re-baseline test/e394-release-sop.test.mjs:198,287, test/feature-lease.test.mjs:1354 (Record integrity cites the merged PR number; no archive allowlist entry), test/e405-release-runner.test.mjs:83 and test/e463-release-gh-checks.test.mjs:140 (drop the archive baseline seed), test/e463-release-gh-checks.test.mjs:489 (EXIT_CLASSES.length 41) (S4, S6); write qa_reports/expected-red_e548-release-removes-reports.txt | depends_on: T-E548-05
- [x] T-E548-07 [P0] sr-engineer: scripts/release.mjs step 7a removes every first-level file of qa_reports/ and review_reports/ in the release commit (staged by 7a itself, e.g. git rm; no archive dir, no <CODES>), retire exit 20 EMPTY_BASELINE from EXIT_CLASSES (code not reused), drop the dead derivation helpers, keep planStage's exists filter and the git add staging; 8a-1 counts 7a's staged removals (S1, S1a, S2, S3) | depends_on: T-E548-06
- [x] T-E548-08 [P0] sr-engineer: content/skill-release-engineer.md :7, :21 (cite the merged PR number, R7), :29, :48 (step 12 keeps `12. Prepare (`, "staging and citation checks, release commit", check:bookkeeping), :75 (drop exit-20 row); docs/release-cd.md:10 names the removal; then full suite `node scripts/test-lock.mjs -- npm test` exits 0 (S4, S5, S6) | depends_on: T-E548-07
