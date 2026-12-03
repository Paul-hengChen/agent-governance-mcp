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

## Round 2 — APPROVED — by code-reviewer

covers: T-E488-01, T-E488-02, T-E488-03, T-E488-04, T-E488-05, T-E488-06, T-E488-07

## Summary
- Changes since round 1 (`57f99395..HEAD`): qa appended S13 under `## Added during build` and added test `E488 S13` (0ee43d36). sr changed `fetchOriginTarget` to `git fetch -q -- origin <branch>` in `tools/conductor.ts` and `dist/tools/conductor.{js,d.ts}` (7797221b). The rest is lane bookkeeping (state, expected-red manifest entry, tests notes).
- The round-1 `required` security finding is fixed. I re-ran my round-1 reproduction against the built `dist/`: nothing runs.
- Negative control on a copy outside the worktree, with only the `--` removed from `dist/tools/conductor.js`: the reproduction creates the marker file again, and `E488 S13` fails. Each of its three paths (manifest `target:` line, state `target` at wave-done, server-named HEAD) also fails on its own when the other paths are cut out of the test.
- No regression in the feature diff `4fc96817..HEAD`. Everything approved in round 1 still holds.
- Verdict: APPROVED.

## AC Completeness
Same as round 1, plus S13:
- S1–S12 — implemented — unchanged since round 1 (see the Round 1 AC list). The only source change since then is the fetch argv.
- S13 — implemented — tools/conductor.ts `fetchOriginTarget`, `git(["fetch", "-q", "--", "origin", branch], primary)`. Every target source goes through this one call: argv, the manifest `target:` line, the state `target` at wave-done, and the server-named HEAD.

## Correctness
- Round-1 finding: **resolved**. Reproduction over the e466 harness against the committed `dist/`: a manifest line `target: --upload-pack=touch${IFS}<dir>/PWNED;git-upload-pack`, no state file, then `open --manifest <m> --wave 2`. Result: exit 1, no marker file, no window, no state file. Output: `target <payload> (manifest)`, then one err line, `conductor: refused — git fetch origin <payload> failed: fatal: couldn't find remote ref <payload>`. This is the existing `out.refused-fetch` copy.
- Test S13 (test/e488-conductor-target.test.mjs): one test on the public CLI. Each path asserts that the marker is absent. The manifest path also checks exit 1, exactly one err line with the `out.refused-fetch` prefix plus a reason, no window and no state. The state path checks exit 1, the `out.refused-fetch` line, no `/exit` written, no next window, and the state left at `integrator-open` wave 1. The server-HEAD path asserts only the security property, which is all the scenario decides. It fails without the fix, on every path.
- Batch rules: since round 1, the ticket changed only by appending S13 under `## Added during build`, with its Given/When/Then, a `Verification:` line and an `Added:` line. The Verification title matches the test title in the file exactly. The ticket's diff over the whole feature touches only the Verification lines and that section. The new expected-red entry is cleared (see the judge report).
- The sr audit of the other git calls holds. `cat-file blob origin/<t>:<k>` and `ls-tree -z --name-only origin/<t> -- <dir>/` take arguments that always start with `origin/`. `ls-remote --symref origin HEAD`, `rev-parse --git-common-dir` and `worktree list --porcelain` take no target.
- No other findings.

## Quality
- No findings. The added comment (`` `--` ends option parsing: ... ``) says why in one line. The JSDoc matches the new argv. The `out.refused-fetch` copy is unchanged: it still prints `git fetch origin <branch>`, the user-facing string from the ticket, not the literal argv. That is correct.
- Comment check (5d): the comments added since round 1 are short and contain no absolute paths. The test payload builds its marker path at run time.

## Architecture
- No change. The fix is inside the one fetch helper, and nothing outside it changed.

## Security
- The round-1 `required` finding is resolved (see Correctness).
- **Integrator consistency check (E487 lane-launch, report only, not an E488 finding):** the E487 reviewer found that `tools/lane-launch.ts` does not refuse a `target:` (or `base:`) value starting with `-`. That value reaches `git rev-parse --verify --quiet <ref>^{commit}` (lane-launch.ts:531) and, through `checkLaneAncestry`, `git merge-base --is-ancestor <branch> <ref>` (tools/join-precondition.ts:37), neither with `--`. My view: E487's "not exploitable" judgement **still holds**, for these reasons:
  1. Neither subcommand has an option that runs a command or names a program. git 2.50.1 probe: `rev-parse --verify --quiet "<v>^{commit}"` exits 1 with empty output for `--all`, `--since=yesterday`, `--upload-pack=...`, `--git-dir=...`, `--show-toplevel` and `--prefix=docs/`. The `^{commit}` suffix means the value never matches an option exactly, and with `--verify` an unmatched value is refused. So `baseSha` falls back to the raw string, which feeds only into prompt text and `--base` (refused by agc-init for a leading `-`).
  2. `merge-base --is-ancestor HEAD <v>` exits 129 for `--octopus`, `--independent`, `--all`, `--fork-point` and `-a`. The mode options conflict with `--is-ancestor`, or the positional count is wrong. Exit 129 is mapped to `{isAncestor: false, error}`, so a dependency reads as not met (fails closed), never falsely met.
  3. A real branch name cannot start with `-` (`git check-ref-format --branch -x` exits 128). So refusing such a value costs no legitimate use.
  4. The conductor adds no new path into lane-launch: since this fix, the conductor's `open` and `wave-done` fetch the target first and refuse a `-`-leading value with `out.refused-fetch` before any window, integrator or lane launcher starts.
  
  Recommended (integrator's call; not part of this round): for defence in depth and consistency with E488, add `--end-of-options` to those two argvs, or refuse a leading `-` when the manifest is parsed. This does not make any E488 scenario fail.

## Performance
- No findings. The argv gains one element, with no other change.

## Verdict
APPROVED — the round-1 security defect is fixed in the single fetch helper and proven by S13 (red without the fix, green with it); S1–S13 pass, the full suite is green, and no regression appears in the feature diff.
