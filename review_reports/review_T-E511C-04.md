# Review — T-E511C-04 (e511c-integrator-sop-pins-2: e492, whole ticket S1/S3)

## Round 1 — APPROVED — by code-reviewer

## Summary
- `test/e492-stage6-any-host.test.mjs`: `SOP_LINES` and frozen `BEFORE_OVERVIEW6`, `BEFORE_LAUNCHER`, `BEFORE_STEP3`, `BEFORE_STEP4`, `BEFORE_GITOPS` and `expectedStep3()` deleted. S1 now checks the four step-3 strings on both the composed prompt and the content file and that step 3 still holds the clean-status wait and the pr-open rule; S3 checks each new string sits in place of / right after the text it replaced. `BEFORE_CONST15` / `const15Line` (constitution, R1) and S4/S7 kept.
- Renamed: S1, S3; `docs/tickets/E492.md` :90, :106 changed on `Verification:` lines only.
- Whole-ticket runs: S1 command 16/16 pass on the committed tree; S3 full suite + named-test check exit 0; 5151 test cases, 0 failures, 3 skipped (pre-existing skips); `check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed`.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — ticket's exact S1 command on HEAD: `# tests 16 / pass 16 / fail 0`, exit 0. On origin/main's tests the same command fails 5.
- S2 — implemented — `grep -l '^## Reverse check' review_reports/review_T-E511C-*.md` lists all three reports; this file's section below.
- S3 — implemented — exit 0; 5151 test cases, 0 failures, 3 skipped (pre-existing skips); `check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed`.

## Correctness
No findings. Pin rows 492-a..g applied (test/e492-stage6-any-host.test.mjs:57-60, :94-119, :159-183). The S1 rewrite strengthens the content-file side (previously a single equality, now the same four-string/once checks as the composed side).

## Quality
No findings.

## Architecture
No architecture spec; test-only.

## Security
No findings.

## Performance
No findings.

## Reverse check
Served file `content/skill-integrator.md`, scratch copy of `git archive HEAD`, one deletion per row, test file run alone; control exit 0. Failing test names: S1 = "S1: Stage 6 step 3 of the served integrator SOP starts with sop.host-first, holds sop.merged-armed, ends with sop.auto-merge then sop.hosts, and still holds the clean-status wait and the pr-open rule"; S2 = "S2: no gh pr merge --auto and no --auto-complete is named as a command to run under pr-open or prAutoMerge false, …"; S3 = "S3: the pr-open watch holds sop.watch-host, the Git operations grant holds sop.grant, step 4 holds sop.armed-trigger and the Work overview row holds sop.overview, each in place of the text it replaced"; S7 = "S7: the command each host uses to arm auto-merge …".

| assertion | deleted sentence (from the scratch copy) | result |
|---|---|---|
| e492-stage6-any-host.test.mjs: content step 3 holds the clean-status wait | `` When GitHub refuses that command with *Pull request is in clean status* (the base branch r … `` | exit 1; failing test: S1 |
| e492-stage6-any-host.test.mjs: content step 3 holds the pr-open rule | `` Under `waveDoneAt` `pr-open`, do not run `gh pr merge --auto`: tell the human the pull req … `` | exit 1; failing test: S1, S2 |
| e492-stage6-any-host.test.mjs: content step 3 starts with HOST_FIRST | `` Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host lis … `` | exit 1; failing test: S1 |
| e492-stage6-any-host.test.mjs: content step 3 holds MERGED_ARMED | `` with `prAutoMerge` `true` (same file) or the human's yes below `` | exit 1; failing test: S1, S7 |
| e492-stage6-any-host.test.mjs: launcher holds WATCH_ANCHOR + WATCH_HOST | `` — on another host, the state command in Stage 6 step 3's host list `` | exit 1; failing test: S3 |
| e492-stage6-any-host.test.mjs: Git operations holds GRANT_ANCHOR + SOP_GRANT | `` , `az repos pr create` (6-3; never `--squash`), `az repos pr update --id <n> --auto-comple … `` | exit 1; failing test: S3 |
| e492-stage6-any-host.test.mjs: step 4 holds ARMED_TRIGGER | `` when auto-merge is armed, the push IS the merge trigger `` | exit 1; failing test: S3 |
| e492-stage6-any-host.test.mjs: Work overview row 6 holds OVERVIEW_NEW | `` when the repository allows it, wait for the merge `` | exit 1; failing test: S3 |

## Verdict
APPROVED — every e492 pin in the ticket table is removed or rewritten, constitution pins kept, reverse checks all red, and the whole-ticket S1 and S3 commands pass.

## Expected-Red Diff
Manifest `qa_reports/expected-red_e511c-integrator-sop-pins-2.txt` has zero entries (comment-only). Actual reds in the S3 full-suite run: none. No difference to disposition. (Same section in `qa_reports/review_T-E511C-04.md`.)
