# e487-skip-done-waves

## Problem Statement
After a wave-done report passes its checks, the conductor opens an integrator for the smallest later wave in the
manifest's Lanes table without looking at whether that wave's lanes are already finished or whether the manifest
is already closed. Lanes inserted as later waves and merged in the same pull request as the current wave each get
an idle integrator session that only reports it has no lane to open (two such sessions in the 2026-12-01 run of
the E480–E484 manifest). E485 makes the conductor stop at a closed manifest, skip a later wave whose every lane
already has a finish record (one printed line each), and open the first later wave with an unfinished lane as
today. Both reads go through the E488 read helpers, so they follow the run's target branch and the
`"knowledge"` / `"artifacts": "local"` rule.

## User Stories
- As the human running a conductor, I want a closed manifest to open no later wave, so that no idle integrator session starts after the work is already merged.
- As the human running a conductor, I want a later wave whose lanes all have finish records to be skipped with one line, so that I can see why no integrator opened for it.
- As an adopter whose workspace tracks its manifest and `.current/`, I want only the run's target branch to count, so that a stray working-tree copy or an uncommitted finish record never skips a wave.
- As an adopter under `"knowledge": "local"` / `"artifacts": "local"`, I want the primary checkout's manifest and finish records to count, so that skipping works where those files are never committed.

## Acceptance Criteria
Ticket: docs/tickets/E485.md

Scenarios: S1, S2, S3, S4, S5, S6, S7 (no `## Added during build` section; the cut adds none).

| scenario | qa task | sr task | proof (verbatim from the ticket's verification line, or the qa test) |
|---|---|---|---|
| S1 closed manifest opens no later wave | T-E485-01 | T-E485-03 | `test/e485-skip-done-waves.test.mjs` S1 |
| S2 finished wave 2 skipped, wave 3 opens | T-E485-01 | T-E485-03 | `test/e485-skip-done-waves.test.mjs` S2 |
| S3 every later wave finished, not closed | T-E485-01 | T-E485-03 | `test/e485-skip-done-waves.test.mjs` S3 |
| S4 tracked workspace: only `origin/<target>` counts | T-E485-01 | T-E485-03 | `test/e485-skip-done-waves.test.mjs` S4 |
| S5 unfinished next wave behaves as today | T-E485-02 (records the command) | T-E485-04 | `node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e476-origin-main-reads.test.mjs` |
| S6 local files: the primary checkout counts | T-E485-01 | T-E485-03 | `test/e485-skip-done-waves.test.mjs` S6 |
| S7 conductor is a listed `lane-paths` importer | T-E485-02 | T-E485-03 | `node --test test/lane-paths.test.mjs` |

New qa test file: `test/e485-skip-done-waves.test.mjs` (one file; S1, S2, S3, S4, S6). S5 and S7 use the existing
suites named in their verification lines.

### Behaviour fixed by the ticket (for qa and sr; restated from Context, not new)
- Position: in `conductorWaveDone`, after the wave is closed and the launcher's close-finished run (unchanged), at
  the point that today reads the manifest and calls `nextWave`.
- The manifest text comes from `readConductorFile(primary, manifestKey, git, run)` (already so today); the finish
  records from `listConductorDir(primary, ".current/history", git, run)`, keeping entries that match
  `HISTORY_BUCKET_RE`, then `listConductorDir(primary, ".current/history/<bucket>", git, run)` per bucket.
- Closed test: `isManifestClosed` (exported by `tools/fanout-manifest.ts`, the function the fan-out handoff check
  uses; the conductor already imports from that module). Reuse by import, no copy.
- Record names per lane: the lane id and `resolveLaneName(<branch without a leading feat/>)` — the same two names
  the lane launcher's `recordNames` builds — with `resolveLaneName` and `HISTORY_BUCKET_RE` imported from
  `tools/lane-paths.ts`. `tools/lane-launch.ts` is not changed and its private helper is not exported.
- A lane has a finish record when either name is an entry of any bucket. `listConductorDir` lists files and
  directories alike (its E488 contract), so on the conductor side an entry name counts; the launcher's own
  directory test is unchanged and out of scope.
- Order: no later wave → `out.all-done` as today. Later wave and closed manifest → `out.closed-manifest`, then the
  `done` state and `out.all-done`; no record is read and no `out.skipped` is printed. Otherwise walk the later
  waves in ascending order (the `nextWave` order over dispatchable lanes): a wave whose every dispatchable lane has
  a record prints `out.skipped` and the walk continues; the first wave with a lane lacking one goes to
  `conductorOpen` as today; none left → `done` state and `out.all-done`.
- All new lines go to `deps.out`, like `out.all-done` and `out.opened`. The conductor never prompts the human about
  a skipped wave.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| out.skipped | `wave <n> skipped — every lane has a finish record` | docs/tickets/E485.md Copy / Strings |
| out.closed-manifest | `manifest closed — <manifest>; no later wave opened` — printed only when the manifest lists a wave later than the reported one | docs/tickets/E485.md Copy / Strings |
| out.all-done (unchanged) | `all waves done — <manifest>` — still printed last | docs/tickets/E485.md Copy / Strings (existing `CONDUCTOR_OUT.allDone`) |

`<manifest>` in `out.closed-manifest` is the same primary-relative key `out.all-done` prints (interface detail,
consistent with the existing line). `<n>` is the skipped wave's number.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Running inserted lanes in the current wave's integrator session, and how the integrator numbers inserted lanes (ruling Q4, separate discussion).
- The conductor SOP text (`content/skill-conductor.md`).
- The lane launcher (`tools/lane-launch.ts`, `scripts/lane-launch.mjs`), including exporting its record-name helper or changing its directory test.
- The shared `test/fixtures/e466/**` and `test/fixtures/e443b/**` harnesses (ruling Q3): E485's tests may import them read-only and build their own three-wave setup on top.
- Any `state` line change, any new state field, any new error code.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): integrator / release-engineer.

