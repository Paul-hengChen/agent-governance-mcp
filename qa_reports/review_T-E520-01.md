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
## 2026-12-06T18:05:28.959Z — PASS — by code-reviewer

suite-result: 5355/5358 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E520 APPROVED. S2-S6 commands exit 0; S7 node scripts/test-lock.mjs -- npm test exit 0 (5355/5358, 0 fail, 3 skipped); S8 check-scenario-tests --run exit 0 (227 named tests in 57 done tickets). e234 hygiene 20/20. Test edits remove exactly the R13/R17 ranges, every other assertion kept, E481.md:133 matches renamed S7 title. docs/install.md move byte-identical to ea4fd00f README:198-229 with heading raised to ##, after Upgrade section and ---, additions only. README facts verified (15 prompts, 13 tools, 17-step pipeline, flow/roles vs SOPs, R11/R12/R20), no SessionStart, no ####, no absolute paths. S1 device-or-person pending the human. Recommended: e433 AC10 title still says 'pin sentence' though that README-only check was deleted (non-blocking). Evidence commit 85f2fb5b.

