# Review — T-E488-07 (feature e487-conductor-target, ticket docs/tickets/E488.md)

covers: T-E488-01, T-E488-02, T-E488-03, T-E488-04, T-E488-05, T-E488-06, T-E488-07

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
- Diff `4fc96817..HEAD`: the conductor's run gets one target branch (`--target`, else the server-named origin HEAD, else `main`), stored in the state file; every fetch and remote read follows `origin/<target>`; new exported read helpers (`readConductorFile`, `listConductorDir`, `ConductorRun`) pick the primary checkout for files git does not track; wave-done adds `fact.target`; SOP line 10 rewritten in place.
- Files stay inside the ticket's allowed paths plus lane bookkeeping (`.current/e487/**`, `qa_reports/`, the spec, the ticket's verification lines). The forbidden tests (`test/e466-window-state.test.mjs`, `test/e474-question-relay.test.mjs`, `test/fixtures/e443b/**`) are untouched.
- The tests are sound and cover S1–S12. The targeted suites pass: 48/48.
- One `required` security finding. A manifest's `target:` line, or a branch name the origin server sends, reaches `git fetch` as an option, and I ran an arbitrary command through it (repro below). The diff introduced this path: before it, the fetch argument was always the literal `main`.
- Verdict: CHANGES_REQUESTED (test defect plus implementation defect). Route: qa-engineer.

## AC Completeness
The spec's AC section defers to the ticket (`Ticket: docs/tickets/E488.md`, S1–S12):
- S1 — implemented — tools/conductor.ts `openTargetBranch` / `conductorOpen` (target printed, then fetch, then window, state `target`)
- S2 — implemented — tools/conductor.ts `resolveOriginDefault` (`ls-remote --symref origin HEAD`, fallback lines)
- S3 — implemented — tools/conductor.ts `conductorOpen` fetch refusal before `ensureConductorMailbox` / `driver.open`; argv guard in `parseConductorArgv`
- S4 — implemented — tools/conductor.ts `conductorWaveDone` (fetch `state.target`, `manifestIn`, `resolveConductorWaveDoneAt`, `nextWave` through the helper)
- S5 — implemented — `conductorReadSide` + `readConductorFile` primary side; `runConductorCli` no longer pre-reads `--manifest`; `refusedNotInPrimary`
- S6 — implemented — `resolveConductorWaveDoneAt` reads the config through `readConductorFile`
- S7 — implemented — `factTarget` pushed first into `facts`
- S8 — implemented — `isStoredState` accepts an absent `target`; `readConductorState` normalises it to `DEFAULT_TARGET`; `stateLine` unchanged
- S9 — implemented — content/skill-conductor.md line 10 (41 lines, prefix byte-identical)
- S10 — implemented — S10 command green (see the judge report)
- S11 — implemented — `openTargetBranch` manifest branch + `targetManifest`; silent with a recorded run
- S12 — implemented — `listConductorDir` (`ls-tree -z --name-only origin/<t> -- <dir>/`, prefix stripped, sorted; `readdirSync` on the primary side)

## Correctness
- **required (security, implementation + test defect): a branch name shaped like an option reaches `git fetch` as an option.** `tools/conductor.ts` `fetchOriginTarget` runs `git(["fetch", "-q", "origin", branch], primary)`. git's option parser takes options after positionals, so a `branch` starting with `-` is read as a fetch option. Only the argv path is guarded (`parseConductorArgv`, with the comment "A target starting with `-` would reach `git fetch` as an option"). Two other sources reach the same call unguarded:
  1. `openTargetBranch`, `open --manifest` with no recorded run: `parseManifest(readText(target.manifest)).target`. E487's `TARGET_RE` is `/^target:\s*(\S+)\s*$/`, so any non-space token passes. The value is then saved as `state.target` and fetched again at every wave-done.
  2. `resolveOriginDefault`: `/^ref: refs\/heads\/(\S+)\tHEAD$/m` over text the origin server controls.

  Repro (run by the reviewer against the committed `dist/` over the e466 harness: real git, a bare local `origin`): a manifest line `target: --upload-pack=touch${IFS}<dir>/PWNED;git-upload-pack` followed by `open --manifest <m> --wave 2`. The command ran and created `PWNED`. The fetch itself succeeded, and the open was refused only afterwards, by the presence check (`... is not on origin/--upload-pack=...`). With a local or `file://` remote, `--upload-pack` runs through a shell on this machine. The tests miss this case: S3's argv boundary list covers `--target -x` and `--target --upload-pack=...` on the command line only.

  Expected behaviour, already decided by the spec's argv boundary ("so it can never reach `git fetch` as an option") and by the existing copy: no target value from any source (state, manifest line, server HEAD) is ever passed to git as an option. Such a value is refused through `out.refused-fetch` (`git fetch origin <branch> failed: <why>`): no command runs, no window opens, no state is written, exit 1. One verified fix keeps every existing string: end option parsing before the positionals, `git fetch -q -- origin <branch>` or `git fetch -q origin -- <branch>`. With it, git 2.50 answers `fatal: couldn't find remote ref --upload-pack=...` (exit 128) and runs nothing. Rejecting `-`-leading names before the fetch also works, but it needs care so the refusal copy stays within the ticket's strings. `cat-file blob origin/<t>:<k>` and `ls-tree ... origin/<t>` are safe, because their argument starts with `origin/`.

  Route: qa-engineer appends this case under `## Added during build` (with its `Added:` line and verification line) and writes the test, covering at least the manifest-line path, and the server-HEAD path if a fake server HEAD is feasible. Then sr-engineer fixes `fetchOriginTarget`.
