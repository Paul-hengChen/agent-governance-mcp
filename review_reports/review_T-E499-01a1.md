# Review — T-E499-01a1 (batched round, feature e499-batch-rebaseline)

covers: T-E499-01a1, T-E499-01a2, T-E499-01b, T-E499-02a, T-E499-02b

## Round 1 — APPROVED — by code-reviewer

## Summary
- Ticket `docs/tickets/E499.md` (S1–S8), spec `specs/e499-batch-rebaseline.md`; diff `2a6431aa...HEAD` (commits a7baac05 qa, ecb0e4b7 sr).
- Text-only change: seven Copy strings (`tf.rebaseline`, `lp.rebaseline`, `lp.override`, `int.rebaseline`, `pm.rebaseline`, `cr.rebaseline`, `const.cut`) land in six shipped docs/SOPs; one new test file (S1–S6), six re-pinned test files, six regenerated compose goldens.
- Scope: every changed path is in lane e499's owned set (`specs/fanout-merged-waves.md` row e499). The ticket file changed only in its six S1–S6 `Verification:` lines (the qa named-test bookkeeping), no Given/When/Then edit. `test/e516-spec-workshop-git-grant.test.mjs` untouched and green.
- Full suite 5299/5302 pass, 0 fail, 3 skipped; S7 108/108, S8 50/50; all 20 expected-red entries green, no red off the manifest.
- Verdict: APPROVED.

## AC Completeness
- AC (S1) — implemented — `docs/ticket-format.md` *Batch summary*: `tf.rebaseline` once, whitespace-normalized match of `decides and records. <tf.rebaseline> At the end one summary lists`; `## Added during build` in backticks; no code span broken across a wrap.
- AC (S2) — implemented — `docs/lane-protocol.md` line 59 (opening paragraph: `覆寫五處` + the §2 clause right before `本節第一條的`); stop bullet ends `不停。<lp.rebaseline>` with `## Added during build`, `check --cut`, `波次`, `check` in backticks (exact file-form match, count 1).
- AC (S3) — implemented — `content/skill-integrator.md` Stage 1 step 1 ends with ` <int.rebaseline>`, `docs/ticket-format.md` and `需要更新基準：<path>` in backticks, *Batch summary* in italics (exact file form, count 1); step 4 byte-unchanged (diff touches only the step-1 line).
- AC (S4) — implemented — `content/skill-pm.md` **Cut** bullet ends with ` <pm.rebaseline>` (backticks per note); 119 lines before and after.
- AC (S5) — implemented — `content/skill-code-reviewer.md` step 4 ends with ` <cr.rebaseline>` (`required` in backticks); the next line is step 4a.
- AC (S6) — implemented — `content/const-08-chain-31-mid.md` condition (3) reads `const.cut`; 12 lines before and after.
- AC (S7) — implemented — S7 command run: 108/108 pass.
- AC (S8) — implemented — S8 command run: 50/50 pass.

## Correctness
Tests (step 4 / 4a):
- `test/e499-batch-rebaseline.test.mjs` has one test per S1–S6 with titles byte-equal to the ticket's `Verification: test ... — <title>` lines. Each asserts the scenario's outcome with exact equality against a frozen cut-base line plus the verbatim Copy string (S2–S5), a whitespace-normalized anchored count (S1, the file wraps prose), the summary table's eight items (S1), step-4 equality (S3), the 4a adjacency (S5) and the line counts (S4, S6). Each would fail on a wrong or misplaced string. No loose assertions; it reads the shipped files only (public interface for a docs ticket).
- S7/S8 are command scenarios; I ran both.
- Re-pins are pure re-baselines: e425 C-LP2/C-TF2/MANIFEST_LINE frozen strings, the e428 TF_FILE sha, the e482 STEP1_LINE and e497 S2 expected join (gaining `int.rebaseline`, per R5): only the expected value moves, the assertion kind and subject are unchanged.
- Caps: skill-pm 5196 → 5265 (measured independently: base 5196, head 5265, +69); AC8 design-arm 9689 → 9697, teamwork 20153 → 20161, non-design 7777 → 7785 (+8 each, from the 32 bytes `const.cut` adds; non-design measured independently at 7785; the e516 S5 title == assertion == measured check is green, and so is e269/E274 title sync). e118 AC7 14345 → 14685 = measured size (+340 = the 339-byte `cr.rebaseline` file form + 1 space); its title (5160 = 14685 − 9525) matches.
- Goldens: the six listed goldens each differ from base by exactly the `const.cut` word change; no absolute path leaked (`<AGC_INSTALL_ROOT>` kept); the lite, hook-lite and coordinator-monolith goldens are unchanged; compose-equivalence is green.
- Coverage: line coverage does not apply to markdown text; the suite does not measure it.
- No findings.

## Quality
- Copy audit (5a): every Copy string compared programmatically with the ticket text (backtick/italic notes applied): exact file-form count 1 for `lp.rebaseline`, `int.rebaseline`, `pm.rebaseline`, `cr.rebaseline`, `lp.override`, `const.cut`; `tf.rebaseline` count 1 whitespace-normalized at its anchor (the file wraps prose, per spec constraint 4). No unlisted user-facing string added.
- Added shipped text cites no repo-only path (only `docs/ticket-format.md`, worded as "agc's", as the ticket prescribes) and no bare ticket id.
- Comment check (5d): the comments added to tests are WHY / re-pin-history lines in the files' existing style. `optional`: the e499 header comment runs 12 lines, but it carries the scenario rationale and the frozen-base provenance, so I keep it.

## Architecture
No architecture spec for this feature. The rule is placed only in the shared documents the ticket names; no tool or gate code changes, consistent with Out of Scope (fan-out check tool is E500).

## Security
No findings. No code paths, input handling or secrets; text and test-fixture changes only.

## Performance
No findings. Context cost grows by the measured +69 ~tok (pm SOP) and +8 ~tok (constitution arms), recorded in the cap bump history; no runtime code changes.

## Verdict
APPROVED — every Copy string is verbatim at its anchor, all eight scenarios pass under my own runs, and the re-pins, caps and goldens are exact re-baselines within the owned set.
