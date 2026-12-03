# e490-wave-done-host

## Problem Statement

`conductor.mjs wave-done` reads the wave's pull-request state only with `gh pr view`. When that read fails, the PR fact is recorded as `unknown` and the conductor replies to the integrator asking it to fix the fact. The integrator cannot fix it, so the two sessions loop. An adopting repository on Azure DevOps hit this loop on 2026-11-30. Rulings R6, R9, R10 and R11 (`docs/discussions/2026-11-30-conductor-launcher-precheck.md`) settle the fix. The conductor picks the tool by the pull-request host that `resolvePrHost` (E489) returns: `gh` for `github`, `az` for `azure-devops`, and it never falls back from one tool to the other. When it cannot read a state, it gives the decision to the human, who confirms with `wave-done --pr-confirmed`. It refuses `open` in a repository that has no remote. `docs/config.md` also says the conductor reads `waveDoneAt` from the primary checkout, but the code reads it from `origin/<target>`. That paragraph is corrected.

## User Stories

- As a human running the conductor on an Azure DevOps repository, I want wave-done to read the pull request with `az`, so that a merged wave closes its integrator without a loop.
- As a human whose `gh` or `az` cannot read the state, I want the conductor to tell me which pull request to check and let me confirm it with `--pr-confirmed`, so that the integrator is not asked to fix something it cannot fix.
- As a human with a repository that has no remote, I want `open` to refuse and point me to the integrator route, so that I do not start a run the conductor cannot finish.
- As a repo owner who has not set `prHost`, I want one hint line telling me what was detected, so that I can record the key.

## Acceptance Criteria

Ticket: docs/tickets/E490.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10

