# Review — T-E647-01

covers: T-E647-01, T-E647-02, T-E647-03, T-E647-04, T-E647-05

## Summary
Deletes every comment of the 131 source files by script, moves the citations of two documents, and puts `check:no-comments` in `pretest` and CI in place of the ratchet; scope is `6979e381..447854de`.

## AC Completeness
S1 — implemented — the command exits 0; the check script as it was at the base also finds no comment
S2 — implemented — the command exits 0; the base's script agrees, and two compilers give the same comment-free output for all 130 files
S3 — implemented — the command exits 0; all 318 citations compared line by line, the 17 comment-line citations and the four places read one by one
S4 — implemented — the command exits 0; the 198 `.js` and `.d.ts` files of `dist/` differ from the base only in comments
S5 — implemented — test/e513-trial.test.mjs:240, docs/tickets/E513.md:139
S6 — implemented — test/error-code-contract.test.mjs, test/e408-core-task-alias-tail.test.mjs:99, docs/tickets/E606.md:322
S7 — implemented — docs/gate-retro-procedure.md:102-110
S8 — implemented — package.json:19,25, .github/workflows/ci.yml:44-46, test/e558-wiring.test.mjs:41
S9 — implemented — scripts/check-no-comments.mjs:360-372
S10 — implemented — docs/agent-map.md:173,183,185
S11 — implemented — the command exits 0; the check names the added comment
S12 — implemented — CLAUDE.md:65,107,156-157
S13 — implemented — pretest, full suite and scenario checker exit 0

## Correctness
ok

## Quality
required — test/e408-core-task-alias-tail.test.mjs:5 — the diff adds a comment line (a reworded header line). Constitution §6 has no exception for it and `agc check — comments` lists it. Delete the block at lines 2-6 instead of rewording it.
required — test/e513-trial.test.mjs:241-242 — the diff adds two comment lines (a reworded WHY). Delete both; the title and the assertion messages say it.
required — test/e558-wiring.test.mjs:4-5 — the diff adds two comment lines (a reworded header). Delete the block at lines 2-6; the E647 S8 assertion messages carry the reason for the CI step.
optional — tools/handoff-orchestrator.ts:247 — an `if` branch is empty now that its comment is gone, as are 68 `catch` blocks and 2 arrow functions. S2 forbids a code change here.
optional — tools/storage-sqlite.ts:110-111 — the SQL text points at the deleted comment on `voidTaskStmt`; the ticket leaves it on purpose.
optional — docs/dependency-advisories.md:67 — `tools/storage-sqlite.ts:856` names the closing brace of `close()`, as at the base; the `embedText` call is at :844. `--cites` accepts no other number.
optional — docs/agent-map.md:125 — `tools/fanout-manifest.ts:2156` names a closing brace inside `parseCutSection` (:2143), as at the base; the same limit holds.
optional — docs/agent-map.md:118 — `tools/fanout-manifest.ts:924-929` ends two lines before `isManifestClosed` does, as at the base; the range holds the whole status test.
optional — docs/tickets/E558.md:144 — the scenario text still calls `Check agent map` the last CI step; only named lines of done tickets may change here.

Comments in `test/` that were there before stay out of scope (R11); the three findings are only about lines this diff adds.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — every scenario is met, but the diff adds five comment lines in three test files, which the comment check sends back.

## Round 2 — APPROVED — by code-reviewer

covers: T-E647-01, T-E647-02, T-E647-03, T-E647-04, T-E647-05

### Summary
`9fa44d52` deletes twelve comment lines in three test files; that is the only change outside the lane's records since `57788e8f`.

### AC Completeness
S1–S13 — implemented — evidence as in round 1; every command and the suite ran again on `6306306c`

### Correctness
ok

### Quality
ok — the three round 1 findings are closed. The TypeScript parser finds no comment in the six changed test files that was not there at the base, `agc check` lists none, and no name in them is unused or undefined.

The six `optional` lines of round 1 stand. They are notes, not work.

### Architecture
ok

### Security
ok

### Performance
ok

### Carried over from round 1
No source file, `dist/` file, document, ticket, `package.json` or `ci.yml` changed since `57788e8f`, so these were not done again:

- the comparison of the deletion with the base's own check script and with the output of two compilers;
- the line-by-line comparison of all 318 citations;
- the scratch copies in which the E647 S8 test fails.

Read again in this round: the diff of the tests and of the hand-edited files, and the code line behind each citation below.

### Citations settled by reading
All are right. New place, and what stands there:

| cited in | place | code |
|---|---|---|
| `docs/agent-map.md:116` | `tools/fanout-waves.ts:83` | `parseWaveTable` |
| `docs/agent-map.md:118` | `tools/fanout-manifest.ts:2314` | `checkCut` |
| `docs/agent-map.md:118` | `tools/fanout-manifest.ts:924-929` | `isManifestClosed` |
| `docs/agent-map.md:127` | `bin/agc-init.mjs:3634-3642` | the `--shipped` removal, from its fork-point read |
| `docs/agent-map.md:127` | `bin/agc-init.mjs:3701-3702` | the `--abandoned` removal, from its fork-point read |
| `docs/agent-map.md:129` | `tools/tasks.ts:56-58` | `handleCompleteTask` up to the judge check |
| `docs/agent-map.md:133,161` | `gates/visual.ts:43` | `hasDesignModeRequiringVisual` |
| `docs/agent-map.md:135` | `tools/gate-stats.ts:220` | the read of `telemetry.jsonl` |
| `docs/agent-map.md:136` | `tools/metrics.ts:5` | `FeatureMetricRecord` |
| `docs/agent-map.md:136` | `tools/gate-stats.ts:290` | the read of `metrics.jsonl` |
| `docs/agent-map.md:136` | `tools/lane-registry.ts:56` | `readMetricsEntries` |
| `docs/agent-map.md:140` | `tools/lane-paths.ts:11` | `LANE_FILES` |
| `docs/agent-map.md:140` | `tools/exemptions.ts:28` | the path of `exemptions.json` |
| `docs/agent-map.md:140` | `tools/handoff-parse.ts:390-398` | `readHandoffState` up to the exemptions |
| `docs/agent-map.md:184` | `scripts/check-scenario-tests.mjs:162` | the branch for a test that is missing or did not pass |
| `docs/dependency-advisories.md:83` | `tools/handoff-parse.ts:91` | the first `yaml.load` call |

The four places `--cites` does not settle:

| cited in | place | code |
|---|---|---|
| `docs/agent-map.md:196` | `bin/agc-init.mjs:1849-1888,1934` | `checkDesignFilesOnBase` and its call |
| `docs/dependency-advisories.md:83` | `:263` | the second `yaml.load` call |
| `docs/agent-map.md:127` | `bin/agc-init.mjs:2107,2112` | the two `continue` lines for lane specs |
| `docs/agent-map.md:173` | `package.json:25`; `ci.yml:3-7,30-34` | the `pretest` line; the CI lines did not move |

### Coverage
Not measured: the repository has no coverage tool. No code token of a source file changed except in `scripts/check-no-comments.mjs`, which only loses a mode.

### Verdict
APPROVED — the round 1 finding is closed, nothing new came with the fix, and S1–S13 are met.
