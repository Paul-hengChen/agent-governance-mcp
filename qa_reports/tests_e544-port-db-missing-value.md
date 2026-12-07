# Tests — e544-port-db-missing-value (T-E544-01)

## Scenario → Test Map
| scenario | test file | test name |
|---|---|---|
| S1 | test/e544-port-db-missing-value.test.mjs | S1 — --port with no value stops the server |
| S2 | test/e544-port-db-missing-value.test.mjs | S2 — --db with no value stops the server |
| S5 | test/e544-port-db-missing-value.test.mjs | S5 — --db with no value stops the server without --port too |
| S6 | test/e544-port-db-missing-value.test.mjs | S6 — A flag in the value's place counts as no value > S6 run 1 — `--db --port 3000` names --db and creates no file named --port; S6 — A flag in the value's place counts as no value > S6 run 2 — `--port --db x.db` names --port |
| S3 | test/e544-port-db-missing-value.test.mjs | S3 — Valid values still start HTTP mode |
| S4 | test/e544-port-db-missing-value.test.mjs | S4 — No --port still starts stdio mode |

Placement: dispatch brief `Test-file placement` line (new file, creation pre-authorized). Each test spawns `dist/index.js` in a fresh temp cwd; a process that prints an online line is SIGKILLed after 300 ms, any process alive after 8 s is SIGKILLed, and an `after` hook kills stragglers.

## Open Interface Details
- Error text: asserted as a substring of stderr, `Missing value for --port.` / `Missing value for --db.` (spec Copy table), plus the existing `Agent Governance MCP failed to start:` prefix. The stack trace after it is not asserted.
- "Before serving / before opening any database / creating any file": asserted as no online line printed, the process exiting by itself, and the temp cwd left empty (S2, both S6 runs). S6 run 2 thus also asserts `x.db` is not created.
- S3: skipped with a reason naming `better-sqlite3` when it cannot be loaded (checked in-test, and again if the server's stderr names it without coming online). Asserts the HTTP online line names the requested port in both places and the `Storage: SQLite → <path>` line names the given path.
- S2 and S6 run 1 use port 3000 as the scenarios state; on the fixed code no port is bound. On base they bind :3000 briefly before being killed.

## Red Reasons
- S1: base starts stdio (prints the stdio online line) for a trailing `--port`.
- S2: base starts HTTP on :3000 with an undefined db path.
- S5: base ignores `--db` without `--port`; stdio starts.
- S6 run 1: base takes `--port` as the db path and starts HTTP on :3000.
- S6 run 2: base exits non-zero with `Invalid --port value: "--db"`, not the new wording.
- S6 (parent): red while either run is red.
- S3, S4: green on base (regression guards, behaviour exists).

## Notes
- Ticket `Verification:` lines not rewritten: `docs/tickets/E544.md` is outside this lane's allowed paths for qa; the map above stands in. Coordinator may apply on close.
- CI runnability: headless, no human interaction; file run ~3 s.
