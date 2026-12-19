# e618-coordinator-post-split

## Problem Statement
After the role splits and deletions (E601–E616) the coordinator SOP still routes design requests straight to
architect, has no execute-directly row for research, labels the feature lease with the split gate's name and carries a
roll-up duty the integrator already owns, asks for a frame-scoped Figma link per split row, lets direct work write
state, and opens its `docs/*` pull request with GitHub commands only. A few user docs repeat the stale wording. This is a
text-only change to five coordinator SOP fragments and five docs, plus the tests that pin them.

## User Stories
- As a coordinator agent, I want the SOP's routing, lease and bookkeeping text to match the post-split roles, so that I
  route design work to pm, run research directly and open my `docs/*` pull request on any host.
- As an agc maintainer, I want the user docs to match the SOP, so that the routing diagram, config reference and
  architecture map do not describe removed behaviour.

## Acceptance Criteria
Ticket: docs/tickets/E618.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8 (every scenario carries its own verification line in the ticket file).

| scenario | covered by | task |
|---|---|---|
| S1 — design and research route as ruled | `test/e618-coordinator-post-split.test.mjs` (claude-code and a host without subagents) | T-E618-01 → T-E618-03 |
| S2 — lease paragraph label, no roll-up duty | `test/e618-coordinator-post-split.test.mjs` | T-E618-01 → T-E618-04 |
| S3 — split table names a ticket file | `test/e618-coordinator-post-split.test.mjs` | T-E618-01 → T-E618-03 |
| S4 — SOP steps 4b and 5 | `test/e618-coordinator-post-split.test.mjs` | T-E618-01 → T-E618-03 |
| S5 — `docs/*` pull request follows the host | `test/e618-coordinator-post-split.test.mjs` | T-E618-01 → T-E618-04 |
| S6 — smaller wording fixes (brief line, attestation, Opt-out, loop item 0, Evidence-Citation, usage hook, served `<agc install>` fill) | `test/e618-coordinator-post-split.test.mjs` | T-E618-01 → T-E618-03, T-E618-04 |
| S7 — retro note and user docs | the ticket's grep command verbatim | T-E618-06 |
| S8 — full suite passes | `node scripts/test-lock.mjs -- npm test` | T-E618-02, T-E618-05 (re-pins), T-E618-07 (re-baselines), all |

## Copy / Strings
The ticket file's Context changes 1–16 quote every new and replaced string verbatim; that file is the contract and the
strings are not copied here.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| e618.changes | the quoted text of each of Context changes 1–16 | docs/tickets/E618.md, Context changes 1–16 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- K10 (coord-03 PASS row as E615 writes it), K14 (`driftBaselineIds` kept), K15 (gate retro trigger kept).
- Moving the multi-feature split to spec-workshop (R9, deferred past 6.0.0).
- Any TS change: `scripts/feature-rollup.mjs`, `tools/feature-rollup.ts`, `tools/join-precondition.ts`; no `dist/**`.
- Constitution fragments: every compose golden other than `skill-coordinator-monolith.txt` must come out byte-identical.

## Dependencies / Prerequisites
- E610 and E622 are merged on this lane's base (`cb7ca910`), so every coord site is located by quoted text.
- No design file (`design` field absent), no external references: Resource Audit found zero hits outside the
  discussion record path, which is in-repo. No question batch, no ambiguity.
- Architect: not routed. Text-only SOP/doc change, no new module, data model or API; next role is qa-engineer.

### Test impact verified against the current tree (`cb7ca910`)
Ticket line numbers are from `6c59c6ff`; every site was located by quoted text. Discrepancies:
1. `test/design-auditor-volume-guard.test.mjs` no longer exists (E612 removed it): nothing to do for its AC3.
2. The E604 brief-line test is `test/e604-core-sop-wins.test.mjs` (`ROLE_GUIDE_LINE` at `:30`, S1 at `:101-119`, golden
   check at `:218`).
3. Current line numbers: coord-01 routing row `:19`, execute-directly row `:23`, design-decision bullet `:31`, resume
   sentence `:45`, pre-fill sentence `:47`, Split Table `:54-56` (the current header also has a `key visual widgets`
   column, which the 8-column header drops), *How to proceed* `:59`; coord-03 attestation `:3`, Opt-out `:7`, lease
   paragraph `:11`, Feature-lease gate row `:36`, loop item 1 `:49`, Bookkeeping `:58`, Evidence-Citation `:64`; coord-07
   step 4 `:6`, step 4a `:7`, step 5 no-gate bullet `:13`; `docs/config.md` `prHost` `:57`, `prAutoMerge` `:58`,
   `AGC_AUTO_ROUTE` `:629`; `docs/agent-map.md` roll-up line `:170`.
4. `docs/agent-map.md:170` already cites the integrator Stage 6 roll-up at `content/skill-integrator.md:190`, which is
   the current line; no re-cite is needed. All other agent-map citations of coord files (coord-02 `:8`, `:9`,
   `:23-26`; coord-03 `:11`, `:25`; coord-06 `:7`) lie before the change 6 and 10 insert points.
