# Review — T-E495-01

covers: T-E495-01, T-E495-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- `tools/fanout-manifest.ts` adds `FANOUT_CODES.depsSameWave = "DEPS_SAME_WAVE"`. `waveRowErrors` raises it once per same-wave `相依` entry, after the self, unknown-lane and later-wave checks of that row, and skips it when either wave is in error. A row whose only wave or 相依 errors are `DEPS_SAME_WAVE` stays in `manifest.dispatchable` with `wave` and `depLanes` set. The dist change touches only `dist/tools/fanout-manifest.{js,js.map,d.ts,d.ts.map}`.
- `content/skill-integrator.md` changes one line, Stage 1 step 6 (line 94), where `sop.deps` replaces the old phrase in the same line. The file stays 269 lines.
- New `test/e495-same-wave-deps.test.mjs` covers S1–S5. For S6, the two `test/fixtures/e443a/` manifests move their dependent lanes to later waves. Four re-pins carry history comments naming E495: e443a-wave-columns A1-1 waves, e443a-integrator-sop `SOP_STAGE1_WAVES`, the e428 `IN_FILE` sha, and the e443b A2-22 flip.
- Scope: commits 55b2b813, ce75d8c0, 616f88e5 (human ruling R34), f4dfb1dd, eac7d52c, eafde99f and the sr bookkeeping. The E491 commits 5fc2ae7e, 46fa86c9 and a5e48313 are not this feature's work and were not judged.
- Verdict: APPROVED.

## AC Completeness
AC (S1) — implemented — tools/fanout-manifest.ts:908-912 (same-wave loop, push at :910; row error through `rowErr`; `validate` exits 2 through its existing failure path)
AC (S2) — implemented — earlier-wave edge raises nothing (the equality check is exact); test S2 green
AC (S3) — implemented — `waveRowErrors` runs only when `shape.wave !== undefined` (tools/fanout-manifest.ts:779); test S3 green
AC (S4) — implemented — tools/fanout-manifest.ts:782-786 keeps a same-wave-only row dispatchable; the existing `manifestRefusals` (tools/lane-launch.ts, unchanged) prints the validation line before the pair lines
AC (S5) — implemented — content/skill-integrator.md:94; 269 lines
AC (S6) — implemented — full suite exit 0 (5151/5153, 0 fail, 2 skipped) on the clean committed tree 6aa34e8b

## Correctness
No findings.
- Copy audit: the `code`, the `message` template (`相依 cell names "${e}", which is in the same wave (${own})`) and `sop.deps` are byte-identical to the ticket's Copy / Strings. Method: `sop.deps` was extracted from `docs/tickets/E495.md` and `grep -F`-matched once in the SOP. The message was matched in both tools/ and dist/. The SOP does not quote `DEPS_SAME_WAVE` (S5 asserts this too).
- Order: the same-wave loop runs after the self, unknown and later-wave loops, so `DEPS_SAME_WAVE` is "reported after the existing 相依 checks of the same row". `own === undefined` skips it when this row's wave is in error. `waveLanes.get(e)` is undefined for a lane whose wave is in error, which can never equal a number, so it is skipped then too.
- Dispatchable constraint: `problems.every(code === depsSameWave)` is true for an empty list, so a clean row keeps `waveFields` as before. Any other wave or 相依 error still sets `ok = false` and drops the row, as before. Earlier row errors (branch, owned, scope-cut, approval) still `continue`. `lookupLane` still refuses render/check for a lane with a row-scoped error. A same-wave row stayed dispatchable before E495 too, but with no error at all, so no consumer of `dispatchable` (conductor, fanout-waves, fanout-handoff, owners) regresses. S4 passes with `tools/lane-launch.ts` untouched (`git diff c100abdd..HEAD -- tools/lane-launch.ts dist/tools/lane-launch.*` is empty).
- Negative controls, run on `dist/tools/fanout-manifest.js` in a `git archive` copy outside the worktree:
  (A) Remove the same-wave push: S1 and S4 go red, S2, S3 and S5 stay green.
  (B) Drop the row on any wave problem (the `DEPS_LATER_WAVE` behaviour): only S4 goes red. This shows the dispatchable constraint is pinned.
  (C) Overreach to `<= own`: S2 goes red.
  qa's committed red run showed S5 red with the unchanged SOP.
- S2 and S3 are regression guards that were already green before the build. That is adequate: both scenarios state behaviour that must be kept, not added. Control (C) shows S2 catches an over-broad check. S3 pins the exact ok line of an 8-column manifest, so a check that ran without the 波次 column (or broke it) would fail it.
- Named tests: all five `Verification: test …` titles match the test titles in `test/e495-same-wave-deps.test.mjs` exactly, and none contains `"` or `&`. S6 keeps `Verification: command npm test`.
- Re-pins and fixtures match cut items 1–6 exactly. A1-1 changes only the ld/le wave numbers. `SOP_STAGE1_WAVES` changes only the phrase. e428 changes only the sha and names the old one. The only weakened assertion is the A2-22 flip the cut lists: the negative `does not validate` became a positive `DEPS_SAME_WAVE` refusal line, and the two pair assertions are unchanged. Each test re-pin has a one-line history comment; the markdown fixtures carry their reason in the A1-1 comment and in the qa tests report. The prose line of `manifest-waves.md` is updated. The prose of `manifest-compare.md` stays true (it describes wave-table.md).
- Ticket-file edits by the lane: `status` (stop and resume), `## Open question` (added and then removed on resume), `## Decisions made during the work` (the human's R34 ruling), and the S1–S5 `Verification:` lines. The S1 Then edit is the human-ruled 616f88e5. Nothing else changed.

## Quality
- optional — test/e495-same-wave-deps.test.mjs:1-15 has a 15-line header comment. Kept: it matches the sibling convention (E494's 14 lines) and holds the scenario mapping and the WHY.
- No dead code. `waveRowErrors` keeps its doc comment in step with the new order. The inline comment at tools/fanout-manifest.ts:782-783 states why the row is kept.

## Architecture
No architecture spec (the cut ruled out an architect hop). The change is one new check next to the four existing ones in the same function, plus one constant. The `Manifest` and `DispatchableLane` shapes are unchanged. The launcher stays the last guard, as ruling R18 says.

## Security
No findings. The input is a manifest cell that is already parsed and validated by `LANE_ID_RE`. Interpolating the lane name into the message is the same pattern the later-wave message uses. Nothing new is executed or written.

## Performance
No findings. One more linear pass over a row's 相依 entries with an O(1) map lookup each. No I/O.

## Verdict
Recording note: the PASS write was refused with `PASS_TASKS_INCOMPLETE`. The gate counts the open T-E491-01 and T-E491-02 rows of the stopped E491 cut, which sit in the same lane ledger (`.current/e486/tasks.md`) and are not this feature's tasks. The verdict below is recorded as a `code-reviewer:In_Progress` checkpoint with `review_verdict: APPROVED`. The PASS write, `tw_complete_task` and the ticket's `status: done` wait for the coordinator to resolve the ledger. Resolved: the coordinator voided T-E491-01 and T-E491-02 with `tw_void_task` (ruling R35 changed E491's allowed paths, so its cut is redone with fresh rows on resume). The PASS write followed, with the same verdict and the same suite run (5151/5153 at 6aa34e8b).

APPROVED — S1–S6 are met with byte-identical Copy, discriminating tests (negative controls A/B/C) and a green full suite, with no change outside the allowed paths and lane bookkeeping.
