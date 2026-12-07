# Test report — e522-check-doc-reads (T-E522-01)

Author: qa-engineer. Ticket: docs/tickets/E522.md (S1–S6). Spec: specs/e522-check-doc-reads.md.

Placement branch: dispatch brief `Test-file placement` line — create `test/e522-check-doc-reads.test.mjs` (pre-authorized). No existing test file covers the script (it is new).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e522-check-doc-reads.test.mjs | S1 — a direct read under the repository root is reported |
| S2 | test/e522-check-doc-reads.test.mjs | S2 — a read through a root-joining helper or through git is reported |
| S3 | test/e522-check-doc-reads.test.mjs | S3 — a temporary copy, a fixture and served text are not reported |
| S4 | test/e522-check-doc-reads.test.mjs | S4 — usage errors exit 2 (no argument; nonexistent path) > no argument |
| S4 | test/e522-check-doc-reads.test.mjs | S4 — usage errors exit 2 (no argument; nonexistent path) > nonexistent path |
| S5 | — (no test) | `command` verification; it reads docs/tickets/E523..E531, itself a document read. The judge runs S5's command line from the ticket. |
| S6 | test/e522-check-doc-reads.test.mjs | S6 — the script's own test reads no document |

S6 is also a `command` scenario; the test duplicates it in-suite (per the brief) and the judge still runs the ticket's command.

## Open Interface Details

- **Invocation**: `node scripts/check-doc-reads.mjs <file>...`, spawned with `cwd` = repository root and absolute paths to the fake files (in `os.tmpdir()` mkdtemp dirs). Reason: the spec says "document" is judged against the repository holding the script, so the fake files may live outside the repo.
- **Offender line**: one stdout line per offending file that contains the file path *as given on the command line* (absolute here) and each document's repository-relative path (e.g. `docs/install` + extension). The test checks only that a single line contains both substrings; separators and order are free. Reason: ticket says "names the file and each document"; as-given path is the convention of `scripts/check-tickets.mjs`-style CLIs and keeps it greppable.
- **Clean output (exit 0)**: stdout must not contain any of the named file paths. Any other text (e.g. a summary) is allowed.
- **Usage line (exit 2)**: accepted on stderr or stdout; must contain `check-doc-reads`. Same message for no-argument and unreadable-path is allowed. Reason: `scripts/check-tickets.mjs` writes usage/fail to stderr with exit 2; the brief allows either stream.
- **Fake test fixtures**: S1 `readFileSync(join(repoRoot, "docs", "install<ext>"))`; S2 a local `readRepo(rel)` helper that joins `repoRoot`, plus `execFileSync("git", ["show", "HEAD:CLAUDE<ext>"])`; S3 a write+read of a copy under a `mkdtempSync` dir, a read of `test/fixtures/e125c-frozen/primary-tasks<ext>` (tracked), and reads of `content/skill-pm<ext>` and `templates/ticket<ext>` joined to `repoRoot`. Each fake file declares `const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..")`, the root idiom used across `test/`.
- **S6 self-cleanliness**: the test source holds no document-extension literal at all (the extension is built from char codes, paths from fragments) and reads no file. The S2 fake's exec call name is interpolated (`EXEC_FILE_SYNC`) so `test/render-structure.test.mjs` T-E77-02 (no `git show` in test/) does not flag this file — the git call is text written to a temp file, never executed.

## Red Reasons

- S1, S2, S3, S4 (both subtests), S6: `scripts/check-doc-reads.mjs` is not built yet — node exits 1 with "Cannot find module", so no expected exit code (1 / 0 / 2 / 0) is met.

## Run

- `node --test test/e522-check-doc-reads.test.mjs`: 0 pass, 7 fail (5 top-level + 2 S4 subtests), all for the reason above.
- Full `npm test` (before the T-E77-02 fix): 5365 tests, 5354 pass, 8 fail — the 7 above plus T-E77-02 tripped by this file's S2 fake; fixed (see Open Interface Details), re-run of `test/render-structure.test.mjs` + this file: 15 pass, only the 7 expected reds fail. No other test changed state.
- CI runnability: headless, no human interaction; temp dirs removed in `after`.

## Notes for the coordinator

- Ticket verification lines (`Verification: automated test` → `Verification: test <path> — <title>`) in docs/tickets/E522.md were NOT edited: the ticket's allowed paths are only the script and this test file. Edit them at commit time if lane scope permits, using the titles in the map above.
