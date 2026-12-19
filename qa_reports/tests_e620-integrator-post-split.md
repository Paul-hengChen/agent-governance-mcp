# Tests — e620-integrator-post-split (qa-engineer)

Ticket: docs/tickets/E620.md. Placement: the dispatch brief's `Test-file placement` line (new `test/e620-integrator-post-split.test.mjs`; re-pins only in the files T-E620-02..04 name; `test/e288-integrator-stage0.test.mjs` deleted).

## Scenario → Test Map

| scenario | test |
|---|---|
| S1 | test/e620-integrator-post-split.test.mjs — S1 — Stage 0 is gone from the integrator |
| S2 | test/e620-integrator-post-split.test.mjs — S2 — The bookkeeping names no queue, milestone or plan document |
| S3 | test/e620-integrator-post-split.test.mjs — S3 — Merge review and regeneration name their rows |
| S4 | test/e620-integrator-post-split.test.mjs — S4 — Dispatch pins are written and presented |
| S5 | test/e620-integrator-post-split.test.mjs — S5 — An abandoned lane or wave has a step |
| S6 | test/e620-integrator-post-split.test.mjs — S6 — The teardown grant names only the integration branch |
| S7 | test/e620-integrator-post-split.test.mjs — S7 — agc's documents are named as agc's |
| S8 | command (no test; the judge runs the ticket's Verification command) |
| S9 | command `node scripts/test-lock.mjs -- npm test` (no test) |
| S10 (added during build) | test/e407-restatement-citations.test.mjs — AC7: integrator Permissions first data row cites §6, and §6 still enumerates the grant |

Re-pins (Test impact): e329 (AC-E328-1/2 and their STAGE0 / DECIDER / REVISE literals deleted; STAGE6_CLOSE change 9), e410 (three Stage 0 rows deleted; AC3's row count 16 → 13), e423 and e443a (change 4 Stage 2 sentence), e285 (change 1 "(stages 1–3)", change 10), e486 (change 9), e178a (changes 3, 13), e292 (change 3), e286 (change 13), e447 (change 3, C_IN_R4), e416 (change 7), e549 S3a (change 8; title gains "[E620 re-pin]" and the new citation; E549.md references no title), e482 STEP4_RULES and e499 INT_STEP4 (change 14). `test/e288-integrator-stage0.test.mjs` deleted.

## Open Interface Details

- Change 4's pins sentence is pinned as the ticket's markdown source text, with the double-backtick span `` `` `sr-engineer=opus` `` `` kept literally.
- S1 and S3 read the composed `integrator` prompt (PROMPT_REGISTRY entry built with buildPromptForRole, the e482 precedent); S2 and S4–S7 read the raw `content/skill-integrator.md`. S3 reads the code-reviewer and qa-engineer cores as `content/skill-code-reviewer.md` and `content/skill-qa-engineer.md`.
- S6 "Constitution §6 is unchanged" is checked as: const-15's Integrator-only grant line still holds `git worktree remove` (never `--force`), `git branch -d` (never `-D`) and `git update-ref -d <ref> <expected-sha>` (compare-and-delete). The whole first `## Git operations` paragraph is byte-pinned to the old paragraph with change 12's clause swapped in.
- S7 "no line names docs/config.md or docs/lane-protocol.md without agc's in front of it": every match is immediately preceded by `agc's ` or `agc's generic ` plus the opening backtick.

## Red Reasons

Every entry in `qa_reports/expected-red_e620-integrator-post-split.txt` (24) is red because `content/skill-integrator.md` is not edited yet (T-E620-05): e620 S1–S7 find Stage 0, the queue / plan-document text and the old dispatch, grant and document wording; each re-pinned test finds the old sentence where its new literal should be. Full suite at hand-off: 5242 tests, 5216 pass, 24 fail (exactly the manifest), 2 skipped. e410's edits remove pins only, so they are green now.

## Simulated build (verification of the tests only, reverted)

A scratch script applied ticket changes 1–14 verbatim to `content/skill-integrator.md`. The full suite then ran (5242 tests), and the file was restored byte-for-byte (`git status` clean). Every manifest entry went green. One test outside the ticket's Test impact survey turned red: `test/e407-restatement-citations.test.mjs` AC7 (`rows.length >= 7`, "rows 2-5 remain"). After change 1 the Permissions table has a header, a separator and four body rows: 6 lines.

## Batch-lane re-baseline (S10)

The coordinator ruled this a batch-lane re-baseline (lane protocol §3, ticket format *Batch summary*), not a stop. Only the test file changes. The assertion kind stays the same, and the new value is exactly one fewer row. No other wave-17 lane owns the file, the lane's forbidden paths don't name it, and it is not a shared generated file. Added as S10 under `## Added during build` in docs/tickets/E620.md. Re-baselined to `rows.length >= 6`, "rows 2-4 remain". It is green now and green on the simulated build, so it has no expected-red entry.
