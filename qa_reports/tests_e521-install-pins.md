# Tests: e521-install-pins (qa-engineer)

Placement branch: dispatch brief `Test-file placement` line (four existing files, no new test file).

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | none (ruling: tests do not read repo documents) | code-reviewer runs the ticket's S1 command |
| S2 | test/e405-release-runner.test.mjs | AC-R5 pure bump helpers: CHANGELOG move, version targets found exactly once, lockfile parity |
| S2 | test/e405-release-runner.test.mjs | E521-S2 start rewrites every whole-token #v<old> pin in docs/install.md and leaves it among the bumped files |
| S2 | test/e405-release-runner.test.mjs | AC-R8 commit message file outside the root, derived summary, no trailer (whole-list status compare) |
| S3 | test/e405-release-runner.test.mjs | E521-S3 start stops VERSION_INCOHERENT naming docs/install.md when it has no #v<old> pin, before any bumped file is written |
| S4 | test/e394-release-script.test.mjs | E521-S4 prepare stops VERSION_INCOHERENT when docs/install.md has no #vX.Y.Z install pin |
| S5 | test/e394-release-script.test.mjs | E521-S5 prepare stops VERSION_INCOHERENT when docs/install.md still pins the previous tag |
| S6 | test/e394-release-sop.test.mjs | L:E67a README and install-guide install pins only (E521-S6) |

Fixtures: the e405, e394-release-script and e463 templates write `docs/install.md` pinning the README version; the e394-release-script and e463 `workTree` write it at the new version. The e394-release-script release-commit file list (AC-S1) and the L:E14/E78/E80 allowlist name `docs/install.md`. e463 gets no new assertion.

## Open Interface Details

- `bumpVersionFiles` takes `installText` and returns `installText` (the spec's name); a missing or pinless `installText` throws `VERSION_INCOHERENT` whose message contains `docs/install.md`.
- Stop details are checked only for class, `docs/install.md` and (S5) `#v1.2.3`; the exact wording in `specs/e521-install-pins.md` Copy table is free.
- SOP wording (S6) pinned as: Artifact "`README.md` and `docs/install.md`: `#vX.Y.Z` install pins only."; step 7 "`README.md` and `docs/install.md` `#v<old>` → `#vX.Y.Z` pins (no release-notes section)". The L:E67a title keeps `L:E67a` for the AC-L1 carrier check.
- S3 "none of the bumped files written": package.json, package-lock.json, index.ts, README.md, CHANGELOG.md, docs/install.md byte-equal after the stop, and no `npm install --package-lock-only` call.
- Ticket `Verification:` lines not edited: the brief limits edits to the four test files and the two qa_reports files.

## Red Reasons

See `qa_reports/expected-red_e521-install-pins.txt` (7 reds; full suite 5362 tests, 5352 pass, 7 fail, 3 skipped). Runs headless (CI runnable).
