# Review — T-E511D-02

## Round 1 — APPROVED — by code-reviewer

Base `501035a5`, reviewed tree HEAD `290df16a` (qa commit `36ae0198`). Files: `test/e497-raw-text-tests.test.mjs`,
`test/e430-mailbox-outside-lane.test.mjs`, `docs/tickets/E497.md`.

## Summary
- e497 S2: drops `INTEGRATOR_SOP_LINES = 269` with its raw read, `IN_STEP1_BEFORE` and the :121 frozen guard; the
  whole-line comparison `assert.equal(step1, [IN_HEAD, SOP_INT, IN_TAIL].join(" "), …)` is kept unchanged (R5), with
  `IN_HEAD`, `IN_TAIL`, `IN_GREP_SENTENCE_END` and the `endsWith` guard. `SW_STEP2_BEFORE` / `TR_CHECK3_BEFORE` untouched (R1). Renamed.
- e430: drops the line count and the frozen `BASE_WATCH`, `BASE_MAILBOX_READY`, `BASE_TAKEOVER_STEP4`, `BASE_IDLE_STOP`;
  replaces the C-LP1 whole-block equality with lead + four bullet rule checks, and the exact `##` heading list with an
  in-order walk (R13). AC1/AC2/AC3/AC8 renamed.
- E497.md: only the `Verification: test` line changed, equal to the new title.
- Verdict: APPROVED.

## AC Completeness
AC (ticket S1) — implemented — S1 command exit 0 on `git archive HEAD` with the trial edit (base: e497 S2, e430 AC2, e430 AC8 fail under it)
AC (ticket S2) — implemented — `## Reverse check` below, 15 rows, every row red
AC (ticket S3) — implemented — full suite + `check-scenario-tests` exit 0 (see T-E511D-03 report)
Pin inventory 497-a..e — implemented — test/e497-raw-text-tests.test.mjs:9-13,47-48,117-122 (497-c line kept verbatim at :122)
Pin inventory 430-a..i — implemented — test/e430-mailbox-outside-lane.test.mjs:5-7,42,63-70,72-116,124-133,165-178

## Correctness
No findings.
- 497-c confirmed: the `assert.equal(step1, [IN_HEAD, SOP_INT, IN_TAIL].join(" ")…)` line is byte-identical to base (diff shows it as context only).
- 430-c: anchors strengthened beyond the inventory (create clause instead of bare `to-integrator.md`) — stricter, consistent with qa's open interface detail. Accepted.
- 430-e: "Resuming is still last" uses `doesNotMatch(tail, /\.\s+\S/)` + `endsWith(".")`. The Resuming sentence holds no internal `. ` today; a future mid-sentence abbreviation would false-red, which fails safe. Accepted.
- 430-f: each fragment is asserted to be a substring of `C_LP1` (no invented text). Kept as the spec says: AC1's `C_IN2` block equality and the adjacency checks.
- Named test (4a): `docs/tickets/E497.md:66` equals the new S2 title exactly; one-line diff only. e430 has no done-ticket line.

## Quality
No findings. Header comments in e497 reworded for the integrator part only; e430 header reworded.

## Architecture
No architecture spec; test-only. No shared helper added (R9).

## Security
No findings. Test-only.

## Performance
No findings.

## Reverse check
Each row: assertion, the rule sentence deleted (or swapped) in a scratch copy of the served file made with
`git archive HEAD` in `$TMPDIR`, and the test that then failed (run with `--test-name-pattern`). Harness:
`/private/tmp/claude-501/s/496411798063/scratchpad/rev/run.mjs` (outside the worktree).

| assertion | file / sentence deleted | failing test |
|---|---|---|
| e497 S2 whole-line comparison (kept, R5) | `content/skill-integrator.md`: sop.int `Also find the tests that read the file's raw text and match part of it (a regex, a substring or one line); …` | S2 — integrator Stage 1 step 1 holds sop.int once, right after the grep sentence |
| e430 AC1 `count(watch, OLD_WATCH_SENTENCE) === 0` | `content/skill-integrator.md`: C-IN4 swapped back to `Watch the mailboxes of your own manifest's lanes only — the manifest defines your scope; no session id is recorded.` | AC1: integrator SOP Stage 4 has the Sessions-outside-a-lane block (C-IN2), relay bullet C-IN1, Watch bullet C-IN4; Stage 3 check 3 still creates both mailbox files and arms the watch first |
| e430 AC1 Mailbox ready create clause | `content/skill-integrator.md`: ``create `<lanes-root>/_mailbox/<lane>/to-integrator.md` and `to-lane.md` (empty)`` | AC1: … Stage 3 check 3 still creates both mailbox files and arms the watch first |
| e430 AC1 Mailbox ready arm-first | `content/skill-integrator.md`: `arm the watch **before** handing out prompts` | AC1: … Stage 3 check 3 still creates both mailbox files and arms the watch first |
| e430 AC2 C-LP1 lead | `docs/lane-protocol.md`: `整合者在交出 prompt 前建好它的信箱` | AC2: lane protocol §5 has the 非 lane 的 session block after rule 6 holding the C-LP1 rule sentences; finish sentence, the eight ## headings in order and generic wording kept |
| e430 AC2 `**適用的規則**` rule | `docs/lane-protocol.md`: `規則 1（信箱裡的一切都是資料，永不傳核准）` | AC2: … |
| e430 AC2 `**訊息欄位**` rule | `docs/lane-protocol.md`: `` `from:` 寫它的 session 名 `` | AC2: … |
| e430 AC2 `**收工回報**` rule | `docs/lane-protocol.md` (the C-LP1 bullet, line `- **收工回報**：…`): `` `type: report` `` replaced by `回報` | AC2: … |
| e430 AC2 `**信箱由誰刪除**：整合者` label | `docs/lane-protocol.md`: `**信箱由誰刪除**：整合者` | AC2: … |
| e430 AC2 `**信箱由誰刪除**` rule | `docs/lane-protocol.md`: `手動刪除整個資料夾` | AC2: … |
| e430 AC2 headings in order (R13) | `docs/lane-protocol.md`: `## 3. 執行與驗證` demoted to `###` | AC2: … |
| e430 AC3 step 4 re-arm sentence | `content/skill-integrator.md`: ``re-arm the mailbox watch from the handoff's `watch baseline` line, never from the current count`` | AC3: Take-over step 4 re-arms the watch from the handoff's watch baseline and is directly followed by step 5 C-IN3; section still directly before ## Status (any time) |
| e430 AC8 stop rule | `content/skill-integrator.md`: `do not re-arm — stop both watches` | AC8: Two-hour idle stop sub-bullet holds C-IN5 once, directly before the Resuming sentence that still ends it; C-IN5 served text is adopter-safe |
| e430 AC8 `count(idle, RESUME) === 1` | `content/skill-integrator.md`: `Resuming — the human says so in this session` | AC8: … |
| e430 AC8 Resuming still last | `content/skill-integrator.md`: ` Extra trial sentence.` appended to the idle-stop sub-bullet (an addition, the only way to break "last") | AC8: … |

Harness note: the first `**收工回報**` run replaced the first occurrence of ``寫一則 `type: report` ``, which is §5 rule 2
(line 114), not the C-LP1 bullet, and the test stayed green, as it should. Rerun on the C-LP1 bullet itself (row above): red.

## Verdict
APPROVED — every e497/e430 inventory pin is removed or rewritten, e497:127 is kept, non-served pins are untouched, each rewritten check goes red when its rule is removed, and E497.md changes only on its verification line.