- No other findings. Checked: already-open refusal before target resolution (no target printed, no fetch); `load` before fetch on `--manifest`; `insideKey` normalisation (`../`, absolute, `.`, trailing `/`); `cat-file blob` makes a tree read as absent; `ls-tree -z ... --` with the `/`-filter returns direct children only; `isStoredState` rejects `target: ""`; next-wave `open` from wave-done goes through the recorded target silently.

## Quality
- No findings. Old exports (`MAIN_REF`, `fetchOriginMain`, `readOnMain`, `resolveWaveDoneAtOnMain`, `refusedNotOnMain`) have no remaining importer in `tools/`, `scripts/`, `bin/` or `dist/`. `test/e476-origin-main-reads.test.mjs` keeps only its own local `refusedNotOnMain` literal, which stays byte-identical on target `main`. No new UPPER_SNAKE identifier has a gate-code shape (`DEFAULT_TARGET` is fine). Strict types throughout: `ConductorRun.config` is a structural subset of `WorkspaceConfig`, and `StoredState` keeps the on-disk shape separate from the normalised one.
- Copy audit (5a), against the ticket's Copy / Strings: `usage` = `CONDUCTOR_USAGE` = the `scripts/conductor.mjs` Usage comment = harness `USAGE`. `out.target` (3 variants, `DASH` = em dash), `out.target-manifest`, `out.refused-fetch`, `out.refused-not-on-target`, `out.refused-not-in-primary` and `fact.target` match verbatim. `sop.where-it-reads` is verbatim on line 10, with the text before it unchanged and 41 lines. No unlisted user-facing string.
- Comment check (5d): the added comments are short and say why (`§B2` block, `cat-file blob` tree note, CLI no-pre-read note, argv guard). No repo-only path or bare ticket id in `content/skill-conductor.md`. No absolute local path in the diff or the evidence files.

## Architecture
- No architecture spec (the spec says none is needed). The helper signatures match the spec exactly (`readConductorFile(primary, key, git, run)`, `listConductorDir(primary, dir, git, run)`, exported `ConductorRun`). There is one location rule (`conductorReadSide`) behind both helpers, and `target` is not on the `state` output line. Fits.

## Security
- **required**: argument injection into `git fetch` through the manifest `target:` line and the server-named HEAD. See Correctness for the repro and the fix direction.
- All git calls use argv arrays (no shell). The other remote-read arguments are prefixed with `origin/`, and keys are confined to the primary by `insideKey`.

## Performance
- No findings. Each run adds one `ls-remote` (`open --record` without `--target`) and replaces `git show` with `cat-file blob`; reads are still one process per file, the same as the base. `listConductorDir` is one `ls-tree` call or one `readdirSync`.

## Verdict
CHANGES_REQUESTED: a manifest or server-supplied branch name starting with `-` is passed to `git fetch` as an option, which allows command execution (reproduced). It needs an added-during-build test (qa-engineer) and a fix in `fetchOriginTarget` (sr-engineer).

### sr-engineer reply (round 1)
- Fixed in 7797221b: `fetchOriginTarget` runs `git fetch -q -- origin <branch>`, so no target from argv, a manifest `target:` line, the state file or the server-named HEAD is ever parsed as a fetch option. A failed fetch keeps the existing `out.refused-fetch` text. No new string. E488 S13 is green.
- Other git calls in `tools/conductor.ts` that take the target: `cat-file blob origin/<t>:<k>` and `ls-tree -z --name-only origin/<t> -- <dir>/` always start with `origin/`, and `ls-tree` already has `--` before the path. `ls-remote --symref origin HEAD`, `rev-parse --git-common-dir` and `worktree list --porcelain` take no target. Nothing else needed changing.
- Runs: targeted suites 29/29. Full suite on the committed clean tree (f0cdaf93): 5108 pass, 2 skipped, 0 fail out of 5110.
