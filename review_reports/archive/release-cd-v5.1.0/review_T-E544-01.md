# Review — T-E544-01

covers: T-E544-01, T-E544-02, T-E544-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- Feature e544-port-db-missing-value (ticket docs/tickets/E544.md): `--port` or `--db` with no value, or with another `--flag` in the value's place, now stops startup with `Missing value for <flag>.` and a non-zero exit, for both flags, with or without `--port`.
- Implementation: one `readFlagValue` helper in the startup IIFE of index.ts (index.ts:212-223), both flags read before mode selection; HTTP branch uses `dbRaw ?? <cwd>/agc.db` (index.ts:235). dist/index.js and dist/index.js.map rebuilt; `npm run build` reproduces them byte-identically.
- Tests: test/e544-port-db-missing-value.test.mjs, one test per scenario (S6 as two subtests), spawning the built server in a fresh temporary cwd.
- Scope: 10 files changed vs base 8936553e, all owned; `node scripts/fanout.mjs check specs/fanout-doc-audit.md e544 --base 8936553e` exit 0, 0 out of bounds. No forbidden file touched.
- Verdict: APPROVED.

## AC Completeness
AC S1 — implemented — index.ts:212-222 (`--port` with `argv[i+1] === undefined` throws before the stdio branch); test S1 green.
AC S2 — implemented — index.ts:222-223 (`--db` read before any database is opened); test S2 green, temp cwd stays empty.
AC S5 — implemented — index.ts:223 (`--db` read outside the `--port` branch); test S5 green.
AC S6 — implemented — index.ts:217 (`value.startsWith("--")` counts as missing); both S6 runs green, no file named `--port` created.
AC S3 — implemented — index.ts:235 (valid `--port <n> --db <path>` still starts HTTP with the given path); test S3 green (better-sqlite3 present, not skipped).
AC S4 — implemented — no flags: both reads return undefined, stdio branch unchanged; test S4 green.

## Correctness
No findings.
- Tests vs scenarios: every scenario has one test on the public interface (argv, exit status, stderr, files in cwd). Assertions are tight: no online line, exited by itself, non-zero code, failed-to-start prefix, exact Copy-table string; S2/S6 assert the cwd stays empty, S6 run 1 asserts no `--port` file. S3 asserts the port in both places of the HTTP line and the `Storage: SQLite → <path>` line. Each test would fail on a wrong result.
- Negative control (scratch copy outside the worktree, base dist/index.js swapped in): S1, S2, S5, S6 run 1, S6 run 2 and the S6 parent fail; S3 and S4 pass — exactly the expected-red manifest.
- Ordering: `--port` is read before `--db`, so `--port --db x.db` names `--port` and `--db --port 3000` names `--db`, matching S6's two runs.
- Edge: a single-dash value such as `--port -1` is not treated as missing and still hits the existing integer check (unchanged behaviour, out of scope). A `--db x.db` with no `--port` still starts stdio (ticket Out of scope).
- Named tests: the Verification lines of docs/tickets/E544.md now name each scenario's test title; each title exists in the file and checks that scenario.

## Quality
No findings. The helper removes the duplicated `indexOf` + `argv[i+1]` reads. The one added comment (index.ts:212) states a constraint, not a narration, and is one line.

## Architecture
No architecture spec for this feature. The change stays in the startup IIFE of index.ts (wiring layer); transport/http.ts and docs/http-mode.md untouched as required.

## Security
No findings. argv values are validated at the boundary; a flag-looking value can no longer become a database file path. No secrets, no new I/O.

## Performance
No findings. Two `indexOf` calls on argv at startup, same as before.

## Verdict
APPROVED — all six scenarios implemented and covered by tight tests that are red on base and green on HEAD, scope clean, no findings in any category.
