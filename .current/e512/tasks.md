<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E512-01 [P0] qa-engineer: write S4 as test/e512-config-key-cleanup.test.mjs (one `### `host`` heading after the Conductor section's closing --- and before ## .current/const-*.md; the S4 host facts), red before T-E512-03 | depends_on: none
- [x] T-E512-02 [P1] sr-engineer: filter driftBaselineIds in .current/.config.json to ids matching a task row id in .current/_primary/tasks.md (old order, add none, other keys unchanged, JSON.stringify(obj,null,2)+"\n"); S1-S3 commands exit 0 | depends_on: none
- [x] T-E512-03 [P1] sr-engineer: add the host section (spec Copy / Strings) to docs/config.md after the Conductor section's closing ---; npm test 0 fail (S5) | depends_on: T-E512-01
