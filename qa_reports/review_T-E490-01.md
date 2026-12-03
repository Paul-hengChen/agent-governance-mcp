# Judge report — T-E490-01

covers: T-E490-01, T-E490-02, T-E490-03

## Round 1 — CHANGES_REQUESTED — by code-reviewer

Suite: `node scripts/test-lock.mjs -- npm test` on a clean tree at the reviewer checkpoint commit: 5152 tests, 5150 pass, 0 fail, 0 cancelled, 2 skipped (two history-dependent ACs whose base commit is not in this clone; not E490 tests).

## Expected-Red Diff

Manifest: `qa_reports/expected-red_e490-wave-done-host.txt` (12 entries). Actual reds in the full suite: none.

- test/e490-wave-done-host.test.mjs | E490 S1 — scenario test, now green — built (real prHost + gh seam)
- test/e490-wave-done-host.test.mjs | E490 S2 — scenario test, now green — built (unverifiable flow)
- test/e490-wave-done-host.test.mjs | E490 S3 — scenario test, now green — built (--pr-confirmed)
- test/e490-wave-done-host.test.mjs | E490 S4 — scenario test, now green — built (az seam + state map)
- test/e490-wave-done-host.test.mjs | E490 S5 — scenario test, now green — built (az failure, unknown host)
- test/e490-wave-done-host.test.mjs | E490 S6 — scenario test, now green — built (host none refusal in open)
- test/e490-wave-done-host.test.mjs | E490 S7 — scenario test, now green — built (hint once per command)
- test/e490-wave-done-host.test.mjs | E490 S8 — scenario test, now green — built (SOP lines 14/17, docs/config.md)
- test/e466-prompt.test.mjs | S2 — re-pinned SOP fixture, now green — SOP edited in place
- test/e465-config.test.mjs | S7 — re-pinned WAVEDONE_SECTION, now green — docs.later-wave edited
- test/e466-window-state.test.mjs | S3 — harness USAGE re-pin, now green — CONDUCTOR_USAGE updated
- test/e488-conductor-target.test.mjs | E488 S3 — harness USAGE re-pin, now green — CONDUCTOR_USAGE updated
- Reds off the manifest: none.

## AC Execution Log

- S1 — test test/e490-wave-done-host.test.mjs — E490 S1: host github from the config key and a gh reporting MERGED close the integrator and open the next wave as before, and az never runs — ok (exit 0) — pass
- S2 — test test/e490-wave-done-host.test.mjs — E490 S2: a gh that exits 1 with gh: not logged in prints the unverifiable line with that reason, replies nothing, keeps the integrator open and exits 1 — ok (exit 0) — pass
- S3 — test test/e490-wave-done-host.test.mjs — E490 S3: wave-done --pr-confirmed takes the pull-request fact as met and still checks the handoff fact; without it an unverifiable state and a failing handoff reply naming only the handoff fact — ok (exit 0) — pass
- S4 — test test/e490-wave-done-host.test.mjs — E490 S4: host azure-devops reads the state with az; completed closes the integrator, active and abandoned keep it open naming OPEN and CLOSED, and gh never runs — ok (exit 0) — pass
- S5 — test test/e490-wave-done-host.test.mjs — E490 S5: a failing az, and then host unknown with origin gitlab.example.com, each print the unverifiable line, send no reply, and the unknown host runs neither gh nor az — ok (exit 0) — pass
- S6 — test test/e490-wave-done-host.test.mjs — E490 S6: with host none, open --record and open --manifest --wave 2 each exit 1 with the no-remote refusal, open no window, fetch nothing and write no state — ok (exit 0) — pass
- S7 — test test/e490-wave-done-host.test.mjs — E490 S7: with no prHost key and an origin on dev.azure.com, wave-done prints hint.not-set once, even when it opens the next wave — ok (exit 0) — pass
- S8 — test test/e490-wave-done-host.test.mjs — E490 S8: the conductor SOP ends line 14 with sop.no-remote and line 17 with sop.unverifiable in 41 lines, and docs/config.md holds docs.conductor and docs.later-wave — ok (exit 0) — pass
- S9 — node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e466-window-state.test.mjs test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs test/e465-config.test.mjs — 23/23 pass, exit 0 — pass
- S10 — device-or-person: one wave-done against a merged pull request on the adopting Azure DevOps repository — not run by the judge (needs a signed-in az and a real repository); listed for manual verification

Additional checks this round:
- `node --test test/e234-hygiene-scan.test.mjs test/e490-wave-done-host.test.mjs` — 28/28 pass, exit 0.
- `npm run build` — exit 0; `dist/` unchanged afterwards (the committed `dist/tools/conductor.*` matches a fresh build).
- Probe, not a scenario: with no key and an origin that reads as host `unknown` (`gitlab.example.com`), `open` and `wave-done` each print `prHost not set — detected unknown from origin (gitlab.example.com); run agc init --pr-host=unknown to record it`. This is the required finding in `review_reports/review_T-E490-01.md`, and the reason for this round's rejection.
## 2026-12-03T03:51:55.510Z — FAIL — by code-reviewer

suite-result: 5150/5152 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 1 CHANGES_REQUESTED. One required finding: tools/conductor.ts hostLookup prints hint.not-set for any origin resolution with an originHost, including host unknown, so a no-key workspace with origin gitlab.example.com gets "detected unknown ... run agc init --pr-host=unknown", and agc init rejects that value (E489 init.bad-value). Existing code already decides the case: E489 splits the origin result into detected (init.detected / pr-host.origin, the form hint.not-set copies) and unknown (init.unknown / pr-host.unknown), and out.pr-unverifiable already names the unknown host to the human. So limiting the hint to github / azure-devops adds no string and needs no ruling; it is a defect this ticket introduces, fixed in this lane (lane-protocol §3 batch lane / §4). Route: qa-engineer appends a scenario under the ticket's ## Added during build (Added: line + Verification: test line) asserting no hint.not-set on open or wave-done for an unknown host while out.pr-unverifiable still prints, adds the test and an expected-red entry; then sr-engineer limits hostLookup to host github|azure-devops and rebuilds dist. S1-S9 pass; the expected-red manifest is all green with no red off it; the file boundary is clean; hygiene is clean; dist matches a fresh build. Optional: share the manifest read between preFetchTarget and openTargetBranch; pm may note the rule in spec constraint 7.

