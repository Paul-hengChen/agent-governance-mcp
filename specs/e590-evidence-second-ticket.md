# e590-evidence-second-ticket

## Problem Statement

When a fan-out lane carries more than one ticket, `node scripts/lane-status.mjs --rollup` reports a false
`EVIDENCE MISMATCH` for the lane while it works its second ticket. `completed_tasks` is cleared when
`active_feature` changes, but `checkLaneEvidence` (`tools/lane-status.ts`) scopes on-disk PASS evidence by the
feature's leading ticket id (`featureTicketToken`). A second ticket's feature is named
`<lane id>-<ticket id>-<slug>`, so the token stays the first ticket's id, the first ticket's PASS reports land in
`evidenceWithoutClaim`, and the roll-up prints "reconcile before closing" at every wave close. Full analysis:
the ticket file's Context section (rulings R5–R8, R10, R11).

## User Stories

- As an integrator closing a wave, I want the roll-up to report a lane's second ticket without a false evidence
  mismatch, so that "reconcile before closing" only appears when there is something to reconcile.
- As a lane maintainer, I want single-ticket lanes, the lane id and `featureTicketToken` to behave exactly as
  before, so that no other lane-status output moves.

## Acceptance Criteria

Ticket: docs/tickets/E590.md

Scenarios: S1, S2, S3, S4, S5, S6 (the ticket file is the contract; no Given / When / Then is copied here).

### Token rule (restated from the ticket's Context, R6 / R8 / R10 / R11 — for the build, not a new requirement)

The token `checkLaneEvidence` uses to scope evidence ids (`inScope` and the `ticketToken` field / filter text)
is derived as follows:

1. `lead = featureTicketToken(activeFeature)` (unchanged function). If `lead` is null, the token is null (today's
   behaviour).
2. Take the text after `lead` and its hyphen in the lowercased, trimmed feature id; call `resolveLaneName` on it
   (already imported from `tools/lane-paths.ts`). If it returns `LEGACY_LANE`, the token is `lead`.
3. Split each id into **letters** (the part before the first digit) and **number** (the first run of digits,
   any letter suffix ignored). If the second id's letters equal `lead`'s letters and its number is strictly
   larger, the token is the second id; otherwise the token is `lead`.

Examples pinned by the scenarios: `e578-e579-x` → `e579`; `e578-agent-map-lines` → `e578`; `e486-e2e-tests` →
`e486`; `e177b-e180-x` → `e180`; `e511a-e511b-x` → `e511a`.

Constraints: `TICKET_ID_RE` is never restated (no new ticket-id regex; a digit split such as `/^([a-z]*)(\d+)/` on an
already-resolved id is the letters/number split, not a ticket-id pattern); no new import is added (the
`test/lane-paths.test.mjs` importer allow-list is unaffected). `featureTicketToken`, `laneIdFromBranch` and the
voided-ledger fallback `voidedTaskIds(workspacePath, lane ?? <leading id> ?? PRIMARY_LANE)` keep the leading id —
the fallback MUST keep using the leading id, not the new token.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string is added or changed; the existing filter text interpolates the new token value |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- `featureTicketToken`, `laneIdFromBranch`, the voided-ledger fallback key (integrator ruling).
- `tools/lane-paths.ts` and `TICKET_ID_RE` (not touched, not exported, not restated).
- Lanes that work a smaller ticket id after a larger one (keep today's behaviour, R8).
- Tracker ids of the letters-hyphen-digits form (`ABC-123-…`).
- The feature naming rule itself.
- Release bookkeeping (CHANGELOG, `docs/backlog.md` done-mark): integrator / release-engineer, not this lane.

## Dependencies / Prerequisites

- None blocking. No `design/<feature>.md` (mode = no-design; Visual Structural Assertions omitted).
- Resource Audit: the ticket cites only repository paths and the in-repo discussion record
  `docs/discussions/2026-12-14-wave1-review-leftovers.md`; no external reference (zero `http(s)://`, Figma, JIRA
  hits) → `external_refs` omitted.
- Question Batch: zero clarifications — the ticket's Context fixes the rule, its examples and its exclusions.
- Routing: v5 chain qa-engineer → sr-engineer → code-reviewer. No architect hop: one function in one module, no
  data model, no cross-cutting API. `dispatch_mode: feature` (the false mismatch is a bug, but the fan-out manifest
  directs the v5 feature chain and qa-engineer writes `qa_reports/expected-red_<feature>.txt` either way).
- Test placement: new `test/e590-evidence-second-ticket.test.mjs` (creation pre-authorized by the lane row's
  `test/e590-*.test.mjs`). `test/e177b-lane-status.test.mjs` is owned but expected unchanged
  (`featureTicketToken("release-v4-wave9")` stays null).
- Expected red before the build: S1, S2, S4 (the `e177b-e180-x` case) in the new test file. S3, S5, the
  `e486-e2e-tests` and `e511a-e511b-x` cases of S4, and S6 are expected green before and after (regression pins).

- PM probe (2026-12-14, base `ddd4f2b3`): `node scripts/test-lock.mjs -- npm test` exit 0 — 5398 tests, 5395 pass,
  0 fail, 3 skipped. No red test file (none in forbidden paths).

## Tasks

- [ ] T-E590-01 [P0] qa-engineer: write `test/e590-evidence-second-ticket.test.mjs` covering S1–S5 against
  `dist/tools/lane-status.js` (scratch lane workspaces with handoff + `qa_reports/review_<id>.md` PASS reports;
  S2 via the same-feature roll-up + its renderer; S5 via a git worktree fixture on branch `feat/e578-e579-x`), list
  S6's `npm run build` command scenario, and write `qa_reports/expected-red_e590-evidence-second-ticket.txt` | depends_on: none
- [ ] T-E590-02 [P0] sr-engineer: in `tools/lane-status.ts` add the evidence-token derivation (token rule above) and
  use it in `checkLaneEvidence` for `inScope`, `ticketToken` and the filter text, keeping the voided-ledger fallback
  on the leading id (S1, S2, S3, S4) | depends_on: T-E590-01
- [ ] T-E590-03 [P1] sr-engineer: confirm `featureTicketToken` / `laneIdFromBranch` untouched (S5), run
  `npm run build` and commit the regenerated `dist/tools/lane-status.{js,js.map,d.ts,d.ts.map}` (S6) | depends_on: T-E590-02

## Gate Summary

| gate | outcome |
|---|---|
| Visual State-Count Split | not triggered (no design) |
| Geometric-Density Split Gate | not triggered (no design) |
| Parallel-Lane Cut | not triggered — single lane, one module |
| Scope Decision Gate | not gated (no design); `scope_decision: single-feature` recorded anyway |
| Resource Audit Gate | zero external refs → `external_refs` omitted |
| Source-Credibility Gate | not applicable |
| Question Batch Gate | no-op (zero clarifications) |
| Ambiguity Gate | clear |
| Cut-Approval Gate | batch lane: manifest tier, coordinator attests; PM does not set `cut_approved` |
| Manifest-Tier Self-Attestation | no option choice, no needs-human-ruling item |

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E590 | `checkLaneEvidence` scopes evidence by the second ticket id of a `<lane id>-<ticket id>-…` feature (S1–S6); tasks T-E590-01..03 | none | 6 | `tools/lane-status.ts`, `dist/tools/lane-status.js`, `dist/tools/lane-status.js.map`, `dist/tools/lane-status.d.ts`, `dist/tools/lane-status.d.ts.map`, `test/e590-evidence-second-ticket.test.mjs` | — |
