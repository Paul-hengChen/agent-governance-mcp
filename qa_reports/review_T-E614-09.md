# Review — T-E614-09

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-19T06:44:03.035Z — FAIL — by code-reviewer

suite-result: 5327/5329 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

Round 1 CHANGES_REQUESTED (test defect -> qa-engineer). Implementation meets ticket changes 1-7: SKILL.md body is content/skill-release-engineer.md:4-106 with exactly the change-5 edits; the runner has no opening write, record or close-out; there are 33 exit classes; the workflow and docs are retargeted; S5 and S6 commands exit 0; the suite is 5327/5329 passing, 0 failed. Required: (1) test/e394-release-script.test.mjs retitled 'AC-R10 one exit code per manual-phase failure class (AC-S2)' with an [E614 re-pin] tag, but done ticket E567 S9's Verification line names the exact old title, so check-scenario-tests.mjs --results exits 1. Restore the exact title (E567.md is outside the allowed paths). (2) In docs/tickets/E614.md, '## Decisions made during the work' comes after '## Added during build', so check-tickets fails and 'fanout.mjs check ... e614' lists the ticket file OUT. Move the section, text unchanged, so it comes before '## Added during build'. Report: review_reports/review_T-E614-01.md.

## Expected-Red Diff

- manifest entries: 266
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test test/e614-release-skill.test.mjs — S1 — The release tooling lives in the release skill — ok in full suite tap — pass
- S2 — test test/e614-release-skill.test.mjs — S2 — The start phase writes no governed state — ok in full suite tap — pass
- S3 — test test/e614-release-skill.test.mjs — S3 — The record and close-out phases are gone — ok in full suite tap — pass
- S4 — test test/e614-release-skill.test.mjs — S4 — A whole release still runs start, prepare and publish — ok in full suite tap — pass
- S5 — grep -q '^name: agc-release-engineer$' SKILL.md && ! grep -nE (ticket S5 regex) SKILL.md — exit 0 — pass
- S6 — ! git grep -nE (ticket S6 regex and pathspecs) — exit 0, no match — pass
- S7 — npm run pretest; test-lock tap + scenario-results run; node scripts/check-scenario-tests.mjs --results <file> — suite exit 0, 0 failed; checker exit 1: E567 S9 test not found (retitled) — fail
- S8 — test test/e178a-integrator-role.test.mjs — AC16 (title unchanged) — ok in full suite tap — pass

## 2026-12-19T06:52:10.434Z — PASS — by code-reviewer

suite-result: 5327/5329 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test --test-reporter=tap --test-reporter=./scripts/scenario-results-node.mjs test/*.test.mjs)

Round 2 APPROVED. Both round-1 required findings fixed in 7953ad73 (AC-R10 manual-phase title restored verbatim, matches E567 S9; Decisions section moved above Added during build, text unchanged). No other change since round 1; implementation unchanged at c5d3d7ec. check-scenario-tests exit 0 (425 named tests), check-tickets 0 problems, fanout check 60 files 0 out of bounds, S5 and S6 exit 0 (S6 re-run after the report was written).

## Expected-Red Diff

- manifest entries: 266
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test test/e614-release-skill.test.mjs — S1 — The release tooling lives in the release skill — ok in full suite run — pass
- S2 — test test/e614-release-skill.test.mjs — S2 — The start phase writes no governed state — ok in full suite run — pass
- S3 — test test/e614-release-skill.test.mjs — S3 — The record and close-out phases are gone — ok in full suite run — pass
- S4 — test test/e614-release-skill.test.mjs — S4 — A whole release still runs start, prepare and publish — ok in full suite run — pass
- S5 — command grep name line + negated grep for governed writes/old paths/close-out in the skill SKILL.md (ticket S5 Verification) — exit 0 — pass
- S6 — command negated git grep for old tool paths with the ticket's exclusions (ticket S6 Verification), re-run after the review report — exit 0 — pass
- S7 — pretest; test-lock node --test tap + scenario-results reporter; check-scenario-tests --results — 5327/5329 pass, 0 failed, 2 skipped, exit 0; checker exit 0 — pass
- S8 — test test/e178a-integrator-role.test.mjs — AC16: interim .claude/commands/integrator.md retired; the only path tracked under .claude/ is the E603 sr-engineer role guide — ok in full suite run — pass

