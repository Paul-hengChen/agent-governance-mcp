# Judge report — T-E488-07 (feature e487-conductor-target)

covers: T-E488-01, T-E488-02, T-E488-03, T-E488-04, T-E488-05, T-E488-06, T-E488-07

## Round 1 — CHANGES_REQUESTED — by code-reviewer

Full suite, run on the committed tree at 72efccf5 (only lane handoff bookkeeping uncommitted): `node scripts/test-lock.mjs -- npm test` exited 0 with tests 5109, pass 5107, fail 0, cancelled 0, skipped 2.

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e487-conductor-target.txt` (14 entries). Actual reds in the full suite: none.
- test/e488-conductor-target.test.mjs | S1, S2, S3, S11: scenario tests, now green (built by T-E488-05).
- test/e488-wave-done-target.test.mjs | S4, S6, S7, S8: scenario tests, now green (built by T-E488-05/06).
- test/e488-read-location.test.mjs | S5, S12: scenario tests, now green (built by T-E488-06).
- test/e488-sop-reads.test.mjs | S9: scenario test, now green (built by T-E488-07).
- test/e476-origin-main-reads.test.mjs | S3: re-pinned SOP line, now green (T-E488-07).
- test/e466-prompt.test.mjs | S2: fixture re-pin, now green (T-E488-07).
- test/e466-window-state.test.mjs | S3: interim harness-USAGE red, now green (T-E488-05). The file is unedited.
- Reds off the manifest: none.

## AC Execution Log
- S1 — test test/e488-conductor-target.test.mjs (E488 S1) — node --test test/e488-*.test.mjs … exit 0 — pass
- S2 — test test/e488-conductor-target.test.mjs (E488 S2) — exit 0 — pass
- S3 — test test/e488-conductor-target.test.mjs (E488 S3) — exit 0 — pass
- S4 — test test/e488-wave-done-target.test.mjs (E488 S4) — exit 0 — pass
- S5 — test test/e488-read-location.test.mjs (E488 S5) — exit 0 — pass
- S6 — test test/e488-wave-done-target.test.mjs (E488 S6) — exit 0 — pass
- S7 — test test/e488-wave-done-target.test.mjs (E488 S7) — exit 0 — pass
- S8 — test test/e488-wave-done-target.test.mjs (E488 S8) — exit 0 — pass
- S9 — test test/e488-sop-reads.test.mjs (E488 S9) — exit 0 — pass
- S10 — node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e466-window-state.test.mjs test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs (run inside the reviewer's 48-test targeted run, which also held e488-* and e234) — exit 0, 48/48 — pass
- S11 — test test/e488-conductor-target.test.mjs (E488 S11) — exit 0 — pass
- S12 — test test/e488-read-location.test.mjs (E488 S12) — exit 0 — pass
- Reviewer probe (not a ticket scenario; it is the reason for the rejection) — a manifest line `target: --upload-pack=touch${IFS}<dir>/PWNED;git-upload-pack`, then `open --manifest <m> --wave 2` over the e466 harness — the marker file was created, so the option was executed — fail

Every ticket scenario passes. The rejection comes from the reviewer probe, a security case no scenario covers. See review_reports/review_T-E488-07.md, Correctness.
## 2026-12-02T10:44:54.204Z — FAIL — by code-reviewer

suite-result: 5107/5109 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

CHANGES_REQUESTED (round 1). S1-S12 all pass; the full suite is green; Copy/Strings verbatim; allowed paths respected; forbidden tests untouched; SOP line 10 verbatim with 41 lines. REQUIRED (security; test defect + implementation defect): tools/conductor.ts fetchOriginTarget runs git(["fetch","-q","origin",branch]) and git takes options after positionals. Only the argv path rejects a '-'-leading --target. A manifest `target:` line (openTargetBranch, open --manifest with no recorded run; E487 TARGET_RE accepts any \S+; the value is then stored in state and fetched again at every wave-done) and the server-named HEAD (resolveOriginDefault, \S+) reach the fetch unguarded. Repro over the e466 harness: manifest line `target: --upload-pack=touch${IFS}<dir>/PWNED;git-upload-pack`, then `open --manifest <m> --wave 2`; the marker file was created. Expected: no target value from any source is ever passed to git as an option; it is refused via out.refused-fetch (existing copy), with no command run, no window, no state, exit 1. Verified fix: end option parsing before the positionals (`git fetch -q -- origin <branch>` or `git fetch -q origin -- <branch>`); git 2.50 then answers `couldn't find remote ref --upload-pack=...` and exits 128. qa-engineer: append this case under ## Added during build (Added: line + verification line) and test it, at least for the manifest-line path; then sr-engineer fixes. Details: review_reports/review_T-E488-07.md.

