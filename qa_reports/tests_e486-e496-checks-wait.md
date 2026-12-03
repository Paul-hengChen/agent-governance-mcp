# Tests — e486-e496-checks-wait (T-E496-01)

Ticket: `docs/tickets/E496.md` (S1–S2). Cut: `specs/e486-e496-checks-wait.md`. Author: qa-engineer.

Test-file placement: the dispatch brief's `Test-file placement` line (one new `test/e496-*.test.mjs`, creation
pre-authorized; S2 re-pins in `test/e428-tracker-mirror.test.mjs` and `test/e472-integrator-merge.test.mjs`).
Branch acted on: new file `test/e496-checks-wait.test.mjs`; no existing file covers S1.

How the post-change values were computed: a scratch clone of the lane branch at `56d7112b` (session scratch
directory, outside the repo, `node_modules` linked), with `sop.wait-limit` inserted after the wait clause exactly
as the ticket's Copy / Strings places it (`git diff --numstat` = `1 1`, 269 lines). `content/` in the lane
worktree is not touched. In that clone the three touched files run 17/17 green.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e496-checks-wait.test.mjs | S1: Stage 6 step 3 holds sop.wait-limit right after the wait clause, the rest of the step is byte-identical to before, and the SOP keeps 269 lines |
| S2 | — (command `npm test`) | re-pins 1 and 2 below; the judge runs the suite |

## S2 re-pins (one-line history comment each, no assertion change)

1. `test/e428-tracker-mirror.test.mjs` `BASE[IN_FILE].sha`: `156a45c9e91297c409aa061961f6be658489a4708f4b718ef8540e2730310b40`
   → `9ec20c5c6789f26a3e140e55abd7a1a13da39054a5969b771d2943a655e3d45d`. Recomputed independently: the file's
   C-IN1 block removed the way `removeInsert` does it (constants taken from the test file itself), sha256 of the
   result. The same method on the pre-E496 file gives the old pin (method check); on the post-E496 file it gives
   the new value, which equals the spec's probe value.
2. `test/e472-integrator-merge.test.mjs` `NEW_STEP3` (`sop.s6-step3.new`): gains exactly `sop.wait-limit` right
   after the wait clause; `git diff --word-diff` shows the only change as `check),` → `check) (at most 10 minutes; … run no merge command),`.

R37 re-pins: none. No frozen before-change literal in `test/e486-*`, `test/e494-*`, `test/e495-*` or
`test/e491-*` holds Stage 6 step 3; no file under those globs is changed.

## Open Interface Details

- Test file name: `test/e496-checks-wait.test.mjs` (the lane's `e<id>-<slug>` convention).
- "The rest of the step is byte-identical to before": frozen as `BEFORE_STEP3`, the whole Stage 6 step 3 line at
  lane base `dabe8d01` (the E491 tree), byte for byte (checked equal to the line at `56d7112b`). The test asserts
  the current line minus `sop.wait-limit` equals it, and the current line equals it with `sop.wait-limit`
  inserted right after the wait clause.
- "Right after the wait clause": the wait clause concatenated with `sop.wait-limit` is a substring of the line;
  `sop.wait-limit` and the wait clause each occur exactly once in the SOP.
- Step 3 is found as the one line in `## Stage 6` starting with ``3. `gh pr create` ``.
- Line count: `lines.length - (endsWith("\n") ? 1 : 0)` = 269, the convention of e472 and e491.
- One extra check reads the composed integrator prompt (`buildPromptForRole` for the registered `integrator`
  entry): it carries the new step 3 once, so the limit reaches an adopter's integrator.
- The test title holds no `"` and no `&` (ticket Verification line).

## Red Reasons

- `test/e496-checks-wait.test.mjs` S1 — `sop.wait-limit` is not yet inserted after the wait clause in
  `content/skill-integrator.md` (T-E496-02).
- `test/e428-tracker-mirror.test.mjs` AC6, AC12 — `baseOf(IN_FILE)` now expects the post-E496 sha; the file still
  hashes to `156a45c9…0b40`.
- `test/e472-integrator-merge.test.mjs` S1, S2, `S1, S2 in-place` — `NEW_STEP3` now carries `sop.wait-limit`;
  the served and content step 3 lines do not yet.

## Manifest

`qa_reports/expected-red_e486-e496-checks-wait.txt`: 6 entries (1 new S1 test, 2 e428, 3 e472).

## CI Runnability

`npm test` runs headlessly; the new test needs no network, no human input, and only a temp directory it removes.
