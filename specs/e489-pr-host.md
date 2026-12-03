# e489-pr-host

Ticket E489, lane e489, wave 1 of `specs/fanout-conductor-precheck.md`. Scope and acceptance: the ticket file (S1–S10, plus S11 appended at the cut) and the manifest's e489 row (擁有 / 禁止 / 範圍切線). Rulings R6, R11 and R14 of the discussion record and the manifest's Decisions are not reopened here. The lane's second ticket, E498 (`prAutoMerge`), is a later feature on the same files and is not cut here.

## Problem Statement

agc assumes every repository opens and merges pull requests on GitHub: the conductor and the integrator call `gh`, and nothing in agc reads which host a repository uses. In a repository on Azure DevOps every `gh` call fails with an error that reads like a missing install. The conductor (wave 2, E490) and the integrator (wave 2, E492) need one shared answer to "which pull-request host is this?": a repository-level `prHost` key when set, else a detection from the `origin` remote's URL, computed by one function so both always agree, recorded by `agc init --pr-host=<value>` and shown by a read-only `agc pr-host`.

## User Stories

- As a repo owner on Azure DevOps, I want `agc init` to tell me which host it detected and how to record it, so that agc stops assuming GitHub without writing anything I did not confirm.
- As a repo owner, I want `agc init --pr-host=<value>` to record the host in `.current/.config.json`, so that the choice is explicit and survives a changed remote.
- As an integrator, I want `agc pr-host` to print the resolved host and where it came from, so that I pick the right pull-request tool before Stage 6.
- As the conductor (E490), I want to call the same resolver the integrator's command uses, so that the two never disagree.

## Acceptance Criteria