5. `test/context-budget.test.mjs` AC8 teamwork cap is `20001` (`:705`), with re-baseline history as inline comments
   (E611–E610 at `:700-704`); the E618 history line goes there.
6. Other test files that mention the changed strings were checked and pin something else (integrator, constitution,
   release script, fan-out fixtures): `e115`, `e132`, `e178a`, `e178b`, `e226`, `e296`, `e381`, `e394`, `e445`, `e462`,
   `e472`, `e492`, `e516`, `e610`, `e622`; `test/fixtures/e612/content-changes.patch` is not applied by any test.
7. Every remaining Test impact claim holds: `feature-scope-gate:65-68` (AC4 `figma link`), `e428-tracker-mirror` coord-01
   sha (`c7768277…`), `e438:36`, `e517:73-75`, `e543:65`, `e425:79` (`ESC_ROWS`), `e350:47`, `e447:27` (`C_CO3K`),
   `e549:78` (section body).

No file outside the ticket's allowed paths is needed, so no `## Added during build` scenario is appended.

Cut amended by the coordinator before pre-review: the re-baselines (e428 sha, monolith golden, AC8 cap) move from sr-engineer to qa-engineer as T-E618-07, produced from the ticket text in a scratch copy (only qa-engineer writes test files; same method as E610 and E615); the 9-file re-pin task is split into T-E618-02 (5 files) and T-E618-05 (4 files) to stay within the task-size budget.

## Cut

| id | desc | depends_on | est. files | touches |
| ---|---|---|---|--- |
| T-E618-01 | qa-engineer: write `test/e618-coordinator-post-split.test.mjs` covering S1–S6 against the composed coordinator guide (S1 for `host` `"claude-code"` and a host without subagents; S6 incl. served `<agc install>` fill); list the red tests in `qa_reports/expected-red_e618-coordinator-post-split.txt` | none | 1 | `test/e618-coordinator-post-split.test.mjs` |
| T-E618-02 | qa-engineer: re-pin existing tests to the ticket's new text (part 1): feature-scope-gate AC4 (`ticket file`), e604-core-sop-wins S1 brief line (change 7), e438 site 6 (`**Feature lease**`), e517 and e543 lease-paragraph finder (`**Feature lease**`) | T-E618-01 | 5 | `test/feature-scope-gate.test.mjs`, `test/e604-core-sop-wins.test.mjs`, `test/e438-origin-fenced-labels.test.mjs`, `test/e517-coord-batch-stop-lease.test.mjs`, `test/e543-coord-lease-pm-path-rule.test.mjs` |
| T-E618-03 | sr-engineer: coord-01 changes 1, 2, 5; coord-02 change 7; coord-06 change 13; coord-07 changes 6, 12 | T-E618-02, T-E618-05, T-E618-07 | 4 | `content/coord-01-core-head.md`, `content/coord-02-host-dispatch.md`, `content/coord-06-host-token.md`, `content/coord-07-core-sop.md` |
| T-E618-04 | sr-engineer: coord-03 changes 3, 4, 8, 9, 10, 11, 16 | T-E618-02, T-E618-05, T-E618-07 | 1 | `content/coord-03-core-fallback.md` |
| T-E618-05 | qa-engineer: re-pin existing tests to the ticket's new text (part 2): e425 Feature-lease gate row in `ESC_ROWS`, e350 drop the roll-up count (writer-action assertion stays), e447 `C_CO3K` (agc's `docs/config.md`), e549 section body (kept sentence + change 16) | T-E618-01 | 4 | `test/e425-stop-ticket-batch.test.mjs`, `test/e350-fanout-call-form.test.mjs`, `test/e447-served-text.test.mjs`, `test/e549-cite-prs-remove-reports.test.mjs` |
| T-E618-06 | sr-engineer: docs changes 14 and 15 (gate-retro `version` sentence, architecture routing diagram, config `prHost`/`prAutoMerge`/`AGC_AUTO_ROUTE`, addendum drops `feature-rollup.mjs`, agent-map roll-up line) then `npm run check:agent-map` | T-E618-02, T-E618-05, T-E618-07 | 5 | `docs/gate-retro-procedure.md`, `docs/architecture.md`, `docs/config.md`, `docs/lane-protocol-addendum.md`, `docs/agent-map.md` |
| T-E618-07 | qa-engineer: re-baselines from the ticket's content text applied in a scratch copy (`agc trial`): re-freeze the coord-01 sha in e428-tracker-mirror (one re-pin comment), regenerate `skill-coordinator-monolith.txt` with `scripts/capture-constitution-golden.mjs` (other goldens byte-identical), move the AC8 teamwork bundle cap to the measured size with one E618 history line | T-E618-01 | 3 | `test/e428-tracker-mirror.test.mjs`, `test/fixtures/compose-golden/skill-coordinator-monolith.txt`, `test/context-budget.test.mjs` |
