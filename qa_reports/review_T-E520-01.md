# Judge report — T-E520-01

covers: T-E520-01, T-E520-02, T-E520-03, T-E520-04

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff

Manifest `qa_reports/expected-red_e520-readme.txt` lists no entries (comment lines only: no expected red).
Actual reds in the full suite: none (fail 0, cancelled 0). Difference: none — no scenario test red, no red off
the manifest.

## AC Execution Log

- S1 — device-or-person: the human reads README.md on the pushed lane branch — not run by the judge (manual verification; README facts, hygiene, `####` and digit rule checked in review_reports/review_T-E520-01.md) — listed for manual verification
- S2 — `! grep -nE 'v3\.[0-9]+\.[0-9]+|1692|vs\. alternatives|Spec Kit|OpenSpec|SessionStart|"PostToolUse"|^####' README.md` — exit 0, no hit — pass
- S3 — ticket S3 command (pin grep + `bumpVersionFiles` + `buildReleaseNotes`) — exit 0 — pass
- S4 — ticket S4 command (install.md greps, README token line, awk heading order) — exit 0 — pass
- S5 — `test ! -e research/agent-governance-mcp-introduction-zh.md` — exit 0 — pass
- S6 — `! grep -n 'README' test/subagent-templates.test.mjs test/e433-test-first-rules.test.mjs test/e434-reviewer-visual.test.mjs test/e481-ticket-reviewer.test.mjs` — exit 0, no hit — pass
- S7 — `node scripts/test-lock.mjs -- npm test` (clean tracked tree apart from lane state files) — exit 0; tests 5358, pass 5355, fail 0, cancelled 0, skipped 3 — pass
- S8 — `node scripts/check-scenario-tests.mjs --run` — exit 0; `check-scenario-tests: ok — 227 named test(s) in 57 done ticket(s) passed` — pass

Extra: `node --test test/e234-hygiene-scan.test.mjs` on HEAD — 20/20 pass.
