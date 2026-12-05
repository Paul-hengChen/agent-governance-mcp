# Tests — e504-hyphen-ticket-id (T-E504-01)

Ticket: `docs/tickets/E504.md` S1–S6. Spec: `specs/e504-hyphen-ticket-id.md`. Author: qa-engineer.
Test file: `test/e504-hyphen-ticket-id.test.mjs` (imports from `dist/`, `node --test`, headless, all scratch
repos under `os.tmpdir()` and removed in an `after` hook).

Test-file placement: no existing test file is in the lane's allowed paths (`test/lane-paths.test.mjs` and
`test/drift-archived-tasks.test.mjs` must not be edited), so a new file was created under the brief's
pre-authorized `test/e504-*.test.mjs` placement (dispatch brief `Test-file placement` line).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e504-hyphen-ticket-id.test.mjs | `S1: the hyphenated shape resolves` (subtests `S1: resolveLaneName("<input>") === "<lane>"` for ABC-123-fix, ABC-123, PROJ-7-login, wave-2-x) |
| S2 | test/e504-hyphen-ticket-id.test.mjs | `S2: existing results do not change` (16 subtests `S2: resolveLaneName(<input>) === <lane>`: the 12 `RESOLVE_LANE_NAME_CASES` replicated by value, plus e163-2-fix, release-v4-wave9, abc-123x-fix, e-12) |
| S3 | test/e504-hyphen-ticket-id.test.mjs | `S3: a branch resolves to the hyphenated lane` |
| S4 | test/e504-hyphen-ticket-id.test.mjs | `S4: agc feature start and finish accept the id` |
| S5 | test/e504-hyphen-ticket-id.test.mjs | `S5: a task section heading follows the same rule` |
| S6 | test/e504-hyphen-ticket-id.test.mjs | `S6: the install guide shows the shape` |
| security smoke | test/e504-hyphen-ticket-id.test.mjs | `S1/S2 boundary: near-miss and oversized inputs stay _legacy and resolve fast` |

S6's ticket verification is a `command` (`grep -F ... docs/install.md`); the test is its in-suite equivalent, and
the judge may still run the grep.

## Open Interface Details

- S2 cases: `RESOLVE_LANE_NAME_CASES` is not exported from `test/lane-paths.test.mjs`, so its 12 inputs and expected
  values are copied by value (that file is not edited). Drift between the two copies would only make this test
  stricter, never looser.
- S3 fixture: a real `git init -b main` primary plus `git worktree add -b feat/ABC-123-fix`, so the gitfile →
  gitdir/HEAD path of `resolveCurrentLane` is exercised (the fixture asserts `.git` is a file). The primary on
  `main` is also checked to stay `_primary`.
- S4: run through the real CLI (`node bin/agc-init.mjs feature start ABC-123-fix`, no `--path`, so the default
  path `<parent>/<repo>-lanes/abc-123` is asserted); `lane: abc-123` must be the last stdout line (the
  existing AC3 convention). Finish: `feature finish ABC-123 --abandoned` must exit 0, its stderr must not hold
  "not a bare ticket id", and the clean lane worktree is removed (the existing AC20 behaviour).
- S5: the migration is driven by the exported `ensureTasksMigrated(workspace)` from
  `dist/tools/tasks-lane-migrate.js` (the entry every `tw_*` task reader calls), in a real linked worktree on
  `feat/sprint-3-x` with an untracked v1 `tasks.md` at the worktree root. Assertions are structural (the
  section heading and its task line move / stay; no `_primary` copy), not byte-exact marker text.
- Boundary test (security smoke, beyond the scenarios, green now and must stay green): `ABC-`, `-123`,
  `ABC--123`, `ABC-123_x`, `ABC-123.fix`, `../ABC-1`, a space, `ABC 123` stay `_legacy` (R4: letters, one
  hyphen, digits, then `-` or the end); a 200 001-character near-miss resolves to `_legacy` in under 1 s.

## Red Reasons

- S1 (and its 4 subtests): base `resolveLaneName` returns `_legacy` for letters-hyphen-digits slugs.
- S2 parent + subtest `e-12`: base returns `_legacy` for `e-12` (R9). The other 15 S2 subtests are GREEN on
  the base tree — the existing results, `e163-2-fix` → `e163`, `release-v4-wave9` and `abc-123x-fix` →
  `_legacy` already hold.
- S3: base `resolveCurrentLane` returns `_primary` for the `feat/ABC-123-fix` worktree.
- S4: base `agc feature start ABC-123-fix` exits 2, "does not start with a ticket id"; nothing created.
- S5: base resolves the worktree to `_primary`; no `.current/sprint-3/tasks.md` is created.
- S6: `docs/install.md` lacks `` `ABC-123-…` → lane `abc-123` ``.

All reds are runtime assertion failures; the file loads and compiles on the base tree. Sanity check (not
committed): with a locally patched dist regex adding the alternative `[a-z]+-\d+` the spec describes, every test
except S6 (doc line) went green; dist was restored byte-for-byte afterwards.

Ticket file note: the `Verification: automated test` lines in `docs/tickets/E504.md` were NOT rewritten to
`Verification: test …` — the ticket file is outside this lane's allowed paths (precedent: the E502 lane's test
commit left its ticket untouched). The map above stands in for it.

## Regression

Full `npm test` on the base tree with the new file: 5204 tests, 5190 pass, 11 fail, 3 skipped. The 11 failures
are exactly the manifest entries (6 top-level S1–S6 tests + the 4 S1 subtests + the S2 `e-12` subtest); no
other test failed, so every pre-existing test (including `test/lane-paths.test.mjs` and
`test/drift-archived-tasks.test.mjs`) is as it was. The suite runs headlessly.
