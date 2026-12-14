# Tests — e591-retire-visual-round

Ticket: docs/tickets/E591.md. New test file: `test/e591-retire-visual-round.test.mjs`. Placement: the dispatch brief's `Test-file placement` line pre-authorized `test/e591-*.test.mjs`. Every other edited file is a re-baseline listed in the ticket's `allowed paths`. No test file outside `allowed paths` was edited.

## Scenario → Test Map

| scenario | test file | exact test name | state on current dist |
|---|---|---|---|
| S1 | test/e591-retire-visual-round.test.mjs | S1 — The code and the cap are gone | red |
| S2 | test/e591-retire-visual-round.test.mjs | S2 — A version-17 handoff migrates to 18 without the visual fields | red |
| S3 | test/e591-retire-visual-round.test.mjs | S3 — New writes and reads carry no visual fields | red |
| S4 | test/e591-retire-visual-round.test.mjs | S4 — The ignored positional slot keeps the other counters right | red |
| S5 | test/e591-retire-visual-round.test.mjs | S5 — Metrics drop the visual term | red |
| S6 | test/e591-retire-visual-round.test.mjs | S6 — The old name counts under the new name | red |
| S7 | test/e591-retire-visual-round.test.mjs | S7 — SQLite mode is unaffected | red (skips if better-sqlite3 is absent) |
| S8 | (command scenario) | `npm run check:agent-map`. The judge runs it. | n/a |

The Verification lines for S1–S7 in docs/tickets/E591.md now read `test test/e591-retire-visual-round.test.mjs — <title>`. `node scripts/check-tickets.mjs docs/tickets/E591.md` reports 0 problems.

## Open Interface Details

The scenarios leave these details open. The tests pin them as follows; sr-engineer builds to these values.

- **computeNewRound.** The signature keeps the positional `prev_visual_round` slot (2nd) and ignores it. The trailing `prev_visual_rounds_total` (9th) is deleted; a caller that still passes it is ignored. The return value is exactly `{ review_round, hop_count, review_rounds_total }`, compared as a whole object.
- **validateTransition.** A `prev_visual_round` of any value rejects nothing. The `attempted` envelope carries no `visual_round`. When `prev_visual_round` is 6 and `prev_hop_count` is 14, the result is `HOP_CAP_EXCEEDED`.
- **`VISUAL_ROUND_CAP_EXPORTED`** is no longer exported from `dist/tools/transitions.js`. S1 checks that neither `VISUAL_ROUND_EXCEEDED` nor `VISUAL_ROUND_CAP` appears in `dist/**/*.{js,d.ts}`, in the `.ts` sources under gates/, tools/, schema/, guards/, lib/, prompts/ and transport/, or in index.ts. Code comments count: the visual-cap comment in `tools/transitions.ts` and the mapping row in `gates/registry.ts` must go.
- **gates/registry.ts comments**, checked by test/error-code-contract.test.mjs:
  - Required strings: `The 32-gate catalog`, `---- transition-json (codes 1-5)`, `---- orchestrator-json (codes 6-11)`, `---- plain-text (codes 12-31)`, `tool-boundary (code 32)`, `The 5 codes`, `15-member TransitionRejection["error"] union`, `10 additional handler-side`.
  - Forbidden strings: the old 33 / 6 / 16 / `codes 1-6)` / `code 33` forms.
  - The errorCode→doc-file mapping comment loses the `VISUAL_ROUND_EXCEEDED` row, so no `(none)` row is left.
  - The `documentedInProse` field comment keeps `Every entry is true` and names neither `VISUAL_ROUND_EXCEEDED` nor `E420 owns the visual family`.
- **Handoff v17→18 migration.** The step drops only `visual_round` and `visual_rounds_total` and stamps 18. The tests that rebuild the chain by hand (cut-approval-gate, dispatch-pins, e23) register `up: ({ visual_round, visual_rounds_total, ...i }) => ({ ...i, schema_version: 18 })`. The refuse-loud and skew text says `server max 18` / `server max v18`. Future-version probes now use 19.
- **Writers.** `writeHandoffState` and `FileHandoffStorage.writeState` / `SqliteHandoffStorage.writeState`, in both the options-object form and the positional form, accept the `visualRound` and `visualRoundsTotal` keys and the positional `visualRound` slot, and persist nothing from them. `hopCount` still lands in its own slot after the ignored `visualRound` slot.
- **Old test files outside `allowed paths` still pass these keys**, so the build must accept them without throwing:
  - `visualRoundsTotal: 0` in e123b2, e125a, e125c and success-metrics.
  - `visualRound` in e38.
  - Hand-written fixtures with `visual_round: 0` lines in e123b9, e235a, e31, e312, e325, e92, handoff-write-arg-guard and lane-migrate.
  - The stray `visual_round: 0` in fixtures already at CURRENT (e123b9, e325) must parse cleanly; parse does not read it. The test files of this kind that sit outside `allowed paths` assert no visual value, so I expect no new reds from them.