Ticket: docs/tickets/E489.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11 (S11 under `## Added during build`, appended at the cut: `agc init --pr-host` on a directory with no config writes the key through the new-config template, a different code path from S7's existing-config update).

## Copy / Strings

Every string below is quoted verbatim in the ticket file's `## Copy / Strings`; the ticket is the contract and the spec does not restate the text. Rows marked `authored-here` are text the ticket requires to exist without fixing its wording.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| host table | the host-part → host mapping (`github.com`; `dev.azure.com`, `ssh.dev.azure.com`, `*.visualstudio.com`; no origin; local path / `file://` as `local path`; other) | docs/tickets/E489.md Copy / Strings, bullet 1 |
| resolver signature | `resolvePrHost(primary, config, git)` → `{ host, source, originHost? }` | docs/tickets/E489.md Copy / Strings, bullet 2 |
| hint.not-set | as in the ticket | docs/tickets/E489.md Copy / Strings |
| init.detected | as in the ticket | docs/tickets/E489.md Copy / Strings |
| init.no-remote | as in the ticket | docs/tickets/E489.md Copy / Strings |
| init.unknown | as in the ticket | docs/tickets/E489.md Copy / Strings |
| init.recorded | as in the ticket | docs/tickets/E489.md Copy / Strings |
| init.bad-value | as in the ticket | docs/tickets/E489.md Copy / Strings |
| usage.init | the `  init […] [--pr-host=github\|azure-devops\|none]` usage line | docs/tickets/E489.md Copy / Strings |
| usage.pr-host | the `  pr-host          print the pull-request host this workspace resolves to` usage line | docs/tickets/E489.md Copy / Strings |
| pr-host.config / .origin / .none / .unknown | as in the ticket | docs/tickets/E489.md Copy / Strings |
| claude.row | the `tools/pr-host.ts          pull-request host resolver: …` Layout row | docs/tickets/E489.md Copy / Strings |
| docs.config.heading | ``### `prHost` — pull-request host (optional)`` | authored-here — S9 requires a `prHost` section; the heading follows the neighbouring `### `<key>` — <what> (optional)` pattern |
| docs.config.body | prose holding the host table, the values `"github"`, `"azure-devops"`, `"none"`, the no-key rule (resolved from origin at run time; the key always wins when set), `agc init --pr-host`, `agc pr-host`, `loadConfig` surfaces only the three values, no default, `schema_version` stays 2 | authored-here — S9 names the required facts, not the wording |
| docs.install.heading | ``### Recording the pull-request host: `agc init --pr-host=github\|azure-devops\|none` `` | authored-here — one subsection beside the `--artifacts` / `--adapter` / `--knowledge` ones, so the flag is documented where the other init flags are |
| docs.install.body | prose: what init prints without the flag, that it writes nothing until re-run with the flag, the bad-value exit 2, and `agc pr-host` | authored-here — mirrors the ticket's Context; no new behaviour |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- What the conductor does with the host (E490, wave 2) and what the integrator does with it, Stage 6 and the SOP text (E486 / E492, wave 2). No `content/**` change.
- `prAutoMerge` and `agc init --pr-auto-merge` (E498, this lane's next feature).
- Full support for `prHost: none` beyond resolving and printing it (R8, deferred).
- Any server, gate, `GATE_REGISTRY`, pipeline, MCP tool or error-code change; any config `schema_version` bump or migration.
- README / AGENTS.md / .antigravityrules / CHANGELOG, templates, package files; release bookkeeping (version, CHANGELOG, backlog done-mark) belongs to the integrator / release-engineer after PASS.

## Dependencies / Prerequisites

- Lane base `81468290` (`main` after PR #250). No dependency on lane e487 (wave 1 sibling): disjoint files.
- Chain: qa-engineer writes the scenario tests and `qa_reports/expected-red_e489-pr-host.txt` first; sr-engineer builds to them without editing them; code-reviewer judges and completes the tasks. **No architect hop**: one new module whose signature and return shape the ticket fixes, a one-key additive filter in `loadConfig`, and CLI wiring in one file; no data model, no cross-cutting API.
- **Interface details left to qa-engineer** (record them in the qa report; sr-engineer conforms): the shape of the `git` seam passed to `resolvePrHost` (for example a function that takes git arguments and returns stdout or `null` on a non-zero exit); the exported names of the host-table helper and of the `hint.not-set` formatter; `agc pr-host`'s exit code and message when its module cannot be loaded.
- Build contract (decided by the manifest row and the forbidden column, not reopened):
  - `loadConfig` surfaces `prHost` only when it is exactly `"github"`, `"azure-devops"` or `"none"`; it fills no default and adds no other key (forbidden `test/config-cache.test.mjs`, `test/config-versioning.test.mjs`, `test/e31-config-nonfatal.test.mjs` deepEqual `{}`). `CURRENT_VERSIONS.config` stays 2.
  - `agc init` without `--pr-host` never writes `prHost`; with it, a new config gets the key in its template and an existing config gets it upserted with the same helper the `knowledge` key uses. `--pr-host` is validated in `parseInitArgs` before any write; a bad value exits 2 through the existing usage-error path. The `init.*` lines go to standard output (through `notices`), never standard error.
  - The origin probe never writes to standard error (git's own error output is captured or discarded) and never fails `agc init`: no remote, no repository, or a git failure each resolve to `none` / `unknown` as the table says.
  - `bin/agc-init.mjs` loads `dist/tools/pr-host.js` only on the `init` and `pr-host` paths, by dynamic `import()`, never at module top level: `check`, `feature` and `eject` must not load it (sandbox copies in `test/e234-hygiene-scan.test.mjs`, `test/e258b-comment-scan.test.mjs`, `test/e291-start-link-locations.test.mjs` run the script with only selected `dist/` files present).
  - The dispatch gains a `pr-host` case; the default-case usage output keeps `Usage: agc <command>`, `init`, `check`, `feature`, `eject` (forbidden `test/agc-adapters.test.mjs` AC-9a/AC22, `test/p0-onboarding-lite-default.test.mjs`). The usage line for init is replaced in place, so the `--knowledge` sentences stay after the `--adapter` sentences (owned `test/e447-init-knowledge.test.mjs`, whose usage-line pin qa re-pins). The script's header comment names the new flag and subcommand.
  - `tools/pr-host.ts` contains no upper-case token ending in `_REQUIRED`, `_MISSING`, `_REJECTED`, `_UNRESOLVED` or another gate-code suffix (forbidden `test/error-code-contract.test.mjs` scans every `tools/*.ts`).
  - `docs/config.md`: the `prHost` section sits right after the `---` that closes the `waveDoneAt` section, followed by a blank line, and ends with its own `---` before `### Conductor — what it reads` (forbidden `test/e465-config.test.mjs` S7 pins the `waveDoneAt` block and its closing `---`; E498's `prAutoMerge` section goes after this section's `---`). No phrase of the form `<n> entries`, `<n> gates` or `<n>-step` in the new text (forbidden `test/e457-doc-numbers.test.mjs` AC15 scans `docs/config.md` and `CLAUDE.md`).
  - `docs/install.md`: the new subsection goes after the `--knowledge` subsection and before the `---` that precedes `## Feature lanes` (forbidden `test/e444-claude-local-adapter.test.mjs` AC15 and `test/e447-served-text.test.mjs` AC12 read the neighbouring subsections; both assert inclusions only).
  - `CLAUDE.md`: exactly one added line, the `claude.row` row right after the `tools/conductor.ts` row; 250 → 251 lines. Owned pins qa moves: `test/e436-stale-handoff-paths.test.mjs` (lines 220/221 → 221/222 and 195 → 196; lines 13, 44, 64 unchanged), `test/e432-judge-report-checks.test.mjs` AC14, `test/e481-ticket-reviewer.test.mjs` S7, `test/e443b-served-text.test.mjs` A2-25 (250 → 251). `test/e395-claude-md-tail.test.mjs` AC-E395-5 turns green once the row exists and needs no edit unless qa finds otherwise; it is listed because S10 names it. `test/e434-reviewer-visual.test.mjs` AC13 reads `CLAUDE.md` at a fixed lane-end commit and is unaffected.
  - No full `https://` URL on `dev.azure.com` or `*.visualstudio.com` anywhere in source, docs, tests or this spec (`test/e234-hygiene-scan.test.mjs` AC16 scans committed files): host names only; tests build such URLs from parts. No absolute local path in any tracked file.
- Resource audit: the ticket names hosts (`github.com`, `dev.azure.com`, `*.visualstudio.com`, `gitlab.example.com`) and sample origin URLs as test data only; none is a document to fetch. Repo-internal references only (discussion record rulings, `tools/conductor.ts`, `content/skill-integrator.md`). No `external_refs`.
- Planning grep (2026-12-02, lane base): tests reading `CLAUDE.md` line numbers or line count (e436, e432 AC14, e481 S7, e443b A2-25 — all owned; e434 AC13 frozen at a lane-end commit); the `agc init` usage text (e447-init-knowledge, owned; agc-adapters, p0-onboarding, e108 assert inclusions only); `docs/config.md` section order (e443b-config-ancestry, e465-config, e292-config-sister-repos, e447-served-text, e289, e422, e291, e296, e258b, e259, e453, e457 — none pins the text between the `waveDoneAt` closing `---` and `### Conductor`); `loadConfig` output shape (config-cache, config-versioning, e31 — deepEqual `{}` with no `prHost` in their inputs); tests that read `bin/agc-init.mjs` source (agc-feature-lifecycle, agc-adapters, e196, e298, e351, e385 — function-scoped greps unrelated to init) and init stdout (inclusion checks only; no test pins the full init stdout or `All files already exist — nothing to do.`). No likely-red test outside the owned set.
- Probe: see `## Probe`.

## Probe

`npm run build` on the lane base `81468290`: exit 0, no `dist/` diff. Full suite not run at the cut: `node scripts/test-lock.mjs -- npm test` waited on the shared test lock held by the sibling wave-1 lane for the whole planning window and was cancelled. qa-engineer runs the base suite under the lock before writing tests (T-E489-01) and records the base pass / fail / skip counts in its report; any red file on the base is pre-existing and not this lane's to fix. The planning grep above stands in for the red-test check.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E489 | `prHost` key (`loadConfig` surfaces only `github` / `azure-devops` / `none`, no default); shared resolver `resolvePrHost(primary, config, git)` in `tools/pr-host.ts` (key wins, else origin host table) with the `hint.not-set` export; `agc init --pr-host` (records; without the flag reports only; bad value exit 2); read-only `agc pr-host`; `docs/config.md` and `docs/install.md` sections; `CLAUDE.md` Layout row 250 → 251 with re-pins (S1–S11) | none | 23 | `tools/pr-host.ts`, `dist/tools/pr-host.*`, `tools/config.ts`, `dist/tools/config.*`, `bin/agc-init.mjs`, `docs/config.md`, `docs/install.md`, `CLAUDE.md`, `test/e489-*.test.mjs`, `test/e447-init-knowledge.test.mjs`, `test/e395-claude-md-tail.test.mjs`, `test/e436-stale-handoff-paths.test.mjs`, `test/e432-judge-report-checks.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/e443b-served-text.test.mjs` | — |

## Tasks

| id | role | scenarios | files |
|---|---|---|---|
| T-E489-01 | qa-engineer | S1, S2, S3, S4, S5 | `test/e489-*.test.mjs` (resolver + `loadConfig`), `qa_reports/expected-red_e489-pr-host.txt` |
| T-E489-02 | qa-engineer | S6, S7, S8, S11 | `test/e489-*.test.mjs` (CLI: `agc init`, `agc pr-host`, scratch git repos) |
| T-E489-03 | qa-engineer | S9, S10 (re-pins) | `test/e489-*.test.mjs` (docs + `CLAUDE.md`), `test/e447-init-knowledge.test.mjs`, `test/e436-stale-handoff-paths.test.mjs`, `test/e432-judge-report-checks.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/e443b-served-text.test.mjs` |
| T-E489-04 | sr-engineer | S1–S5 | `tools/pr-host.ts`, `tools/config.ts` + `dist/tools/pr-host.*`, `dist/tools/config.*` |
| T-E489-05 | sr-engineer | S6, S7, S8, S11 | `bin/agc-init.mjs` |
| T-E489-06 | sr-engineer | S9, S10 | `docs/config.md`, `docs/install.md`, `CLAUDE.md`; full suite green |

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered — one ticket in one worktree; T-E489-05 depends on T-E489-04's module.
- Scope Decision: `single-feature` (one ticket, two source modules, one CLI file, three docs).
- Resource Audit: zero external references to fetch.
- Question Batch / Ambiguity: none. S11 extends behaviour the ticket already decides (the flag records the key) to the new-config code path; the build contract above restates manifest and forbidden-column constraints and existing code patterns; the remaining choices are interface details left to qa-engineer. Nothing is offered to the human as an option.
- Cut-Approval: batch lane, manifest tier — no option choice, no `needs human ruling` item. Not set by PM (Task-dispatched).
