# e591-retire-visual-round

## Problem Statement
Since E435 no accepted write reaches `qa-engineer:FAIL`, the only state that ticks `visual_round`
(`tools/transitions.ts:652-664`). So the gate `VISUAL_ROUND_EXCEEDED` (`tools/transitions.ts:479-491`, cap
`VISUAL_ROUND_CAP` at `:391`) can never fire, and the handoff fields `visual_round`, `visual_rounds_total` and the
metrics field `visual_rounds` are always 0. They are dead weight in the registry, the handoff schema, the metrics
record and the docs. Separately, `tw_gate_stats` counts telemetry lines written under the pre-E435 name
`NON_QA_COMPLETED_TASKS_REJECTED` as `unregistered` instead of under its successor
`NON_JUDGE_COMPLETED_TASKS_REJECTED`. Rulings R2, R5, R12, R16, R17, R21 of
`docs/discussions/2026-12-14-gate-retro-followups.md`.

## User Stories
- As an agc maintainer, I want the unreachable visual round counter, its cap and its gate code removed, so that the registry, the handoff and the metrics describe only what the server can actually do.
- As a gate-retro reader, I want fires recorded under a renamed code to count under its current name, so that `tw_gate_stats` does not report a live gate as `unregistered`.

## Acceptance Criteria
Ticket: docs/tickets/E591.md

- S1 — The code and the cap are gone
- S2 — A version-17 handoff migrates to 18 without the visual fields
- S3 — New writes and reads carry no visual fields
- S4 — The ignored positional slot keeps the other counters right
- S5 — Metrics drop the visual term
- S6 — The old name counts under the new name
- S7 — SQLite mode is unaffected
- S8 — The architecture map stays consistent

Implementation notes for qa-engineer and sr-engineer (not a contract; the ticket file is):
- **Gate code (S1)**: remove `VISUAL_ROUND_EXCEEDED` from the `GateCode` union, its `GATE_REGISTRY` entry, the
  `TRANSITION_GATE_CODES` member and the mapping comments in `gates/registry.ts` (`:13,67-68,79,148-151,673`);
  remove the cap branch, the rejection-union member and the `visual_round` rejection detail in
  `tools/transitions.ts` (`:59,137,387-391,439,479-491`), and `VISUAL_ROUND_CAP_EXPORTED` (`:718`). Registry
  33 → 32. The `prev_visual_round` field of the `validateTransition` request and of the pipeline context
  (`gates/pipeline.ts:25`, `tools/handoff-orchestrator.ts:284-289,1384`) may go: it is an object field, not a
  positional slot.
