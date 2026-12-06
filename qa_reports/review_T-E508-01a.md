# Judge report — T-E508-01a

covers: T-E508-01a, T-E508-01b, T-E508-02, T-E508-03, T-E508-04

## Round 1 — APPROVED — by code-reviewer

Suite: `node scripts/test-lock.mjs -- npm test` on a clean worktree at 922834db (code HEAD 73ea97d4 plus the code-reviewer claim state). Result: tests 5334, pass 5331, fail 0, skipped 3, exit 0.

## Expected-Red Diff

Manifest: qa_reports/expected-red_e508-fresh-session-per-ticket.txt (9 entries). Actual reds in the suite: none.

- test/e508-fresh-session.test.mjs | S1 — scenario test, now green — built (T-E508-03)
- test/e508-fresh-session.test.mjs | S3 — scenario test, now green — built (T-E508-03)
- test/e508-fresh-session.test.mjs | S4 — scenario test, now green — built (T-E508-03)
- test/e508-fresh-session.test.mjs | S5 — scenario test, now green — built (T-E508-02 + T-E508-03)
- test/e508-fresh-session.test.mjs | S9 — scenario test, now green — built (T-E508-04)
- test/e508-fresh-session.test.mjs | S10 — scenario test, now green — built (T-E508-02 + T-E508-03)
- test/e425-stop-ticket-batch.test.mjs | AC1 — re-baseline (S12), now green — texts edited (T-E508-04)
- test/e443b-served-text.test.mjs | A2-19 — re-baseline (S13), now green — texts edited (T-E508-04)
- test/e513-ticket-rules.test.mjs | S12 — knock-on of S13 (trial copy of HEAD runs e443b-served-text), now green — T-E508-04 committed

No actual red is missing from the manifest. Negative control: in a scratch copy with base `dist/tools/{lane-launch,fanout-manifest}.js`, S1, S3, S4, S5 and S10 are red, matching the manifest's code entries.

## AC Execution Log

- S1 — test test/e508-fresh-session.test.mjs — S1: a done ticket starts a fresh session for the rest — ok (suite exit 0) — pass
- S2 — test test/e508-fresh-session.test.mjs — S2: a status change alone does not end the session — ok — pass
- S3 — test test/e508-fresh-session.test.mjs — S3: a stopped ticket also starts the next session — ok — pass
- S4 — test test/e508-fresh-session.test.mjs — S4: the first ticket's lane report does not finish the lane — ok — pass
- S5 — test test/e508-fresh-session.test.mjs — S5: the last ticket finishes the lane — ok — pass
- S6 — test test/e508-fresh-session.test.mjs — S6: a dependent stopped with its prerequisite leaves nothing to run — ok — pass
- S7 — test test/e508-fresh-session.test.mjs — S7: a one-ticket lane behaves as today — ok — pass
- S8 — test test/e508-fresh-session.test.mjs — S8: the plain batch render is unchanged (byte-identical to the pre-change baseline) — ok — pass
- S9 — test test/e508-fresh-session.test.mjs — S9: the texts say one session per ticket — ok — pass
- S10 — test test/e508-fresh-session.test.mjs — S10: a resumed lane gets the filtered list — ok — pass
- S11 — test test/e508-fresh-session.test.mjs — S11: a launch record from before this change still loads — ok — pass
- S12 — test test/e425-stop-ticket-batch.test.mjs — AC1 (title unchanged) — ok — pass
- S13 — test test/e443b-served-text.test.mjs — A2-19 (title unchanged) — ok — pass
- S14 — test test/e443b-scheduling.test.mjs — A2-27 (title unchanged) — ok — pass