(S10 is `device-or-person`: the chain runs to code-reviewer PASS, then the lane sets the ticket's `status` to `stopped — awaiting manual verification` and commits, per `docs/lane-protocol.md` §3 *批次 lane*. S10 gets no automated test.)

## Copy / Strings

All strings are verbatim in the ticket. This table names them; the ticket's text is the contract.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| out.pr-unverifiable | `pull request #<n> state cannot be verified (<why>) — ask the human; once they confirm it, run conductor.mjs wave-done --pr-confirmed` | docs/tickets/E490.md Copy / Strings |
| out.pr-unverifiable `<why>` (tool) | the tool's first error line | docs/tickets/E490.md Copy / Strings |
| out.pr-unverifiable `<why>` (unknown host) | `pull-request host unknown (origin <originHost>)` | docs/tickets/E490.md Copy / Strings |
| out.pr-unverifiable `<why>` (host none) | `prHost none` | authored-here: a reason for the one host that has no tool. Wave-done reaches it only when `prHost: "none"` is set while an origin still exists, because with no origin the fetch refuses first; see *Design constraints* 6 |
| out.pr-confirmed | `pull request #<n> taken as confirmed by the human (--pr-confirmed)` | docs/tickets/E490.md Copy / Strings |
| out.refused-no-remote | `no origin remote (prHost none): the conductor does not support this workspace yet; open a session with the integrator prompt and type fan-out <record> — the integrator runs the lane launcher itself` | docs/tickets/E490.md Copy / Strings |
| usage | `wave-done` becomes `wave-done [--pr-confirmed]` in the usage line (CONDUCTOR_USAGE; and the `scripts/conductor.mjs` header comment) | docs/tickets/E490.md Copy / Strings |
| hint.not-set | `prHost not set — detected <host> from origin (<originHost>); run agc init --pr-host=<host> to record it` (`prHostNotSetHint` in `tools/pr-host.ts`) | docs/tickets/E489.md Copy / Strings |
| az command | `az repos pr show --id <n> --detect true --query status --output tsv` | docs/tickets/E490.md Copy / Strings (R10) |
| az state map | `completed` → `MERGED`, `active` → `OPEN`, `abandoned` → `CLOSED` | docs/tickets/E490.md Copy / Strings (R10) |
| sop.unverifiable | appended after one space to `content/skill-conductor.md` line 17, per ticket | docs/tickets/E490.md Copy / Strings |
| sop.no-remote | appended after one space to `content/skill-conductor.md` line 14, per ticket | docs/tickets/E490.md Copy / Strings |
| docs.later-wave | the `(the manifest's base: … )` parenthesis of the *Dependencies under `"pr-open"`* bullet, per ticket | docs/tickets/E490.md Copy / Strings |
| docs.conductor | the whole `The conductor (the conductor MCP prompt …` paragraph of `docs/config.md`, per ticket | docs/tickets/E490.md Copy / Strings |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Design constraints (binding for qa-engineer and sr-engineer; no architect hop)

The ticket fixes the seam (`deps.prHost`), the order in `open`, every string and the `az` call, and only `tools/conductor.ts` changes behaviour, so there is no architect hop. These constraints follow from the ticket and the code at base `a8863f8f`. The ticket's Context cites `tools/conductor.ts:563` / `:429` and `docs/config.md:292`; on this base those places are `tools/conductor.ts:579-581` and `docs/config.md:355`.

1. **`prHost` seam.** `ConductorDeps` gains `prHost: (primary: string, run: ConductorRun) => PrHostResolution`. The real seam reads `.current/.config.json` with `readConductorFile(primary, ".current/.config.json", git, run)`, which is E488's location rule. It parses that text the way `resolveConductorWaveDoneAt` does (temp dir + `loadConfig`) and returns `resolvePrHost(primary, config, git)`. `tools/pr-host.ts` and `tools/config.ts` are imported from and never edited. `createConductorHostDeps()` does no I/O when it is built (`test/e466-rotation.test.mjs` builds it).
2. **Harness stub.** `test/fixtures/e466/harness.mjs` `makeDeps` stubs `prHost` to `{ host: "github", source: "config" }` by default. A test may script it. The stub pushes no `timeline` entry and prints nothing, so suites that compare timelines or count seams stay unchanged (`test/e466-rotation`, `e466-window-state`, `e474`, `e476`, `e485-*`, `e488-*`, `e493-*` are outside the owned set).
3. **`prState` per host.** `prState` gains a host argument (`"github" | "azure-devops"`). The real seam runs `gh pr view <n> --json state` for `github`, as today, and the az command above for `azure-devops`. Both tools are spawned by name through `PATH`, so a test can stub them with executables. Mapping `az`'s `completed` / `active` / `abandoned` is part of the real seam. Any other `az` exit-0 output is a state that cannot be read, with `<why>` = that output's first line. This is the same rule as an unparseable `gh` reply today. The conductor never calls `prState` for host `unknown` or `none`, and never calls the other tool after a failure.
4. **Unverifiable flow in `wave-done`.** When `prState` fails, the host is `unknown`, or the host is `none`, the conductor prints `out.pr-unverifiable`. The PR fact is then neither met nor unmet. If no other fact is unmet, wave-done appends nothing to `to-integrator.md`, keeps the window and the state step, and exits 1. If other facts are unmet, the reply and the `out.unmet` lines name only those facts. The bare `pr.why` line printed today is folded into `<why>`. A readable state is judged by `waveDoneAt` exactly as today (`prFactMet`).
5. **`--pr-confirmed`.** `parseConductorArgv(["wave-done"])` still returns exactly `{ cmd: "wave-done" }`. `["wave-done", "--pr-confirmed"]` sets a flag. Any other extra argument, or the flag given twice, is a usage error with exit 2. With the flag, wave-done runs neither `gh` nor `az`, prints `out.pr-confirmed`, and checks every other fact (report, manifest target, `handoff --check`) unchanged. `conductorWaveDone(ctx, deps)` keeps working with two arguments, so the flag is an optional third parameter.
6. **Host `none`.** In `open`, the no-remote refusal comes after the state-file read and the already-open refusal (both unchanged). It comes before the launcher pre-check (E493) and before the target's resolution and fetch (E488). It exits 1 and opens no window, fetches nothing, creates no mailbox and writes no state. The refusal comes before the fetch, so the config is read without a fetch. Under `"artifacts": "local"` it is read from the primary checkout. Otherwise it is read from the local `origin/<t>` ref, where `<t>` is the target known at that moment: the recorded run's target, else the given `--target`, else the manifest's `target:` line for `open --manifest`, else `main`. A config not present reads as no key, so the origin URL decides, and with no origin remote the host is `none`. `open` prints no extra line for this read. Wave-done needs a fetch of `origin/<target>`, so with no origin remote the existing fetch refusal comes first. Host `none` at the PR check is reached only when `prHost: "none"` is set while an origin exists, and it takes the unverifiable path of item 4 with `<why>` `prHost none`. That case gets no scenario and no required test: R8 defers wave-done with no remote.
7. **`hint.not-set`.** The conductor prints it, not the real seam, so a stubbed resolution with `source: "origin"` exercises it. Each CLI command prints it at most once, even when it resolves the host twice: a wave-done whose facts are met resolves again in the chained `open` of the next wave, and S7 asserts the hint appears once. The hint is printed only when the resolution carries an `originHost`; it never prints the text `undefined`. Which stream it goes to (out or err) is qa-engineer's interface choice. The hint prints only for a detected host, github or azure-devops, never for unknown or none (review round 1).
8. **Hygiene.** Source, docs and tests never write a full `https://` URL on an Azure DevOps host (`test/e234-hygiene-scan.test.mjs` scans tracked files). Tests build such origin URLs from parts or use host names only. Test titles carry no double quote (the CI named-tests check; see the E498 Amendment 1 precedent in `specs/e489-pr-auto-merge.md`).
9. **SOP and docs in place.** `content/skill-conductor.md` stays at 41 lines. Line 14 still starts with its current text, and `sop.no-remote` is appended after one space, so `test/e493-launcher-precheck.test.mjs` S5's `startsWith` still holds. Line 17 gets `sop.unverifiable` appended after one space. Lines 10 and 15 are unchanged (`test/e476-origin-main-reads.test.mjs` S3 pins `lines[9]` exactly; `test/e474-question-relay.test.mjs` S3 pins the end of line 15). In `docs/config.md`, both edits stay within their existing lines, and the section headings and `---` boundaries stay where they are (`test/e489-pr-host.test.mjs` S9, `test/e498-pr-auto-merge.test.mjs` S5).

## Planning grep (test impact)

These tests read or compare the output or text of `tools/conductor.ts`, `scripts/conductor.mjs`, `content/skill-conductor.md` or `docs/config.md`:

- **Owned, re-pinned by qa-engineer**:
  - `test/fixtures/e466/harness.mjs`: `USAGE` gets `wave-done [--pr-confirmed]`, plus the `prHost` stub.
  - `test/fixtures/e466/skill-conductor.expected.md`: lines 14 and 17.
  - `test/e465-config.test.mjs`: `WAVEDONE_SECTION`'s pr-open bullet gets `docs.later-wave`.
  - `test/e466-prompt.test.mjs` and `test/e466-wave-done.test.mjs`: re-pinned only if they go red. Every wave-done test there scripts a string PR state, so they are expected to stay green.
- **Outside the owned set, checked green after the change**:
  - `test/e466-window-state.test.mjs` and `test/e488-conductor-target.test.mjs`: the usage assertions read harness `USAGE` with `includes`.
  - `test/e466-rotation.test.mjs`: string PR states only; `createConductorHostDeps()` is built with no I/O.
  - `test/e474-question-relay.test.mjs`: 41 lines; the end of line 15 is unchanged.
  - `test/e476-origin-main-reads.test.mjs`: 41 lines; `lines[9]` is unchanged; the factPr `OPEN` path is unchanged.
  - `test/e488-sop-reads.test.mjs`: line 10 and 41 lines.
  - `test/e493-launcher-precheck.test.mjs`: line 14 is checked with `startsWith`.
  - `test/e488-wave-done-target.test.mjs`, `test/e488-read-location.test.mjs` and `test/e485-skip-done-waves.test.mjs`: string PR states through the harness, which has the `github` stub.
  - `test/e489-pr-host.test.mjs` S9 and `test/e498-pr-auto-merge.test.mjs` S5: the section boundaries are unchanged.
  - `test/lane-paths.test.mjs` CALLERS2: `tools/conductor.ts` adds an import of `tools/pr-host.ts`, not of `tools/lane-paths.ts`.
  - `content/skill-conductor.md` is in no compose golden and under no `test/context-budget.test.mjs` cap.
- **Red tests outside the owned set: none found.**

## Out of Scope

- The integrator's own Azure DevOps steps (E492).
- Several pull requests per wave (R17).
- Waiting for checks to start (E496).
- Full support for repositories with no remote, including wave-done under `prHost: none` (R8 defers Q4f–Q4h; *Design constraints* 6 states only the safe direction).
- Any change to `tools/pr-host.ts`, `tools/config.ts`, the integrator SOP, a config key or a schema version.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): release-engineer, after PASS.

