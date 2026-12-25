<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E710-01 [P0] qa-engineer: write qa_reports/no-new-test_e710-sharp-upgrade.txt, one line per scenario S1-S5 with the reason (each is verified by a command of the ticket) | depends_on: none
- [x] T-E710-02 [P0] sr-engineer: apply the ready patch whole (spec Design, The ready patch), remove only the node_modules link and run npm ci (spec Design, The install), then check and commit package.json and package-lock.json; the commands of S1 and S5 exit 0 | depends_on: T-E710-01
- [x] T-E710-03 [P0] sr-engineer: check and commit docs/dependency-advisories.md, already patched with T-E710-02; the commands of S2, S3 and S4 exit 0 | depends_on: T-E710-02
