<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E484-01 [P0] qa-engineer: turn AC1-AC5 of specs/e484-cross-spawn.md into the verification set (proof commands verbatim), run each on the base and record red/green in qa_reports/tests_e484-cross-spawn.md and qa_reports/expected-red_e484-cross-spawn.txt (AC1-AC4 red, AC5 green); no new test file - record "no new test file — verified by commands" in pending_notes and the qa report | depends_on: none
- [x] T-E484-02 [P0] sr-engineer: npm update cross-spawn --package-lock-only (no npm ci / npm install; node_modules is a symlink to primary), commit package-lock.json; AC1, AC2, AC3 green. Spec: specs/e484-cross-spawn.md | depends_on: T-E484-01
- [x] T-E484-03 [P0] sr-engineer: docs/dependency-advisories.md - add §10 cross-spawn (GHSA-ghv9-86vm-4v8m), update the HIGH heading to 10 packages, add the 2026-12-01 post-E484 residual paragraph per Copy / Strings, commit; then AC4 and AC5 (full suite after commit on a clean tree) green. Spec: specs/e484-cross-spawn.md | depends_on: T-E484-02