## Dependencies / Prerequisites

- E488 and E489 are merged on `main` (wave 1 of `specs/fanout-conductor-precheck.md`; base `a8863f8f`). `resolvePrHost`, `prHostNotSetHint` and `PrHostResolution` are exported from `tools/pr-host.ts`. `readConductorFile`, `conductorRun` and `ConductorRun` are in `tools/conductor.ts`.
- Rulings R6, R8, R9, R10 and R11 are not reopened.
- The chain is pm → qa-engineer → sr-engineer → code-reviewer, then the lane stops at `stopped — awaiting manual verification` (S10, `device-or-person`). The integrator does not merge until the human runs S10 on the adopting repository.
- Visual Structural Assertions are omitted: there is no `design/<feature>.md`, mode = no-design.
- qa-engineer fills in the ticket's `Verification: automated test` lines with the test names (`docs/ticket-format.md` *Filling in the test name later*; this lane's own ticket file). No scenario is edited.

## Tasks

| id | role | scenarios | files |
|---|---|---|---|
| T-E490-01 | qa-engineer | S1–S8 tests; S9 re-pins; `qa_reports/expected-red_e490-wave-done-host.txt` | `test/e490-*.test.mjs` (new), `test/fixtures/e466/harness.mjs`, `test/fixtures/e466/skill-conductor.expected.md`, `test/e465-config.test.mjs`, `test/e466-wave-done.test.mjs` / `test/e466-prompt.test.mjs` only if red |
| T-E490-02 | sr-engineer | S1–S7 | `tools/conductor.ts`, `dist/tools/conductor.*`, `scripts/conductor.mjs` (header usage comment) |
| T-E490-03 | sr-engineer | S8, S9 (+ full `npm test`) | `content/skill-conductor.md`, `docs/config.md` |

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E490 | Conductor wave-done reads the PR on its host: a `deps.prHost` seam (`resolvePrHost`, E488 location rule); `gh` for `github` and `az repos pr show … --output tsv` (completed/active/abandoned → MERGED/OPEN/CLOSED) for `azure-devops`, with no fallback; a state that cannot be read (tool fails, host `unknown`) prints `out.pr-unverifiable`, sends no reply for it and keeps the integrator; `wave-done --pr-confirmed` takes only the PR fact; `open` refuses host `none` first; `hint.not-set` once per command; SOP lines 14 and 17 appended in place (41 lines); `docs/config.md` conductor paragraph and pr-open bullet; harness / SOP fixture / e465 `WAVEDONE_SECTION` re-pins (S1–S9; S10 device-or-person → stop at `stopped — awaiting manual verification`) | E488, E489 (merged, wave 1) | 11 | `tools/conductor.ts`, `dist/tools/conductor.*`, `scripts/conductor.mjs`, `content/skill-conductor.md`, `docs/config.md`, `test/e490-*.test.mjs`, `test/fixtures/e466/harness.mjs`, `test/e466-wave-done.test.mjs`, `test/e466-prompt.test.mjs`, `test/fixtures/e466/skill-conductor.expected.md`, `test/e465-config.test.mjs` | — |

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered. This is one ticket in one lane, serial after wave 1 on the same files.
- Scope Decision: `single-feature`: one ticket, one behaviour module plus its SOP and docs lines.
- Resource Audit: zero external references to fetch. The ticket and the spec name host names only (`dev.azure.com`, `gitlab.example.com`), with no URL.
- Question Batch / Ambiguity: none open. The ticket does not cover three edges: the config read in `open` before the fetch, wave-done under `prHost: none`, and the hint when there is no origin host. Each is settled in *Design constraints* 6–7 from the ticket's own order and location rule, R8/R9/R10, and the code. None changes a scenario's outcome, and none asks the human to choose.
- Architect: not needed (the seam and every string are fixed by the ticket; one behaviour module).
- Cut-Approval: batch lane. PM does not set `cut_approved` (Task-dispatched); the manifest tier decides against `specs/fanout-conductor-precheck.md` lane row e490.
