# e489-pr-auto-merge

Ticket E498, lane e489 (second and last feature of the batch lane), wave 1 of `specs/fanout-conductor-precheck.md`. Scope and acceptance: the ticket file (S1–S6) and the manifest's e489 row (擁有 / 禁止 / 範圍切線). Rulings R25, R28, R29 and R30 of the discussion record and the manifest's Decisions are not reopened here. Builds on E489 (feature `e489-pr-host`, code-reviewer PASS on this branch).

**Status at the cut (amended after ruling R33, 2026-12-02).** The earlier batch-lane stop (condition (2): two assertions in `test/e489-pr-host.test.mjs`, outside E498's allowed paths, turn red) is resolved: human ruling R33 adds that file to E498's allowed paths, limited to re-pinning exactly those two assertions (`docs/tickets/E498.md` front matter line 6 and Context lines 26–29). See *Dependencies / Prerequisites* → *Ruling R33*. The cut below includes the two re-pins.

## Problem Statement

The integrator arms auto-merge on every wave's pull request under `waveDoneAt` `merged`, but whether a pull request may merge without a person is a property of the repository, not of its host: some repositories land a wave as soon as its checks pass, others have colleagues review and a person merge every pull request. agc has no setting for this. E498 adds a repository-level `prAutoMerge` boolean key, surfaced by `loadConfig` only when it is a JSON boolean, written only by `agc init --pr-auto-merge=<true|false>`, and documented in `docs/config.md`; what the integrator does with it is E492.

## User Stories

- As a repo owner whose colleagues review every pull request, I want to record `prAutoMerge: false` once, so that the integrator stops asking at each wave and never arms auto-merge.
- As a repo owner whose waves may land on green checks, I want to record `prAutoMerge: true`, so that the integrator arms auto-merge without asking.
- As an adopter, I want `agc init` without the flag to leave the key alone and say nothing about it, so that agc never decides this on its own.

## Acceptance Criteria

Ticket: docs/tickets/E498.md

Scenarios: S1, S2, S3, S4, S5, S6. Nothing appended under `## Added during build` at the cut.

## Copy / Strings

Every string below is quoted verbatim in the ticket file's `## Copy / Strings`; the ticket is the contract and the spec does not restate the text. Rows marked `authored-here` are text the ticket requires to exist without fixing its wording.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| loadConfig filter | `WorkspaceConfig.prAutoMerge` surfaced verbatim only when a JSON boolean; `schema_version` stays 2 | docs/tickets/E498.md Copy / Strings, bullet 1 |
| init.auto-merge-recorded | as in the ticket | docs/tickets/E498.md Copy / Strings |
| init.auto-merge-bad-value | as in the ticket (usage error, exit 2, nothing written) | docs/tickets/E498.md Copy / Strings |
| usage.init | the `  init […] [--pr-host=github\|azure-devops\|none] [--pr-auto-merge=true\|false]` usage line | docs/tickets/E498.md Copy / Strings |
| docs.pr-auto-merge heading | ``### `prAutoMerge` — whether the integrator arms auto-merge (optional)`` | docs/tickets/E498.md Copy / Strings |
| docs.pr-auto-merge body | prose holding the facts the ticket lists: the two values; acts only under `waveDoneAt` `"merged"`; with no key the integrator asks the human at the wave's pull request and prints the `agc init` command to keep the answer; read from the primary checkout's `.current/.config.json`; no schema version change | authored-here — the ticket names the required facts, not the wording |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- What the integrator does with the key, its question at the wave's pull request and the SOP text (E492, wave 2 lane e486). No `content/**` change.
- `prHost` (E489, done).
- Any server, gate, `GATE_REGISTRY`, pipeline, MCP tool or error-code change; any config `schema_version` bump or migration.
- `docs/install.md`, `CLAUDE.md`, README / AGENTS.md / .antigravityrules / CHANGELOG, templates, package files (not in E498's allowed paths). Release bookkeeping (version, CHANGELOG, backlog done-mark) belongs to the integrator / release-engineer after PASS.

## Dependencies / Prerequisites

- Depends on E489 (`e489-pr-host`, code-reviewer PASS, `review_reports/review_T-E489-01.md`): `tools/config.ts` has the `prHost` filter, `bin/agc-init.mjs` has `--pr-host` and the `upsertArtifactsKey(abs, value, key)` upsert, `docs/config.md` has the `prHost` section with its own closing `---`.
- Chain: qa-engineer writes the scenario tests and `qa_reports/expected-red_e489-pr-auto-merge.txt` first; sr-engineer builds to them without editing them; code-reviewer judges. **No architect hop**: one additive boolean filter in `loadConfig`, one flag in one CLI file, one docs section; no data model, no cross-cutting API.
- **Interface details left to qa-engineer** (record them in the qa report; sr-engineer conforms): the bare-flag form (`--pr-auto-merge` with no `=value`, mirroring `--pr-host`'s `--name value` handling); whether a re-run with the value already recorded still prints `init.auto-merge-recorded` (E489's `--pr-host` prints its line either way); the warning on a malformed config (mirror the `prHost` one).
- Build contract (decided by the ticket, the manifest row and the forbidden column, not reopened):
  - `loadConfig` surfaces `prAutoMerge` only when `typeof value === "boolean"`; it fills no default and adds no other key (forbidden `test/config-cache.test.mjs`, `test/config-versioning.test.mjs`, `test/e31-config-nonfatal.test.mjs` deepEqual `{}`). `CURRENT_VERSIONS.config` stays 2. `dist/tools/config.*` rebuilt with `npm run build`.
  - `agc init` without `--pr-auto-merge` never writes or reads out `prAutoMerge` and prints nothing about it. With the flag, `parseInitArgs` validates the value (`"true"` / `"false"` only) before any write; a bad value exits 2 through the existing usage-error path. A new config gets the JSON boolean in its template; an existing config gets it upserted with `upsertArtifactsKey(configAbs, <boolean>, "prAutoMerge")`. The template and the notice must test `!== undefined`, not truthiness: `false` is a value to write. The recorded line goes to standard output through `notices`.
  - The usage line for init is replaced in place with the ticket's line; no other usage sentence is added (the ticket's Copy lists none), so the `--knowledge` and `--pr-host` sentences keep their order (owned `test/e447-init-knowledge.test.mjs`, whose usage-line pin qa re-pins). The default-case usage keeps `Usage: agc <command>`, `init`, `check` (forbidden `test/agc-adapters.test.mjs`, `test/p0-onboarding-lite-default.test.mjs`). The script's header comment names the new flag.
  - `docs/config.md`: the `prAutoMerge` section sits right after the `---` that closes the `prHost` section, followed by a blank line, and ends with its own `---` before `### Conductor — what it reads`. Forbidden `test/e443b-config-ancestry.test.mjs`, `test/e465-config.test.mjs`, `test/e292-config-sister-repos.test.mjs`, `test/e447-served-text.test.mjs` constrain sections earlier in the file and are unaffected by this position. No phrase of the form `<n> entries`, `<n> gates` or `<n>-step` (forbidden `test/e457-doc-numbers.test.mjs`).
  - No new upper-case gate-code token in `tools/config.ts` (forbidden `test/error-code-contract.test.mjs`). No absolute local path and no full Azure DevOps `https://` URL in any tracked file (`test/e234-hygiene-scan.test.mjs`).
- **Ruling R33 (resolved stop)**. The cut first stopped on batch-lane stop condition (2): building E498 as its Copy / Strings and S5 require turns two assertions in `test/e489-pr-host.test.mjs` red, and that file was outside E498's allowed paths. Human ruling R33 (2026-12-02) resolved it: `docs/tickets/E498.md` now lists `test/e489-pr-host.test.mjs` in its `allowed paths` (front matter, line 6), and its Context (lines 26–29) limits the change to two assertions, citing R33 in `docs/discussions/2026-11-30-conductor-launcher-precheck.md`. The ticket's scenarios and Copy are unchanged; status is back to `not started` and the Open question is removed (ticket commit a8c34879).
- **Test impact** (planning grep of `test/` against E498's Copy, S5 and the build contract; re-confirmed after R33). Re-pins E498 owns, all by qa-engineer in T-E498-01:
  1. `test/e447-init-knowledge.test.mjs` line 252: the init usage line pin becomes E498's usage line (S6).
  2. `test/e489-pr-host.test.mjs`, test `Copy usage.init / usage.pr-host` (line 375): `COPY.usageInit` (line 136, ending `[--pr-host=github|azure-devops|none]\n`) becomes E498's usage line, since E498 continues ` [--pr-auto-merge=true|false]` after `none]` (R33).
  3. `test/e489-pr-host.test.mjs`, test `S9: docs/config.md has a prHost section …` (lines 395–398): the first non-empty line after the `prHost` section's closing `---` is expected to start with the `prAutoMerge` heading (``### `prAutoMerge` ``) instead of `### Conductor — what it reads` (R33).
  **Limit**: no other assertion in `test/e489-pr-host.test.mjs` changes (R33). The other assertions there stay green unchanged: the pr-host init-line filter (`PR_HOST_INIT_PREFIXES`, line 146) is prefix-scoped and does not match `agc init — prAutoMerge …`; S11 and the `--pr-host` write tests check individual keys, not the whole config; `usage.pr-host` (line 137) is untouched by E498.
  No other test outside E498's allowed paths was found likely red (checked: tests pinning `Usage: agc`, the init usage line, `bin/agc-init.mjs` source text, `loadConfig` output shape, `docs/config.md` section order and the `Conductor — what it reads` heading, `test/e457-doc-numbers.test.mjs`, `test/error-code-contract.test.mjs`).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E498 | `prAutoMerge` key (`loadConfig` surfaces only a JSON boolean, no default, schema 2); `agc init --pr-auto-merge=true\|false` (writes or overwrites; bad value exit 2, nothing written; without the flag silent and untouched); usage line; `docs/config.md` section after the `prHost` section's `---`; e447 usage re-pin; two e489-pr-host re-pins only (usage.init, heading after the `prHost` section; R33) (S1–S6) | E489 | 7 | `tools/config.ts`, `dist/tools/config.*`, `bin/agc-init.mjs`, `docs/config.md`, `test/e498-*.test.mjs`, `test/e447-init-knowledge.test.mjs`, `test/e489-pr-host.test.mjs` | — |
| T-E498-04 | amendment after PASS (see *Amendment 1*): rename the E498 S1 test title so it carries no double quote and sync the S1 `Verification:` line of the ticket byte for byte; no assertion or logic change; sr-engineer confirms nothing to build | E498 | 1 (+ own ticket Verification line) | `test/e498-pr-auto-merge.test.mjs` | — |

## Tasks

| id | role | scenarios | files |
|---|---|---|---|
| T-E498-01 | qa-engineer | S1–S5, S6 re-pins | `test/e498-*.test.mjs`, `test/e447-init-knowledge.test.mjs` (usage line), `test/e489-pr-host.test.mjs` (two assertions only: `COPY.usageInit`, S9 heading after the `prHost` section; R33), `qa_reports/expected-red_e489-pr-auto-merge.txt` |
| T-E498-02 | sr-engineer | S1–S4 | `tools/config.ts` + `dist/tools/config.*`, `bin/agc-init.mjs` |
| T-E498-03 | sr-engineer | S5, S6 | `docs/config.md`; full suite green |
| T-E498-04 | qa-engineer | S1 (Verification title only) | `test/e498-pr-auto-merge.test.mjs` (S1 title), `docs/tickets/E498.md` (S1 `Verification:` line only); sr-engineer confirms nothing to build |

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered — one ticket in one worktree, serial after E489 on the same files.
- Scope Decision: `single-feature` (one ticket: one config filter, one CLI flag, one docs section).
- Resource Audit: zero external references to fetch.
- Question Batch / Ambiguity: none open. The one question (the work needed `test/e489-pr-host.test.mjs`, then outside E498's allowed paths) was ruled by R33; see *Ruling R33* above.
- Cut-Approval: batch lane; after R33 the cut has no option for the human to choose and no `needs human ruling` item. Not set by PM (Task-dispatched); the coordinator attests approval.

## Amendment 1 — E498 S1 test title survives the CI named-tests check (2026-12-02)

**Cause.** The S1 test title in `test/e498-pr-auto-merge.test.mjs` (line 114) contains two double quotes (`drops the string "false"`). CI's *Check ticket scenario tests* step (`.github/workflows/ci.yml`) runs `scripts/check-scenario-tests.mjs` on the junit file written by `scripts/scenario-results-node.mjs`. Node's reporter writes `"` in a title as `&amp;quot;`, and `scripts/scenario-results-node.mjs` decodes entities once, so the result title holds `&quot;` and never equals the ticket's `Verification:` title. Once E498's status is `done`, the check reports `E498 S1: test not found`. Reproduced on this tree (two test files, scratch copies of `docs/tickets/E489.md` and `docs/tickets/E498.md` with E498 set to `done`): `1 problem(s) in 15 named test(s) from 2 done ticket(s)`, E498 S1 only; E489 is clean. The decoder itself is E483 and out of scope.

**Precedent.** E481 S2/S3 (commit 44b553f5, `specs/e481-test-names.md`): the test titles were renamed without double quotes and the ticket `Verification:` lines synced byte for byte.

**Fix (T-E498-04, qa-engineer).**
- Rename the S1 title by removing only the two `"` characters (the two `\"` escapes in the source). New title, exact:
  `S1: loadConfig surfaces prAutoMerge false and true, drops the string false and adds no key when absent; config schema_version stays 2`
- Replace the S1 `Verification:` line of `docs/tickets/E498.md` with `- Verification: test test/e498-pr-auto-merge.test.mjs — <new title>`, byte for byte. That line only: the scenario text, front matter (status included) and the other scenarios are unchanged. The ticket's `Verification:` lines are a lane-editable section of the lane's own ticket (own-ticket lane bookkeeping, as in E481's cut), so `docs/tickets/E498.md` is not in the Cut row's `touches` cell: `fanout.mjs check --cut` reads only the manifest's 擁有 cell, where the own-ticket exception of the 禁止 cell (`docs/**` 除上列與本 lane 自己的票檔) is prose.
- No assertion, test body, source, docs or `dist/` change. sr-engineer confirms nothing to build.
- Other E498 titles named in `Verification:` lines (S2–S5) were checked for characters that do not survive the round trip: none holds `"` or `&`; S5's `'` comes back unescaped, and the reproduction above finds them. Test titles not named in any `Verification:` line (for example `Copy loadConfig filter: …` and `Interface: a malformed config warns …`, which contain `"`) are not read by the check and stay unchanged.
- Historical evidence quoting the old title (`qa_reports/expected-red_e489-pr-auto-merge.txt`, `qa_reports/tests_e489-pr-auto-merge.md`, `qa_reports/review_T-E498-01.md`) records what the build ran; left unchanged, as in E481.

**Verification.** With `S` a scratch directory holding copies of `docs/tickets/E489.md` and the edited `docs/tickets/E498.md`, E498's copy set to `status: done`:
`node --test --test-reporter=./scripts/scenario-results-node.mjs --test-reporter-destination=$S/r.xml test/e489-pr-host.test.mjs test/e498-pr-auto-merge.test.mjs; echo "suite=$?"; node scripts/check-scenario-tests.mjs --results $S/r.xml --tickets $S/tickets; echo "check=$?"` prints `suite=0`, an `ok` line for the named tests of the two done tickets, and `check=0`. The full suite (`npm test`, S6) still exits 0.
