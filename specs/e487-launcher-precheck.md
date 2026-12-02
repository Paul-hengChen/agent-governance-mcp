# e487-launcher-precheck

## Problem Statement
The lane launcher refuses a whole run when `cutApprovalAutoTier.manifest` is not `true` in the primary checkout's
`.current/.config.json`, or when a host condition fails (no iTerm2, no trust entry for the primary checkout, a
settings file setting `autoContinueAtUsageLimit` or `fallbackModel`). The conductor checks none of this, so an
adopting repository found the refusal only after an integrator had planned a whole wave and then ran the launcher.
E493 (ruling R15) makes the conductor run the launcher's config and host checks before it opens any integrator
window, refuse with one line per reason that names the fix, never change a setting, and leave the manifest checks
with the launcher (the first wave has no manifest yet). The conductor SOP's Loop step 1 says so.

## User Stories
- As the human running a conductor, I want `open` to refuse before any window opens when the launcher would refuse, so that no integrator plans a wave the launcher will not start.
- As the human running a conductor, I want each refusal line to name the reason and its fix, so that I can fix the setting myself before I run `open` again.
- As the human running a conductor, I want later waves guarded by the same checks, so that a setting changed between waves is caught before the next integrator opens.
- As an adopter whose checks all pass, I want `open` to behave exactly as before, so that nothing changes when the launcher would start.

## Acceptance Criteria
Ticket: docs/tickets/E493.md

Scenarios: S1, S2, S3, S4, S5, S6 (no `## Added during build` section; the cut adds none).

