# Tests — e543-coord-lease-pm-path-rule

qa-engineer, tasks T-E543-01 (S1, S2, S3) and T-E543-02 (re-baselines). Ticket: docs/tickets/E543.md.

Placement: the dispatch brief's `Test-file placement` line pre-authorized the new file
`test/e543-coord-lease-pm-path-rule.test.mjs` and named the four re-baseline files (branch acted on: brief line).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e543-coord-lease-pm-path-rule.test.mjs | E543 S1 — The served coordinator names the release closing write: the teamwork prompt's Feature-Scope Gate paragraph holds coord.lease-release-close and keeps PASS, the batch stop, FEATURE_LEASE_HELD, 30-min TTL and separate git worktree |
| S2 | test/e543-coord-lease-pm-path-rule.test.mjs | E543 S2 — The paragraph appears once: coord.lease-release-close occurs exactly once in the served teamwork prompt, inside the Feature-Scope Gate paragraph |
| S3 | test/e543-coord-lease-pm-path-rule.test.mjs | E543 S3 — The PM SOP states the extensionless root file case: the pm prompt's Cut bullet keeps the `/`-or-extension rule and adds pm.cut-path-root, which names no repository path and no ticket id |

All three read the prompt the server composes (`buildPromptForRole` on the `teamwork` / `pm` PROMPT_REGISTRY entry,
empty temp workspace), as E517's `servedTeamwork()` does. No line number, cap value or golden hash is pinned.

Re-baselines (T-E543-02):
- `test/e517-coord-batch-stop-lease.test.mjs`: `NEW_PAREN` = coord.lease-paren (spec Copy / Strings), one comment line
  naming the E543 re-baseline; assertions unchanged.
- `test/e499-batch-rebaseline.test.mjs`: `PM_CUT_BEFORE` with pm.cut-path-paren in place of the old span parenthesis,
  one comment line; `PM_LINES_BEFORE` unchanged (same-line edit); assertions unchanged.
- `test/fixtures/compose-golden/skill-coordinator-monolith.txt`: captured on a scratch copy (`git archive HEAD`, both
  Copy strings applied, `npm run build && node scripts/capture-constitution-golden.mjs`); only this file copied back.
  Its diff is one line (the Feature-Scope Gate line). The four `build-full-*` goldens changed in the scratch copy only
  by install-root expansion and were not copied.
- `test/context-budget.test.mjs`: teamwork bundle cap 20177 → 20223 and skill-pm cap 5265 → 5289 (title, assertion
  and message), one `// E543 re-baseline:` history line each beside the cap. Measured on the scratch copy; zero
  headroom confirmed by setting each cap one lower and reading the measured value from the failure (5289, 20223).
  The single `E517 re-baseline:` line is kept (E517 S3 counts it).

Judge's diff command for "no other cap and no other golden changed":
`git diff 099f49f7 -- test/context-budget.test.mjs test/fixtures/compose-golden/`

## Open Interface Details

- Ticket-id check: `/\bE\d+[a-z]?\b/`. Repository-path check: a `/` between word characters, or a file name ending in
  md/mjs/js/ts/json/txt/yaml/yml. Both are applied to the added clause (fixture assertions), not to the whole
  paragraph, because the scenario restricts only the added words.
- S1 locates the paragraph as the one served line holding both `**Feature-Scope Gate**` and `` `FEATURE_LEASE_HELD` ``
  (coord-07 also uses the label alone), as E517 S1 does. S1 also asserts placement: the clause follows the batch-stop
  exception and is followed by the parenthesis's closing `)`.
- S3 locates the Cut bullet as the one served line starting `- **Cut** —`, and asserts the added clause sits inside
  the same parenthesis directly after the existing rule.
- Ticket verification lines of S1–S3 in docs/tickets/E543.md were replaced per the qa SOP (Verification line only).

## Red Reasons

Lane tree after the qa commit, before T-E543-03/04:
- E543 S1: coord-03 does not hold coord.lease-release-close yet (fails at "the paragraph holds coord.lease-release-close byte for byte").
- E543 S2: same cause; count 0, not 1.
- E543 S3: skill-pm's Cut bullet does not hold pm.cut-path-root yet.
- E517 S1: `NEW_PAREN` re-baselined to coord.lease-paren, which the served prompt does not hold yet.
- E517 S3: teamwork cap 20223 vs pre-edit measure 20177.
- e499 S4: `PM_CUT_BEFORE` re-baselined; skill-pm line 35 still holds the old parenthesis.
- skill-manifest t-golden-byte-identity: the golden holds the new Feature-Scope Gate line; coord-03 does not.
- e516 S5 (forbidden file, not edited; accepted mid-chain red): reads the teamwork cap 20223 vs measure 20177.

The two cap tests in context-budget stay green before the edit (`≤`, measured lower) and after (equal).

## Suite runs

- Lane tree after the qa edits (`node scripts/test-lock.mjs -- npm test`): 5241 tests, 5230 pass, 3 skipped, 8 fail.
  The 8 reds are exactly the 8 manifest entries; no other test changed state (PM baseline: 5238 tests, 0 fail).
- Scratch copy = lane tree + both Copy strings applied (`npm test`): 5241 tests, 5231 pass, 10 skipped
  (scratch-environment skips), 0 fail. Every manifest entry turns green once the content lands byte for byte.

## CI Runnability

`npm test` runs headlessly; the new tests create and remove their own temp workspaces (`fs.rmSync` in `after`).
