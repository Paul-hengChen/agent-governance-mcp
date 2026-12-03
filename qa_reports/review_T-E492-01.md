# Judge report — T-E492-01

covers: T-E492-01, T-E492-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e486-e492-stage6-any-host.txt` (30 entries). Suite: `node scripts/test-lock.mjs -- npm test` on clean tree 66760d93 — 5168 tests, 5166 pass, 0 fail, 2 skipped, exit 0. Actual reds: none.
- test/e492-stage6-any-host.test.mjs S1, S2, S3, S4, S7 (5) — scenario tests, now green — built (4cbf6cfd).
- test/compose-equivalence.test.mjs (11) — regenerated goldens, now green — const.grant built (4cbf6cfd); goldens byte-identical to my own regeneration.
- test/e178a-integrator-role.test.mjs AC6 — re-pin, now green — const.grant built.
- test/e428-tracker-mirror.test.mjs AC6, AC12 — sha re-pin, now green — recomputed sha matches.
- test/e443b-served-text.test.mjs A2-19 — re-pin, now green — sop.watch-host built.
- test/e466-integrator-sop.test.mjs S8 — fixture + literal re-pin, now green — sop.watch-host built.
- test/e472-integrator-merge.test.mjs S1, S2, "S1, S2 in-place" (3) — re-pins, now green — step-3 Copy built.
- test/e491-target-branch.test.mjs S2, S3 (2) — R37 re-pins, now green — sop.host-first / sop.overview built.
- test/e494-launcher-refusal.test.mjs S1 — R37 re-pin, now green — sop.watch-host built.
- test/e496-checks-wait.test.mjs S1 — R37 re-pin, now green — step-3 Copy built.
- test/check-md-tables.test.mjs AC7, CQ-9 (2) — pre-existing reds from the cut's spec table pipe, now green — turned green at 2dc5bc90 (coordinator's spec fix), NOT through T-E492-02; confirmed in tracked archives: 2 fail at f2601be8, 0 fail at 2dc5bc90.
- Off-manifest reds: none.

## AC Execution Log
- S1 — test test/e492-stage6-any-host.test.mjs — S1: Stage 6 step 3 of the served integrator SOP starts with sop.host-first, holds sop.merged-armed, ends with sop.auto-merge then sop.hosts, the rest is byte-identical to before, and the SOP keeps 269 lines — ok (full suite, exit 0) — pass
- S2 — test test/e492-stage6-any-host.test.mjs — S2: no gh pr merge --auto and no --auto-complete is named as a command to run under pr-open or prAutoMerge false, and sop.hosts adds --auto-complete true only by reference to the rules that arm auto-merge — ok (full suite, exit 0) — pass
- S3 — test test/e492-stage6-any-host.test.mjs — S3: the pr-open watch holds sop.watch-host, the Git operations grant holds sop.grant, step 4 holds sop.armed-trigger and the Work overview row holds sop.overview, each line otherwise byte-identical to before — ok (full suite, exit 0) — pass
- S4 — test test/e492-stage6-any-host.test.mjs — S4: const-15 line 15 holds const.grant as its integrator clause and the two-namespace sentence is byte-identical to before — ok (full suite, exit 0) — pass
- S5 — command `node scripts/test-lock.mjs -- npm test` (npm test) — 5168 tests, 5166 pass, 0 fail, 2 skipped, exit 0 — pass
- S6 — device-or-person — not run: needs a real wave on the adopting repository with `azure-devops`; listed for manual verification (ticket status `stopped — awaiting manual verification`)
- S7 — test test/e492-stage6-any-host.test.mjs — S7: the command each host uses to arm auto-merge on an open pull request is gh pr merge --auto --merge for github and az repos pr update --auto-complete true for azure-devops, and the integrator grant names each — ok (full suite, exit 0) — pass
## 2026-12-03T13:58:24.107Z — PASS — by code-reviewer

suite-result: 5166/5168 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED (covers T-E492-01, T-E492-02). An independent script applied the nine Copy strings from docs/tickets/E492.md to the 0b7febbf content files (byte-identical to the cut 7bccaf69). The result is byte-identical to HEAD: every string is at its anchor, each occurs once, nothing else changed, the SOP keeps 269 lines, and the const-15 two-namespace sentence is unchanged. S2 and S7 semantics hold. Every R37 re-pin (e491 x2, e494, e496 x2) and S5 re-pin differs from the old value only by E492's Copy, checked by script on the diff. The e428 sha was recomputed (old pin = base, new pin = HEAD). Budget caps measured at base and HEAD are 6082->6111, 9548->9577, 20013->20042 and 7636->7665. I regenerated the goldens myself: diff empty, no absolute path. No test/e486-*, e495-* or e497-* file changed. 14 mutations outside the worktree each turned the e492 tests red. All 30 manifest entries are green; the two check-md-tables entries turned green at 2dc5bc90 (coordinator spec fix), not through T-E492-02. compose-equivalence + e469 19/19; e234 20/20 on HEAD. S6 is device-or-person: the ticket stops awaiting manual verification. review_report: review_reports/review_T-E492-01.md

