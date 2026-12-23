<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E691-01 [P1] qa-engineer: the constitution snapshot goes with its comparison, its two list entries and the two counts (12 to 11, 11 to 10); qa_reports/expected-red_e691-delete-test-comments.txt starts with the four tests of e90 and e573 that go red here (S6, S7, S8) | depends_on: none
- [x] T-E691-02 [P1] qa-engineer: E607 S1 gets its true title and loses the line count and linesOf; the four done tickets that name it follow (S6, S7) | depends_on: none
- [x] T-E691-03 [P1] qa-engineer: rows of e517 (S1 title, S3 title and history part), e543 and e549 with their orphaned names; both lines of E543 name E517 S1 (S5, S6, S7) | depends_on: none
- [x] T-E691-04 [P1] qa-engineer: rows of e437, e438, e439 and e453; the line of E587 names E607 S1 by its new title (S6, S7) | depends_on: T-E691-02
- [x] T-E691-05 [P1] qa-engineer: E602 S7 keeps its sr-engineer half under its true title; the three files of unread test data go (S6, S7, S8) | depends_on: none
- [x] T-E691-06 [P1] qa-engineer: rows :386 to :537 of feature-lease, the rows of feature-scope-gate and subagent-templates; the line of E618 follows (S6) | depends_on: none
- [x] T-E691-07 [P1] qa-engineer: rows :574 to :738 of feature-lease (SQ4 included), the rows of e416, e423, e448 and e350 (S6, S7) | depends_on: T-E691-06
- [x] T-E691-08 [P1] qa-engineer: rows of e481, e497 and e391; the lines of E481 and E497 follow (S6, S7) | depends_on: none
- [x] T-E691-09 [P1] qa-engineer: row of e557 with its two sizes, the line of E557; e259 and its fixture lose the d marks; E646 S11 moves the test/ files to the first list and adds S3 of the ticket; the expected-red file gets its fifth entry (S3, S6, S10) | depends_on: T-E691-01
- [x] T-E691-10 [P1] qa-engineer: e296 becomes stricter and gets its true title, then the rows of e297, e295, e292 and e392 (S6, S7) | depends_on: none
- [x] T-E691-11 [P1] qa-engineer: rows of stale-dispatch-detection, e434, pixel-gate-attestation, cut-approval-gate and e115 with their orphaned names (S6) | depends_on: none
- [x] T-E691-12 [P1] qa-engineer: rows of qa-flow, qa-visual-skill-split, skill-evolution-v3.11, release-staging and verify-release (S6, S7) | depends_on: none
- [x] T-E691-13 [P1] qa-engineer: rows of context-budget, dispatch-log, e5 and e164-e167, e166 is deleted whole; then the commands of S6 and S7 on the commit, and the full suite is red only on the five expected tests (S6, S7) | depends_on: T-E691-01, T-E691-02, T-E691-03, T-E691-04, T-E691-05, T-E691-06, T-E691-07, T-E691-08, T-E691-09, T-E691-10, T-E691-11, T-E691-12
- [x] T-E691-14 [P1] qa-engineer: the uncommitted script deletes every comment in the test files, in one commit that holds nothing else, after the check of step 2 exits 0; then the command of S2, the first and third part of S1, and the full suite is red only on the five expected tests (S1, S2) | depends_on: T-E691-13
- [x] T-E691-15 [P1] sr-engineer: the check covers test/, the capture script drops the snapshot, CLAUDE.md:156-157, the npm lifecycle entry of the map and CONTRIBUTING.md follow; the five expected-red tests turn green (S1, S3, S4, S8, S9, S14) | depends_on: T-E691-14
- [x] T-E691-16 [P1] sr-engineer: the documentation-tag rules go, with the four dist/tools/comment-tags files and the words in CLAUDE.md:108; dist rebuilt (S10, S15) | depends_on: T-E691-15
- [x] T-E691-17 [P1] sr-engineer: the scanner fields body, docstring and delimiterOnly go with the helpers that only compute them; dist rebuilt (S10, S15) | depends_on: T-E691-16
- [x] T-E691-18 [P1] sr-engineer: planMoves loses two parameters, the lease check its empty branch, the schema text its ten comment lines; dist rebuilt; the citations of both documents follow and the three wrong ones are corrected (S11, S12, S15) | depends_on: T-E691-17
- [x] T-E691-19 [P1] sr-engineer: docs/ticket-format.md names the check of the lane's diff; every command scenario runs on the committed branch, the build changes nothing in dist, the full suite is green (S13, S15, S16) | depends_on: T-E691-18
