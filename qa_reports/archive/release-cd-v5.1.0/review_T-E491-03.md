# Judge report — T-E491-03

covers: T-E491-03, T-E491-04

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e486-e491-target-branch.txt` (31 entries). Suite run: `node scripts/test-lock.mjs -- npm test` on the clean committed tree at e2deb493 (code at ed8f3ab5). Result: 5159 tests, 5157 pass, 0 fail, 2 skipped, exit 0.
- All 31 manifest entries are now green. The e297 AC10 and e428 AC6 titles show up in TAP with `\#\#` escaping; both lines read `ok`.
  - The five e491 S1–S5 entries are scenario tests, now green because the content edits are built.
  - The 11 compose-equivalence entries are green because the goldens were regenerated for `const.pull`.
  - The 15 re-pin entries (e428 AC6/AC12, e443b A2-19, e466 S8, e472 S1/S2/in-place, e297 AC7/AC10, e295 AC7, e296 AC6, e226 AC-E226-5, e178a AC13, e494 S1, e495 S5) are green because the re-pinned literals now match the edited SOP and constitution.
- No actual red is off the manifest: the suite has 0 failures.
- S6 is not on the manifest (it is a shape guard, already green before the change) and is green.

## AC Execution Log
- S1 — test test/e491-target-branch.test.mjs — S1: Stage 1 step 6 holds sop.target-line once, right after the branch-naming sentence, and still ends with its wave and dependency sentences (inside full suite) — ok — pass
- S2 — test test/e491-target-branch.test.mjs — S2: Stage 5b step 1 and Stage 6 steps 3, 4 and 5 merge into the target and name main only as the no-target default (inside full suite) — ok — pass
- S3 — test test/e491-target-branch.test.mjs — S3: Stage 5b step 2, the lane checks, the lane report, the read-only commands and the Stage 6 intro start from the target, and the Stage 6 names are unchanged (inside full suite) — ok — pass
- S4 — test test/e491-target-branch.test.mjs — S4: the launcher re-run waits for local target to be pulled, the git grant pairs switch target with pull --ff-only, and the pull command occurs 4 times (inside full suite) — ok — pass
- S5 — test test/e491-target-branch.test.mjs — S5: constitution line 14 holds const.pull and the rest of the line is byte-identical (inside full suite) — ok — pass
- S6 — test test/e491-target-branch.test.mjs — S6: the SOP still has 269 lines and the Stage 6 heading is unchanged (inside full suite) — ok — pass
- S7 — node scripts/test-lock.mjs -- npm test (clean committed tree e2deb493) — exit 0; tests 5159, pass 5157, fail 0, skipped 2 — pass

Negative control: in a `git archive` copy of b4e94b60 (tests written, content not yet edited), outside the worktree, `node --test test/e491-target-branch.test.mjs` fails S1–S5 and passes S6.
## 2026-12-03T08:59:39.980Z — PASS — by code-reviewer

suite-result: 5157/5159 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E491 APPROVED. sop.target-line, every sop.target-rule span and const.pull are byte-identical to docs/tickets/E491.md. There are 15 in-place SOP edits; the file stays 269 lines, the pull --ff-only count stays 4, and the Stage 6 heading and the "6. Bookkeeping, main, teardown" label are unchanged. S1: the target line occurs once, right after the branch-naming sentence, and step 6 still ends with its wave and dependency sentences. The two R37 re-pins were checked by script: e494 BEFORE_PREFIX equals the old value with only "local `main` is pulled" -> "local `<target>` is pulled"; e495 BEFORE_STEP6 equals the old value with only " " + sop.target-line inserted after the branch-naming sentence; each adds one history comment and changes no assertion. Re-pins 1-8 change only the main -> <target> tokens (or the const.pull span, or the e428 sha). The 11 goldens gain exactly " or the fan-out's target branch" and no absolute path. The four caps rise by +8/+7/+8/+7, each with a history line. Negative control: S1-S5 fail on the pre-implementation tree b4e94b60; S6 is an adequate shape guard. Expected-Red Diff: all 31 manifest entries green, 0 reds off the manifest. Content portability is clean, and every changed path is in the allowed paths or lane bookkeeping. Review report: review_reports/review_T-E491-03.md.