- **Handoff (S2, S3)**: drop `visual_round` and `visual_rounds_total` from `tools/handoff-types.ts`, the parse
  (`tools/handoff-parse.ts:530-581,682,697`), the write (`tools/handoff-write.ts:75,90,200,240,571-596`) and the
  orchestrator (`:1423-1605,1704,1754`, including the Round-6 visual sentinel at `:1541-1547`). Handoff schema
  17 → 18 in `schema/versions.ts`; a v17 → v18 migration in `schema/migrations-handoff.ts` that deletes both keys
  and seeds nothing, per `docs/schema-versions.md` "Authoring a v(N) → v(N+1) migration". The positional
  `visualRound` slot of `writeHandoffState`'s positional form (`tools/handoff-write.ts:663,682,698`) and of the
  storage interface (`tools/storage.ts:63,138,153,172`) stays and is ignored (R16). The options-object form may
  drop `visualRound` / `visualRoundsTotal` from its type, but must still accept a call that passes them (the
  `.mjs` tests `test/e38-next-role-lookahead.test.mjs:46`, `test/e123b2-sidecars-lane-paths.test.mjs:57`,
  `test/e125a-lane-local-ledgers.test.mjs:720`, `test/e125c-index-compaction.test.mjs:395` pass them and are
  outside this lane's allowed paths): ignore unknown keys, never throw on them.
- **`computeNewRound` (S4)**: keep the `prev_visual_round` positional parameter (`tools/transitions.ts:627`),
  ignored; delete the trailing `prev_visual_rounds_total` (`:634`, R21) and stop passing it at
  `tools/handoff-orchestrator.ts:1512-1521`; return `{ review_round, hop_count, review_rounds_total }` only.
- **SQLite (S7)**: the `visual_round` column stays in the DDL and migration (`tools/storage-sqlite.ts:77,232`),
  is no longer read into the state (`:448-473`) and is written as 0 or not written; SQLite schema stays 2 (R17).
- **Metrics (S5)**: `tools/metrics.ts` drops `visual_rounds` from the record and the visual term from `one_pass`
  (`:21,23,47,120,124`); `emitFeatureMetrics` must ignore a passed `visualRoundsTotal` (same four tests).
  `scripts/summarize-metrics.mjs:95,108-109,119` and `tools/gate-stats.ts:59,104,369,377,428` stop reporting a
  visual mean; an old record's `visual_rounds` key is ignored, never an error.
- **Rename table (S6)**: in `tools/gate-stats.ts`, a one-entry map
  `NON_QA_COMPLETED_TASKS_REJECTED → NON_JUDGE_COMPLETED_TASKS_REJECTED`, applied where fires aggregate into
  `byCode` (`:270-290`), before the registry loop (`:310`) and the `unregistered` loop (`:330`). Retired codes
  (`VISUAL_ROUND_EXCEEDED`, E592's) are not in the table and stay `unregistered`.
- **Docs (S8)**: regenerate the generated blocks of `docs/agent-map.md` (`:51-85`, `:91-109`) with
  `npm run agent-map` only; fix the hand-written `:142` (`visual_round`, `tools/handoff-types.ts:64-191`) and the
  `tools/transitions.ts` / other moved citations at `:142,183,207,236` by hand; then `npm run check:agent-map`
  exit 0. `docs/schema-versions.md:12` plus a v18 row; `docs/architecture.md:78,123,265,269,271`;
  `docs/gate-retro-procedure.md:34-35,48,122,126`; `CLAUDE.md:79` (`VISUAL_ROUND_CAP=6`). Then `npm run build`
  and commit `dist/` with the sources.
- **Test re-baselines (qa-engineer)**: every pin listed in the ticket's "Test impact" survey, all inside the
  ticket's allowed paths: registry count 33 → 32 (`e26-gate-stats`, `e308`, `e419`, `e424`, `e431`, `e432`,
  `e433`, `e434`, `e448`, `e462`, `e509`, `error-code-contract`, `e453` `BASE_GATE_CODES`), `e35-pipeline-order`
  `TRANSITION_GATE_CODES`; `computeNewRound` whole-object compares (`qa-flow`, `visual-round-transitions`,
  `success-metrics`, `hop-count-transitions`); `success-metrics:558` key list; handoff version 17 pins and the
  re-registered migration chains (`schema-versions`, `e435`, `repro-first-gate`, `stale-dispatch-detection`,
  `e114`, `e22`, `e431`, `e432`, `skill-evolution-v3.11`, `e434`, `handoff-versioning`, `e461`,
  `cut-approval-gate`, `dispatch-pins`, `e23`, `handoff-migration`, `success-metrics`, `drift-skew`,
  `visual-gate-e2e`, `e116`, `e123b9`, `e183`, `e295`, `writestate-options-object`, `visual-round-sqlite`);
  `e26-gate-stats:221-229` removed-name list; `error-code-contract:29,565-566`. New scenario tests go in
  `test/e591-*.test.mjs`. Record every red in `qa_reports/expected-red_e591-retire-visual-round.txt`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | feature introduces no user-facing string; removed codes and fields are fixed by `docs/tickets/E591.md` Change 1–7 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The other visual gate codes (E420), `qa_round` and other dormant fields.
- Rewriting old sidecars (`metrics.jsonl`, `gate-telemetry.jsonl`) or old handoff files under `.current/history/`.
- `content/**` (no hit), compose goldens, `test/context-budget.test.mjs`, retros, `CHANGELOG.md`, `docs/backlog.md`.
- Raw handoff fixtures outside the allowed paths that still carry `visual_round: 0` (input only; the parser
  drops unnamed keys): `test/e235a-relative-prd-path.test.mjs`, `test/e31-config-nonfatal.test.mjs`,
  `test/e312-read-path-race.test.mjs`, `test/e325-drift-version-peek-race.test.mjs`,
  `test/e92-e86-handoff-write-boundary.test.mjs`, `test/handoff-write-arg-guard.test.mjs`,
  `test/lane-migrate.test.mjs`, `test/prompt-state-footer.test.mjs`, `test/eval/fixtures/workspace/.current/handoff.md`.
- Stale prose in `docs/qa-flow-enforcement-architecture.md:313` (`visual_round`, Round sentinel): outside the
  allowed paths, no check reads it; reported as a finding, not edited.

## Dependencies / Prerequisites
Base `c9b5df02` (E589 merged at `99080673`; `depends on: [E589]` holds). Fan-out manifest
`specs/fanout-e591-e593.md`, wave 1, batch lane (Decisions has a `人類` row dated 2026-12-14). No design file
(mode = no-design). Resource Audit: the ticket's only references are repo paths and the discussion record /
retro report in this repo — zero external references, `external_refs` omitted. Question Batch: zero questions.

Chain (manifest section 交給 lane 的 PM): v5 — qa-engineer writes the S1–S7 tests in `test/e591-*.test.mjs`,
re-baselines the pinned tests and writes `qa_reports/expected-red_e591-retire-visual-round.txt`; sr-engineer
implements without editing qa's tests; code-reviewer runs S1–S8 (S8 = `npm run check:agent-map`) and the full
suite per `docs/lane-protocol-addendum.md` §3, writes PASS and completes the tasks. No architect hop: the ticket
already fixes every design decision (R16, R17, R21) and file site, and the implementation notes above stand in
for a blueprint.

Allowed-path verification (PM grep at base, 2026-12-14): every `test/` file that names `visual_round`,
`visualRound`, `visual_rounds`, `VISUAL_ROUND`, `NON_QA_COMPLETED_TASKS_REJECTED`, handoff version 17 or registry
count 33 and would change result is inside the ticket's allowed paths. Hits outside are input-only fixtures (list
under Out of Scope), extra `visualRound` / `visualRoundsTotal` keys passed from `.mjs` (implementation note
above), negative checks on served text that this ticket does not change (`e16`, `e181`, `e393`, `phase-0-5-sop`,
`reviewer-completed-tasks-gate`, `context-budget` comments), unrelated `33`s (exit codes, VR-33, line numbers),
and `e325`'s v17 "no skew" case, which stays green (17 < 18 is not a future version). `tools/drift.ts`,
`index.ts`, `prompts/**`, `tools/registry.ts` have no hit. No `## Added during build` scenario needed.