## Dependencies / Prerequisites
- E488 PASSed on this branch at `a030a0a5`: `readConductorFile` / `listConductorDir` with `run = { target, config }` exist in `tools/conductor.ts`.
- Rulings Q1–Q4 (`docs/discussions/2026-12-01-conductor-skip-done-waves.md`), R5 and R32 (`docs/discussions/2026-11-30-conductor-launcher-precheck.md`) are settled and not reopened.
- No `design/<feature>.md`; mode no-design; Visual Structural Assertions omitted.
- Allowed paths (ticket): `tools/conductor.ts`, `dist/tools/conductor.*`, `test/e485-*.test.mjs`, `test/e466-wave-done.test.mjs`, `test/e476-origin-main-reads.test.mjs`, `test/e466-rotation.test.mjs`, `test/lane-paths.test.mjs`. All inside the e487 row's `擁有` cell of `specs/fanout-conductor-precheck.md`.
- `test/lane-paths.test.mjs`: exactly one line added to `SANCTIONED_LANE_PATHS_IMPORTERS` (CALLERS2) — the entry `"tools/conductor.ts",` — and no other line of the file changed (R32). Write no comment in `tools/conductor.ts` containing `resolveLanePaths` or `resolveCurrentLane` (CALLERS1 / CALLERS3 grep those names over `tools/`).
- qa setup hints (prior art, read-only): `makeEnv` / `makeDeps` / `sendWaveDone` from `test/fixtures/e466/harness.mjs`, `manifestText` from `test/fixtures/e443b/harness.mjs`, and the origin-moving / dev-only helpers pattern in `test/e488-wave-done-target.test.mjs`. A three-wave manifest is rewritten and pushed by the test itself (makeEnv builds at most two waves). The status line is `狀態：已結案` placed before the first `## ` heading.

### PM probe (2026-12-02, tree at `a030a0a5` + this cut's bookkeeping)
- Baseline full suite (`node scripts/test-lock.mjs -- npm test`), two runs. Run 1 hung in `test/e394-release-script.test.mjs` (outside this diff): idle in its event loop with no child process for about 40 minutes after test 2332, so it was killed (the test file, then the test-lock run). Run 2, unchanged tree: `5108/5110` passed, 0 failed, 2 skipped, exit 0, about 654 s; e394 passed in it. This is the same count as the E488 review's clean run at `231ab286`. No test was edited.
- Tests reading conductor output whole or its source text (`grep -l conductor test/*.test.mjs`, then read): `e466-wave-done`, `e466-rotation`, `e476-origin-main-reads`, `e488-wave-done-target`, `e488-read-location`, `e488-conductor-target` drive `conductorWaveDone` / `open` only on two-wave manifests with no status line and no `.current/history` on either side, so the new lines never print and `nextWave` behaviour is unchanged for them; none spies on git calls. `e466-prompt` reads `prompts/conductor.ts`, not `tools/conductor.ts`; `e466-window-state` pins the `state` line (unchanged). No test lists `tools/conductor.ts` imports other than the CALLERS2 grep.
- Importer / source-text tests touched by the new `lane-paths` import: only `test/lane-paths.test.mjs` CALLERS2 (`grep -rln lane-paths tools …`). CALLERS1 (`resolveLanePaths`) and CALLERS3 (`resolveCurrentLane`) are substring greps that `resolveLaneName` does not match. `e283-validate-handoff`, `lane-paths-history`, `e125a`, `lane-migrate` import these names but hold no importer allow-list over `tools/`.

