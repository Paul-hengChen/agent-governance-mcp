# Review — T-E493-04 (feature e487-launcher-precheck, ticket E493)

covers: T-E493-01, T-E493-02, T-E493-03, T-E493-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- `open` now runs the lane launcher's config and host checks before anything else it does. This is the new `ConductorDeps.launcherChecks(primary)` seam. It is wired in `createConductorHostDeps` to the exported `launcherRefusals(primary, createHostDeps())`. On any reason, `open` prints one `conductor: refused — the lane launcher would refuse: <reason>[<fix>]` line per reason to stderr and exits 1.
- The SOP's Loop step 1 (`content/skill-conductor.md` line 14) gains `sop.precheck` after one space. The file is still 41 lines and is byte-identical to the re-pinned fixture.
- Tests: the new `test/e493-launcher-precheck.test.mjs` covers S1–S5. The harness `makeDeps` stubs the seam to `() => []`. The forbidden tests `test/e466-window-state.test.mjs`, `test/e474-question-relay.test.mjs` and `test/e466-prompt.test.mjs` were not edited.
- Scope: `tools/conductor.ts`, `dist/tools/conductor.*`, `content/skill-conductor.md` and the allowed test paths, plus lane bookkeeping (`.current/e487/`, spec, `qa_reports/`, and the ticket's `Verification:` lines). `tools/lane-launch.ts`, `tools/config.ts` and `scripts/` are unchanged.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented. `tools/conductor.ts:222-227` (`launcherRefusals`) and `:448-453` (the refusal in `conductorOpen`). The tier fix is in `LAUNCHER_FIX` at `:56-59`.
- S2 — implemented. The host reasons come from the launcher's own `hostRefusals({ primary, laneWorktrees: [] }, host)` at `tools/conductor.ts:226`. Nothing is appended to the fallbackModel / trust / autoContinue reasons: `LAUNCHER_FIX` has entries only for `refusedTier` and `refusedIterm`.
- S3 — implemented. The check sits in `conductorOpen`, which serves `open --manifest --wave` and the wave-done next-wave path (`tools/conductor.ts:609`) as well as `open --record`.
- S4 — implemented. With `[]` the code falls through to the unchanged open path (`tools/conductor.ts:454` onward).
- S5 — implemented. `content/skill-conductor.md:14` is the old text, one space, then `sop.precheck`. The file has 41 lines.
- S6 — implemented. The verification command passes 17/17 (see the judge report).

## Correctness
No required findings.
- **Order**: the check runs after `load()` (a read only) and after the already-open refusal. It runs before `openTargetBranch` (the `target …` line), `fetchOriginTarget`, `ensureConductorMailbox`, `driver.open` and both `save()` calls (`tools/conductor.ts:441-475`). The conductor writes no setting or config file. `launcherRefusals` only reads through `loadConfig` and `hostRefusals`.
- **Tier predicate**: the restated predicate `loadConfig(primary).cutApprovalAutoTier?.manifest !== true` (`tools/conductor.ts:225`) equals the launcher's `config.cutApprovalAutoTier?.manifest !== true` (`tools/lane-launch.ts:266`). It reads the same config, `loadConfig(ctx.primary)` (`tools/lane-launch.ts:624`), which is the primary's working tree. It emits the launcher's exported `OUT.refusedTier` text.
- **Host check**: the host check runs with the primary checkout and `laneWorktrees: []`, as the ticket's Copy requires. The launcher runs its host check only when its manifest phase is clean. The conductor reports the tier and host reasons together, which matches the ticket's "refuses, naming each reason". The manifest checks stay with the launcher.
- **Copy audit (5a)**:
  - `refusedLauncher` builds `the lane launcher would refuse: ${reason}${fix}` inside the existing `refused()` wrapper (`conductor: refused — `), so the line holds `out.refused-launcher` verbatim.
  - Both fix strings match the ticket byte for byte (`tools/conductor.ts:57-58`).
  - The reason texts are imported from the launcher, not copied.
  - `sop.precheck` matches verbatim.
  - No user-facing string outside the spec was added.
- **Tests (step 4 / 4a)**:
  - Every automatable scenario has one test, with the full title named in its verification line. Each test drives the public CLI core (`runConductorCli`) with the real exported check over a stand-in host.
  - The S1 and S3 assertions are exact, and S2 checks exact text, the file name, the ending and line order. Every refusal case also asserts no window, no state file, no mailbox and an unchanged working tree. They are not loose.
  - The S1 boundary values and the S2 multi-reason ordering extend behaviour the ticket already decides (the `!== true` predicate; fixes only for tier and iTerm2). They are fine without an Added-during-build entry.
  - Line coverage is not measured by the repo tooling.
- **Negative control** (copy outside the worktree; see the judge report): the base build fails S1–S5. Disabling the refusal branch fails S1–S3. Dropping the fix append fails S1–S3.
- `recommended`: no test pins that the check comes before the `target …` line and the fetch. The tests do pin before the mailbox, window and state write. The code order is correct, as shown above.
- `recommended`: the production wiring `launcherChecks: (primary) => launcherRefusals(primary, createHostDeps())` (`tools/conductor.ts:758`) has no test of its own. It is one line and type-checked, and the ticket does not require a test for it.

## Quality
- Naming and structure fit the surrounding `CONDUCTOR_OUT` / `ConductorDeps` conventions. Strict typing holds: `Pick<LaunchDeps, "itermInstalled" | "host">` and `ReadonlyMap<string, string>`. A rebuild of `tools/conductor.ts` matches the committed `dist/tools/conductor.js` and `.d.ts` byte for byte.
- `optional`: `LAUNCHER_FIX` (`tools/conductor.ts:55-59`) sits between `const DASH` and `const orDash`, which separates two related one-liners. Report only.
- Comment check (5d): the new comments in `tools/conductor.ts` and the harness say what and why and carry no ticket id in shipped code. `agc check — comments` flags `test/e493-launcher-precheck.test.mjs:1` (long-block, 13 lines). I kept it: it is a test-file header that maps the scenarios and states the R15 rationale, the same shape as the lane's earlier test headers, and the check is advisory.
- Hygiene: the `content/skill-conductor.md` addition cites no repo-only path or ticket id, and `test/e234-hygiene-scan.test.mjs` is green.

## Architecture
No `specs/e487-launcher-precheck-architecture.md`. The change fits the spec's *Behaviour fixed by the ticket*:
- one deps seam;
- the real check is exported from `tools/conductor.ts`;
- the launcher's exported text and `hostRefusals` are reused;
- the tier predicate is restated locally because `tools/lane-launch.ts` is outside allowed paths, as the integrator accepted;
- nothing runs when `createConductorHostDeps()` is constructed.

## Security
No findings. The new code reads JSON config and settings files through the launcher's existing readers and shells out to nothing new. Paths come from the primary checkout and the host deps, not from user input. No secrets.

## Performance
No findings. `open` makes one extra config read and a few small settings-file reads. No loop or hot path changed.

## Verdict
APPROVED. All six scenarios are met and verified. The tests fail without the change and pass with it. The copy is verbatim and the scope is within the allowed paths. A full suite run on the clean committed tree passed with 0 failures.
