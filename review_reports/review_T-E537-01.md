# Review — T-E537-01

covers: T-E537-01, T-E537-02, T-E537-03, T-E537-04

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
- S1 (T-E537-01, T-E537-02): `MIGRATION_HINT` and all seven appends were removed from `tools/transitions.ts`. `docs/migration-v5.md` was deleted. `dist/tools/transitions.*` was rebuilt, and the qa tests were updated across 7 test files, including a new server-path S1 test in `test/e435-remove-old-path.test.mjs`.
- S2 (T-E537-03): there is a targeted fix in `docs/release-cd.md`, a rewrite of `docs/gate-retro-procedure.md`, and a comment-only change to `.github/workflows/release.yml`. The ticket's S2 command exits 0.
- S3 (T-E537-04): `docs/dependency-advisories.md` was rewritten. The ticket's S3 command exits 0, and all 33 ids from `fd387d58` are kept.
- Scope: every changed file is inside the ticket's allowed paths or is lane bookkeeping (`.current/e537/**`, `qa_reports/*e537*`, `specs/e537-*`).
- Verdict: CHANGES_REQUESTED. One required finding in T-E537-04: the diff adds 23 advisory ids to the disposition record without a decision. That silently satisfies the release runner's `ADVISORY_UNDISPOSED` check for those ids.

## AC Completeness
- S1 — implemented. `tools/transitions.ts:160-165`, `:342-343` and `:363-369` no longer append anything. `docs/migration-v5.md` is absent. Tested by `test/e435-remove-old-path.test.mjs` "E537 S1: a qa-engineer PASS and a pre-v5-only step ...".
- S2 — implemented. The ticket command exits 0. `.github/workflows/release.yml:3-7` names the code-reviewer PASS write. `docs/gate-retro-procedure.md:4-5,29,118-126`.
- S3 — partial. The ticket command exits 0, but the record now carries 23 newly written ids with "Decision: none taken" (`docs/dependency-advisories.md:271-281`). The ticket's constraint is that an id in this file is recorded as disposed of, and each one needs a decision and a re-review trigger. See Correctness F1.
- S4 — device-or-person. Not judged here; it is pending human acceptance on the pull request.

## Correctness
- **F1 (required, implementation defect — T-E537-04)**: `docs/dependency-advisories.md:273-277` now writes out 23 GHSA ids that were never in the record at `fd387d58` or at base `d79f7275`. The new ids are:
  - hono: `gqvv`, `g6gw`, `crvj`, `hxh3`, `5r4p`, `4m76`, `h7mg`, `46wx`, `4h7h`, `3gg2`
  - @hono/node-server: `rmxm`, `jpvv`
  - fast-uri: `hrr3`, `w74x`, `xhq7`, `wjr9`, `333x`
  - ip-address: `rpw4`, `2vr4`, `j6r3`, `h3mg`, `rxp7`
  - qs: `6pq8`

  `scripts/release.mjs` `classifyAdvisories` (around `:1446-1450`) counts an advisory as recorded whenever its id occurs as a whole token in this file. The section's own decision is "none taken" (`:281`).

  Before this diff: if any of these 23 is promoted to HIGH or CRITICAL, the release runner stops with `ADVISORY_UNDISPOSED` (exit 75) and forces a decision. After it, the runner prints "advisory … recorded" and continues. That is the opposite of what the section's trigger at `:285-286` promises ("it then fails … and needs an entry above").

  The ticket's ruling ("records an advisory as disposed of when its id occurs as a whole token … Constitution §6 needs a decision and a re-review trigger for each") requires a decision for every id in the file. "None taken" is not one.

  Fix: in the below-gate table, write out only the ids the earlier record already carried (S3 requires those). Describe the other moderate and low findings without spelling their ids, for example by package and count from `npm audit`, or with a pointer to running `npm audit`. Alternatively, give each new id a real decision.
- No other findings. S1: every rejection text is byte-identical to base except the removed sentence. I checked `requireJudge` (`:160-165`), `QA_PASS_REFINE_MESSAGE` (`:342-343`) and the five `REMOVED_OLD_PATH_STEPS` hints (`:363-369`; `PM_TO_SR_HINT`, `REVIEWER_TO_QA_HINT` and `QA_JUDGE_HINT` are unchanged). The remaining "pre-v5" mentions in `tools/transitions.ts:287,356` are code comments, not rejection text.
- Tests: the S1 test drives the real `tw_update_state` server path for a qa-engineer PASS and for pm → sr-engineer. It asserts the exact current message or the hint ending, and that no text names `docs/migration-v5.md` or `pre-v5 chain`. Only the guide's absence is checked on the file system. `T.MIGRATION_HINT === undefined` is asserted. The e462 frozen hint line pin was removed by ruling. All assertions would fail on the old text.
- Doc facts spot-checked against code, all correct:
  - two rework families: `tools/metrics.ts:11-23`, `tools/gate-stats.ts:103-104`
  - the `tool-boundary` producer: `gates/registry.ts:44-49`, `tools/registry.ts:69`
  - the release engineer runs the retro about every five releases: `content/skill-release-engineer.md:52`
  - release gate judge is code-reviewer: `scripts/release.mjs:307-312`
  - `yaml.load` at `tools/handoff-parse.ts:156`, `:418` and `tools/drift.ts:238`
  - `embedText` at `tools/storage-sqlite.ts:991`
  - `tools/rag.ts:127,190,255`
  - SDK 1.32.1, esbuild via `tsx@4.21.0`, protobufjs via `onnxruntime-web` → `onnx-proto@4.0.4` (`npm ls`)
  - the current `npm audit` set (1 low, 6 moderate) matches the table's package rows
