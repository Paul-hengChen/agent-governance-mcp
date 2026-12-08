# Judge report — e511a-conductor-sop-pins

covers: T-E511A-01, T-E511A-02, T-E511A-03, T-E511A-04

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Expected-Red Diff: skipped (no manifest). `qa_reports/expected-red_e511a-conductor-sop-pins.txt` does not exist (test-only ticket; see `qa_reports/no-new-test_e511a-conductor-sop-pins.txt`). Actual reds in the full suite: none (5151 testcases, 0 failures, 3 skipped).

## AC Execution Log
- S1 — the ticket's S1 `Verification: command` run verbatim on `git archive HEAD` (HEAD 2921ad43) — exit 0, 25/25 pass — pass
- S2 — `grep -l '^## Reverse check' review_reports/review_T-E511A-*.md` — exit 0, lists all four review reports — pass
- S3 — the ticket's S3 `Verification: command` run verbatim, wrapped in `node scripts/test-lock.mjs -- bash -c '…'`, tree clean apart from this hop's handoff write — exit 0, `check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed`; reporter: 5151 testcases, 0 failures, 3 skipped — pass

Negative control for S1: the same trial edit on the merge-base tree `501035a5` gives exit 1, 18 pass / 7 fail (e466 S2, e474 S1, e474 S3, e476 S3, E488 S9, E490 S8, E493 S5), so the trial does reach the removed pins.

S2 raw output (one fresh `git archive HEAD` copy under `$TMPDIR` per row, the sentence deleted or moved in the served file, only the named test run):

```
R1 delete "**Where it reads**: … only through `conductor.mjs`."  e476 S3 exit=1 "sop.reads sits on the Tool calls line, after the anchor and one space"
                                                                  E488 S9 exit=1 "one SOP line holds **Where it reads**:"
R2 delete "`<target>` is the run's target branch: …"              e476 S3 exit=1 "sop.reads sits on the Tool calls line, after the anchor and one space"
                                                                  E488 S9 exit=1 "from **Where it reads**: on, the line reads sop.where-it-reads"
R3 delete sop.no-remote                                           E490 S8 exit=1 "the Start step holds sop.no-remote"
R4 delete sop.unverifiable                                        E490 S8 exit=1 "the fact-unmet bullet holds sop.unverifiable, after its opening sentence and one space"
R5 delete sop.precheck                                            E493 S5 exit=1 "sop.precheck appears once on the Start step"
R6 delete sop.watch.question                                      e474 S3 exit=1 "the raw Loop step 2 line ends with the anchor, one space, then sop.watch.question verbatim"
R7 delete sop.output.question (skill-integrator.md)              e474 S1 exit=1 "the raw SOP's Output bullet carries sop.output.question verbatim, after the anchor and one space, ending the line"
R8 delete "Never start another manifest: …"                       e466 S2 exit=1 "never starts another manifest"
L1 move sop.no-remote to ## Limits                                E490 S8 exit=1 "the Start step holds sop.no-remote"
L2 move sop.precheck to ## Limits                                 E493 S5 exit=1 "sop.precheck appears once on the Start step"
L3 move sop.unverifiable to ## Limits                             E490 S8 exit=1 "the fact-unmet bullet holds sop.unverifiable, after its opening sentence and one space"
L4 split **Where it reads** off the Tool calls line               e476 S3 exit=1 "sop.reads sits on the Tool calls line, after the anchor and one space"
```
## 2026-12-05T16:18:33.556Z — PASS — by code-reviewer

suite-result: 5148/5151 passed (server-recorded from qa_suite_result; command: node --test --test-reporter=./scripts/scenario-results-node.mjs test/*.test.mjs + check-scenario-tests.mjs (3 skipped))

E511a APPROVED. Every pin in the ticket table is gone in the six test files (line counts, lines[n], SOP_LINE_10 / LINE_10_HEAD / LINE14_BEFORE / LINE17_BEFORE, e466 whole-file fixture compare + fixture deleted). Rewritten assertions find lines by text inside their ## section and still check the rule. Renamed tests E488 S9 / E490 S8 / E493 S5 have only their done-ticket Verification: test line changed; E474/E476 titles named no removed pin, so those tickets are untouched; E466 titles and E466.md untouched; nothing outside the owned set; no content/** change. S1 verbatim on git archive HEAD: exit 0, 25/25 (merge-base with the same trial: 7 fail). S2: 8 deletions + 4 relocations in scratch copies, each fails on the rewritten assertion first (review_reports/review_T-E511A-0N.md ## Reverse check). S3 verbatim: exit 0, check-scenario-tests 145 named tests in 30 done tickets passed, 5151 testcases / 0 fail / 3 skipped. Non-blocking: recommended — e490 FACT_UNMET_HEAD keys on the full first sentence of the fact-unmet bullet (a reword of that sentence would turn E490 S8 red); optional — section-slice duplication e490/e493. Process deviations (fixture deletion landed in the T-E511A-01 commit, so e466 was red on intermediate commits; && chained commits) affect bisect only, not the final tree.

