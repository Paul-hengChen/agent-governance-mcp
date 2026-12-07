<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E544-01 [P0] qa-engineer: S1, S2, S5, S6, S3, S4 — write test/e544-port-db-missing-value.test.mjs spawning dist/index.js per scenario (S3 records a missing better-sqlite3 as a skip, not a failure) and qa_reports/expected-red_e544-port-db-missing-value.txt listing the tests red on base | depends_on: none
- [x] T-E544-02 [P0] sr-engineer: S1, S2, S5, S6 — in the index.ts startup IIFE, a missing --port/--db value or a next argument starting with -- throws "Missing value for --port." / "Missing value for --db." (non-zero exit via the existing catch); --db checked with or without --port; --db with a value and no --port still starts stdio | depends_on: T-E544-01
- [x] T-E544-03 [P1] sr-engineer: S3, S4 — keep valid --port <n> --db <path> HTTP start and no-flag stdio start unchanged; npm run build and commit only dist/index.js, dist/index.js.map, dist/index.d.ts, dist/index.d.ts.map | depends_on: T-E544-02
