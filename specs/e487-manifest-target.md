# e487-manifest-target

## Problem Statement
A fan-out merges into one target branch, and that branch is not always `main`: a team whose trunk is `dev` merges there, and a fix cut from `release/2.3` merges back into `release/2.3`. Today the lane launcher starts every wave after the lowest from the literal `main` (`startRefFor`, `tools/lane-launch.ts`), so in a repository without `main` the later waves never start, and with a stale local `main` they start without the earlier wave's work. `fanout.mjs check` and `fanout.mjs handoff` fall back to the recorded `目標分支` fact and then `main`, and `目標分支` is only written at a wave's close. Rulings R4 and R22 (`docs/discussions/2026-11-30-conductor-launcher-precheck.md`) settle the fix: the manifest records its target branch once, as one `target: <branch>` header line; a manifest without the line means `main`. This feature makes the parser read that line and makes the launcher (later waves), `check` (default base) and `handoff` (default target) start from it.

## User Stories
- As an integrator whose trunk is `dev`, I want the launcher to start wave 2 lanes from `dev`, so that a repository with no `main` branch can run a multi-wave fan-out.
- As an integrator, I want `fanout.mjs check` and `fanout.mjs handoff` to default to the manifest's `target:` branch, so that the fan-in checks compare against the branch the fan-out actually merges into, before any wave has closed.
- As an existing adopter, I want manifests without a `target:` line to behave exactly as today, so that no running fan-out changes behaviour.

## Acceptance Criteria
Ticket: docs/tickets/E487.md

Scenarios: S1, S2, S3, S4, S5, S6 (no `## Added during build` scenario at cut time). The ticket file is the contract; every scenario carries its own verification line.

Scenario → task map (each scenario has an implementation task; qa tasks are cut first):

| scenario | test / command (qa) | implementation (sr) |
|---|---|---|
| S1 parser reads the target line | T-E487-01 (`test/e487-manifest-target.test.mjs`) | T-E487-03 |
| S2 launcher starts a later wave from the target branch | T-E487-02 (`test/e487-launcher-target.test.mjs`) | T-E487-04 |
| S3 without a target line the launcher behaves as today | T-E487-02 (records the command green on the base) | T-E487-04 (default stays `main`) |
| S4 check takes its default base from the target line | T-E487-01 | T-E487-05 |
| S5 handoff takes its default target from the target line | T-E487-01 | T-E487-06 |
| S6 the suite stays green | T-E487-02 (records the base run) | T-E487-06 (final `npm run build` + full suite) |

Implementation notes (fixed here, not options):
- **Parser (S1)**: a new header regex beside `BASE_RE` in `tools/fanout-manifest.ts`, the exact pattern of `manifest.target-line`; read in the same first-match header loop as `title`, `base` and `mailbox`; `Manifest` gains an optional `target?: string`, set only when the line matches (no key otherwise, so every existing `deepEqual` on a parsed manifest is unaffected). No new error code: a `target:` line with no value simply does not match.
- **Launcher (S2, S3)**: `startRefFor` returns the manifest's `base:` for the lowest wave (unchanged) and `m.target ?? "main"` for every later wave. Both callers (dependency check and `start`) already use `startRefFor`, so the dependency ancestry check, `agc feature start --base` and the dispatch base sha all follow. With no `target:` line the value is the literal `main`, so the e443b and e465 tests (forbidden column) stay byte-for-byte green.
- **check (S4)**: default base precedence is `--base` → manifest `target:` line → recorded `目標分支` → `main`. A base taken from the `target:` line that does not resolve fails with `check.base-target` (exit 2, `REF_NOT_FOUND`); `CheckOptions.baseSource` gains a fourth value for this source. The `flag`, `manifest` (recorded `目標分支`) and `default` messages stay byte-identical. The library `checkLane` without `base` still reports base `main` (AC-E390-5 unchanged).
- **handoff (S5)**: default target precedence is `--target` → manifest `target:` line → (for `--check` only) recorded `目標分支` → `main`. The `target:` line applies to all three modes (generate, `--closing`, `--check`) because they share one resolution in `runHandoff`; S5 witnesses `--closing` and `--check`. Without a `target:` line the resolution is exactly today's (AC-E386-6: generate and `--closing` use `main` and ignore a recorded `目標分支`). A target taken from the `target:` line that does not resolve fails with `handoff.target-line` (exit 2, `REF_NOT_FOUND`); `HandoffOptions.targetSource` gains a fourth value for this source.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| manifest.target-line | a header line matching `^target:\s*(\S+)\s*$`; like `base:`, the first match anywhere in the file wins. The parsed manifest carries `target` only when the line is present. | docs/tickets/E487.md Copy / Strings |
| check.base-target | `base "<branch>" is the target branch named by the manifest's target: line and does not resolve (git rev-parse --verify) in <repo> — pass --base <ref> to check against another ref` | docs/tickets/E487.md Copy / Strings |
| (unchanged) | The existing `check` and `handoff` messages for a base taken from `目標分支` or from the default `main` are unchanged. | docs/tickets/E487.md Copy / Strings |
| handoff.target-line | `target branch "<branch>" named by the manifest's target: line does not resolve to a commit (git rev-parse --verify) — pass --target <branch> to use another branch` | authored-here — the ticket gives no wording for an unresolvable `target:` line in `handoff`; this mirrors the existing recorded-target message of `tools/fanout-handoff.ts` (same lead, same `git rev-parse --verify` clause, same `--target` remedy) with the source named as in `check.base-target`; "use another branch" because the default now applies to generate and `--closing` too, not only to `--check` |

