# Tests — e538-no-doc-reads-guard (T-E538-01)

Placement: dispatch brief `Test-file placement` line — new file `test/e538-no-doc-reads.test.mjs` (creation pre-authorized).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e538-no-doc-reads.test.mjs | S1 — no test file reads a document |
| S2 | test/e538-no-doc-reads.test.mjs | S2 — a test file that reads a document fails the check and is named |

S1 also carries a `command` verification in docs/tickets/E538.md; it was run (exit 0) and the judge should re-run it.

## Open Interface Details

- Helper `checkDir(dir)`: lists `*.test.mjs` in `dir` (sorted), passes them as absolute paths to `node scripts/check-doc-reads.mjs`, cwd = repository root derived from `import.meta.url`. Asserts the directory is non-empty so an empty list (script exit 2) cannot masquerade as a result.
- S2 asserts exit status exactly 1 (the script's documented "offender found" code), not merely non-zero, so a usage error (exit 2) cannot pass S2.
- S2 checks stdout contains the absolute offender path: the script prints each offending file as given on the command line.
- The offending source is `readFileSync(path.join(process.cwd(), <docs>, <install doc>), "utf8")` with both string literals assembled from concatenated pieces, so this test file holds no literal document path; S1 scans this file too and stays green.
- Temp dir removed in `finally` via `fs.rmSync(dir, { recursive: true, force: true })`.
- Ticket `Verification:` line for S2 not rewritten: the ticket's allowed paths and the dispatch brief limit writes to the test file; coordinator may update it.

## Red Reasons

None — both tests are green on arrival (the behaviour exists: E522's script). No expected-red entries.

## Run Result

- `node --test test/e538-no-doc-reads.test.mjs` → tests 2, pass 2, fail 0.
- S1 verification command from docs/tickets/E538.md → exit 0 (includes the new test file).
- CI runnability: headless, no interaction; no network.
