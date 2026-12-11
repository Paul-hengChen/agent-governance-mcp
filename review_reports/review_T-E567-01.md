# Review — T-E567-01

covers: T-E567-01, T-E567-02, T-E567-03

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
E567: `scripts/release.mjs` step 7a also removes the tracked `specs/<active_feature>.md`, 8a-3 counts it present (and skips on a re-run after the release commit), three in-place runbook edits, new `test/e567-release-spec-removal.test.mjs` (S1–S8) and the S9 fixture re-baseline in `test/e394-release-script.test.mjs`. Batch-lane scope clean (`fanout.mjs check … e566 --base main`: 0 out of bounds; ticket file changed only in status / Verification / Decisions / Added-during-build).

## AC Completeness
S1 — implemented — scripts/release.mjs:424-446 (7a names, removes and stages the tracked spec)
S2 — implemented — scripts/release.mjs:812-818 (`specExists` counts `ctx.removedSpec` present)
S3 — implemented — scripts/release.mjs:426-427 (name from `state.active_feature`)
S4 — implemented — dry-run lists `specs/release-cd-v1.2.4.md` under `[7a]`
S5 — implemented — untracked spec not listed by `ls-files`, left for `planNamedPaths`
S6 — implemented — content/skill-release-engineer.md:29,48; docs/release-cd.md:10 (S6 command exit 0)
S7 — implemented — scripts/release.mjs:426 (`headIsReleaseCommit`), :807-810 (8a-3 skipped on `ctx.commitMade`)
S8 — implemented — scripts/release.mjs:814 (7a's removal dropped from the union unless in PREV_TAG..HEAD)
S9 — implemented — test/e394-release-script.test.mjs:257-258 (fixture only; `noSpec` is a pre-existing `workTree` option, assertions unchanged)

## Correctness
required — scripts/release.mjs:426-445,806-818 — a `prepare` that stops after step 7a and is re-run (the documented remedy of every post-7a stop) now stops `SPEC_UNCLASSIFIABLE` (exit 33) on the S1 shape. Run 1 staged the spec's removal, so on run 2 `git ls-files` no longer lists it, `ctx.removedSpec` is null, the file is gone from disk and 8a-3's `specExists` is false. Reproduced with the e567 harness: run 1 stops `BOOKKEEPING_CHECK` (exit 23), run 2 exits 33; at base 0f61ccdb the same pair exits 23 then 0 (`REQUIRE branch — specs/release-cd-v1.2.4.md present`). This is a regression of existing behaviour (stop → fix → re-run), and no scenario covers it. S7 covers only a re-run after the commit.
required — scripts/release.mjs:426-445,812-814 — the `SPEC_REQUIRE` remedy ("Stage the missing files and re-run", `specRequireText`) can no longer succeed on the S8 shape. A plain re-run now stops `SPEC_UNCLASSIFIABLE` (exit 33; base: `SPEC_REQUIRE` again). Restoring the spec, staging an edit and re-running stops `SPEC_REQUIRE` again (exit 32; base: exit 0), because 7a deletes the staged edit and 8a-3 filters 7a's removal out of the union. Whether a staged edit to an out-of-range tracked release spec satisfies REQUIRE once 7a deletes the spec is a new decision (S8 decides only that the stop still fires, not how its remedy works), so this goes to pm as a scenario defect.
recommended — scripts/release.mjs:807-810 — S7's 8a-3 skip on `ctx.commitMade` weakens one guarantee. Before this change a re-run re-classified the spec check over PREV_TAG..HEAD. Now any HEAD whose subject matches `releaseSubject(version)` passes unchecked, including a hand-made release commit or a re-run with a different `--state`. The skip is defensible: the S1-shape spec is net-absent from PREV_TAG..HEAD after the commit, so it cannot be re-derived, and 7a's source constraints forbid `HEAD~1`, `show` and `ls-tree`. It is still a behaviour choice beyond "exits 0", and pm should confirm it when it re-cuts the re-run scenarios.

## Quality
ok

## Architecture
ok — `step7a` source keeps the test/release-staging.test.mjs:1164-1306 constraints: `headIsReleaseCommit` uses `git log`, not `HEAD~1`, `show` or `ls-tree`, and phase order is unchanged.

## Security
ok — the spec name passes `safeSegment` and is passed as a `:(literal)` pathspec.

## Performance
ok

## Verdict
CHANGES_REQUESTED — re-running `prepare` after a stop that follows step 7a, the documented remedy for those stops, now fails on every release with a tracked spec. The `SPEC_REQUIRE` remedy also no longer succeeds, and how it should work needs a scenario decision.

## Round 2 — APPROVED — by code-reviewer

covers: T-E567-01, T-E567-02, T-E567-03, T-E567-04, T-E567-05

## Summary
E567 round 2: `scripts/release.mjs` step 7a now counts its own earlier staged spec removal (`stagedRemoval`, `git diff --cached --diff-filter=D -- :(literal)<spec>`) on a re-run with no second `git add --update` (S10), and 8a-3 swaps in the `release.specRequire.removedSpec` remedy when `SPEC_REQUIRE` names the spec 7a removed (S11, ruling (a)); tests S10–S12 added and the e394 AC-S6 remedy string re-baselined (S13). Scope: every file E567 commits touch is in the ticket's allowed paths or is a governance artifact (ticket, spec, `.current/e566/`, `qa_reports/`, `review_reports/`).

## AC Completeness
S1 — implemented — scripts/release.mjs:431-458 (7a names, removes and stages the tracked spec); test E567 S1
S2 — implemented — scripts/release.mjs:831 (`specExists` counts `ctx.removedSpec` present); test E567 S2
S3 — implemented — scripts/release.mjs:433-434 (name from `state.active_feature`); test E567 S3 with a version-named decoy
S4 — implemented — dry run lists the spec under `[7a]`; test E567 S4
S5 — implemented — untracked spec not in `ls-files`, added by `planNamedPaths`; test E567 S5
S6 — implemented — content/skill-release-engineer.md:29,48; docs/release-cd.md:10; S6 command exit 0
S7 — implemented — scripts/release.mjs:433 (`headIsReleaseCommit`), :821-824 (8a-3 skip on `ctx.commitMade`, as built, not ruled)
S8 — implemented — scripts/release.mjs:825-826 (7a's removal dropped from the union unless in PREV_TAG..HEAD)
S9 — implemented — test/e394-release-script.test.mjs:257-258 (fixture only, pre-existing `noSpec` option)
S10 — implemented — scripts/release.mjs:425-429,444-448 (`specStaged` joins `removedReports` / `removedSpec`, excluded from `toStage`)
S11 — implemented — scripts/release.mjs:769,834-836 (swap only when classId is SPEC_REQUIRE and the detail names `removedSpec`); Copy text byte-matches the spec
S12 — implemented — no new path: a committed edit puts the spec in `rangeFiles`, 7a removes it in the release commit
S13 — implemented — test/e394-release-script.test.mjs:625 (one expected string; other assertions unchanged)

## Correctness
ok — round-1 findings resolved: the stop-23-then-re-run pair now exits 0 with one release commit deleting spec + report (S10), and the out-of-range SPEC_REQUIRE stop carries the commit-a-change remedy on the first run and on a plain re-run, which S12 shows clears it. Tests are on the public `main` entry against real git, assert the exact commit delta, and each manifest test was red before the fix (expected-red manifest, 8 entries, all green now).
optional — scripts/release.mjs:425 — `stagedRemoval` also accepts a removal a human staged by hand (`git rm specs/<feature>.md`) as 7a's own; the outcome (spec removed in the release commit, 8a-3 counts it present, range rule unchanged) is the same as 7a doing it, so no behaviour is at stake.

## Quality
recommended — scripts/release.mjs:419-424 — step 7a's doc comment ("Deletes every first-level file of both trees…") now sits directly above `stagedRemoval`, merged with that helper's one-line comment, and `step7a` itself has none; move the block down to `function step7a`.
optional — test/e567-release-spec-removal.test.mjs:1 — `agc check — comments` long-block warning (16-line header). Kept: it maps the scenarios to the S6 command split and states why the file never reads `docs/release-cd.md`; trimming is advisory.

## Architecture
ok — `step7a` source still meets test/release-staging.test.mjs:1164-1306 (no `ls-tree`, `HEAD~1`, `show`, `process.env`, shell; the new read is `git diff --cached` in a helper); `classifySpecCheck` and `specRequireText` unchanged, the swap lives in `step8aSpecs` as the spec says.

## Security
ok — the spec name passes `safeSegment` and every git call uses a `:(literal)` pathspec and array argv.

## Performance
ok — one extra `git diff --cached` read per prepare run, only when the spec is not tracked.

## Verdict
APPROVED — S1–S13 hold (suite clean, S6 command exit 0, `check:agent-map` exit 0) and no remaining finding blocks.
