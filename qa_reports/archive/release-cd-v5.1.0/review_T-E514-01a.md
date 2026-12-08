# Judge report — T-E514-01a

covers: T-E514-01a, T-E514-01b, T-E514-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Suite: `node scripts/test-lock.mjs -- npm test` at b0346ff2. Result: 5248 tests, 5245 pass, 0 fail, 3 skipped. Actual reds: none.

The manifest (`qa_reports/expected-red_e514-no-shell-rm-rule.txt`) has 15 entries, and every one is now green:
- E514 S1, S2, S3 — scenario tests, now green — built by T-E514-02.
- compose-equivalence, 11 entries (8 build modes, 2 hooks, monolith) — regenerated goldens, now green — the bullet is in content.
- e516 S5 (caps equal measured size) — now green — the caps equal the size with the bullet.

Reds that are not on the manifest: none. The e132 gap-4 timing flake did not fire.

Negative control, run on a `git archive HEAD` copy outside the worktree with the bullet removed: exactly these 15 tests went red, and no other test did.

## AC Execution Log
- S1 — test test/e514-no-shell-rm-rule.test.mjs — E514 S1 — section 6 carries the rule: a column-0 Computed-path rm bullet with the exact ticket text sits right before the Information hygiene line, after Tool-internal ops — ok in full suite — pass
- S2 — test test/e514-no-shell-rm-rule.test.mjs — E514 S2 — the rule ships on every dispatch arm: the built lite and chain prompts, each with and without a design source, hold the bullet once — ok in full suite — pass
- S3 — test test/e514-no-shell-rm-rule.test.mjs — E514 S3 — the rule is written once: of every content/*.md file only const-15-core-tail.md holds **Computed-path rm** — ok in full suite — pass
- S4 — node scripts/check-scenario-tests.mjs --run — exit 0, "check-scenario-tests: ok — 183 named test(s) in 43 done ticket(s) passed" — pass
