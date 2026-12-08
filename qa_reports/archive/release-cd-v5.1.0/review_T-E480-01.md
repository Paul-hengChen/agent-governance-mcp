# Judge report — T-E480-01

covers: T-E480-01, T-E480-02, T-E480-03, T-E480-04, T-E480-05, T-E480-06

## Round 1 — PASS — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e480-spec-workshop-sourcing.txt (11 entries). Suite: `node scripts/test-lock.mjs -- npm test` → tests 5086, pass 5083, fail 0, skipped 3. Actual reds: none.
- test/e480-spec-workshop-sourcing.test.mjs | S1 … — scenario test, now green — built (step 4)
- test/e480-spec-workshop-sourcing.test.mjs | S2 … — scenario test, now green — built (step 2)
- test/e480-spec-workshop-sourcing.test.mjs | S3 … — scenario test, now green — built (short form)
- test/e480-spec-workshop-sourcing.test.mjs | S5 … — scenario test, now green — built (step 5)
- test/e480-spec-workshop-sourcing.test.mjs | E480 structure … — structural guard, now green — six steps kept, sentences once
- test/e480-spec-workshop-sourcing.test.mjs | E480 served-text scan … — guard, now green — no repo-only path / ticket id / URL
- test/e428-tracker-mirror.test.mjs | AC1 … — re-pin, now green — base sha matches the built SOP
- test/e428-tracker-mirror.test.mjs | AC12 … — re-pin, now green — base sha matches the built SOP
- test/e445-spec-workshop-questioning.test.mjs | AC1 … — re-pin, now green — short form = sw.short
- test/e445-spec-workshop-questioning.test.mjs | AC10 (unchanged sections) … — re-pin, now green — short form = sw.short
- test/e462-stale-comments-wording.test.mjs | AC6 … — re-pin, now green — FROZEN_SW_SOP matches
No red off the manifest.

## AC Execution Log
- S1 — test test/e480-spec-workshop-sourcing.test.mjs — S1: served step 4 requires a `file:line` or a run command for every current-state fact, looks up unsourced facts, and rechecks a widened scope — ok 3319 — pass
- S2 — test test/e480-spec-workshop-sourcing.test.mjs — S2: served step 2 requires finding the tests that compare a changed output whole, listing them in allowed paths, and a real test run on a ready diff — ok 3320 — pass
- S3 — test test/e480-spec-workshop-sourcing.test.mjs — S3: served short form also requires finding the tests that compare a changed output, as step 2 does — ok 3321 — pass
- S4 — command `node scripts/test-lock.mjs -- npm test` — exit 0; 5083/5086 pass, 0 fail, 3 skipped — pass
- S5 — test test/e480-spec-workshop-sourcing.test.mjs — S5: served step 5 runs the ticket checker and the fan-out wave checker (trial manifest, never committed) before asking for approval — ok 3322 — pass

Negative control: in a copy outside the worktree with `content/skill-spec-workshop.md` taken from origin/main, `node --test test/e480-spec-workshop-sourcing.test.mjs` → 0 pass, 6 fail.
## 2026-11-30T10:38:20.667Z — PASS — by code-reviewer

suite-result: 5083/5086 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E480 PASS. S1/S2/S3/S5: the spec Copy is inserted verbatim at the right anchors in content/skill-spec-workshop.md (steps 2, 4 and 5, plus the short form); six steps kept; served text names no repo-only path and no bare ticket id. Tests: one named test per scenario on the composed prompt, all red on the base SOP (negative control 0/6). S4: only the four Context-listed readers were re-pinned, each with a history comment; full suite 5083/5086, 0 fail, 3 skipped. All 11 expected-red entries are green, with no red off the manifest. Ticket edits are limited to Verification lines. Findings: one optional item (10-line test header comment).

