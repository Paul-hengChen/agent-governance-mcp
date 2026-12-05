# Tests — e511d-integrator-sop-pins-3 (T-E511D-01, T-E511D-02, T-E511D-03)

Ticket: `docs/tickets/E511d.md` (S1–S3). Spec: `specs/e511d-integrator-sop-pins-3.md` (pin inventory). Test-only
ticket: no new test file, no source change, nothing for sr-engineer to build. Test-file placement: the brief's
`Test-file placement` line (edit the five files in place); no new test file was created.

## Scenario → Test Map

| scenario | verification | where |
|---|---|---|
| S1 | command (ticket S1, verbatim) | run by qa-engineer on committed tree `36ae0198`: exit 0, 27/27 pass (see S1 result below). Judge re-runs it. |
| S2 | command (`grep -l '^## Reverse check' review_reports/review_T-E511D-*.md`) | the judge's `## Reverse check` sections. qa-engineer's own reverse self-check is listed below for reference (not judge evidence). |
| S3 | command (whole suite + `scripts/check-scenario-tests.mjs`) | judge runs it; qa-engineer's run is noted below. |

No scenario of this ticket is `Verification: automated test`, so no ticket verification line of E511d changes.

## What changed per pin

### `test/e495-same-wave-deps.test.mjs` (T-E511D-01)
- 495-a: `SOP_LINES = 269` and its assertion deleted.
- 495-b: `BEFORE_STEP6` and the whole-line equality deleted. Step 6 (found by `stage1Step6` in `## Stage 1`) must hold
  `SOP_DEPS` once, no `OLD_DEPS`, and the anchors `**Write the manifest**`, `**Wave and dependency columns**`,
  ``Notes go in `範圍切線`, never in `相依` `` (new constant `STEP6_ANCHORS`). File-wide counts of `SOP_DEPS`, `OLD_DEPS`,
  `CODE` kept. Served-prompt checks unchanged.
- 495-c: S5 renamed (below). 495-d: header and in-test comments reworded.

### `test/e496-checks-wait.test.mjs` (T-E511D-01)
- 496-a: `SOP_LINES = 269` and its assertion deleted.
- 496-b: `BEFORE_STEP3`, the fixture sanity checks, `expected` and both whole-line equalities deleted. Step 3 (found by
  its existing text prefix in `section(lines, "Stage 6")`) keeps `includes(WAIT_CLAUSE + WAIT_LIMIT)` and the file-wide
  counts, and must hold the two clean-status retry anchors (new constant `RETRY_ANCHORS`).
- 496-c: composed prompt now holds `WAIT_CLAUSE + WAIT_LIMIT` exactly once.
- 496-d: S1 renamed. 496-e: comments reworded.

### `test/e497-raw-text-tests.test.mjs` (T-E511D-02)
- 497-a: `INTEGRATOR_SOP_LINES = 269`, the raw read and its assertion deleted (`fs` is still used by the helpers).
- 497-b: `IN_STEP1_BEFORE` and the :121 frozen guard deleted.
- 497-c: **the whole-line comparison `assert.equal(step1, [IN_HEAD, SOP_INT, IN_TAIL].join(" "), …)` is kept unchanged**
  (R5), with `IN_HEAD`, `IN_TAIL`, `IN_GREP_SENTENCE_END` and the `IN_HEAD.endsWith(...)` guard.
- 497-d: S2 renamed. 497-e: header comments reworded for the integrator part only; `SW_STEP2_BEFORE` / `TR_CHECK3_BEFORE`
  untouched (R1).

### `test/e430-mailbox-outside-lane.test.mjs` (T-E511D-02)
- 430-a: `count(SOP, "\n") === 269` deleted.
- 430-b: `BASE_WATCH` and the equality deleted; the other Watch-bullet checks stay, plus `OLD_WATCH_SENTENCE` count 0.
- 430-c: `BASE_MAILBOX_READY` deleted. The one `3. **Mailbox ready**` line must sit in `## Stage 3` and hold
  ``create `<lanes-root>/_mailbox/<lane>/to-integrator.md` and `to-lane.md` (empty)`` and
  `arm the watch **before** handing out prompts`.
- 430-d: `BASE_TAKEOVER_STEP4` deleted. Step 4 is the one `## Take-over` line starting
  `4. Only on exit 0, continue from the handoff.` and must hold the watch-baseline re-arm sentence; position checks
  (step 5 = `C_IN3`, section before `## Status (any time)`) kept.
- 430-e: `BASE_IDLE_STOP`, its sanity, the base-derived `endsWith` and the whole equality deleted. Kept: C-IN5 counts and
  `AFTER + C_IN5 + " " + RESUME`. Added: `RESUME` once in the sub-bullet; the Resuming sentence is still last; the
  sub-bullet holds `do not re-arm — stop both watches`.
- 430-f: the C-LP1 whole-block equality replaced: the block found by `### 非 lane 的 session` holds the lead
  `整合者在交出 prompt 前建好它的信箱` and each of the four bullets (looked up by `- <label>`) holds its rule fragment
  (`規則 1（…）`, `` `from:` 寫它的 session 名 ``, `` `type: report` ``, `手動刪除整個資料夾`; label
  `**信箱由誰刪除**：整合者`). Every fragment is asserted to be quoted from `C_LP1` (the Copy). Position checks kept.
- 430-g: the `deepEqual` heading list replaced by an in-order walk (other `##` headings allowed between, R13).
- 430-h: AC1, AC2, AC3, AC8 renamed. 430-i: comments reworded.
- Kept as the spec says: AC1's `C_IN2` block equality, the adjacency checks.