| scenario | qa task | sr task | proof (verbatim from the ticket's verification line, or the qa test) |
|---|---|---|---|
| S1 missing tier refuses before any window | T-E493-01 | T-E493-03 | `test/e493-launcher-precheck.test.mjs` S1 |
| S2 host refusal (`fallbackModel`) refuses before any window | T-E493-01 | T-E493-03 | `test/e493-launcher-precheck.test.mjs` S2 |
| S3 later wave (`open --manifest --wave 2`) guarded too | T-E493-01 | T-E493-03 | `test/e493-launcher-precheck.test.mjs` S3 |
| S4 every check passing opens as today | T-E493-01 | T-E493-03 | `test/e493-launcher-precheck.test.mjs` S4 |
| S5 SOP line 14 holds `sop.precheck` | T-E493-01 | T-E493-04 | `test/e493-launcher-precheck.test.mjs` S5 |
| S6 conductor suites stay green | T-E493-02 (re-pins, records the command) | T-E493-04 | `node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e466-window-state.test.mjs test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs` |

New qa test file: `test/e493-launcher-precheck.test.mjs` (one file; S1–S5). S6 uses the command in its
verification line.

Owned fixtures re-pinned by qa (T-E493-02):
- `test/fixtures/e466/harness.mjs` — `makeDeps` gains the one new seam as a stand-in that passes (returns no
  reason), so every harness-based test (including the forbidden `test/e466-window-state.test.mjs` and
  `test/e474-question-relay.test.mjs`) is unchanged.
- `test/fixtures/e466/skill-conductor.expected.md` — line 14 becomes the original line 14 + one space +
  `sop.precheck`; no other line changes (keeps `test/e466-prompt.test.mjs` S2's byte compare against the SOP).

### Behaviour fixed by the ticket (for qa and sr; restated from Context and Copy, not new)
- **Seam (one)**: `ConductorDeps` gains `launcherChecks: (primary: string) => string[]` — the launcher's refusal
  reasons for this primary, verbatim launcher text, `[]` when every check passes. Nothing else in `ConductorDeps`
  changes.
- **Real check**: exported `launcherRefusals(primary: string, host: Pick<LaunchDeps, "itermInstalled" | "host">): string[]`
  in `tools/conductor.ts`, in the launcher's order: config first, then host.
  - Config: `loadConfig(primary)` (the primary checkout's working-tree `.current/.config.json`, as the launcher
    reads it — not the `origin/<target>` read path); `cutApprovalAutoTier?.manifest !== true` → the launcher's
    exported `OUT.refusedTier` text. `tools/lane-launch.ts` exports that text but not the tier predicate alone
    (it lives inside `manifestRefusals`, which also runs the manifest checks R15 leaves with the launcher), so the
    conductor restates the one-line predicate and reuses the exported text. `tools/lane-launch.ts` is not changed.
  - Host: the launcher's exported `hostRefusals({ primary, laneWorktrees: [] }, host)` — the primary checkout and
    no lane worktrees.
  - `createConductorHostDeps()` wires `launcherChecks: (primary) => launcherRefusals(primary, createHostDeps())`;
    nothing runs at construction (`test/e466-rotation.test.mjs` builds the host deps only to inspect the driver).
- **Where**: in `conductorOpen`, after the state file is read and the already-open refusal, before the target
  branch is chosen (no `target …` line), before the fetch, before `ensureConductorMailbox`, before any window opens
  and before any state write. `open --record`, `open --manifest --wave <n>` and the `wave-done` path that calls
  `conductorOpen` for the next wave all pass through it.
- **Refusal**: any reason → for each reason, in order, one line to `deps.err` through the existing
  `CONDUCTOR_OUT.refused(...)` wrapper, so the full line is `conductor: refused — the lane launcher would refuse: <reason>[<fix>]`
  (it holds `out.refused-launcher`); exit 1; no window opens, no state file, no mailbox written. `<fix>` is
  appended only to the tier reason and the iTerm2 reason (Copy below); the trust, `autoContinueAtUsageLimit` and
  `fallbackModel` reasons already end with the launcher's own fix and get nothing appended — so S2's line ends with
  the launcher's `refusedFallback(<file>)` text verbatim (`<file> sets fallbackModel; remove it (a lane never
  switches its role's model)`).
- **Pass**: `[]` → `open` runs exactly as before this change (S4).
- The conductor never writes a settings or config file (R15).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| out.refused-launcher | `refused — the lane launcher would refuse: <reason>` — one line per reason; `<reason>` is the launcher's own refusal text, verbatim | docs/tickets/E493.md Copy / Strings |
| out.refused-launcher fix (tier) | `; fix: the human sets "cutApprovalAutoTier": { "manifest": true } in .current/.config.json — the conductor never sets it` | docs/tickets/E493.md Copy / Strings |
| out.refused-launcher fix (iTerm2) | `; fix: install iTerm2 — the launcher opens lane windows only there` | docs/tickets/E493.md Copy / Strings |
| sop.precheck | `Before any window opens, \`open\` runs the lane launcher's config and host checks and refuses with each reason; pass them on to the human and stop.` — appended after one space to the end of `content/skill-conductor.md` line 14 (Loop step 1) | docs/tickets/E493.md Copy / Strings |

Launcher reason texts reused by import (`OUT` of `tools/lane-launch.ts`, unchanged): `refusedTier`
(`cutApprovalAutoTier.manifest is not true in .current/.config.json`), `refusedIterm`
(`iTerm2 is not installed; only iTerm2 is supported`), `refusedTrust`, `refusedAutocontinue(file)`,
`refusedFallback(file)`.

S1's full expected text: `refused — the lane launcher would refuse: cutApprovalAutoTier.manifest is not true in .current/.config.json; fix: the human sets "cutApprovalAutoTier": { "manifest": true } in .current/.config.json — the conductor never sets it`.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- What the integrator does when the launcher refuses later (E494, wave 2 lane e486).
- Repositories with no remote (E490, wave 2 lane e490 — it appends to the same SOP line 14 and adds its own seam).
- The launcher's manifest checks (no-wave, validation, no-human, same-wave), which stay with the launcher (R15).
- Any change to `tools/lane-launch.ts`, `scripts/conductor.mjs` or `scripts/lane-launch.mjs`.
- Changing or writing any setting or config file.
- Any `state` line change, any new state field, any new error code.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): integrator / release-engineer.

## Dependencies / Prerequisites
- E487, E488 (`a030a0a5`) and E485 (`2cc2c0c8`) PASSed on this branch; `tools/conductor.ts` already imports
  `loadConfig`, `OUT as LAUNCH_OUT` and `createHostDeps`.
- Ruling R15 (`docs/discussions/2026-11-30-conductor-launcher-precheck.md`) is settled and not reopened.
- `tools/lane-launch.ts` exports used as-is: `OUT` (`refusedTier`, `refusedIterm`, `refusedFallback`, …),
  `hostRefusals(ctx: { primary; laneWorktrees }, deps: Pick<LaunchDeps, "itermInstalled" | "host">)`,
  `createHostDeps()`, type `LaunchDeps` / `HostPaths`.
- No `design/<feature>.md`; mode no-design; Visual Structural Assertions omitted.
- Allowed paths (ticket): `tools/conductor.ts`, `dist/tools/conductor.*`, `content/skill-conductor.md`,
  `test/e493-*.test.mjs`, `test/fixtures/e466/harness.mjs`, `test/e466-prompt.test.mjs`,
  `test/fixtures/e466/skill-conductor.expected.md`. All inside the e487 row's `擁有` cell of
  `specs/fanout-conductor-precheck.md`. `test/e466-prompt.test.mjs` is expected to need no edit.
- SOP: line 14 edited in place; the file stays 41 lines. The E493 test asserts line 14 *contains* the original
  line text + one space + `sop.precheck` (once), not the line end — wave-2 E490 appends to the same line.
  `test/e474-question-relay.test.mjs` (forbidden) pins 41 lines and the Loop step 2 line end;
  `test/e488-sop-reads.test.mjs` and `test/e476-origin-main-reads.test.mjs` pin line 10; none of them is touched by
  a line-14 append. `content/**` ships to adopters: `sop.precheck` carries no repo-only path, no bare ticket id and
  no `Task` word.
- qa setup hints (prior art, read-only): `makeEnv` / `makeDeps` / `cli` from `test/fixtures/e466/harness.mjs`.
  S1–S4 override `h.deps.launcherChecks` with `(p) => C.launcherRefusals(p, standIn)`, where `standIn` is
  `{ itermInstalled: () => true, host: { claudeJson, userSettings, managedSettings, managedDropInDir } }` under the
  case's temp dir; `claudeJson` holds `{ "projects": { "<primary>": { "hasTrustDialogAccepted": true } } }` for a
  passing trust check; managed paths that do not exist pass. The tier comes from `makeEnv({ config })`
  (`{ cutApprovalAutoTier: { manifest: true } }` to pass; absent to fail). S2's stand-in user settings file holds
  `{ "fallbackModel": "x" }`. S3 needs a run whose `open --manifest <manifest> --wave 2` reaches the check (no
  state, or a state not open) with a config without the tier.

### PM probe (2026-12-02, tree at `2cc2c0c8` + uncommitted `.current/e487/` bookkeeping)
- Baseline full suite (`node scripts/test-lock.mjs -- npm test`), one run on the unchanged tree: `5113/5115`
  passed, 0 failed, 2 skipped, 0 cancelled, exit 0, about 575 s. No file hung or timed out, so there was no kill
  and no rerun. No test was edited. A read-only check against the built `dist/tools/lane-launch.js` confirmed
  `hostRefusals({ primary, laneWorktrees: [] }, standIn)` returns `[]` with a trust entry and no settings, and
  exactly the `refusedFallback(<file>)` line with a stand-in user settings file holding `fallbackModel`.

- Tests reading conductor output or driving `conductorOpen` (`grep -l conductor test/*.test.mjs`, then read):
  `e466-wave-done`, `e466-rotation`, `e466-window-state`, `e474-question-relay`, `e476-origin-main-reads`,
  `e485-skip-done-waves`, `e488-conductor-target`, `e488-wave-done-target`, `e488-read-location` — every one
  builds its deps with `makeDeps` of `test/fixtures/e466/harness.mjs` (e485 passes `answers`, e476 replaces
  `deps.out` only), so the harness stand-in that passes keeps them unchanged.
- Tests constructing conductor deps without the harness: none. `test/e466-rotation.test.mjs:205` calls
  `createConductorHostDeps()` only to compare its driver, never `open`; the new real seam runs nothing at
  construction. `test/e468-close-window.test.mjs` and `test/e477-slash-fallback.test.mjs` use the e443b
  harness's launcher deps, not conductor deps. No test spawns `scripts/conductor.mjs open` (the one spawn,
  `test/e466-window-state.test.mjs:138`, runs `state`).
