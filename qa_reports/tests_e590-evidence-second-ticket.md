# Tests — e590-evidence-second-ticket

Ticket: docs/tickets/E590.md. Test file: `test/e590-evidence-second-ticket.test.mjs` (new; placement branch: the dispatch brief's `Test-file placement` line, creation pre-authorized). `test/e177b-lane-status.test.mjs` not touched.

## Scenario → Test Map

| scenario | test file | exact test name | state on current dist |
|---|---|---|---|
| S1 | test/e590-evidence-second-ticket.test.mjs | S1 — A lane's second ticket shows no mismatch | red |
| S2 | test/e590-evidence-second-ticket.test.mjs | S2 — The roll-up of that lane agrees | red |
| S3 | test/e590-evidence-second-ticket.test.mjs | S3 — A single-ticket lane behaves as before | green (regression pin) |
| S4 | test/e590-evidence-second-ticket.test.mjs | S4 — Letters and numbers decide the second id | red (only the `e177b-e180-x` case; the `e486-e2e-tests` and `e511a-e511b-x` assertions pass) |
| S5 | test/e590-evidence-second-ticket.test.mjs | S5 — The lane id does not change | green (regression pin) |
| S6 | — (command scenario) | `npm run build` — judge runs it; exits 0 and regenerates `dist/tools/lane-status.*` | n/a |

Ticket Verification lines for S1–S5 updated to `test test/e590-evidence-second-ticket.test.mjs — <title>`; `node scripts/check-tickets.mjs docs/tickets/E590.md` reports 0 problems.

## Open Interface Details

- `checkLaneEvidence` 4th argument (`lane`): passed as the leading id (`e578`, `e177b`, `e511a`, `e486`), as `computeLaneStatus` would for a `feat/<lead>-…` branch; the scenarios do not name it.
- PASS reports: flat `qa_reports/review_<id>.md`, one `## <iso> — PASS — by code-reviewer` section (the judge's signer).
- S1/S3/S4 call `checkLaneEvidence` directly on a plain scratch dir; S2/S5 use a real git primary + `git worktree add -b feat/e578-e579-x` because the lane list and `laneId` come from `git worktree list`. The primary carries an unrelated feature so the roll-up is not degraded and the verdict line is reachable.
- S2 "lists no evidence mismatch" is asserted as `rollup.evidenceMismatches` empty, no `EVIDENCE MISMATCH` and no `reconcile before closing` in the rendered text; "the verdict line" is the exact line `VERDICT: within cap; completed_tasks agrees with on-disk evidence for every matching lane.`
- S1 `evidenceIds` compared after sorting (order is not part of the scenario).
- Security smoke: the interface takes a feature string; hostile / empty / oversized inputs are already pinned by the `Security/boundary` tests in `test/e177b-lane-status.test.mjs` and the token rule adds no new input surface, so no extra boundary case was added.

## Red Reasons

- S1: `checkLaneEvidence("…", "e578-e579-x", …)` returns `ticketToken` `e578`; the T-E578 PASS reports are in scope but off the ledger → `mismatch` true.
- S2: the same false mismatch puts the lane in `rollup.evidenceMismatches`; the render prints `EVIDENCE MISMATCH` and the "reconcile before closing" verdict.
- S4: `e177b-e180-x` yields `e177b`, not `e180` (the second-id rule is not built).

## Run

- `node --test test/e590-evidence-second-ticket.test.mjs` on base 755d5dfc dist: 5 tests, 2 pass (S3, S5), 3 fail (S1, S2, S4) — exactly the manifest.
- Full suite `npm test` (base 755d5dfc + this file): 5403 tests, 5397 pass, 3 fail, 3 skipped, exit 1. The 3 fails are exactly the manifest entries; against the PM probe (5398 / 5395 / 0 / 3) the only changes are the 5 new tests (2 green, 3 red). No other test changed state; `dist/` unchanged by the pretest build.
- Headless: no prompts; scratch dirs under `os.tmpdir()` removed via `fs.rmSync` (`t.after` or `finally`).