- Kept by code-named readers: release-cd still has **Manual fallback** (`docs/release-cd.md:109`) and exit classes 60–64 and 70–75. The retro procedure keeps step 5 as the zero-fire judging step and the `unknown` = investigate rule (`docs/gate-retro-procedure.md:30,85-98`).
- R27: none of the three docs has a "since vX" note, a `v3.`/`v4.` label, a ticket id or dated run history.

## Quality
- optional: `docs/dependency-advisories.md:271-277` has a "severity" column at package level, but some of the listed ids are low (fast-uri `xhq7`, `333x`; hono `79qm`, `3gg2`). This becomes moot if F1 is fixed by not writing out the new ids.
- optional: `docs/gate-retro-procedure.md` drops the old cadence trigger "or the first design-armed feature". That is consistent with following the SOP (R26). Noted only.
- Comment check (5d): the reworded comments in `tools/transitions.ts:356-357` and the new test comments are short and accurate. The test comments cite E537 by id, which is normal in test files; R27 covers the documents.

## Architecture
No architecture spec. The layering is unchanged: one constant is removed and the rejection texts compose as before. Only `dist/tools/transitions.{js,js.map,d.ts,d.ts.map}` changed in `dist/`. A fresh `npm run build`, run as the suite's prebuild, leaves the committed `dist/` unchanged (see the judge report).

## Security
- F1 above weakens an automated supply-chain stop for 23 advisories. It is tracked once there.
- `.github/workflows/release.yml`: only the comment changed, and it has no URL and no personal path (grep is clean). No secrets were added.

## Performance
No findings. These are documentation changes plus removal of a string concatenation.

## Verdict
CHANGES_REQUESTED: S1 and S2 are clean, but T-E537-04 writes 23 undecided advisory ids into the disposition record, which makes the release runner treat them as disposed of if they are promoted to HIGH (F1, required).

## Round 2 — APPROVED — by code-reviewer

## Summary
- The round-1 fix is commit `3286f292`. It changes `docs/dependency-advisories.md` only. The other changes since `0b810143` are lane state (`.current/e537/handoff.md`, `.current/e537/dispatch.jsonl`), per `git diff 0b810143..HEAD --stat`.
- F1 is resolved. The below-gate table now writes out only ids that the `fd387d58` record already carried. Every other current finding is counted by package, without its id.
- The GHSA id set is unchanged from `git show fd387d58:docs/dependency-advisories.md`: 33 ids before and 33 after, with none added and none missing.
- The ticket's S2 and S3 commands, run verbatim, both exit 0. The full suite exits 0: 5232/5235 pass, 0 fail, 3 skipped.
- Verdict: APPROVED. S4 (device-or-person) is pending human acceptance on the pull request.

## AC Completeness
- S1 — implemented. Unchanged since round 1. `docs/migration-v5.md` is absent, and no `migration-v5` string remains in `tools/` or `dist/tools/`.
- S2 — implemented. The ticket command exits 0. The three files have not changed since round 1.
- S3 — implemented. The ticket command exits 0, and the id sets are equal. Each written id sits either in a section with its own decision and trigger (above the gate), or in the below-gate table, which is covered by that table's Decision and Re-review trigger (`docs/dependency-advisories.md`, the below-gate section). Those are the same 10 ids, under the same decision, that `fd387d58` already recorded there.
- S4 — device-or-person. Not judged here; it is pending human acceptance on the pull request.

## Correctness
- F1 (round 1): resolved. The "further findings" counts match a fresh `npm audit --json` exactly:
  - hono: 14 in total = 4 recorded + 10 more
  - @hono/node-server: 3 = 1 + 2
  - fast-uri: 5, none recorded
  - ip-address: 5, none recorded
  - qs: 3 = 2 + 1
  - protobufjs and esbuild: 1 each, recorded

  The severity labels are now accurate too. hono and fast-uri are "moderate, low" (hono `79qm` and `3gg2` are low; fast-uri `xhq7` and `333x` are low).
- The reworded re-review trigger matches `scripts/release.mjs`:
  - `classifyAdvisories` (`:1446-1450`) treats an id as recorded when it appears as a whole token in the file. `stepAudit` (`:1453-1463`) stops with `ADVISORY_UNDISPOSED` only for unrecorded HIGH/CRITICAL findings, and only prints "recorded" for ids already in the file.
  - So the doc is right on both counts. Promotion of a finding counted only by package stops the runner. Promotion of a recorded id does not stop the runner, while a plain `npm audit --audit-level=high` would still exit non-zero.
- recommended (report-only, pre-existing): for the 10 recorded below-gate ids, nothing automated runs a plain `npm audit --audit-level=high`. No workflow under `.github/workflows/` does, and the runner's own audit passes them as recorded. So the backstop the trigger names depends on someone running `npm audit`. This gap predates this diff: the same ids were in the `fd387d58` record. The doc now states it honestly instead of hiding it.
- My round-1 findings on T-E537-01..03 still hold. None of their files changed since `0b810143`.

## Quality
No new findings. The new paragraph explaining why ids are left out is short, and it is needed for the next editor of the file.

## Architecture
No architecture spec. There is no code change in round 2.

## Security
F1's weakening of the supply-chain stop is gone: no undecided id is written into the disposition record.

## Performance
No findings (documentation only).

## Verdict
APPROVED: F1 is fixed with no change to the recorded id set, the trigger text matches the runner, and S1–S3 pass with a green full suite. S4 awaits the human on the pull request.
