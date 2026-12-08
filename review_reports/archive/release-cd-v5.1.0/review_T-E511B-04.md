# Review — T-E511B-04

covers: T-E511B-01, T-E511B-02, T-E511B-03, T-E511B-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- Test-only ticket E511b (`docs/tickets/E511b.md`): five owned test files stop pinning served-file line counts and fixed line numbers; no source, `content/**`, `dist/` or done-ticket file changed.
- Diff vs merge-base (`git diff origin/main...HEAD`): the five test files plus lane artifacts (`.current/e511b/*`, `specs/e511b-integrator-sop-pins-1.md`, `qa_reports/tests_…`, `qa_reports/expected-red_…`). Nothing outside the allowed paths.
- S1 exit 0 (14/14) on the committed tree with the trial edits; S2 reverse check below (every touched assertion fails when its rule is removed); S3 exit 0.
- Negative control: the base (`origin/main`) versions of the same five files under the S1 trial edits: 10 pass, 5 fail — the ticket's change is what makes S1 green.
- Verdict: APPROVED.

## AC Completeness
Ticket table rows and Context bullets (the spec cites the ticket; R1–R15 settled, judged for conformance only):
- e410 row, "keeps its line count" test deleted for all seven files (R6) — implemented — `test/e410-task-alias-content-tail.test.mjs` (test removed; no `counts` map remains).
- e410 row, 15 `ROWS` line numbers become a whole-file search for the new span with the old span absent from the file — implemented — `test/e410-task-alias-content-tail.test.mjs:47-72` (rows are `[file, old, new]`; AC2 asserts `!text.includes(oldS)`, ≥1 host line holds `newS`, every host line alias-free). Covers the const-*, coordinator-lite and PM rows as the table requires.
- e443a row, :90 line-count compare vs reverted text — implemented — removed; header comment no longer claims line-number pins.
- e466 row, `SOP_LINES` (:35) and its assert (:57) — implemented — both removed; header comment updated.
- e472 row, `SOP_LINES` (:40), assert (:129), title "keeps 269 lines" (:121) — implemented — constant and assert removed; title renamed to `S1, S2 in-place: content/skill-integrator.md replaces the old step 3 with the new step 3 as one whole line in Stage 6, and the new line carries no bare ticket id`, which names exactly what the body still asserts (old absent, new once, whole line, in `## Stage 6`, absent from composed prompt, no bare ticket id).
- e473 row, `SOP_LINES` (:51) and assert (:84) — implemented — both removed; S1 title carries no count and is unchanged.
- No test left without an assertion — implemented — the only test emptied (e410 line-count test) was deleted; every remaining touched test keeps its content assertions.
- Done-ticket `Verification:` lines (R11, R14) — implemented (no edit needed) — `docs/tickets/E472.md` names only the S1 and S2 tests (titles unchanged); `docs/tickets/E466.md` S8 and `docs/tickets/E473.md` S1–S4 titles unchanged; S3's named-test check found all of them.
- No whole-file hash, last-line/last-section or exact-heading-list pins on the three served files remain in these five files (grep of the five files).

## Correctness
- No required findings.
- recommended — `test/e410-task-alias-content-tail.test.mjs:65-72`: the whole-file search is weaker than the old per-line check where a new span occurs on more than one line (e.g. `dispatch PM to write` sits on both line 24 and line 41 of `content/skill-integrator.md`): removing one occurrence still passes. This is the behaviour the ticket table prescribes (R2/R3), and the rule (old span gone, no alias) is still fully checked by AC1 and the old-span half, so it is not a defect of this diff.
- optional — `test/e443a-integrator-sop.test.mjs:28-29,69`: `STAGE2_PREFIX` still compares the whole Stage 2 line to a frozen prefix. It is the current text (not a "before" line) and the ticket table lists only :90 for this file, so out of scope here; a later edit to the Stage 2 sentence before the exception will turn it red.
- optional — `test/e410-task-alias-content-tail.test.mjs:98`: `const-05-core-standards.md` line index `[8]` remains; const-* is not a served file of this ticket (R1).

## Quality
No findings. Comments that described the removed pins (the five E4xx re-pin notes, the "other tests pin the line count" header lines) were removed or reworded to what the tests now check; the one new comment in e410 is two lines and states the rule.

## Architecture
No architecture spec for this feature; tests read served files through the same helpers (`section`, `h2`, `read`) as before.

## Security
No findings. Test-only; no new input, no secrets, no absolute paths or host URLs in the added lines (grep of the added lines for home-directory paths and web URLs: none).

## Performance
No findings. AC2 reads each file once per row (15 small reads), the same order as before.

## Reverse check
Each mutation was applied to a fresh `git archive HEAD` copy in the system temp directory (never the worktree), one at a time, and only the named test file was run.

| assertion | deleted / altered sentence in the served file | failing test |
|---|---|---|
| e410 AC2 new-span half (row: `is not a subagent,`) | `content/skill-integrator.md`: removed `is not a subagent, ` from the watermark rule line | `AC2: each site carries its new span, the old span is gone, the line has no `Task` alias` |
| e410 AC2 new-span half (row: `**Subagent-dispatch PM**`) | `content/skill-integrator.md`: Stage 0 step 1 `**Subagent-dispatch PM**` changed to `**Dispatch PM**` | `AC2: each site carries its new span, …` |
| e410 AC2 old-span-absent half | `content/skill-integrator.md`: `re-dispatch PM to revise` restored to `re-dispatch PM via Task to revise` | `AC2: each site carries its new span, …` (and `AC1: alias rule finds 0 alias occurrences …`) |
| e410 AC2 no-alias half | `content/skill-integrator.md`: `(Task)` added after `**Subagent-dispatch PM**` | `AC2: each site carries its new span, …` (and AC1) |
| e410 AC2 whole-file search on a non-served row | `content/const-01-core-head.md`: removed `Subagent-dispatched with `model:` pinned by the parent` | `AC2: each site carries its new span, …` (and AC5) |
| e443a A1-8 (line-count compare removed; remaining assertions) | `content/skill-integrator.md`: deleted the Stage 2 `**Wave table approved in `spec-workshop`**` exception sentence | `A1-8: integrator SOP carries SOP_STAGE1_WAVES on Stage 1 step 6 and SOP_STAGE2_WAVES in place of the old Stage 2 exception` |
| e466 S8 (line-count assert removed; remaining assertions) | `content/skill-integrator.md`: deleted the `At the moment `waveDoneAt` … names` wave-done sentence(s) from the Stage 3 Lane launcher line | `S8: the integrator SOP reports wave-done to the conductor's mailbox at the waveDoneAt moment, carries pr-open waiting lanes itself, and no longer re-runs the launcher after a usage limit resets` |
| e472 renamed in-place test | `content/skill-integrator.md`: deleted the Stage 6 step 3 line (`3. Run `agc pr-host` first: …`) | `S1, S2 in-place: content/skill-integrator.md replaces the old step 3 with the new step 3 as one whole line in Stage 6, and the new line carries no bare ticket id` (and S1, S2) |
| e473 S1 (line-count assert removed; remaining assertions) | `content/skill-integrator.md`: deleted the `Also before finish, … close their windows: …` sentence pair from Stage 6 step 1 | `S1 — The integrator SOP closes windows before finishing: Stage 6 step 1 runs the launcher's close-only run before agc feature finish, and finishes a lane reported not closed only after the human closed it` |

## Verdict
APPROVED — every table row and Context bullet of E511b is met within the owned files, S1/S2/S3 pass, and each touched assertion still fails when its rule is removed.
