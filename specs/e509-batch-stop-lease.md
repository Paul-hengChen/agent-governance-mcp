# e509-batch-stop-lease

## Problem Statement

A batch lane runs its tickets one after another in one worktree, so they share one lane handoff. When a ticket
stops, the stopping role writes `status=Blocked` with `blocking_reason` set to the ticket's `stopped — <reason>`
status line (`docs/lane-protocol.md`, batch lane, *怎麼停* (d)). The feature lease counts every fresh `Blocked`
handoff as held, so the first write of the lane's next ticket, under its own `active_feature`, is rejected
`FEATURE_LEASE_HELD` for up to 30 minutes. Ruling R6 (`docs/discussions/2026-12-05-e505-e510.md`): a handoff with
`status: Blocked` whose `blocking_reason` starts with `stopped — ` holds no lease; every other `Blocked` or `FAIL`
handoff holds it as today.

## User Stories

- As a batch lane, I want a stopped ticket to release the feature lease, so that the lane's next unrelated ticket
  can start at once instead of being rejected `FEATURE_LEASE_HELD`.
- As a maintainer, I want an ordinary `Blocked` or `FAIL` handoff to keep holding the lease, so that the one
  unfinished feature per workspace rule stays in force everywhere else.

## Acceptance Criteria

Ticket: docs/tickets/E509.md

Scenarios: S1, S2, S3, S4, S5. The ticket's `## Added during build` section is empty at cut time. Every scenario
carries `Verification: automated test`.

