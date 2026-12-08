# Judge report — T-E522-01

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e522-check-doc-reads.txt` (7 entries). Full-suite reds now: none (5365 tests, 5362 pass, 0 fail, 3 skipped).
- `test/e522-check-doc-reads.test.mjs | S1 — a direct read under the repository root is reported` — scenario test, now green: built
- `test/e522-check-doc-reads.test.mjs | S2 — a read through a root-joining helper or through git is reported` — scenario test, now green: built
- `test/e522-check-doc-reads.test.mjs | S3 — a temporary copy, a fixture and served text are not reported` — scenario test, now green: built
- `test/e522-check-doc-reads.test.mjs | S4 — usage errors exit 2 (no argument; nonexistent path)` — scenario test, now green: built
- `test/e522-check-doc-reads.test.mjs | S4 — usage errors exit 2 (no argument; nonexistent path) > no argument` — scenario test, now green: built
- `test/e522-check-doc-reads.test.mjs | S4 — usage errors exit 2 (no argument; nonexistent path) > nonexistent path` — scenario test, now green: built
- `test/e522-check-doc-reads.test.mjs | S6 — the script's own test reads no document` — scenario test, now green: built
- Actual reds off the manifest: none.

## AC Execution Log
- S1 — test test/e522-check-doc-reads.test.mjs — S1 — a direct read under the repository root is reported — ok (node --test, 7/7 pass) — pass
- S2 — test test/e522-check-doc-reads.test.mjs — S2 — a read through a root-joining helper or through git is reported — ok — pass
- S3 — test test/e522-check-doc-reads.test.mjs — S3 — a temporary copy, a fixture and served text are not reported — ok — pass
- S4 — test test/e522-check-doc-reads.test.mjs — S4 — usage errors exit 2 (no argument; nonexistent path) — ok; also run by hand: no arg exit 2, /nonexistent.mjs exit 2, usage on stderr — pass
- S5 — command (ticket S5 node -e line, verbatim) — exit 0 (missing none, extra none) — pass
- S6 — command node scripts/check-doc-reads.mjs test/e522-check-doc-reads.test.mjs — exit 0 — pass
## 2026-12-07T05:08:20.897Z — PASS — by code-reviewer

suite-result: 5362/5365 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

T-E522-01 APPROVED. S1-S4, S6 tests 7/7 green (negative control: disabling the read branch turns S1/S2 red); S5 ticket command verbatim exit 0 (exact set); S6 command exit 0; usage cases exit 2. Detector generalizes: 8 off-calibration probes (fs.promises.readFile, fs/promises readFile+resolve, new URL(..., import.meta.url), cwd-relative, hoisted const, __dirname, template literal, readdirSync+.md filter) all reported; existsSync/cpSync-to-tmp/untracked .md/package.json clean; no hardcoded test filenames. Scope = the two allowed files + lane bookkeeping. Recommended only: wrap analyzeFile so a syntax-error source exits 2 instead of crashing to exit 1; 787-line script exceeds task_size 300 (accepted, indivisible per approved cut); trim the HOW half of the two long header comments flagged by agc check.

