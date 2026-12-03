# e487-conductor-target

## Problem Statement
The conductor (`scripts/conductor.mjs`, core `tools/conductor.ts`) fetches `origin main` and reads the fan-out manifest and `.current/.config.json` only from `origin/main`. In a repository whose remote has no `main`, every wave-done is refused at the fetch; with `"knowledge": "local"` the manifest is never on the remote, so `open --manifest` refuses it and a wave-done report's manifest counts as absent; with `"artifacts": "local"` the config is never on the remote, so a local `waveDoneAt` is ignored. Rulings R4, R5 and R22 (`docs/discussions/2026-11-30-conductor-launcher-precheck.md`) settle the fix: the run has one target branch (`open --record <record> --target <branch>`, else the origin's default branch, else `main`), stored in the state file and printed; every fetch and remote read uses `origin/<target>`; one read helper picks the side (primary checkout for files git does not track, `origin/<target>` otherwise); a manifest whose `target:` line (E487) names another branch is an unmet wave-done fact.

## User Stories
- As a human running the conductor in a repository whose trunk is `dev`, I want `open --record <record> --target dev` (or no flag, when `dev` is the origin's default branch) to run every wave against `origin/dev`, so that a repository with no `main` can use the conductor.
- As a human in a workspace with `"knowledge": "local"` and `"artifacts": "local"`, I want the conductor to read the manifest and `.current/.config.json` from the primary checkout, so that files git never tracks are still found and a local `waveDoneAt` applies.
- As the conductor session, I want a wave-done report whose manifest names another target branch to be refused as an unmet fact, so that a wave is never closed against the wrong branch.
- As a conductor run started before this change, I want my state file to resume on `main`, so that an upgrade mid-run changes nothing.

## Acceptance Criteria
Ticket: docs/tickets/E488.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12 (no `## Added during build` scenario at cut time). The ticket file is the contract; every scenario carries its own verification line.

Scenario → task map (each scenario has an implementation task; qa tasks are cut first):

| scenario | test / command (qa) | implementation (sr) |
|---|---|---|
| S1 open --record fetches the given target | T-E488-01 (`test/e488-conductor-target.test.mjs`) | T-E488-05 |
| S2 without --target the origin's default branch is used | T-E488-01 | T-E488-05 |
| S3 a target that cannot be fetched refuses before any window | T-E488-01 | T-E488-05 |
| S4 wave-done reads from the run's target | T-E488-02 (`test/e488-wave-done-target.test.mjs`) | T-E488-06 |
| S5 local knowledge files are read from the primary checkout | T-E488-03 (`test/e488-read-location.test.mjs`) | T-E488-06 (helper + reads), T-E488-05 (CLI no longer pre-reads the `--manifest` path) |
| S6 a local config is read from the primary checkout | T-E488-02 | T-E488-06 |
| S7 a manifest naming another target is an unmet fact | T-E488-02 | T-E488-06 |
| S8 a state file from before this change resumes on main | T-E488-02 | T-E488-05 (state reads `main` when `target` is absent), T-E488-06 (wave-done on that state) |
| S9 the SOP says where the conductor reads | T-E488-04 (`test/e488-sop-reads.test.mjs`) | T-E488-07 |
| S10 the existing conductor suites stay green with re-pinned strings | T-E488-04 (re-pins + records the S10 command) | T-E488-07 (final build, S10 command, full suite) |
| S11 open --manifest without a recorded run takes the manifest's target | T-E488-01 | T-E488-05 |
| S12 listConductorDir lists either side | T-E488-03 | T-E488-06 |

Implementation notes (fixed here, not options — each follows from the ticket's Copy / Strings and scenarios, or from a forbidden-column test):
- **Run shape for the helpers**: `run` is `{ target: string; config: { artifacts?: "local" | "repo"; knowledge?: "local" | "repo" } }` — a structural subset of `WorkspaceConfig`, so the result of `loadConfig(primary)` (`tools/config.ts`, imported, not edited) passes as `config` unchanged. `config` is the primary checkout's working-tree `.current/.config.json`, read the way the lane launcher reads it. Export the type (e.g. `ConductorRun`) beside the two helpers; E485 and E493 (next tickets in this lane) and E490 (wave 2) call the helpers with it, so the signatures are exactly the ticket's: `readConductorFile(primary, key, git, run)` and `listConductorDir(primary, dir, git, run)`.
- **Location rule (one function, used by both helpers)**: a key under `.current/` is read from the primary checkout when `run.config.artifacts === "local"`; any other key (the conductor reads only the manifest outside `.current/`) is read from the primary checkout when `run.config.knowledge === "local"`; everything else from `origin/<run.target>` (`git show origin/<target>:<key>`; for a directory, `git ls-tree --name-only origin/<target> <dir>/`, stripping the `<dir>/` prefix). A key outside the primary (the existing `isInsideKey` guard) is absent on both sides. A directory is absent for `readConductorFile`; `listConductorDir` returns sorted names (files and directories alike), `[]` when absent.
- **Target resolution in `open --record`**: `--target <b>` → `target <b> (given)`; else `git ls-remote --symref origin HEAD` in the primary: a line `ref: refs/heads/<b>\tHEAD` → `target <b> (origin default branch)`; exit ≠ 0 → `target main (default — origin default branch not found: <first line of stderr>)`; exit 0 without a `ref:` line → `target main (default — origin default branch not found: origin names no HEAD)`. The line goes to `deps.out` before the fetch; then `git fetch -q origin <target>` — failure is `out.refused-fetch`, exit 1, no window, no state (S3).
- **Target in `open --manifest`**: the state is read first. A state present (any step) → its `target` (`main` when the field is absent), nothing printed (this is also the path wave-done takes when it opens the next wave). No state → the manifest's `target:` line (E487's `parseManifest(...).target`) read from the file at the given path, `main` when the line or the file is absent → `target <branch> (manifest)` on `deps.out`; the state then records it (S11). Then fetch `origin/<target>`, then the presence check through `readConductorFile`: absent on the primary side → `out.refused-not-in-primary`, absent on the remote side → `out.refused-not-on-target`.
- **CLI pre-read**: `runConductorCli` keeps its readability check for `--record` but no longer exits 2 when the `--manifest` path cannot be read — S5 requires `open --manifest` of a removed manifest to reach `out.refused-not-in-primary` (exit 1). Argv: `open --record <r> [--target <b>]`; `--target` is accepted only with `--record`, each flag once, values non-empty; every argv the existing boundary list in `test/e466-window-state.test.mjs` S3 rejects stays exit 2 with the usage line. Recommended boundary (qa decides the exact form): a `--target` value starting with `-` is a usage error, so it can never reach `git fetch` as an option.
- **State**: new string field `target`, written on every save; a state file without it reads as `main` (normalise in `readConductorState`); `version` stays 1. **The `state` output line (`stateLine`) is unchanged** — `test/e466-window-state.test.mjs:134` and `:139` compare it whole and are in the forbidden column.
- **Wave-done**: fetch `origin/<state target>`; the report's manifest, the next-wave list and `waveDoneAt` (resolver over the config text from `readConductorFile(primary, ".current/.config.json", …)`; no config → the default) are read through the helper. `fact.target` is computed from the manifest's `target:` line (`main` without it) against the run's target and joins the same facts list as the pull-request and handoff facts, first in order, so the reply and the unmet lines name every unmet fact at once (S7).
- **Byte-identity on `main`**: with target `main`, `out.refused-fetch` and `out.refused-not-on-target` print exactly the old `git fetch origin main failed: <why>` and `<key> is not on origin/main`, so the e476 S1/S2/S4 cases stay green without edit.
- **Usage**: `CONDUCTOR_USAGE` and the `Usage:` comment of `scripts/conductor.mjs` become the ticket's `usage`. Every test compares usage through the harness's `USAGE` export, never a hard-coded literal (wave-2 E490 changes usage again).
- **Error-code scan**: `test/error-code-contract.test.mjs` scans `tools/*.ts` for UPPER_SNAKE tokens ending `_REQUIRED`, `_MISSING`, `_MISMATCH`, `_REJECTED`, `_UNRESOLVED`, `_UNVERIFIED`, `_INCOMPLETE`, `_EXCEEDED`, `_HELD`, `_CHANGE`, `_SUSPECT` or starting `MISSING_`; no new identifier in `tools/conductor.ts` may take such a shape (e.g. no `TARGET_MISMATCH`).
- **SOP**: `content/skill-conductor.md` line 10 is edited in place — the text from `**Where it reads**:` to the end of the line becomes `sop.where-it-reads`; everything before it on that line is unchanged; the file stays 41 lines (`test/e474-question-relay.test.mjs` pins 41 lines and line 15 and is forbidden). Line 14 is not touched (E493 appends there).

## Copy / Strings
`\|` inside a cell is the markdown escape of `|`; the ticket file is the byte source.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| usage | `usage: node scripts/conductor.mjs state \| open (--record <record> [--target <branch>] \| --manifest <manifest> --wave <n>) \| close \| wake \| wave-done \| check` | docs/tickets/E488.md Copy / Strings |
| out.target | printed by `open --record` before the window opens: `target <branch> (given)` \| `target <branch> (origin default branch)` \| `target main (default — origin default branch not found: <first line of the git error, or "origin names no HEAD" when the command succeeds without a HEAD line>)` | docs/tickets/E488.md Copy / Strings |
| out.target-manifest | printed by `open --manifest <manifest> --wave <n>` when no run is recorded: `target <branch> (manifest)`, the manifest's `target:` line, `main` without it. With a run recorded, `open --manifest` uses the state's `target` and prints nothing. | docs/tickets/E488.md Copy / Strings |
| out.refused-fetch | (replaces `git fetch origin main failed: <why>`): `git fetch origin <branch> failed: <why>` | docs/tickets/E488.md Copy / Strings |
| out.refused-not-on-target | (replaces `<key> is not on origin/main`): `<key> is not on origin/<branch>` | docs/tickets/E488.md Copy / Strings |
| out.refused-not-in-primary | `<key> is not in the primary checkout` | docs/tickets/E488.md Copy / Strings |
| fact.target | `manifest target <manifest's target> differs from the run's target <run's target>` | docs/tickets/E488.md Copy / Strings |
| helper.readConductorFile | `readConductorFile(primary, key, git, run)` returns a file's text, or `undefined` when there is no such file (a directory counts as absent) | docs/tickets/E488.md Copy / Strings |
| helper.listConductorDir | `listConductorDir(primary, dir, git, run)` returns the names of a directory's entries, files and directories alike, sorted, or `[]` when there is no such directory. In the primary checkout it lists the directory; on `origin/<target>` it lists the tree (`git ls-tree --name-only origin/<target> <dir>/`, which prints `<dir>/<name>`; the helper strips the `<dir>/` part). | docs/tickets/E488.md Copy / Strings |
| state.target | State file: new string field `target`. A state file written before this change has no `target` and reads as `main`; the state `version` stays 1. | docs/tickets/E488.md Copy / Strings |
| sop.where-it-reads | (unquoted, as in the ticket's blockquote; from `**Where it reads**:` to `is not there.`) **Where it reads**: the conductor reads the fan-out manifest and `.current/.config.json` only through `conductor.mjs`. A file git does not track in this workspace — the manifest under `"knowledge": "local"`, `.current/.config.json` under `"artifacts": "local"` — is read from the primary checkout; any other is read from `origin/<target>` after a fetch, never from the working tree, since the integrator switches this checkout between branches. `<target>` is the run's target branch: `open --record <record> --target <branch>` when the human names one, else the origin's default branch, else `main`; `open` prints it and refuses when the fetch fails or the manifest is not there. (replaces, in `content/skill-conductor.md` line 10, the text from `**Where it reads**:` to the end of the line, on the same line) | docs/tickets/E488.md Copy / Strings |

`<branch>`, `<key>`, `<why>` and the targets in `fact.target` are placeholders filled at run time.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- How the pull request's state is checked, `prHost`, the no-remote refusal (E490, wave 2 lane e490); the `docs/config.md` conductor paragraph (E490).
- Skipping finished later waves (E485, next ticket in this lane — it reads through this ticket's helpers).
- Checking launcher refusals before `open` (E493, last ticket in this lane — it adds a deps seam and appends to SOP line 14).
- Repositories with no remote (R8, R9).
- Adding `target` to the `state` output line (forbidden-column whole-line pins; the target is printed only by `open`).
- Release bookkeeping (version, CHANGELOG, `docs/backlog.md` done-mark): integrator 5c.

## Dependencies / Prerequisites
- Base: branch `feat/e487-conductor-target` @ `4fc96817` (E487 PASS — `parseManifest` carries an optional `target` from a `target:` line). Batch lane e487, wave 1 of `specs/fanout-conductor-precheck.md`, second of four tickets (E487 → E488 → E485 → E493). Dispatch pins all opus (manifest *Dispatch pins*).
- Chain: v5 — qa-engineer writes each scenario's test, the re-pins, and `qa_reports/expected-red_e487-conductor-target.txt` → sr-engineer implements to the tests without editing them → code-reviewer judges, writes PASS, `tw_complete_task`. **No architect**: one source module (`tools/conductor.ts`) plus its thin script and one SOP line; no new module, no cross-cutting API; the helper signatures and the run shape are fixed above for E485/E493/E490. Not bugfix mode.
- Allowed paths (= the ticket's allowed paths, a subset of the lane row's `擁有` column): `tools/conductor.ts`, `dist/tools/conductor.*`, `scripts/conductor.mjs`, `content/skill-conductor.md`, `test/e488-*.test.mjs`, `test/e476-origin-main-reads.test.mjs`, `test/e466-wave-done.test.mjs`, `test/e466-prompt.test.mjs`, `test/fixtures/e466/harness.mjs`, `test/fixtures/e466/skill-conductor.expected.md`. Plus governance bookkeeping (`.current/e487/**`, `qa_reports/`, `review_reports/`, this spec). `content/skill-conductor.md` ships to every adopter: `sop.where-it-reads` cites no repo-only path and no bare ticket id (checked: none).
- New test files (qa names them now): `test/e488-conductor-target.test.mjs` (S1, S2, S3, S11 and the argv boundary), `test/e488-wave-done-target.test.mjs` (S4, S6, S7, S8), `test/e488-read-location.test.mjs` (S5, S12), `test/e488-sop-reads.test.mjs` (S9; may also hold the S10 command record). All drive `runConductorCli` / the exported helpers over the e466 harness (real git, a bare `origin`, fake window driver), the e476 style. A `target: dev` manifest is built by adding the line to `manifestText(...)` output inside the test (`test/fixtures/e443b/harness.mjs` is forbidden — import only). A `dev`-only remote / a remote HEAD of `dev` is made inside the test or through a new `makeEnv` option in the harness (qa's choice); recommended: pin the harness's bare `origin` HEAD (`git init --bare` with `init.defaultBranch=main`, or `git symbolic-ref`), since git versions differ on a bare repository's initial HEAD.
- Owned existing tests / fixtures and their re-pins (all qa's):
  - `test/fixtures/e466/harness.mjs` — `USAGE` re-pinned to the ticket's `usage` (T-E488-01). Required: `test/e466-window-state.test.mjs` S3 (forbidden) checks every bad-argv refusal through `USAGE`.
  - `test/e476-origin-main-reads.test.mjs` — S3's `SOP_READS` / `SOP_LINE_10` re-pinned to `sop.where-it-reads` (T-E488-04); its S1, S2, S4 need no edit (byte-identical on target `main`, see Implementation notes).
  - `test/fixtures/e466/skill-conductor.expected.md` — line 10 re-pinned to the new SOP line (T-E488-04); `test/e466-prompt.test.mjs` itself needs no edit.
  - `test/e466-wave-done.test.mjs` — no edit expected (opens through `--manifest`, no `target:` line, no `--record`); it stays in the allowed paths only so a reviewer-requested regression line can land there.
- PM probe — full suite on the base: see *PM probe result* below.
- PM probe — test impact (grep of `test/` for these sources' text and outputs: regex forms, whole-line / byte-identical comparisons via callers, SOP line count / line 10 / line 14):
  - No test reads `tools/conductor.ts` or `scripts/conductor.mjs` source text; `test/e466-prompt.test.mjs:149` reads `prompts/conductor.ts` (untouched).
  - Whole-line output comparisons of `conductor.mjs`: `test/e466-window-state.test.mjs:134`, `:139` (`state` line — unchanged by design); `test/e474-question-relay.test.mjs:144`, `:154`, `:168`, `:174`, `:184` (`check` output — `check` prints nothing new); `test/e466-wave-done.test.mjs:171` (`check`). `open` output is only ever checked with `includes`, and the new target line goes to `out` while every refusal test compares `err` — `test/e476-origin-main-reads.test.mjs:134`, `:144`, `:160`, `:171` stay byte-identical on `main`. Next-wave `open` from wave-done prints nothing new, so the timeline order checks in `test/e466-rotation.test.mjs` (`:67`–`:77`, `:93`, `:108`, `:156`) and `test/e466-wave-done.test.mjs:94`–`:104` are unaffected.
  - Usage: `test/e466-window-state.test.mjs:98` via harness `USAGE` → re-pinned in the harness (allowed); its bad-argv list (`:81`–`:92`, incl. `--manifest … --record …` and `--record ""`) must stay exit 2.
  - State file: no test deep-compares the whole state object; `test/e466-window-state.test.mjs:123`–`:124` and `test/e474-question-relay.test.mjs:138` pick fields; `test/e466-rotation.test.mjs:137`, `:146` and `test/e474-question-relay.test.mjs:161` compare the file bytes before/after a non-saving call (no save happens there).
  - SOP: `test/e476-origin-main-reads.test.mjs:183`–`:185` (41 lines, line 10 whole, `sop.reads` once) → re-pin; `test/e466-prompt.test.mjs:160` (whole file vs fixture) → fixture re-pin; `test/e474-question-relay.test.mjs:201`–`:203` (41 lines, Loop step 2) and `test/e466-wave-done.test.mjs:198` (Notify sentence) unaffected; `test/e469-install-path.test.mjs:163`–`:168` still finds `scripts/conductor.mjs` (line 10's head is unchanged); `test/e466-prompt.test.mjs:175` (line 14 text) unaffected. The conductor SOP is in no compose golden and no `test/context-budget.test.mjs` cap.
  - Code scans: `test/error-code-contract.test.mjs` (tools/*.ts token scan — see Implementation notes); no new `tools/*.ts` file, so no CLAUDE.md Layout row and no `test/lane-paths.test.mjs` change (E485's).
- External references (Resource Audit): none — the ticket names only in-repo paths; `external_refs` omitted.
- No open question, no option for the human to choose, no needs-human-ruling item.

### Expected red tests under this change
| file | test | why | column | cleared by |
|---|---|---|---|---|
| `test/e488-*.test.mjs` (4 new files) | every scenario test | behaviour not built yet | allowed | T-E488-05, T-E488-06, T-E488-07 |
| `test/e476-origin-main-reads.test.mjs` | S3 (after the T-E488-04 re-pin) | SOP line 10 not yet changed | allowed | T-E488-07 |
| `test/e466-prompt.test.mjs` | S2 `sop === SOP_EXPECTED` (after the fixture re-pin) | SOP line 10 not yet changed | allowed (via the owned fixture; the test file needs no edit) | T-E488-07 |
| `test/e466-window-state.test.mjs` | S3 bad-argv usage check (after the T-E488-01 harness re-pin) | `CONDUCTOR_USAGE` not yet changed; interim only, between the qa and sr hops — the file itself is never edited and is green at the end | forbidden (read-only; turns red only through the allowed harness re-pin) | T-E488-05 |

All four rows go into `qa_reports/expected-red_e487-conductor-target.txt`. At the end of the chain no file is red; no forbidden-column file needs an edit.

### PM probe result
`node scripts/test-lock.mjs -- npm test` on the base (`4fc96817`, before any E488 change): exit 0, `# tests 5098`, `# pass 5096`, `# skipped 2`, `# fail 0`, `# cancelled 0`. Red tests per file on the base: none.

## Gate Summary
- Visual State-Count / Geometric-Density: not applicable (no design file, mode no-design).
- Parallel-Lane Cut: not applicable — one ticket, one feature, inside an existing fan-out lane.
- Scope Decision: `single-feature` (one ticket, one source module plus its script and one SOP line, one chain).
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none — the ticket's Copy, Scenarios and rulings R4/R5/R22 decide every behaviour; the run shape, the location-rule split and the CLI pre-read change are interface details forced by the ticket's signatures and S5, fixed above.
- Cut-Approval: batch lane, manifest tier — the coordinator attests after the integrator's mailbox pre-review; this PM does not set `cut_approved`.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E488-01 | qa-engineer: write `test/e488-conductor-target.test.mjs` for S1 (`--target dev` on a `dev`-only remote: `target dev (given)`, window opens, state `target` `dev`), S2 (remote HEAD `dev`: `target dev (origin default branch)`), S3 (`--target nope`: `out.refused-fetch`, no window, no state, exit 1), S11 (no state, manifest `target: dev` on `origin/dev`: `target dev (manifest)`, fetches `dev`, state `dev`; no line: `target main (manifest)`) and the argv boundary (usage via harness `USAGE`); re-pin harness `USAGE` to `usage`; red on the base, listed in `qa_reports/expected-red_e487-conductor-target.txt` (~240 lines) | none | 3 | `test/e488-conductor-target.test.mjs`, `test/fixtures/e466/harness.mjs` | — |
| T-E488-02 | qa-engineer: write `test/e488-wave-done-target.test.mjs` for S4 (run target `dev`, manifest + `waveDoneAt: pr-open` only on `origin/dev`: manifest accepted, `pr-open` applied), S6 (`artifacts: local`, `pr-open` only in the primary: `pr-open` applied), S7 (manifest `target: release/2.3`, run `dev`: integrator open, reply names `fact.target`, exit 1), S8 (state without `target` at `integrator-open`: `state` and `wave-done` as before, on `main`); red on the base, appended to the expected-red manifest (~230 lines) | T-E488-01 | 2 | `test/e488-wave-done-target.test.mjs` | — |
| T-E488-03 | qa-engineer: write `test/e488-read-location.test.mjs` for S5 (`artifacts`+`knowledge` local, untracked manifest, run `dev`: `open --manifest` and a wave-done report accept it; manifest removed: `out.refused-not-in-primary`) and S12 (`listConductorDir` on `.current/history/2026-11`: `["a", "b"]` under `artifacts: repo`, `["c"]` under `local`, `[]` when absent; plus `readConductorFile` text / `undefined` / directory-as-absent); red on the base, appended to the expected-red manifest (~200 lines) | T-E488-02 | 2 | `test/e488-read-location.test.mjs` | — |
| T-E488-04 | qa-engineer: write `test/e488-sop-reads.test.mjs` for S9 (line 10 from `**Where it reads**:` is `sop.where-it-reads`, prefix unchanged, 41 lines, no bare ticket id); re-pin `test/e476-origin-main-reads.test.mjs` S3 constants and line 10 of `test/fixtures/e466/skill-conductor.expected.md`; append e476 S3, e466-prompt S2 and e466-window-state S3 (interim) to the expected-red manifest; record the S10 command (~80 lines) | T-E488-03 | 4 | `test/e488-sop-reads.test.mjs`, `test/e476-origin-main-reads.test.mjs`, `test/fixtures/e466/skill-conductor.expected.md` | — |
| T-E488-05 | sr-engineer: target and state — `ConductorState.target` (absent reads `main`), `CONDUCTOR_USAGE` + `scripts/conductor.mjs` usage comment, argv `--target`, no CLI pre-read for `--manifest`, `open --record` target resolution (`--target`, `ls-remote --symref`, `main`) with `out.target` and the fetch, `open --manifest` target from state or manifest line with `out.target-manifest`, `out.refused-fetch` per branch (S1, S2, S3, S8 state, S11); `npm run build`; commit; T-E488-01 tests and the harness-USAGE row green (~130 lines) | T-E488-04 | 4 | `tools/conductor.ts`, `scripts/conductor.mjs`, `dist/tools/conductor.*` | — |
| T-E488-06 | sr-engineer: read helpers and wave-done — exported `readConductorFile` / `listConductorDir` / run type with the location rule, replace every `origin/main` read (`open --manifest` presence, report manifest, next-wave list, `waveDoneAt`) with the helper on `origin/<target>`, `out.refused-not-on-target` / `out.refused-not-in-primary`, `fact.target` first in the facts list (S4, S5, S6, S7, S8 wave-done, S12); `npm run build`; commit; T-E488-02 and T-E488-03 tests and e476 S1/S2/S4 green (~150 lines) | T-E488-05 | 3 | `tools/conductor.ts`, `dist/tools/conductor.*` | — |
| T-E488-07 | sr-engineer: SOP — `content/skill-conductor.md` line 10 in place, text from `**Where it reads**:` to the line end becomes `sop.where-it-reads`, 41 lines kept (S9); `npm run build`; commit; the S10 command green, then the full suite on a clean tree (~2 lines) | T-E488-06 | 1 | `content/skill-conductor.md` | — |
