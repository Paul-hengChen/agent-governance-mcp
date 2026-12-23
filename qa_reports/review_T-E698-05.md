# Review — T-E698-05

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-23T08:27:35.632Z — FAIL — by code-reviewer

suite-result: 5270/5270 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test <tap and scenario-results reporters> test/*.test.mjs)

CHANGES_REQUESTED. S1 to S19 hold: full suite 5270 of 5270, all 103 expected-red entries green, scenario check exit 0, fan-out check 0 files out of bounds. Required: (1) copy gap, the line for a worktree that shares no commit with the primary checkout is not in the spec; (2) five behaviours without a test that fails when they break: no shared commit, several tracked finish records, squash onto a moved target, squash with the target merged back, dependencies checked again before a waiting lane opens. Details, the recommended findings and the two accepted points are in review_reports/review_T-E698-01.md.

## Expected-Red Diff

- manifest entries: 103
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e698-agent-ruling.test.mjs in the full suite — green, exit 0 — pass
- S2 — test/e698-agent-ruling.test.mjs in the full suite — green, exit 0 — pass
- S3 — test/e698-agent-ruling.test.mjs in the full suite — green, exit 0 — pass
- S4 — test/e698-awaiting-person.test.mjs in the full suite — green, exit 0 — pass
- S5 — test/e698-awaiting-person.test.mjs in the full suite — green, exit 0 — pass
- S6 — test/e698-awaiting-person.test.mjs in the full suite — green, exit 0 — pass
- S7 — test/e698-reread-manifest.test.mjs in the full suite — green, exit 0 — pass
- S8 — test/e698-stop-reason.test.mjs in the full suite; old and new parser compared on 206 ticket texts — green, exit 0; only unquoted stop reasons read differently — pass
- S9 — test/e698-start-commit.test.mjs in the full suite — green, exit 0; no test for a worktree without a shared commit — pass
- S10 — test/e698-start-commit.test.mjs in the full suite — green, exit 0 — pass
- S11 — test/e698-reread-manifest.test.mjs in the full suite — green, exit 0; no test for a changed dependency while a lane waits — pass
- S12 — test/e698-target-change.test.mjs in the full suite — green, exit 0 — pass
- S13 — test/e698-used-ruling.test.mjs in the full suite — green, exit 0 — pass
- S14 — test/e698-landed-dependency.test.mjs in the full suite; 9 landing orders tried with and without tracked records — green, exit 0; moved target, merge-back and several records have no test — pass
- S15 — test/e698-used-ruling.test.mjs in the full suite — green, exit 0 — pass
- S16 — test/e698-awaiting-person.test.mjs in the full suite — green, exit 0 — pass
- S17 — test/e698-awaiting-person.test.mjs in the full suite — green, exit 0 — pass
- S18 — test/e698-used-ruling.test.mjs in the full suite — green, exit 0 — pass
- S19 — test/e698-target-change.test.mjs in the full suite — green, exit 0 — pass

## 2026-12-23T08:56:31.361Z — PASS — by code-reviewer

suite-result: 5286/5286 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test <tap and scenario-results reporters> test/*.test.mjs)

Round 2 APPROVED. covers: T-E698-01, T-E698-02, T-E698-03, T-E698-04, T-E698-05, T-E698-06, T-E698-07, T-E698-08, T-E698-09, T-E698-10, T-E698-11, T-E698-12, T-E698-13, T-E698-14, T-E698-15. The six required findings of round 1 are closed: the copy row is in the spec, and each of the five breakages turns a test red. S24 holds with tracked and untracked finish records and with knowledge local. The scenario check with E698 at done exits 0. Two recommended and one optional finding stay in review_reports/review_T-E698-01.md; none blocks.

## Expected-Red Diff

- manifest entries: 108
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e698-agent-ruling.test.mjs in the full suite — green, exit 0 — pass
- S2 — test/e698-agent-ruling.test.mjs in the full suite — green, exit 0 — pass
- S3 — test/e698-agent-ruling.test.mjs in the full suite — green, exit 0 — pass
- S4 — test/e698-awaiting-person.test.mjs in the full suite — green, exit 0 — pass
- S5 — test/e698-awaiting-person.test.mjs in the full suite — green, exit 0 — pass
- S6 — test/e698-awaiting-person.test.mjs in the full suite — green, exit 0 — pass
- S7 — test/e698-reread-manifest.test.mjs in the full suite — green, exit 0 — pass
- S8 — test/e698-stop-reason.test.mjs in the full suite — green, exit 0 — pass
- S9 — test/e698-start-commit.test.mjs in the full suite — green, exit 0 — pass
- S10 — test/e698-start-commit.test.mjs in the full suite — green, exit 0 — pass
- S11 — test/e698-reread-manifest.test.mjs in the full suite — green, exit 0 — pass
- S12 — test/e698-target-change.test.mjs in the full suite — green, exit 0 — pass
- S13 — test/e698-used-ruling.test.mjs in the full suite — green, exit 0 — pass
- S14 — test/e698-landed-dependency.test.mjs in the full suite; patch comparison removed in a scratch copy — green, exit 0; the breakage turns it red — pass
- S15 — test/e698-used-ruling.test.mjs in the full suite — green, exit 0 — pass
- S16 — test/e698-awaiting-person.test.mjs in the full suite — green, exit 0 — pass
- S17 — test/e698-awaiting-person.test.mjs in the full suite — green, exit 0 — pass
- S18 — test/e698-used-ruling.test.mjs in the full suite — green, exit 0 — pass
- S19 — test/e698-target-change.test.mjs in the full suite — green, exit 0 — pass
- S20 — test/e698-start-commit.test.mjs in the full suite; check removed in a scratch copy — green, exit 0; the breakage turns it red — pass
- S21 — test/e698-landed-dependency.test.mjs in the full suite; every changed to some in a scratch copy — green, exit 0; the breakage turns it red — pass
- S22 — test/e698-landed-dependency.test.mjs in the full suite; squash range changed in a scratch copy — green, exit 0; the breakage turns it red — pass
- S23 — test/e698-reread-manifest.test.mjs in the full suite; check removed in a scratch copy — green, exit 0; the breakage turns it red — pass
- S24 — test/e698-landed-dependency.test.mjs in the full suite; two breakages in a scratch copy — green, exit 0; both breakages turn it red — pass