- SOP pins: `test/e466-prompt.test.mjs:160` byte-compares the SOP with the fixture (re-pinned, allowed);
  `test/e474-question-relay.test.mjs:201-204` (41 lines, Loop step 2 line end), `test/e488-sop-reads.test.mjs:29`
  (41 lines, line 10), `test/e476-origin-main-reads.test.mjs:183-187` (41 lines, line 10) — all unchanged by a
  line-14 append. No test pins line 14's end or `lines[13]`; no compose golden or `test/context-budget.test.mjs`
  cap covers the conductor SOP.
- Source-text pins on `tools/conductor.ts`: only `test/lane-paths.test.mjs` CALLERS2 (an importer list; no new
  import of `tools/lane-paths.ts` is needed).

### Expected red (file by file)
| file | why | allowed? |
|---|---|---|
| `test/e493-launcher-precheck.test.mjs` (new) | S1–S4 red on the base until T-E493-03 (S1–S3 refuse nothing; S4 calls the not-yet-exported `launcherRefusals`); S5 red until T-E493-04 | allowed (`test/e493-*.test.mjs`) |
| `test/e466-prompt.test.mjs` S2 | red between T-E493-02 (fixture line 14 re-pinned) and T-E493-04 (SOP line 14 appended) | allowed (ticket path; fixture `test/fixtures/e466/skill-conductor.expected.md` allowed) |

