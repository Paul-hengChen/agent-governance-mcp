# Judge report — T-E552-01

covers: T-E552-01, T-E552-02, T-E552-03, T-E552-04

## Round 1 — APPROVED — by code-reviewer

Suite: `node scripts/test-lock.mjs -- npm test` on a clean committed tree, exit 0. 5279 tests: 5276 pass, 0 fail, 0 cancelled, 3 skipped.

## Expected-Red Diff
Manifest `qa_reports/expected-red_e552-resume-ruled-ticket.txt` has 21 entries, and all 21 are green in this run. The suite has no red, so nothing is red off the manifest.
- test/e552-resume-ruled-ticket.test.mjs, 15 entries (S1 x2, S1a, S2, refusals 1-5, S3, S3a, argv, resumed one-ticket lane not finished by an old report, window-gone resume, malformed ruling): scenario tests, now green. Built in T-E552-03.
- test/e552-rules-text.test.mjs, S4: scenario test, now green. Built in T-E552-04.
- test/e465-config.test.mjs, S7 usage/header and S7 unknown option: re-baseline (S6), now green. Built in T-E552-03 and T-E552-04.
- test/e550-relaunch-after-sendback.test.mjs, relaunch argv: re-baseline (S6), now green. Built in T-E552-03.
- test/e425-stop-ticket-batch.test.mjs, AC4 and AC14: re-baseline (S7), now green. Built in T-E552-04.

## AC Execution Log
- S1 — test test/e552-resume-ruled-ticket.test.mjs — S1: a ruled ticket resumes in a new session — old window closed first, new window in the lane worktree, record running with the recorded base and ruling, ruled line, then polled until a new lane report finishes it — ok — pass
- S1a — test test/e552-resume-ruled-ticket.test.mjs — S1a: the new session's prompt is the batch render with the recorded base, leaving out done and other stopped tickets, then the ruling paragraph with the last matching row's line byte for byte — ok — pass
- S2 — test test/e552-resume-ruled-ticket.test.mjs — S2: no 人類 row beginning 裁決 T1： — rows that only mention T1, name an id sharing its prefix, or come from the integrator, and a type: reply in to-lane.md, resume nothing — ok — pass
- S3 — test test/e552-resume-ruled-ticket.test.mjs — S3: after the resume, A done with its report opens B's session (stopped — waiting on A, set back to not started) through the next-ticket path, with no second resume, before any later wave — ok — pass
- S3a — test test/e552-resume-ruled-ticket.test.mjs — S3a: another launcher run holding the launch lock refuses the resume with the existing busy reason — no window opened or closed, nothing typed — ok — pass
- S4 — test test/e552-rules-text.test.mjs — S4: the rules say a mid-batch human ruling is recorded as a 人類 Decisions row and resumes the stopped ticket through --resume-ruled — the integrator SOP 5a paragraph and sub-bullets, and the lane-protocol bullet — ok — pass
- S5 — command (the ticket's verification command, run verbatim from the lane worktree) — exit 0 — pass
- S6 — test test/e465-config.test.mjs — S7: the launcher's usage line and script header name --wake-weekly and --close-finished — ok — pass
- S7 — test test/e425-stop-ticket-batch.test.mjs — AC4: integrator stage text carries C-IN1, C-IN2, C-IN3 as sub-bullets; once-approval sentence kept; no Escalation Routes — ok — pass
## 2026-12-08T10:39:03.787Z — PASS — by code-reviewer

suite-result: 5276/5279 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. All of S1-S7 are implemented and tested on the public interface. Every named test exists with its exact title, and each assertion would fail on a wrong result. The S5 command exits 0. The full suite is green, and all 21 expected-red entries now pass with no red off the manifest. Scope held: only owned files changed, plus the S6-named re-baseline test, which changes expected text only. fanout-render, the --relaunch grammar and refusals, the busy reason, the send-back and Stage 3 paragraphs, and the --close-finished pair are unchanged. content/** cites no repo-only path. Optional notes: (1) resumeRuled's render-failed return comes after closeWindow, which cannot be reached in practice; (2) the agc check comment-length advisories on the scripts/lane-launch.mjs header (8 lines, the new line is spec-mandated and test-pinned) and on the two test headers are kept.

