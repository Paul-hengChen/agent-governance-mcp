# Tests — e514-no-shell-rm-rule (T-E514-01a, T-E514-01b)

Ticket: docs/tickets/E514.md. Spec: specs/e514-no-shell-rm-rule.md.
Test-file placement: brief line `Test-file placement` (create `test/e514-no-shell-rm-rule.test.mjs`, pre-authorized) — acted on that branch; no existing test file covers the new bullet.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e514-no-shell-rm-rule.test.mjs | E514 S1 — section 6 carries the rule: a column-0 Computed-path rm bullet with the exact ticket text sits right before the Information hygiene line, after Tool-internal ops |
| S2 | test/e514-no-shell-rm-rule.test.mjs | E514 S2 — the rule ships on every dispatch arm: the built lite and chain prompts, each with and without a design source, hold the bullet once |
| S3 | test/e514-no-shell-rm-rule.test.mjs | E514 S3 — the rule is written once: of every content/*.md file only const-15-core-tail.md holds **Computed-path rm** |
| S4 | — (command scenario) | the judge runs `node scripts/check-scenario-tests.mjs --run` |

T-E514-01b (no scenario of its own; it feeds S4):

- Eleven goldens regenerated with `scripts/capture-constitution-golden.mjs` on a scratch copy (`git archive HEAD` + the S1 bullet inserted before `- **Information hygiene**`), the scratch root replaced with `<AGC_INSTALL_ROOT>` in the eight `build-*` goldens, then copied back. Each golden gains exactly one line (the bullet); `skill-coordinator-monolith.txt` is byte-identical.
- Four caps in `test/context-budget.test.mjs` re-measured on that scratch copy and set exactly to the measured value in title and assertion, each with an E514 bump-history line: lean always-on 6127 → 6222, design-arm constitution 9594 → 9689, teamwork bundle 20058 → 20153, non-design constitution 7682 → 7777 (+95 each; the design-only saving stays 1912). No other cap trips.
- On the scratch copy with the bullet: context-budget, compose-equivalence, e516 (S5 included), e269-budget-title-sync, skill-manifest and the new E514 tests all pass (107/107).

## Open Interface Details

- S2 "composed prompts": built through `buildPromptForRole` from dist/ (the served path, strip passes included, `fullDetail=false`) on a fixture workspace mirroring the golden capture script's `makeWorkspace`; chain arm = `skill-sr-engineer.md`, lite arm = `skill-coordinator-lite.md`. Asserts the full `- **Computed-path rm**…` line appears exactly once per arm.
- S1 locates section 6 by the `## 6.` heading and asserts the bullet line equals `- ` + the ticket text byte for byte; no line numbers.
- Ticket `Verification:` lines are left as `automated test`: `docs/tickets/E514.md` is outside the ticket's `allowed paths`, so SOP step 6's verification-field rewrite is not done here. Whoever owns the ticket file (sr-engineer under a path grant, or the integrator) should set S1–S3 to `test test/e514-no-shell-rm-rule.test.mjs — <title above>` before the ticket is marked done, or `check-scenario-tests` will not tie the tests to the scenarios.

## Red Reasons

- E514 S1 / S2 / S3: the bullet is not in `content/const-15-core-tail.md` yet (T-E514-02).
- compose-equivalence (11 tests: 8 build modes, 2 hooks, monolith): the goldens carry the bullet line; current content does not.
- e516 S5: caps now equal the size with the bullet (cap == measured is required); current content measures 95 ~tok under each.
- The four raised context-budget tests are green now (they assert `<=`), and stay green after T-E514-02 at zero headroom.

## CI Runnability

All new tests run headlessly under `node --test`; no network, no human interaction. Temp workspaces are removed with `fs.rmSync`.

## Regression Run

`node scripts/test-lock.mjs -- npm test` on commit with no untracked files: 5248 tests, 5229 pass, 16 fail, 3 skipped. 15 failures are exactly the expected-red manifest. The 16th, `test/e132-lane-registry.test.mjs` "gap-4 (sharpest): getLaneRegistrySummary skips the lane-history scan entirely …", is a timing ratio assertion (213ms vs 597ms under full-suite load); it passes alone (22/22) and in the scratch full run, and nothing in this change touches the lane registry — load flake, not listed.

Scratch copy with the bullet (not a git repo): every manifest entry passes; the 9 failures there are all git-/repo-shape checks (tracked-file, committed-HEAD, backlog, top-level directory partition) that cannot hold on a `git archive` extract, and all pass in the worktree run.
