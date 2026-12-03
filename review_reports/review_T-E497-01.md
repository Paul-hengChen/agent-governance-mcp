# Review — T-E497-01

covers: T-E497-01, T-E497-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- E497 adds one sentence in place to each of the three test-impact checks: `sop.sw` in `content/skill-spec-workshop.md` step 2 (line 18), `sop.int` in `content/skill-integrator.md` Stage 1 step 1 (line 89), and `sop.tr` at the end of `content/skill-ticket-reviewer.md` check 3 (line 20). `git diff --numstat` is `1 1` for each file, and the line counts stay 44, 269 and 41.
- qa-engineer (T-E497-01) wrote `test/e497-raw-text-tests.test.mjs` (S1–S3) and the seven S4 re-pins, each with one history comment. sr-engineer (T-E497-02) made the three content edits and changed no test.
- Scope: every changed file is in the ticket's allowed paths or is lane bookkeeping (`.current/e486/**`, `qa_reports/*`, the ticket's S1–S3 `Verification:` lines). No file under `test/e486-*`, `test/e494-*`, `test/e495-*`, `test/e491-*`, `test/e496-*` or `test/e492-*` changed (`git diff --stat c3f8b3a7 HEAD` over those globs is empty). R37 re-pins: none, as the cut says.
- Builder != judge: the tests were written in the qa-engineer dispatch, the content edits in the sr-engineer dispatch, and this verdict in a separate code-reviewer Task dispatch. All three run on opus, so a same-model blind spot is possible. The byte-level script checks below do not depend on any model's reading.
- Verdict: APPROVED.

## AC Completeness
Ticket: docs/tickets/E497.md (the spec's Acceptance Criteria point to it).
S1 — implemented — content/skill-spec-workshop.md:18. I checked by script that HEAD's line equals the base line (521b4567) with `sop.sw` plus one space inserted right before `Keep this survey short`. The anchor occurs once, and the step still ends with the lookup, callers and ready-diff sentences.
S2 — implemented — content/skill-integrator.md:89. HEAD's line equals the base line with one space plus `sop.int` inserted right after the grep sentence. The file still has 269 lines.
S3 — implemented — content/skill-ticket-reviewer.md:20. HEAD's line equals the base line with one space plus `sop.tr` appended.
S4 — implemented — seven re-pins (see Correctness), and the full suite exits 0.

## Correctness
No findings.
- Copy audit (5a): I took each Copy string from the ticket's blockquote by script. Each is byte-identical to the text inserted in its SOP and to the test's `SOP_SW` / `SOP_INT` / `SOP_TR` constant. Each occurs exactly once in its file at HEAD. No other line in the three files differs from 521b4567, which is also the cut base: `git diff 521b4567 c3f8b3a7` touches only `.current/e486/**` and the spec.
- Portability: across the three sentences, the check for a bare ticket id, a path or `main` finds nothing.
- Re-pins (the integrator's standing R37 instruction): I compared the old and new value of each re-pin by script.
  1. `test/context-budget.test.mjs` AC21: the cap changes from 2122 to 2172 in the title and the assertion. The history comment is `E497 re-baseline …; was 2122`. I measured the stripped spec-workshop body the way the test does: 2122 ~tok at 521b4567 and 2172 at HEAD. That is zero headroom, as the comment says.
  2. and 3. `test/e428-tracker-mirror.test.mjs` `BASE[SW_FILE].sha` and `BASE[IN_FILE].sha`: I recomputed both with the test's own `revert` functions. The base files hash to the old pins, `c5692955…d2d8` and `9ec20c5c…d45d`. The HEAD files hash to the new pins, `731d0f12…807d` and `8b3964eb…6af1`. HEAD equals base plus the Copy and nothing else, so each sha moves by exactly E497's Copy. There is one history comment for each.
  4. `test/e462-stale-comments-wording.test.mjs` `FROZEN_SW_SOP`: one entry changes, and it differs from the old value by exactly `sop.sw` plus one space. There is one history comment.
  5. and 6. `test/e481-ticket-reviewer.test.mjs` `SOP_COPY` and `S4.checks[2]`: each differs from the old value by exactly one space plus `sop.tr`. There is one history comment for each.
  7. `test/e482-integrator-test-impact.test.mjs` `STEP1_LINE`: `sop.int` is added between `FIND` and `RUN`. There is one history comment.
  No assertion changed in any re-pinned file; the only lines that changed are the literals and the comments.
- Tests (step 4 / 4a): each of S1–S3 has a test in `test/e497-raw-text-tests.test.mjs` whose title matches the ticket's `Verification:` line exactly. None of the titles contains `"` or `&`. Each test reads the SOP as its registered prompt serves it. Each asserts that the served line equals the frozen base line with only the Copy inserted at its anchor, and that the Copy occurs exactly once. S2 also asserts that the file has 269 lines. I checked the frozen base literals against 521b4567 through the guard asserts and the line comparison in my script.
- Negative control: I made a `git archive` copy of HEAD outside the worktree and ran ten mutations. Each Copy was removed, misplaced or duplicated, one word was changed, an extra line was added, and a double space was inserted. Each mutation turned its scenario test red, and 2–6 of the 110 tests in the e497 file and the five re-pinned files failed each time. With the files restored, 110 of 110 passed.
- Full suite: `node scripts/test-lock.mjs -- npm test` on the clean committed tree 1873782c (code at ac8b5509) gives 5163 tests, 5161 pass, 0 fail, 2 skipped, exit 0.

## Quality
No findings. Each history comment follows the format of the earlier re-pins in its file. The new test file follows the lane's served-prompt pattern (as e496 does).

## Architecture
No architecture spec exists for this feature (the cut has no architect hop). This is SOP text only: no tool, gate, schema or `dist/` change, and no compose golden moved.

## Security
No findings. Only text changed, and no input crosses a trust boundary. The evidence files contain no absolute path (grep over the changed files prints nothing), and `test/e234-hygiene-scan.test.mjs` passes 20/20 at HEAD.

## Performance
No findings. The spec-workshop SOP grows by 50 ~tok, and the budget cap is re-baselined to account for it. The integrator and ticket-reviewer SOPs have no cap that moved. There is no runtime code change.

## Verdict
APPROVED — the three Copy sentences are byte-exact at their anchors, nothing else in the files moved, all seven re-pins differ from the old values by exactly the Copy, and the full suite exits 0.
