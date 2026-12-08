# Judge report — T-E515-01

covers: T-E515-01, T-E515-02, T-E515-03, T-E515-04, T-E515-05, T-E515-06, T-E515-07

## Round 1 — APPROVED — by code-reviewer

Suite: `node scripts/test-lock.mjs -- npm test` at 59964d60 on a clean tracked tree — tests 5343, pass 5340, fail 0, skipped 3, exit 0. `npx tsc --noEmit` exit 0. The prebuild left `dist/` unchanged.

## Expected-Red Diff

Manifest `qa_reports/expected-red_e515-conductor-refresh.txt`: 29 entries. Actual reds in the suite: none.

- test/e515-handover.test.mjs | S1 — scenario test, now green (ok 3551) — built
- test/e515-handover.test.mjs | S5 — scenario test, now green (ok 3553) — built
- test/e515-successor.test.mjs | S2 — scenario test, now green (ok 3557) — built
- test/e515-successor.test.mjs | S3 — scenario test, now green (ok 3558) — built
- test/e515-state-fields.test.mjs | S6 — scenario test, now green (ok 3555) — built
- test/e515-state-fields.test.mjs | S7 — scenario test, now green (ok 3556) — built
- test/e515-sop.test.mjs | S8 — scenario test, now green (ok 3554) — built
- test/e466-wave-done.test.mjs | S5 — re-baselined to S1, now green (ok 3271)
- test/e466-rotation.test.mjs | S10 — re-baselined to S1, now green (ok 3268)
- test/e466-rotation.test.mjs | S11 — re-baselined to S1, now green (ok 3269)
- test/e476-origin-main-reads.test.mjs | S1 — re-baselined to S1, now green (ok 3307)
- test/e485-skip-done-waves.test.mjs | E485 S2 — re-baselined to S1, now green (ok 3336)
- test/e485-skip-done-waves.test.mjs | E485 S4 — re-baselined to S1, now green (ok 3338)
- test/e485-skip-done-waves.test.mjs | E485 S6 — re-baselined to S1, now green (ok 3339)
- test/e488-wave-done-target.test.mjs | E488 S4 — re-baselined to S1, now green (ok 3355)
- test/e488-wave-done-target.test.mjs | E488 S6 — re-baselined to S1, now green (ok 3356)
- test/e488-wave-done-target.test.mjs | E488 S8 — re-baselined to S1, now green (ok 3358)
- test/e488-read-location.test.mjs | E488 S5 — re-baselined to S1 (test fix 59964d60), now green (ok 3352)
- test/e490-wave-done-host.test.mjs | E490 S1 — re-baselined to S1, now green (ok 3373)
- test/e490-wave-done-host.test.mjs | E490 S3 — re-baselined to S1, now green (ok 3375)
- test/e490-wave-done-host.test.mjs | E490 S4 — re-baselined to S1, now green (ok 3376)
- test/e490-wave-done-host.test.mjs | E490 S7 — re-baselined to S1, now green (ok 3379)
- test/e490-wave-done-host.test.mjs | E490 S11 — re-baselined to S1, now green (ok 3380)
- test/e505-wave-done-prs.test.mjs | S1 — assertWaveDone re-baselined to S1, now green (ok 3490)
- test/e505-wave-done-prs.test.mjs | S3 — assertWaveDone re-baselined to S1, now green (ok 3492)
- test/e505-wave-done-prs.test.mjs | S4 — assertWaveDone re-baselined to S1, now green (ok 3493)
- test/e505-wave-done-prs.test.mjs | S5 — assertWaveDone re-baselined to S1, now green (ok 3494)
- test/e505-wave-done-prs.test.mjs | S9 — assertWaveDone re-baselined to S1, now green (ok 3497)
- test/e513-ticket-rules.test.mjs | S12 — transitive red through e490, now green (ok 3539)

No actual red off the manifest.

## AC Execution Log

- S1 — node --test test/e515-handover.test.mjs (S1: a met wave-done with a later unfinished wave …) — ok 3551, suite exit 0 — pass
- S2 — node --test test/e515-successor.test.mjs (S2: the fresh conductor's wave-done closes the window …) — ok 3557, suite exit 0 — pass
- S3 — node --test test/e515-successor.test.mjs (S3: with previousConductorWindowId null and conductorReminderDue true …) — ok 3558, suite exit 0 — pass
- S4 — node --test test/e515-handover.test.mjs (S4: a met wave-done with no integrator after it …) — ok 3552, suite exit 0 — pass
- S5 — node --test test/e515-handover.test.mjs (S5: when the conductor window does not open …) — ok 3553, suite exit 0 — pass
- S6 — node --test test/e515-state-fields.test.mjs (S6: over a three-wave run started by a human-opened conductor …) — ok 3555, suite exit 0 — pass
- S7 — node --test test/e515-state-fields.test.mjs (S7: a state file with none of the three fields loads …) — ok 3556, suite exit 0 — pass
- S8 — node --test test/e515-sop.test.mjs (S8: the served conductor SOP drops the stays-open claim …) — ok 3554, suite exit 0 — pass
- S9 — device-or-person (real two-wave run in a separate clone, human-opened conductor in iTerm2) — not run by the judge; listed for manual verification after this verdict
## 2026-12-06T10:03:35.937Z — PASS — by code-reviewer

suite-result: 5340/5343 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1-S8 implemented per ticket and spec decisions 1-6 and each tested tightly on the public interface; re-baselines faithful (e505 only assertWaveDone + import); lane within owned paths; e506 untouched, SOP Loop steps 4-5 byte-identical; SOP adopter-safe. Suite 5340/5343 pass, 0 fail, 3 skipped; tsc --noEmit 0; dist unchanged by rebuild. All 29 expected-red entries green, no red off the manifest. S9 device-or-person pending manual verification. Recommended: tools/conductor.ts:731/:742 planAfterWave runs twice on the no-hand-over path. Optional: e466-wave-done S5 dropped a gone<closed timeline check (covered by e466-rotation S10); e490 S11 successor uses stand-in seams.