`<branch>` and `<repo>` are placeholders filled at run time, as in the existing messages.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Who writes the `target:` line and how its value is chosen (E491, integrator SOP; wave 2 lane e486).
- The conductor and its target branch (E488, next ticket in this lane).
- `lane-status` defaults; `fanout.mjs validate` errors for the `target:` line (none are added).
- A repository-wide target setting (rejected by R4).
- Release bookkeeping (version, CHANGELOG, `docs/backlog.md` done-mark): integrator 5c.

## Dependencies / Prerequisites
- Base: `main` @ `81468290`, branch `feat/e487-conductor-target`, batch lane e487 (wave 1 of `specs/fanout-conductor-precheck.md`), first of four tickets (E487 → E488 → E485 → E493). Dispatch pins all opus (manifest *Dispatch pins*).
- Chain: v5 — qa-engineer writes each scenario's test and `qa_reports/expected-red_e487-manifest-target.txt` → sr-engineer implements to the tests without editing them → code-reviewer judges, writes PASS, `tw_complete_task`. No architect: three source files, no new module, no data model, no cross-cutting API. Not bugfix mode.
- Allowed paths (= the ticket's allowed paths, a subset of the lane row's `擁有` column): `tools/fanout-manifest.ts`, `tools/fanout-handoff.ts`, `tools/lane-launch.ts`, `dist/tools/fanout-manifest.*`, `dist/tools/fanout-handoff.*`, `dist/tools/lane-launch.*`, `test/e487-*.test.mjs`, `test/e390-check-recorded-base.test.mjs`, `test/e386-handoff-recorded-target.test.mjs`. Plus governance bookkeeping (`.current/e487/**`, `qa_reports/`, `review_reports/`, this spec).
- New test files (qa names them now): `test/e487-manifest-target.test.mjs` (S1, S4, S5: parser in-process; `check` and `handoff` through `scripts/fanout.mjs` in temp git repos, the e390 / e386 harness style) and `test/e487-launcher-target.test.mjs` (S2: may import `test/fixtures/e443b/harness.mjs` read-only — that file is in the forbidden column, so it is imported, never edited; the `dev`-only primary is made inside the test, e.g. by renaming the harness's `main`).
- Existing owned tests: `test/e390-check-recorded-base.test.mjs` and `test/e386-handoff-recorded-target.test.mjs` need no edit under this design (their manifests have no `target:` line and every message they pin is unchanged); they stay in the allowed paths only so a reviewer-requested regression line can land there.
- PM probe — full suite on the base (`node scripts/test-lock.mjs -- npm test`): see *PM probe result* below.
- PM probe — test impact (grep of `test/` for the three sources' text and outputs, regex forms and callers included):
  - Tests that read source text of the three files: `test/e178a-integrator-role.test.mjs` (`PROMPT_TEMPLATE_3B` comment), `test/e316-cut-heading-variants.test.mjs` (`parseCutSection` doc comment), `test/e337-subitem-order.test.mjs` (`HANDOFF_SUBITEMS` comment line), `test/e343-render-pointer-guard.test.mjs` (no `--template` flag), `test/e433-test-first-rules.test.mjs` (template provenance comment). None touches the header loop, `runCheck`, `baseNotFoundMessage`, `runHandoff` or `startRefFor`; the sr tasks must not edit those pinned comments.
  - Byte-identical / literal-`main` callers: `test/e443b-scheduling.test.mjs` (`featureStart.base === "main"`, ancestry `ref === "main"`, render with main's sha), `test/e465-dependency.test.mjs` (`NOT_MERGED(..., "main")`, `featureStart[0].base === "main"`), `test/e390-check-recorded-base.test.mjs` (output byte-identical to `--base main`; `err.base-*` verbatim), `test/e386-handoff-recorded-target.test.mjs` (`err.target-*` verbatim, AC-E386-6), `test/e284-fanout-handoff.test.mjs`, `test/e177a-check-cli.test.mjs`. All their manifests lack a `target:` line, so the default path is unchanged and none turns red.
  - Fixture scan: no file under `test/` holds a line starting with `target:` (`grep -rnE "^target:" test/`, plus the `\ntarget:` and quoted forms inside test strings): no existing manifest fixture starts parsing a target.
  - `tools/conductor.ts` calls `parseManifest` (wave list only); the new optional key does not change it.
  - No new `tools/*.ts` file, so no CLAUDE.md Layout row.
- Expected red tests under this change: none in existing files. Only the new `test/e487-*.test.mjs` files are red until the sr tasks land (allowed paths). No forbidden-column file is expected red.
- External references (Resource Audit): none — the ticket names only in-repo paths; `external_refs` omitted.
- No open question, no option for the human to choose, no needs-human-ruling item.

### PM probe result
`node scripts/test-lock.mjs -- npm test` on the base (`81468290`, before any lane change): exit 0, `# tests 5094`, `# pass 5092`, `# skipped 2`, `# fail 0`, `# cancelled 0`. Red tests per file on the base: none.

## Gate Summary
- Visual State-Count / Geometric-Density: not applicable (no design file, mode no-design).
- Parallel-Lane Cut: not applicable — one ticket, one feature, inside an existing fan-out lane.
- Scope Decision: `single-feature` (one ticket, three source files, one chain).
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none — the ticket's Copy, Scenarios and rulings R4/R22 decide every behaviour; the one string the ticket leaves open (`handoff.target-line`) is an interface wording, authored here.
- Cut-Approval: batch lane, manifest tier — the coordinator attests after the integrator's mailbox pre-review; this PM does not set `cut_approved`.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E487-01 | qa-engineer: write `test/e487-manifest-target.test.mjs` for S1 (target parsed; no-line manifest has no `target` key and the same errors), S4 (`check` default base `dev` from the target line over a recorded `目標分支` of `main`; `--base main` wins; unresolvable `dev` fails with `check.base-target`) and S5 (`handoff --closing` prints `目標分支` `dev @ <short sha>`; `handoff --check` compares against `dev`; no-line manifests behave as today, `handoff.target-line` on an unresolvable target) — red on the base; list them in `qa_reports/expected-red_e487-manifest-target.txt` (~220 lines) | none | 2 | `test/e487-manifest-target.test.mjs` | — |
| T-E487-02 | qa-engineer: write `test/e487-launcher-target.test.mjs` for S2 (two-wave manifest with `target: dev`, primary with `dev` and no `main`, wave 1 finished: each wave-2 lane gets `agc feature start` base `dev` and dispatch base = `dev`'s sha; the lowest wave still starts from `base:`) — red on the base, appended to the expected-red manifest; run the S3 command (`node --test test/e443b-scheduling.test.mjs test/e465-dependency.test.mjs`) and record it green on the base (~120 lines) | T-E487-01 | 2 | `test/e487-launcher-target.test.mjs` | — |
| T-E487-03 | sr-engineer: parser — target header regex and optional `Manifest.target` in the first-match header loop (S1); `npm run build`; commit; S1 tests green (~15 lines) | T-E487-02 | 3 | `tools/fanout-manifest.ts`, `dist/tools/fanout-manifest.*` | — |
| T-E487-04 | sr-engineer: launcher — `startRefFor` returns `m.target ?? "main"` for later waves, doc comment updated (S2, S3); `npm run build`; commit; S2 test and the S3 command green (~6 lines) | T-E487-03 | 3 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` | — |
| T-E487-05 | sr-engineer: check — default base precedence `--base` → `target:` line → recorded `目標分支` → `main`, new base source with the `check.base-target` message, other messages byte-identical (S4); `npm run build`; commit; S4 tests, e390 and e177a green (~20 lines) | T-E487-04 | 3 | `tools/fanout-manifest.ts`, `dist/tools/fanout-manifest.*` | — |
| T-E487-06 | sr-engineer: handoff — default target precedence `--target` → `target:` line → (`--check`) recorded `目標分支` → `main`, new target source with the `handoff.target-line` message (S5); `npm run build`; commit; then full suite on a clean tree (S6) (~20 lines) | T-E487-05 | 3 | `tools/fanout-handoff.ts`, `dist/tools/fanout-handoff.*` | — |