Each scenario is tested twice: in file mode (`FileHandoffStorage`) and in SQLite mode, both through
`handleUpdateState` (the ticket's Context requires `blocking_reason` to reach the gate in both modes). Tests live in
`test/e509-*.test.mjs`.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| lease.batch-stop-prefix | `stopped — ` (the word `stopped`, a space, U+2014 EM DASH, a space; matched at the start of `blocking_reason`) | docs/tickets/E509.md S1, S4; ruling R6 |
| FEATURE_LEASE_HELD hintStatic (unchanged) | today's `hintStatic` text in `gates/registry.ts`, byte for byte | docs/tickets/E509.md Context |
| registry.feature-lease.triggerEdge | the current text, with the parenthetical `(status != PASS; Blocked counts as held)` changed so that it names the batch stop as the exception: a `Blocked` handoff whose `blocking_reason` starts with `stopped — ` holds no lease. Exact wording: sr-engineer's choice within constraint 4 | docs/tickets/E509.md Context; authored-here — the ticket fixes the content, not the words |
| registry.feature-lease.clearingArtifact | the current list plus one item: the incumbent's handoff is a batch stop (`status` Blocked, `blocking_reason` starting `stopped — `). Exact wording: sr-engineer's choice within constraint 4 | docs/tickets/E509.md Context; authored-here — as above |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Design constraints (binding for qa-engineer and sr-engineer; no architect hop)

1. **Predicate** (`gates/feature-lease.ts`): `FeatureLeaseFields` gains an optional `blocking_reason?: string`.
   `isFeatureLeaseHeld` returns `false` when `prevState.status === "Blocked"` and `blocking_reason` starts with
   `stopped — ` (a prefix test, not a substring test: S4). The check sits beside the PASS and release-closing
   releases, before the age test, so the batch stop releases regardless of age. `FAIL` with the same reason still
   holds (S5); `Blocked` with no reason or another reason still holds (S2, S3). The module stays import-free and
   pure; the header comment's "Blocked counts as held" line names the exception.
2. **Wiring** (`tools/handoff-orchestrator.ts`, `FEATURE_LEASE` step): `leaseFields` passes
   `blocking_reason: prevState.blocking_reason` in every storage mode (unlike `pending_notes`, it is NOT gated on
   `FileHandoffStorage`). Both `parseHandoff` and the SQLite reader already surface `blocking_reason` on the state
   object; no storage, parse or write change is needed. The step's comment "Blocked still holds" names the exception.
   The literal `isFeatureLeaseHeld` call stays in the file.
3. **Registry** (`gates/registry.ts`, the `FEATURE_LEASE_HELD` entry): update `triggerEdge` and `clearingArtifact`
   per Copy / Strings. `armCondition` stays `isFeatureLeaseHeld(prevState, incoming active_feature, now,
   LEASE_TTL_MIN)` (its camelCase names are checked literally against the orchestrator,
   `test/error-code-contract.test.mjs` "orchestrator-producer armCondition predicate names"). `hintStatic`,
   `producer`, `envelope`, `documentedInProse` unchanged. No gate is added or removed: `GATE_REGISTRY.length`
   stays 33 (asserted in several suites).
4. **Text limits** for the new registry and comment text: no `role:Status` pair (e.g. `pm:Blocked`) in
   `triggerEdge` (the entry is on the free-English allowlist in `test/error-code-contract.test.mjs`); no new
   camelCase identifier in `armCondition`; no absolute path or full host URL.
5. **Out of these paths**: the batch stop that writes nothing (hop or round cap used up) keeps the last written
   state's lease, as today; nothing in `tools/handoff-write.ts`, `tools/storage-sqlite.ts` or `tools/handoff-parse.ts`
   changes.

## Planning grep (test impact)

Grepped `test/` for `Blocked counts as held`, `FEATURE_LEASE_HELD`, `stopped — `, `triggerEdge`, `clearingArtifact`.
`test/feature-lease.test.mjs` FM2 / SQ3 / E1A-3b seed or build a `Blocked` incumbent without a `stopped — ` reason,
so they stay red-to-the-incoming-write as today. `test/error-code-contract.test.mjs` reads the registry fields
generically (non-empty fields, armCondition names in the orchestrator, the free-English allowlist for
FEATURE_LEASE_HELD `triggerEdge`); constraints 3 and 4 keep it green. The `stopped — ` hits in e422, e425, e427, e428
are ticket-file and doc-text tests, unaffected by the gate. No test outside `test/e509-*.test.mjs` is expected to go
red.

## Out of Scope

- A stop that writes nothing because the hop or round cap is used up.
- The lease's 30-minute window (`LEASE_TTL_MIN`) and `lease_override`.
- The open-task check at PASS (E510, the next wave).
- The served prose in `content/coord-03-core-fallback.md` ("`Blocked` counts as held") — outside this ticket's
  allowed paths; reported to the integrator as a follow-up, not changed here.
- Reopening ruling R6 or any other ruling.
- Release bookkeeping (version, CHANGELOG, backlog done-marking): release-engineer, post-PASS.

## Dependencies / Prerequisites

None. Wave 4 of `specs/fanout-merged-waves.md`, lane e509, no `depends on`. No design file (mode = no-design), so
Visual Structural Assertions are omitted. No question was batched: ruling R6 and the ticket's Context settle every
behaviour S1–S5 cover; the registry wording is an interface detail left to sr-engineer within constraint 4.

## Tasks

- [ ] T-E509-01 [P0] qa-engineer: write S1–S5 as tests in `test/e509-batch-stop-lease.test.mjs`, file mode and SQLite mode, through `handleUpdateState` (S1 red before the build), plus registry checks (triggerEdge / clearingArtifact name the batch stop, hintStatic byte-unchanged, armCondition unchanged) | depends_on: none
- [ ] T-E509-02 [P0] sr-engineer: implement constraints 1–4 in `gates/feature-lease.ts`, `tools/handoff-orchestrator.ts`, `gates/registry.ts`, rebuild their `dist/` files, all of `test/e509-*` plus the full suite green | depends_on: T-E509-01

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E509 | A batch stop (`status` Blocked, `blocking_reason` starting `stopped — `) releases the feature lease; ordinary Blocked, Blocked with no reason, and FAIL still hold (S1–S5); `blocking_reason` reaches the gate in file and SQLite mode; registry `triggerEdge` / `clearingArtifact` name the batch stop, hint unchanged | — | 7 | `gates/feature-lease.ts`, `gates/registry.ts`, `tools/handoff-orchestrator.ts`, `dist/gates/feature-lease.*`, `dist/gates/registry.*`, `dist/tools/handoff-orchestrator.*`, `test/e509-*.test.mjs` | — |

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered. One ticket in one lane; the predicate, its wiring and its registry text are one
  change.
- Scope Decision: `single-feature`: one ticket, one predicate clause plus one passed field.
- Resource Audit: zero external references (no URL, design link or outside ticket in the ticket or ruling R6).
- Question Batch / Ambiguity: none open. R6 fixes the rule; S4 fixes prefix-not-substring; S5 fixes FAIL.
- Architect: not needed (three files, no data model, schema or API change; `blocking_reason` is already persisted
  and read in both modes).
- Cut-Approval: batch lane. PM does not set `cut_approved` (Task-dispatched); the manifest tier decides against
  `specs/fanout-merged-waves.md` lane row e509.
