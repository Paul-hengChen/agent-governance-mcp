<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E727-01 [P0] qa-engineer (ticket E727): create test/e727-tmux-driver.test.mjs with its stand-in program under test/fixtures/e727/ and write S1-S3, S8-S12 and S21-S23; without tmux every test that opens a session fails with `tmux is not installed`, none skipped or todo (S14 command); list the red tests in qa_reports/expected-red_e727-tmux-driver.txt | depends_on: none
- [x] T-E727-02 [P0] qa-engineer (ticket E727): add S4-S7, S13, S19, S20, S24 and S25 to test/e727-tmux-driver.test.mjs, with any stand-in they need under test/fixtures/e727/; extend the expected-red list | depends_on: T-E727-01
- [x] T-E727-03 [P1] qa-engineer (ticket E727, S17 and S18): add the step `Install tmux` at its place to the fixed step list in test/e427-ci-wiring.test.mjs and test/e405-release-workflow.test.mjs, titles and everything else unchanged; list both on the expected-red list | depends_on: none
- [x] T-E727-04 [P0] sr-engineer (ticket E727, S1-S14 and S19-S25): write tools/window-tmux.ts, the tmux WindowDriver (import type only from tools/lane-launch.ts), and commit its dist/tools/window-tmux.* outputs | depends_on: T-E727-02
- [x] T-E727-05 [P1] sr-engineer (ticket E727, S15, S17 and S18): add the step `Install tmux` (`sudo apt-get update && sudo apt-get install -y tmux`) to .github/workflows/ci.yml and .github/workflows/release.yml, at the place the two step lists give | depends_on: T-E727-03
- [x] T-E727-06 [P2] sr-engineer (ticket E727, S16): say in CONTRIBUTING.md, Dev workflow, that `npm test` needs tmux installed because the suite opens real tmux sessions, and add the line for tools/window-tmux.ts to the source layout of docs/architecture.md | depends_on: T-E727-04
