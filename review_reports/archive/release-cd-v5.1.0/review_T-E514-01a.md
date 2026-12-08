# Review — T-E514-01a

covers: T-E514-01a, T-E514-01b, T-E514-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Batched round over lane e514, feature `e514-no-shell-rm-rule`, diff `9b7f1be3...HEAD` (6 commits, 21 files).
- T-E514-02: one top-level bullet `- **Computed-path rm**` added to section 6 of `content/const-15-core-tail.md:17`, directly after the `**Tool-internal ops**` sub-bullet and before `- **Information hygiene**`.
- T-E514-01a: `test/e514-no-shell-rm-rule.test.mjs`, one test per scenario S1-S3. T-E514-01b: eleven compose goldens regenerated, each with exactly the bullet line added, plus four context-budget caps raised to the measured values.
- Full suite 5245/5248, 0 failed, 3 skipped. S4 (`node scripts/check-scenario-tests.mjs --run`) exits 0.
- Verdict: APPROVED.

## AC Completeness
- AC S1 — implemented — `content/const-15-core-tail.md:17`. The line byte-equals `- ` plus the S1 text from `docs/tickets/E514.md` (checked by script), starts at column 0, comes after `  - **Tool-internal ops**` at :16 and before `- **Information hygiene**` at :18.
- AC S2 — implemented — const-15 is core-tagged, so the bullet appears in all eight `build-*` goldens and both hook goldens. The S2 test builds lite and chain prompts, with and without design, and finds the line exactly once in each.
- AC S3 — implemented — `grep -l '**Computed-path rm**' content/*.md` finds only const-15. The S3 test asserts this.
- AC S4 — implemented — full suite exit 0, and check-scenario-tests `--run` reports "ok — 183 named test(s) in 43 done ticket(s) passed".
- Copy audit, const6.computed-path-rm: the spec's string matches the source byte for byte.

## Correctness
Tests (T-E514-01a):
- No findings. Each of S1, S2 and S3 has one test whose full title matches its ticket Verification line (step 4a confirmed).
- The tests check the public result: the content file and the `buildPromptForRole` output from dist.
- Assertions are strict. S1 uses `assert.equal` on the whole line, checks the next line exactly and checks the Tool-internal ops position. S2 requires a count of exactly 1 per arm. S3 uses `deepEqual` on the holder list.
- Negative control: on a `git archive HEAD` copy outside the worktree with the bullet removed, exactly the 15 manifest tests go red and nothing else does: E514 S1-S3, 11 compose-equivalence tests and e516 S5. So the tests genuinely depend on the bullet.

Goldens and caps (T-E514-01b):
- Each of the 11 goldens differs from base by exactly one added line, the bullet. Every golden has the same single `+` line and there are no `-` lines.
- No golden contains an absolute checkout path; the existing `<AGC_INSTALL_ROOT>` placeholders are untouched.
- `skill-coordinator-monolith.txt` is byte-identical to base.
- Each of the four caps (6222, 9689, 20153, 7777) has the same number in its test title and its assertion, and each has an E514 bump-history line at `test/context-budget.test.mjs:210`, :623, :666 and :1007.
- The inline comments at :987-988 are updated too.
- e516 S5 (cap == measured) and e269 budget-title-sync pass in the full run, so the caps are exact.

Implementation (T-E514-02): no findings. The section 6 pins in e231, e492 and e258a pass, both in the full suite and in the scratch copy.

## Quality
- recommended: `docs/tickets/E514.md` is modified in commit 95317c69, which rewrites the S1-S3 Verification lines. The file is outside both the ticket's `allowed paths` and the lane's owned column in `specs/fanout-merged-waves.md` (row e514). The brief says the coordinator made this edit on purpose: `qa_reports/tests_e514-no-shell-rm-rule.md` flagged that the lines needed setting and that qa-engineer could not touch the file. The change only names the tests that already exist, and it lets S4 tie them once the ticket is marked done. The integrator should note it at merge. It does not block.
- Comment check: the comments in the new test file give the reason behind each check, sit in the WHY slots and are short. Kept.

## Architecture
No architecture spec for this feature, and none is needed for a content-only change. The bullet sits in the core-tagged const-15 fragment, which is the composition the spec intends. No role SOP restates the rule, which keeps ruling R10.

## Security
- No findings. There is no code path and no secret.
- Information hygiene (Constitution section 6): no added line contains an absolute path, a host URL or a work-item link (grep over every `+` line in the diff).
- The bullet cites no path that exists only in this repository; it names `agc trial`, `fs.rmSync` and `shutil.rmtree`, which ship to adopters.

## Performance
No findings. Prompt size grows by about 95 tokens on every arm, measured and capped. Adding one bullet cannot cause a complexity-class regression.

## Verdict
APPROVED. The bullet matches the ticket byte for byte and sits where the scenarios say. The tests fail without it, the goldens and caps are exact, and the full suite and S4 are green.