### `test/e428-tracker-mirror.test.mjs` (T-E511D-03)
- 428-a: the `[IN_FILE]` entry of `BASE` and its re-pin history comments deleted; `baseOf` serves SW/CO/TF only.
- 428-b: `baseOf(IN_FILE)` in AC6 deleted.
- 428-c: `BASE_IN_OWN_COMMITS` deleted. AC6 asserts `count(integ, C_IN1 + "\n\n## Git operations\n") === 1`, and the
  previous non-blank line before `## Tracker items` starts with `**Your own commits**` and holds ``never local `main` ``.
  `prevH2` and Sessions → Stage 5 checks kept.
- 428-d: AC12 scans `linesOf(C_IN1)` (non-blank) for the integrator, after asserting the file carries `C_IN1` once; the
  other three files keep the base diff. All banned-term checks and the `added.length > 0` / `scanned > 20` sanity hold.
- 428-e: AC6 renamed. 428-f: comments reworded (header, `BASE` comment, AC6 WHY).

## Renamed tests

| file | old title | new title |
|---|---|---|
| e495 | S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase, and the file keeps 269 lines | S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase |
| e496 | S1: Stage 6 step 3 holds sop.wait-limit right after the wait clause, the rest of the step is byte-identical to before, and the SOP keeps 269 lines | S1: Stage 6 step 3 holds sop.wait-limit right after the wait clause and still holds the clean-status retry rule |
| e497 | S2 — integrator Stage 1 step 1 holds sop.int once, right after the grep sentence, and the SOP keeps 269 lines | S2 — integrator Stage 1 step 1 holds sop.int once, right after the grep sentence |
| e430 | AC1: … Watch bullet C-IN4; Stage 3 check 3 unchanged | AC1: … Watch bullet C-IN4; Stage 3 check 3 still creates both mailbox files and arms the watch first |
| e430 | AC2: lane protocol §5 has the 非 lane 的 session block (C-LP1) after rule 6; finish sentence, eight ## lines and generic wording kept | AC2: lane protocol §5 has the 非 lane 的 session block after rule 6 holding the C-LP1 rule sentences; finish sentence, the eight ## headings in order and generic wording kept |
| e430 | AC3: Take-over step 4 unchanged and directly followed by step 5 C-IN3; … | AC3: Take-over step 4 re-arms the watch from the handoff's watch baseline and is directly followed by step 5 C-IN3; section still directly before ## Status (any time) |
| e430 | AC8: … before the byte-unchanged last Resuming sentence; file stays 260 lines; C-IN5 served text is adopter-safe | AC8: Two-hour idle stop sub-bullet holds C-IN5 once, directly before the Resuming sentence that still ends it; C-IN5 served text is adopter-safe |
| e428 | AC6: … before `## Git operations`; nothing else moves | AC6: integrator `## Tracker items` (C-IN1) sits after the Stage 6 *Your own commits* paragraph and before `## Git operations` |

Done-ticket lines updated (only the `Verification: test` line, equal to the new title): `docs/tickets/E495.md` (S5),
`docs/tickets/E496.md` (S1), `docs/tickets/E497.md` (S2).

## Open Interface Details
- Test titles: chosen per the spec's examples (e495, e496, e497, e428 use the spec's example wording; e430 wording is mine,
  naming what each test still checks).
- 430-e "Resuming sentence is still last": from the start of `RESUME` to the end of the line no period is followed by
  whitespace and more text, and the line ends with `.`.
- 430-c anchor strengthened from bare `to-integrator.md` to the create clause, because the line's own Monitor command also
  names `to-integrator.md`, so removing the create clause's file name went unnoticed (found by the reverse self-check).
- 430-f bullet rule fragments for `**適用的規則**` / `**訊息欄位**` / `**信箱由誰刪除**` picked from C-LP1 (the spec named
  only the labels for two of them).

## Self-checks (qa-engineer, not judge evidence)
- Five files on the worktree: 27/27 pass.
- Reverse self-check on scratch copies in `$TMPDIR` (rsync of the worktree, one mutation per copy, target test run by
  name): 27 mutations, every one turns its test red — 495 S5 ×4 (each anchor, sop.deps), 496 S1 ×3 (both retry anchors,
  wait limit), 497 S2 ×1 (sop.int), 430 AC1 ×4 (C-IN4, both Mailbox-ready anchors, the to-integrator file name), AC3 ×1,
  AC8 ×2 (stop rule, a trailing sentence after Resuming), AC2 ×8 (lead, four bullet rules, label, a heading demoted,
  two headings swapped), 428 AC6 ×3 (never local `main`, `**Your own commits**`, `## Git operations`), AC12 ×1 (a C-IN1
  bullet removed).

## S1 result
The ticket's S1 command, verbatim, on committed tree `36ae0198`: **exit 0**, `# tests 27 # pass 27 # fail 0`.

## S3 (qa-engineer run, for reference)
The ticket's S3 command on `36ae0198`: the whole suite passed (the `&&` reached the check) and
`check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed`. The judge re-runs it.

## Red Reasons
None: test-only ticket rewriting existing pins; every rewritten test is green on the current served files by design
(nothing for sr-engineer to build). No expected-red manifest; see `qa_reports/no-new-test_e511d-integrator-sop-pins-3.txt`.

## CI Runnability
Headless `node --test`; no interaction.
