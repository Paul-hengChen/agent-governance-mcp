# Review — T-E466-13

covers: T-E466-13, T-E466-14, T-E466-15

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff

Manifest: qa_reports/expected-red_e466-conductor.txt. Suite: `node scripts/test-lock.mjs -- npm test` on a clean tree after `npm run build` — 5053 tests, 5050 pass, 0 fail, 3 skipped. Actual reds: none.

- test/e466-prompt.test.mjs | S2 — manifest entry (amendment), now green — built (T-E466-15 SOP bullets match the re-pinned fixture).
- test/e466-rotation.test.mjs | S10 — manifest entry, now green — built (T-E466-14 `closeWindow`).
- test/e466-rotation.test.mjs | S11 — manifest entry, now green — built (`out.not-closed`, no state write).
- test/e466-rotation.test.mjs | S12 — manifest entry, now green — built (`startSession(…, "integrator")`, `refused.start`).
- S1–S9-era entries (S1, S2, S3, S4, S5, S6, S7, S8, e178a AC3/AC5, e423 AC1, skill-frontmatter, e428 AC6/AC12, e443b A2-19) — history from the earlier PASS, still green.
- Actual reds off the manifest: none.

## AC Execution Log

- S1 — test test/e466-prompt.test.mjs "S1: …" (full suite) — ok — pass
- S2 — test test/e466-prompt.test.mjs "S2: …" (`node --test --test-name-pattern "^S(2|3|5|10|11|12):" test/e466-*.test.mjs`) — ok — pass
- S3 — test test/e466-window-state.test.mjs "S3: …" (same run) — ok — pass
- S4 — test test/e466-window-state.test.mjs "S4: …" (full suite) — ok — pass
- S5 — test test/e466-wave-done.test.mjs "S5: …" (same run as S2) — ok — pass
- S6 — test test/e466-wave-done.test.mjs "S6: …" (full suite) — ok — pass
- S7 — test test/e466-prompt.test.mjs "S7: …" (full suite) — ok — pass
- S8 — test test/e466-integrator-sop.test.mjs "S8: …" (full suite) — ok — pass
- S9 — device-or-person: one real two-wave run watched by a person (checklist qa_reports/manual-verification_e466-conductor.md, S10–S12 checks added) — not run by code-reviewer; listed for manual verification
- S10 — test test/e466-rotation.test.mjs "S10: with every fact met, wave-done closes the integrator with the launcher's shared close routine …" — ok (negative control on the 394e9403 conductor build: not ok) — pass
- S11 — test test/e466-rotation.test.mjs "S11: when the integrator window still exists after the shared close routine's forced close …" — ok (negative control: not ok) — pass
- S12 — test test/e466-rotation.test.mjs "S12: open uses the launcher's command …" — ok (negative control: not ok) — pass
## 2026-11-30T03:54:12.941Z — PASS — by code-reviewer

suite-result: 5050/5053 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Amendment round S10–S12 APPROVED. tools/conductor.ts closes with imported closeWindow (wave-done and close): closed line only after "closed", before wave-closed/close-finished/open; "not closed" -> out.not-closed on stderr, exit 1, no state write, no reply, no close-finished, no open. open uses launchCommand unwrapped + imported startSession(..., "integrator"); failure -> refused.start, state stays opening. tools/lane-launch.ts and dist/tools/lane-launch.* untouched; dist matches a fresh build. content/skill-conductor.md step 3 equals sop.conductor.close, no repo-only path or bare ticket id. Ticket changed only in Verification: lines; sr touched no test. Negative control: rotation tests 0/3 on the 394e9403 conductor build, 3/3 on this build. Full suite 5050/5053 (0 fail, 3 skipped); every expected-red entry green, no red off the manifest. Optional: long WHY test header; source-string driver comparison in S12 is backed by a real assertion. S9 is person-verified (ticket stays stopped — awaiting manual verification). review_report: review_reports/review_T-E466-13.md