PM probe (2026-12-14, at base `c9b5df02`, `node scripts/test-lock.mjs -- npm test`): exit 0, 5403 tests,
5400 pass, 0 fail, 3 skipped. Red test files at base: none. The change itself cannot be trial-run (code change);
the expected reds are the pins listed in the test re-baseline note above, all inside the allowed paths.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E591 | Retire `VISUAL_ROUND_EXCEEDED` / `VISUAL_ROUND_CAP`(`_EXPORTED`) (registry 33 → 32); drop handoff `visual_round` / `visual_rounds_total`, handoff schema 17 → 18 with a drop-keys migration; `computeNewRound` keeps the `prev_visual_round` slot, deletes trailing `prev_visual_rounds_total`; SQLite column kept unread, SQLite schema stays 2; metrics and gate-stats drop the visual term; `tw_gate_stats` rename table (one entry, `NON_QA_COMPLETED_TASKS_REJECTED` → `NON_JUDGE_COMPLETED_TASKS_REJECTED`); docs and agent map (regen + hand citations, `check:agent-map` exit 0) (S1–S8; R2, R5, R12, R16, R17, R21). Tasks T-E591-01..03 qa-engineer (scenario tests, gate-count pins, schema/round/metrics pins + expected-red manifest), T-E591-04..09 sr-engineer (04 gate code, 05 handoff schema 18 + migration, 09 handoff fields out of types/parse/write/orchestrator, 06 computeNewRound + SQLite, 07 metrics + gate-stats, 08 docs + map + build; order 04 → 05 → 09 → 06 → 07 → 08); code-reviewer judges S1–S8 + full suite and completes all | none | ~60 | `gates/registry.ts`, `gates/pipeline.ts`, `tools/transitions.ts`, `tools/handoff-orchestrator.ts`, `tools/handoff-types.ts`, `tools/handoff-parse.ts`, `tools/handoff-write.ts`, `tools/storage.ts`, `tools/storage-sqlite.ts`, `tools/metrics.ts`, `tools/gate-stats.ts`, `schema/versions.ts`, `schema/migrations-handoff.ts`, `scripts/summarize-metrics.mjs`, `dist/gates/*`, `dist/tools/*`, `dist/schema/*`, `docs/agent-map.md`, `docs/schema-versions.md`, `docs/architecture.md`, `docs/gate-retro-procedure.md`, `CLAUDE.md`, `test/e591-*.test.mjs`, `test/drift-skew.test.mjs`, `test/cut-approval-gate.test.mjs`, `test/dispatch-pins.test.mjs`, `test/e114-cut-approval-inheritance.test.mjs`, `test/e116-archive-on-feature-change.test.mjs`, `test/e123b9-lane-flip.test.mjs`, `test/e183-summarize-metrics-lane.test.mjs`, `test/e22-stale-notify.test.mjs`, `test/e23-evidence-schema.test.mjs`, `test/e26-gate-stats.test.mjs`, `test/e295-hop-cap-and-sop-halves.test.mjs`, `test/e308-single-source-tier-enum.test.mjs`, `test/e35-pipeline-order.test.mjs`, `test/e419-retired-write-mechanisms.test.mjs`, `test/e424-per-scenario-acceptance.test.mjs`, `test/e431-test-first-server-path.test.mjs`, `test/e432-judge-report-checks.test.mjs`, `test/e433-test-first-rules.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/e435-remove-old-path.test.mjs`, `test/e448-judge-evidence-checks.test.mjs`, `test/e453-served-text-v5.test.mjs`, `test/e461-sr-return-rag-cleanup.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/e509-batch-stop-lease.test.mjs`, `test/error-code-contract.test.mjs`, `test/handoff-migration.test.mjs`, `test/handoff-versioning.test.mjs`, `test/hop-count-transitions.test.mjs`, `test/qa-flow.test.mjs`, `test/repro-first-gate.test.mjs`, `test/schema-versions.test.mjs`, `test/skill-evolution-v3.11.test.mjs`, `test/stale-dispatch-detection.test.mjs`, `test/success-metrics.test.mjs`, `test/visual-gate-e2e.test.mjs`, `test/visual-round-sqlite.test.mjs`, `test/visual-round-transitions.test.mjs`, `test/writestate-options-object.test.mjs` | — |
