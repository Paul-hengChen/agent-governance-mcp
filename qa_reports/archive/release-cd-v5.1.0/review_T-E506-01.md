# Judge report — e506-integrator-rotation

covers: T-E506-01, T-E506-02

## Round 1 — APPROVED — by code-reviewer

Suite: `node scripts/test-lock.mjs -- npm test` on a clean tracked tree at HEAD (after the code-reviewer checkpoint commit): 5323 tests, 5320 pass, 0 fail, 0 cancelled, 3 skipped, exit 0.

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e506-integrator-rotation.txt` (9 entries). Actual reds in the full suite: none.
- test/e506-integrator-rotation.test.mjs | S1 — scenario test, now green (ok 3498): built
- test/e506-integrator-rotation.test.mjs | S2 — scenario test, now green (ok 3499): built
- test/e506-integrator-rotation.test.mjs | S7 — scenario test, now green (ok 3500): built
- test/e506-integrator-rotation.test.mjs | S6 — scenario test, now green (ok 3501): built
- test/e506-integrator-rotation.test.mjs | S3 — scenario test, now green (ok 3502): built
- test/e506-integrator-rotation.test.mjs | S4 — scenario test, now green (ok 3503): built
- test/e506-integrator-rotation.test.mjs | S5 — scenario test, now green (ok 3504): built
- test/e466-integrator-sop.test.mjs | S8 — re-baselined scenario test, now green (ok 3264): built
- test/e513-ticket-rules.test.mjs | S12 — C2 transient red, now green (ok 3527): the rotation section is committed
- Reds not on the manifest: none.

Negative control (scratch `git archive HEAD` copy outside the worktree, both SOP files reverted to `b4fa27e7`): `node --test test/e506-integrator-rotation.test.mjs test/e466-integrator-sop.test.mjs` gives 0 pass / 8 fail. On HEAD's SOP text it gives 8 pass / 0 fail.

## AC Execution Log
- S1 — test test/e506-integrator-rotation.test.mjs — S1: the served conductor SOP's Loop has a Rotation step … — ok 3498 — pass
- S2 — test test/e506-integrator-rotation.test.mjs — S2: the served integrator SOP has a Rotation (under a conductor) section … — ok 3499 — pass
- S7 — test test/e506-integrator-rotation.test.mjs — S7: the served conductor SOP's Rotation step retries … — ok 3500 — pass
- S6 — test test/e506-integrator-rotation.test.mjs — S6: the served integrator SOP's rotation section says to send no rotate in wave 1 … — ok 3501 — pass
- S3 — test test/e506-integrator-rotation.test.mjs — S3: the served integrator SOP's rotation section re-runs handoff --check … — ok 3502 — pass
- S4 — test test/e506-integrator-rotation.test.mjs — S4: the served integrator SOP's rotation section says the old launcher run ends … — ok 3503 — pass
- S5 — test test/e506-integrator-rotation.test.mjs — S5: every line this ticket adds or changes … — ok 3504 — pass
- S8 — test test/e466-integrator-sop.test.mjs — S8: the integrator SOP reports wave-done to the conductor's mailbox … — ok 3264 — pass
## 2026-12-06T06:38:20.540Z — PASS — by code-reviewer

suite-result: 5320/5323 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1-S8 each have a test on the served prompt (S5: the raw content/ files) that compares the spec's Copy / Strings byte for byte. Negative control: with the base SOP text the tests go 0/8, with HEAD 8/8. The conductor Limits section is not frozen (C6). The new text is adopter-safe (no URL, no repo-only path, no bare ticket id, no version label). The diff stays inside the allowed paths; docs/tickets, specs, qa_reports and .current are lane bookkeeping. The build is the spec's strings verbatim at decisions 1-2; no other SOP line changed. All 9 expected-red manifest entries are green and there are no reds off the manifest. Builder != judge: qa-engineer, sr-engineer and code-reviewer each ran in a separate Task. Reports: review_reports/review_T-E506-01.md, review_reports/review_T-E506-02.md.

