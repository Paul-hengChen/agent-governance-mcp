# Review — T-E488-06

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-02T10:44:54.204Z — FAIL — by code-reviewer

suite-result: 5107/5109 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

CHANGES_REQUESTED (round 1). S1-S12 all pass; the full suite is green; Copy/Strings verbatim; allowed paths respected; forbidden tests untouched; SOP line 10 verbatim with 41 lines. REQUIRED (security; test defect + implementation defect): tools/conductor.ts fetchOriginTarget runs git(["fetch","-q","origin",branch]) and git takes options after positionals. Only the argv path rejects a '-'-leading --target. A manifest `target:` line (openTargetBranch, open --manifest with no recorded run; E487 TARGET_RE accepts any \S+; the value is then stored in state and fetched again at every wave-done) and the server-named HEAD (resolveOriginDefault, \S+) reach the fetch unguarded. Repro over the e466 harness: manifest line `target: --upload-pack=touch${IFS}<dir>/PWNED;git-upload-pack`, then `open --manifest <m> --wave 2`; the marker file was created. Expected: no target value from any source is ever passed to git as an option; it is refused via out.refused-fetch (existing copy), with no command run, no window, no state, exit 1. Verified fix: end option parsing before the positionals (`git fetch -q -- origin <branch>` or `git fetch -q origin -- <branch>`); git 2.50 then answers `couldn't find remote ref --upload-pack=...` and exits 128. qa-engineer: append this case under ## Added during build (Added: line + verification line) and test it, at least for the manifest-line path; then sr-engineer fixes. Details: review_reports/review_T-E488-07.md.