### Expected red (file by file)
| file | why | allowed? |
|---|---|---|
| `test/e485-skip-done-waves.test.mjs` (new) | S1, S2, S3, S6 red on the base until T-E485-03 (S4 is a guard and may already pass on the base; qa records which) | allowed (`test/e485-*.test.mjs`) |
| `test/lane-paths.test.mjs` | CALLERS2 red between T-E485-02 (entry added) and T-E485-03 (import added) | allowed (ticket path, R32) |

No forbidden-path red is expected: no other test reads `tools/conductor.ts` text, and no harness-based test has a
closed manifest or a finish record.

## Gate Summary
- Visual State-Count / Geometric-Density: not applicable (no design file, mode no-design).
- Parallel-Lane Cut: not applicable — one ticket, one feature, inside an existing fan-out lane.
- Scope Decision: `single-feature` (one ticket, one source module and its dist, one new test file plus one allow-list line).
- Resource Audit: zero external references (the ticket cites only in-repo discussion records).
- Question Batch / Ambiguity: none — the ticket's Copy, Scenarios and rulings Q1–Q4, R5, R32 decide every behaviour; reuse of `isManifestClosed`, the walk order and the entry-name test are fixed by the ticket's Context and the E488 helper contract.
- Cut-Approval: batch lane, manifest tier — the coordinator attests after the integrator's mailbox pre-review; this PM does not set `cut_approved`.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E485-01 | qa-engineer: write `test/e485-skip-done-waves.test.mjs` for S1 (closed manifest on `origin/main`, waves 2–3 recorded: wave-1 closed, close-finished run, no window opened, `out.closed-manifest` then `out.all-done`, no `out.skipped`, state `done`), S2 (wave 2 recorded, wave 3 not: `out.skipped` 2, one window for wave 3 with its take-over line, state wave 3 `integrator-open`), S3 (waves 2–3 recorded, not closed: `out.skipped` 2, 3, then `out.all-done`, no window, state `done`), S4 (run target `dev`, tracked: wave-2 record only in the primary working tree, working-tree copy `已結案`, `origin/dev` not closed: no new line, wave 2 opens), S6 (`artifacts`+`knowledge` local, manifest and wave-2 records only in the primary: `out.skipped` 2, one window for wave 3); own three-wave setup, harnesses imported read-only; red on the base, listed in `qa_reports/expected-red_e487-skip-done-waves.txt` (~260 lines) | none | 2 | `test/e485-skip-done-waves.test.mjs` | — |
| T-E485-02 | qa-engineer: S7 — add exactly the line `"tools/conductor.ts",` to CALLERS2's `SANCTIONED_LANE_PATHS_IMPORTERS` in `test/lane-paths.test.mjs`, no other change; append CALLERS2 to the expected-red manifest; record the S5 command run green on the base (~1 line) | T-E485-01 | 2 | `test/lane-paths.test.mjs` | — |
| T-E485-03 | sr-engineer: in `tools/conductor.ts` import `isManifestClosed` (fanout-manifest) and `resolveLaneName`, `HISTORY_BUCKET_RE` (lane-paths); finish-record test over `listConductorDir` (`.current/history` buckets, then names) with the launcher's two record names; `CONDUCTOR_OUT.skipped` / `closedManifest`; wave-done after close-finished: closed → `out.closed-manifest` + `done` + `out.all-done`, else skip recorded waves in order, open the first unfinished one, none left → `done` + `out.all-done` (S1, S2, S3, S4, S6, S7); `npm run build` (`dist/tools/conductor.*`); commit; T-E485-01/02 tests green (~50 lines) | T-E485-02 | 2 | `tools/conductor.ts`, `dist/tools/conductor.*` | — |
| T-E485-04 | sr-engineer: S5 — run the S5 command green unchanged, `node --test test/e488-*.test.mjs` green, `node --test test/e234-hygiene-scan.test.mjs` green, then the full suite on a clean tree (`node scripts/test-lock.mjs -- npm test`); fix only inside allowed paths (~0 lines) | T-E485-03 | 0 | — | — |