No forbidden-path red is expected: every conductor test uses the shared harness, whose stand-in passes; the SOP
pins in forbidden files (`e474`, `e488-sop-reads`, `e476`) do not read line 14.

## Gate Summary
- Visual State-Count / Geometric-Density: not applicable (no design file, mode no-design).
- Parallel-Lane Cut: not applicable — one ticket, one feature, inside an existing fan-out lane.
- Scope Decision: `single-feature` (one ticket, one source module and its dist, one SOP line, one new test file plus two owned fixture re-pins).
- Resource Audit: zero external references (the ticket cites only in-repo files and discussion records).
- Question Batch / Ambiguity: none — the ticket's Copy, Scenarios and ruling R15 decide every behaviour. The tier
  predicate is restated because `tools/lane-launch.ts` (not in the allowed paths) exports only its text; the host
  check is the exported `hostRefusals`. The seam name, the check's position inside `open` (before the target line
  and the fetch) and the `conductor: refused — ` wrapper are interface details consistent with the conductor's
  existing refusals.
- Cut-Approval: batch lane, manifest tier — the coordinator attests after the integrator's mailbox pre-review; this PM does not set `cut_approved`.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E493-01 | qa-engineer: write `test/e493-launcher-precheck.test.mjs` for S1 (no tier, passing stand-in host: exactly the S1 line, exit 1, no window, no state file), S2 (tier set, stand-in user settings with `fallbackModel`: exactly one `out.refused-launcher` line naming that file and ending with the launcher's `refusedFallback(<file>)` text, no window), S3 (`open --manifest <manifest> --wave 2`, no tier: `out.refused-launcher`, no window), S4 (tier set, passing stand-in host through `launcherRefusals`: window opens and `out.opened` as before), S5 (SOP line 14 holds original line 14 + one space + `sop.precheck` once, 41 lines, no bare ticket id); red on the base, listed in `qa_reports/expected-red_e487-launcher-precheck.txt` (~220 lines) | none | 2 | `test/e493-launcher-precheck.test.mjs` | — |
| T-E493-02 | qa-engineer: S6 re-pins — `makeDeps` in `test/fixtures/e466/harness.mjs` gains `launcherChecks` returning `[]` (one seam stand-in, header comment line); line 14 of `test/fixtures/e466/skill-conductor.expected.md` gets one space + `sop.precheck` appended; append `test/e466-prompt.test.mjs` S2 to the expected-red manifest; record the S6 command run on the base (~4 lines) | T-E493-01 | 3 | `test/fixtures/e466/harness.mjs`, `test/fixtures/e466/skill-conductor.expected.md` | — |
| T-E493-03 | sr-engineer: in `tools/conductor.ts` add `ConductorDeps.launcherChecks`, exported `launcherRefusals(primary, host)` (tier via `loadConfig` + launcher `OUT.refusedTier`, then `hostRefusals({ primary, laneWorktrees: [] }, host)`), the `out.refused-launcher` line with the tier / iTerm2 fixes through `CONDUCTOR_OUT.refused`, the check in `conductorOpen` after the already-open refusal and before target / fetch / mailbox / window / state, and `createConductorHostDeps` wiring via `createHostDeps()` (S1, S2, S3, S4); `npm run build` (`dist/tools/conductor.*`); commit; T-E493-01 S1–S4 green (~45 lines) | T-E493-02 | 2 | `tools/conductor.ts`, `dist/tools/conductor.*` | — |
| T-E493-04 | sr-engineer: append one space + `sop.precheck` to `content/skill-conductor.md` line 14, file stays 41 lines (S5); `npm run build`; commit; the S6 command green, `node --test test/e493-*.test.mjs test/e485-*.test.mjs test/e488-*.test.mjs test/e234-hygiene-scan.test.mjs` green, then the full suite on a clean tree (`node scripts/test-lock.mjs -- npm test`); fix only inside the allowed paths (~1 line) | T-E493-03 | 1 | `content/skill-conductor.md` | — |