- **SQLite.** The `visual_round` column stays in `handoff_state`, the sqlite schema stays 2, and parse does not read the column.
- **Metrics.**
  - `emitFeatureMetrics` writes no `visual_rounds` key. `one_pass` is `review_rounds_total === 0`. The key list is `feature,hops,one_pass,released_version,review_rounds,tickets,ts`.
  - The summarize-metrics aggregate line is `... mean rounds: review X.XX, mean hops: Y.YY`. No `visual` appears anywhere in the output (column, legend or mean). An older record's `visual_rounds` is ignored.
  - `tw_gate_stats` drops `mean_visual_rounds` and every per-feature `visual_rounds`.
- **tw_gate_stats rename table.** Telemetry `NON_QA_COMPLETED_TASKS_REJECTED` counts under `NON_JUDGE_COMPLETED_TASKS_REJECTED`. `VISUAL_ROUND_EXCEEDED` lands in `unregistered`. Coverage equals the registry length, which is 32.
- **e453 (corrected on sr-engineer return 1).** The first pass said `test/e453-served-text-v5.test.mjs` needed no change. That was wrong. Its `BASE_GATE_CODES` is a frozen list that only filters served text and needs no change, but AC9 pinned `COPY["tr.comment394"]`, the line `// pm) — symmetric to REVIEW_ROUND_CAP=4 (4 fails, then only pm). Constitution`. That line is the second line of the visual-round cap comment, which Change 1 / S1 removes, and e462 'AC1 kept text (E591)' requires it gone. AC9 is re-pinned to keep its intent, that transitions.ts agrees with the Limits row. The key is now `tr.review_cap_decl` = `const REVIEW_ROUND_CAP = 4;`, which must be a line in tools/transitions.ts and must carry the Limits value. No line there may state `REVIEW_ROUND_CAP=<n>` with a different n. The test name is unchanged.
- **error-code-contract AC-5 rename-table allowlist (sr-engineer return 1).** The AC-5 harvest scans tools/*.ts for gate-shaped tokens. It picked up `NON_QA_COMPLETED_TASKS_REJECTED`, the old-name key of the rename table that Change 6 / S6 require in tools/gate-stats.ts. The new `RENAME_TABLE_OLD_NAMES` list exempts such old names from the code-only check. It is narrow on purpose. An entry is skipped only when:
  - its old name is not registered and its new name is;
  - the harvest finds it in exactly the named file;
  - that file holds the literal pair `["OLD", "NEW"]`.
  An entry the harvest no longer finds fails as stale. Every other token stays under the strict check.
- **Note for sr-engineer, outside this ticket's test scope.** `docs/qa-flow-enforcement-architecture.md` also names `VISUAL_ROUND_EXCEEDED`. It is not in `allowed paths`, and no test reads it.

## Red Reasons

`qa_reports/expected-red_e591-retire-visual-round.txt` lists 141 tests across 38 files. Each file group has a `#` reason line. In summary:

- **S1–S7** are red because the retirement is not built:
  - the code and the cap are still present;
  - the handoff schema is 17;
  - writes carry `visual_round`;
  - computeNewRound returns the visual keys;
  - metrics keep the visual term;
  - gate-stats has no rename;
  - SQLite surfaces `visual_round`.
- **Registry-count pins** are red because `GATE_REGISTRY.length` is 33, not 32: e26, e308, e35, e419, e424, e431, e432, e433, e434, e448, e462, e509 and error-code-contract.
- **Schema pins** are red because `CURRENT_VERSIONS.handoff` is 17 and the chain has no v17→v18 drop step: cut-approval-gate, dispatch-pins, drift-skew, e114, e22, e23, e431, e435, e461, handoff-migration, handoff-versioning, repro-first-gate, schema-versions, skill-evolution-v3.11, stale-dispatch-detection, success-metrics and qa-flow.
- **Counter pins** are red because computeNewRound / validateTransition / the writers still carry `visual_round` and the cap still fires: qa-flow, hop-count-transitions, visual-round-transitions, visual-gate-e2e, success-metrics, writestate-options-object, e116 and e434.
- **Comment pins** are red because the mapping row and the visual-cap comment are still present: e295, e308, e462 and error-code-contract.
- **Summaries** are red because the visual mean is still printed or reported: e183 and e26.
- **One nested describe.** `E509 registry: FEATURE_LEASE_HELD entry` in e509 is red only through its R3 child. Both are listed.

## Run

- Every edited file plus the new file, run on base 411d2ec3 dist: 821 tests, 681 pass, 140 fail. The failing names are exactly the 141 manifest entries: 140 tests plus the e509 describe that is red only through its child.
- Full suite `node scripts/test-lock.mjs -- npm test` at 5146e648, clean tree: 5405 tests, 5262 pass, 140 fail, 3 skipped, 0 cancelled, exit 1. The set of failing names matches the 141 manifest entries exactly, with nothing red off the manifest and no manifest entry green. The pretest build left `dist/` unchanged.
- sr-engineer return 1: after e60b2418 / 65c50dce the full suite had 2 reds off the manifest, both test collisions (see e453 and error-code-contract above). The two files were re-pinned. Re-run results follow in the next bullet.
- Headless: no prompts. Scratch dirs go under `os.tmpdir()` and are removed with `fs.rmSync`.
