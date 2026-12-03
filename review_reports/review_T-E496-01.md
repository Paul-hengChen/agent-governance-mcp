# Review — T-E496-01

covers: T-E496-01, T-E496-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- E496 inserts `sop.wait-limit` in place in `content/skill-integrator.md` Stage 6 step 3, right after the wait clause, on the same line (line 211, `git diff --numstat` = `1 1`, 269 lines kept).
- qa-engineer (T-E496-01) wrote `test/e496-checks-wait.test.mjs` (S1) and the two S2 re-pins: the e428 `BASE[IN_FILE].sha` and the e472 `NEW_STEP3`, with one history comment each. sr-engineer (T-E496-02) made the one content edit and changed no test.
- Scope: every changed file is in the ticket's allowed paths or is lane bookkeeping (`.current/e486/**`, `qa_reports/*`, the ticket's S1 `Verification:` line). No file under `test/e486-*`, `test/e494-*`, `test/e495-*` or `test/e491-*` changed (`git diff --stat 56d7112b HEAD` over those globs is empty). R37 re-pins: none, as the cut says.
- Builder != judge: the tests were written in the qa-engineer dispatch, the content edit in the sr-engineer dispatch, and this verdict in a separate code-reviewer Task dispatch. All three run on opus, so a same-model blind spot is possible. The byte-level script checks below do not depend on any model's reading.
- Verdict: APPROVED.

## AC Completeness
Ticket: docs/tickets/E496.md (the spec's Acceptance Criteria point to it).
S1 — implemented — content/skill-integrator.md:211; I checked by script that HEAD's file equals the base file (56d7112b, the same bytes as dabe8d01) with the ticket's Copy text inserted right after the wait clause. Nothing else in the file changed, and it has 269 lines.
S2 — implemented — test/e428-tracker-mirror.test.mjs:188-189 and test/e472-integrator-merge.test.mjs:35-37 are re-pinned, and the full suite exits 0 (see Correctness).

## Correctness
No findings.
- Copy audit (5a): I read `sop.wait-limit` straight from the ticket's blockquote line (marker `> ` removed, so the text starts with one space). It is byte-identical to the inserted text and to the test's `WAIT_LIMIT` constant. The wait clause occurs exactly once in the file before and after the edit.
- Full suite: `node scripts/test-lock.mjs -- npm test` on the clean committed tree 9cec3ba1 gives 5160 tests, 5158 pass, 0 fail, 2 skipped, exit 0. All 6 expected-red entries are green.
- Re-pin diffs (the integrator's standing R37 instruction):
  - e472 `NEW_STEP3`: the new value equals the old value with only the Copy text inserted after the wait clause, and it equals the current SOP line 211. One history comment line is added and no assertion changed.
  - e428 `BASE[IN_FILE].sha`: only the sha literal changed, and one history comment line is added. The pinned sha is computed from the file with C-IN1 removed. HEAD's file equals the base file plus the Copy text, and the e428 AC6/AC12 tests pass at HEAD, so the new sha differs from the old one by exactly this ticket's Copy change.
- Tests (step 4 / 4a): S1's named test exists in `test/e496-checks-wait.test.mjs` under exactly the title on the ticket's `Verification:` line, which contains no `"` and no `&`. It asserts:
  - the limit comes right after the wait clause;
  - the limit and the wait clause each occur exactly once;
  - removing the limit gives back the frozen pre-change line (that line matches the line at 56d7112b byte for byte);
  - the file has 269 lines;
  - the composed integrator prompt carries the new step once.
  S2 is a command and needs no test name.
- Negative control: in a `git archive` copy of HEAD outside the worktree, I mutated the SOP five ways: limit absent, limit placed after `once more;`, an attempted separate-line placement, `10` → `15`, and one other word of the step changed. Each mutation turned S1 and the re-pinned e472/e428 tests red (6 of 17 failed every time). Restoring the file made all 17 green.

## Quality
No findings. The test follows the lane's conventions: an `e<id>-<slug>` file name, a FROZEN-literal header, the line-count method used by e472/e491, and a title that starts with the scenario id. The history comments match the format of the earlier E491/E494/E495 re-pin comments.

## Architecture
No architecture spec (the cut's decision: no architect hop). Layering is unchanged: one SOP content line and three test files changed; no tool, gate, schema or `dist/` change.

## Security
No findings. The inserted text holds no path, no bare ticket id, no `main` and no host command beyond the `gh` commands the step already names. Greps for ticket ids, `/` and `\bmain\b` on the inserted text print nothing. `test/e234-hygiene-scan.test.mjs` passes 20/20. The evidence files (tests report, expected-red manifest, new test, ticket, spec) contain no absolute path.

## Performance
No findings. A content edit only; the new test reads one file and builds one prompt in a temp directory it removes.

## Verdict
APPROVED — `sop.wait-limit` is inserted byte-for-byte at the ticket's placement with the rest of the file unchanged, each re-pin differs from its old value by exactly the Copy change, S1's test detects every mutation tried, and the full suite exits 0.
