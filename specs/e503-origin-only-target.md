# e503-origin-only-target

## Problem Statement

An adopting repository keeps its target branch only on origin. `fanout.mjs handoff` and `fanout.mjs check` resolve the
target with `git rev-parse --verify` alone (`tools/fanout-handoff.ts:276-280`, `tools/fanout-manifest.ts:2108-2112`),
so both stop with `REF_NOT_FOUND`. Passing `--target origin/<b>` gets past that but prints
`目標分支對 origin：origin/origin/<b> 不存在` (`tools/fanout-handoff.ts:310-312`), and `handoff --check` counts a target or
closing annotation as MOVED only when the recorded branch name equals the current target letter for letter
(`tools/fanout-handoff.ts:528`, `:537`), so a section written with `origin/<b>` reads DIFF after the merge.

## User Stories

- As an integrator in a repository whose target branch lives only on origin, I want `fanout.mjs handoff` and `check` to
  use `origin/<b>`, so that I do not have to create a local branch just to close a wave.
- As an integrator, I want `origin/<b>` and `<b>` to name the same branch in the handoff facts and in `handoff --check`,
  so that a section written before or after a merge compares as MOVED, not DIFF.

## Acceptance Criteria

Ticket: docs/tickets/E503.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8.

Scope assumption (stated, not an option choice): the manifest row for lane e503 in `specs/fanout-merged-waves.md`
says "(S1–S7)", but the ticket also carries S8 (ruling R11, quoted in the ticket's Context). The ticket's scenarios
are the contract, so S8 is in scope.

## Copy / Strings

All strings come from the ticket's `## Copy / Strings` section, quoted verbatim.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| fact.target | `<b> @ <sha7>` (always the bare branch name, also when given as or resolved through `origin/<b>`) | docs/tickets/E503.md Copy / Strings; R1, R2 |
| fact.origin-only | `本機無 <b>，以 origin/<b> 為準` | docs/tickets/E503.md Copy / Strings; R5 |
| check.moved-local-created | `（本機已建 <b>）` (on a `MOVED` line) | docs/tickets/E503.md Copy / Strings; R8 |
| fact.origin-relation (unchanged) | `一致`, `本機領先 n`, `本機落後 n`, `分岔（…）`, `origin/<b> 不存在`, computed for the bare `<b>` | docs/tickets/E503.md Copy / Strings; R11 |
| REF_NOT_FOUND messages (unchanged) | today's `targetNotFoundMessage` / `baseNotFoundMessage` text, byte for byte | docs/tickets/E503.md Context, S7 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Design constraints (binding for qa-engineer and sr-engineer; no architect hop)

1. One resolver rule, applied in both files. A written target `w` (from `--target`, the `target:` line, the recorded
   `目標分支` fact or the default `main`; for `check`, the base) maps to a branch name and a commit:
   - `w` starts with `origin/` → name = `w` without that prefix; commit = `refs/remotes/origin/<name>` (R2, R11), also
     when a local `<name>` exists (S8).
   - otherwise, `w` resolves as today (`rev-parse --verify w^{commit}`) → name = `w`, commit as today (R1: a local
     branch still wins, S4; a sha or tag still works).
   - otherwise, `refs/remotes/origin/<w>` resolves → name = `w`, commit = that remote-tracking commit (R1, S1, S2).
   - otherwise → `REF_NOT_FOUND` with today's message, naming `w` as written (S7).
2. `handoff`: `目標分支` prints `<name> @ <sha7>`; `目標分支對 origin` compares the local `<name>` (or the target
   commit when it was not resolved through origin) with `refs/remotes/origin/<name>` as today, except that it prints `本機無 <name>，以 origin/<name> 為準` when there is no
   `refs/heads/<name>` and the commit came from `origin/<name>` (R5, R11). The lane-status fact counts commits against
   the resolved commit (or `origin/<name>`), not the bare name (S1). The closing annotation and the `未 push 的 commit`
   candidates use `<name>`.
3. `handoff --check`: `movedReason` compares the recorded branch name (from `目標分支` and from a closing annotation)
   with the current target after stripping one leading `origin/` from both (R2, S6). A recorded
   `目標分支對 origin` equal to `本機無 <name>，以 origin/<name> 為準` that now differs because a local `<name>` exists reads
   `MOVED` with reason `（本機已建 <name>）` (R8, S5). The legacy `origin/origin/<b> 不存在` value is not covered and stays
   DIFF (S6).
4. `check`: the base passes through the same rule; when it resolves only through `origin/<b>`, the diff runs against
   `origin/<b>` instead of exiting 2 (S2). An explicit `--base` that already resolves (a sha, `origin/<b>`) behaves as
   today. Which branch name `check` prints is left to qa-engineer (per the ticket review record).
5. `check` must not load the handoff module (existing comment at `tools/fanout-manifest.ts` `recordedTargetBranch`). The
   shared helper may live in `tools/fanout-manifest.ts` and be imported by `tools/fanout-handoff.ts`, or be duplicated;
   sr-engineer's choice.
6. No other file changes. `tools/lane-status.ts`, `scripts/fanout.mjs`, the launcher and the conductor stay untouched
   (R6; `computeLaneStatus` already accepts any `baseRef`).

## Planning grep (test impact)

Grepped `test/` for `REF_NOT_FOUND`, `目標分支對 origin` and `origin/origin`: hits in e177a, e284, e292, e296, e322,
e331, e386, e390, e487. e177a, e296, e322 and e331 fixtures have no remote at all. e386, e390, e487 and e292 use a bare
origin, but every unresolvable target they assert on is missing on origin too (also recorded in the discussion record's
*現況查證* table). e284 `target relation` asserts `origin/integ/x 不存在` for a local `integ/x` and `REF_NOT_FOUND` for
`nope/never` / `--upload-pack=x`, all unchanged under constraint 1. The integrator's pre-check ran an approximate change
against the 1376 fanout / lane-status / conductor / launcher tests with 0 failures (`specs/fanout-merged-waves.md`).
No test outside `test/e503-*.test.mjs` is expected to go red.

## Out of Scope

- The lane launcher's start point for wave 2 and later (`tools/lane-launch.ts:381-384`) and `agc feature start --base`
  (`bin/agc-init.mjs:2354-2355`) (R6).
- A lane branch that exists only on origin.
- Remotes other than `origin`.
- Reopening rulings R1–R11.
- Release bookkeeping (version, CHANGELOG, backlog done-marking): release-engineer, post-PASS.

## Dependencies / Prerequisites

None. Wave 1 of `specs/fanout-merged-waves.md`, no `depends on`. No design file (mode = no-design), so Visual
Structural Assertions are omitted. No question was batched: rulings R1, R2, R5, R8 and R11 settle every behaviour the
scenarios cover.

## Tasks

- [ ] T-E503-01 [P0] qa-engineer: write S1–S8 as tests in `test/e503-origin-only-target.test.mjs` (temp repos with a bare origin; red before the build) | depends_on: none
- [ ] T-E503-02 [P0] sr-engineer: implement constraints 1–6 in `tools/fanout-handoff.ts` and `tools/fanout-manifest.ts`, rebuild `dist/tools/fanout-handoff.*` and `dist/tools/fanout-manifest.*`, all of `test/e503-*` plus the full suite green | depends_on: T-E503-01

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E503 | `fanout handoff` / `check` accept a target branch that exists only on origin: one resolver (local first, then `origin/<b>`; `origin/<b>` names `<b>` and uses the remote-tracking commit); `目標分支` always the bare name; `本機無 <b>，以 origin/<b> 為準` when there is no local `<b>`; `handoff --check` treats `origin/<b>` and `<b>` as one branch and reads `（本機已建 <b>）` as MOVED; `REF_NOT_FOUND` unchanged (S1–S8) | — | 7 | `tools/fanout-handoff.ts`, `tools/fanout-manifest.ts`, `dist/tools/fanout-handoff.*`, `dist/tools/fanout-manifest.*`, `test/e503-*.test.mjs` | — |

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered. One ticket in one lane; the two source files share one resolver rule.
- Scope Decision: `single-feature`: one ticket, one resolver change in two modules.
- Resource Audit: zero external references (no URL, design link or outside ticket in the ticket or the discussion record).
- Question Batch / Ambiguity: none open. S8 vs the manifest row's "(S1–S7)" is settled by the ticket itself (R11 in its
  Context), stated under Acceptance Criteria. The `check` fallback for an explicit unresolvable `--base` follows R1
  ("the commands") and constraint 1; it changes no scenario's outcome.
- Architect: not needed (two modules, no data model or API change; the resolver rule is fixed by R1/R2/R11).
- Cut-Approval: batch lane. PM does not set `cut_approved` (Task-dispatched); the manifest tier decides against
  `specs/fanout-merged-waves.md` lane row e503.
