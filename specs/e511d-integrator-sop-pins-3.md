# e511d-integrator-sop-pins-3

## Problem Statement
Five tests read `content/skill-integrator.md` or `docs/lane-protocol.md` and pin more than the rule they check:
the file's total line count (269), a frozen "before" copy of a whole line, a frozen whole section, a whole-file
sha256 of the integrator SOP, or the exact list of the lane protocol's `##` headings. These pins date from closed tickets
(E428, E430, E495, E496, E497). They proved an in-place edit while those tickets were open. Now they only detect that the
file changed, so any later edit to these files turns them red. On base `501035a5` the five files pass 27/27 on the tree.
The S1 trial edit fails 7 tests: e428 AC6, e428 AC12, e430 AC2, e430 AC8, e495 S5, e496 S1 and e497 S2. This ticket
rewrites those pins, in the five test files only. Each line is then found by its own text or its section heading, and
the test still asserts the rule sentences it is about (rulings R2, R3, R11, R13 of
`docs/discussions/2026-12-05-e511.md`).

## User Stories
- As a maintainer editing the integrator SOP or the lane protocol, I want these tests to fail only when a rule
  they check is removed. An unrelated edit (a line added at the top, a section appended at the end) should not turn
  them red.
- As the integrator closing the wave, I want every done ticket's `Verification: test` line to name a test that still
  exists. Then `scripts/check-scenario-tests.mjs` finds and passes every named test.

## Acceptance Criteria
Ticket: docs/tickets/E511d.md

Scenarios: S1, S2, S3. Each carries its own `Verification:` line in the ticket file, and the ticket is the contract.

Scenario mapping across the three tasks:

| scenario | T-E511D-01 (e495, e496) | T-E511D-02 (e497, e430) | T-E511D-03 (e428, then the whole ticket) |
|---|---|---|---|
| S1 | the S1 trial edit run on this task's two test files only (self-check and review) | same, on its two test files | the full S1 command as written in the ticket (all five files), on the committed tree |
| S2 | `## Reverse check` in `review_reports/review_T-E511D-01.md`, one row per assertion this task rewrote | same, in `review_reports/review_T-E511D-02.md` | same, in `review_reports/review_T-E511D-03.md` |
| S3 | `npm test` on the files this task changed | same | the full S3 command (whole suite + named-test check) |

S2 is satisfied by one review report per task, each with its own `## Reverse check` section (no `covers:`
manifest). The ticket's S2 command `grep -l '^## Reverse check' review_reports/review_T-E511D-*.md` lists all three.
T-E511D-03 depends on T-E511D-01 and T-E511D-02, so its review runs S1 and S3 on the complete change. S1's command
runs on `git archive HEAD`, so the coordinator commits before each review that runs it.

### Pin inventory (read from the files at base `501035a5`; what each becomes)

"Rule check" means the line is found by its text prefix or its section heading, using the existing helpers
(`stage1Step6`, `section`, `lineStarting`, `onlyLine`). The test asserts `includes`, `startsWith`, `endsWith` or
`count` of the rule sentences. It never asserts equality with a frozen whole line or section.
Copy constants (the ticket's own Copy / Strings, e.g. `SOP_DEPS`, `WAIT_LIMIT`, `SOP_INT`, `C_IN1`..`C_IN5`, `C_LP1`
pieces) are not before-text and may stay.

**`test/e495-same-wave-deps.test.mjs`**. S5 is renamed, so `docs/tickets/E495.md` :75 changes. S1–S4 are untouched.

| # | where | pin | becomes |
|---|---|---|---|
| 495-a | :56-57 `SOP_LINES = 269`, :211-212 assert | line count | delete both (R2) |
| 495-b | :52-55 `BEFORE_STEP6`, :206 `assert.equal(step6, BEFORE_STEP6.replace(...))` | frozen before-text of Stage 1 step 6, compared whole | delete the constant. The content step 6 (found by `stage1Step6`) holds `SOP_DEPS` once and no `OLD_DEPS`. It still holds its rule anchors: `**Write the manifest**`, `**Wave and dependency columns**` and `Notes go in \`範圍切線\`, never in \`相依\``. The file-wide `count(sop, SOP_DEPS) === 1`, `count(sop, OLD_DEPS) === 0` and `count(sop, CODE) === 0` stay |
| 495-c | :195 S5 title "…, and the file keeps 269 lines" | title names removed assertion | rename, e.g. `S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase` |
| 495-d | :1-15, :198-199, :204-205 comments | mention line count / "rest of the line is unchanged" | reword (comments only) |

**`test/e496-checks-wait.test.mjs`**. S1 is renamed, so `docs/tickets/E496.md` :48 changes.

| # | where | pin | becomes |
|---|---|---|---|
| 496-a | :41-42 `SOP_LINES = 269`, :87 assert | line count | delete both |
| 496-b | :36-39 `BEFORE_STEP3`; :67-69 fixture sanity and `expected`; :82 `line.replace(WAIT_LIMIT,"") === BEFORE_STEP3`; :83 `line === expected` | frozen before-text of Stage 6 step 3, compared whole | delete the constant, the sanity checks, `expected` and both equalities. Step 3, found by its existing text prefix in `section(lines, "Stage 6")`, keeps `includes(WAIT_CLAUSE + WAIT_LIMIT)` and the file-wide counts (:79-80). It also still holds the rest of the clean-status rule: `When GitHub refuses that command with *Pull request is in clean status*` and `then run the same \`gh pr merge --auto --merge\` once more; refused again → stop and tell the human` |
| 496-c | :90 `count(composedIntegrator(), expected) === 1` | composed prompt compared to the frozen whole line | the composed prompt holds `WAIT_CLAUSE + WAIT_LIMIT` exactly once |
| 496-d | :65 S1 title "…, the rest of the step is byte-identical to before, and the SOP keeps 269 lines" | title names removed assertions | rename, e.g. `S1: Stage 6 step 3 holds sop.wait-limit right after the wait clause and still holds the clean-status retry rule` |
| 496-e | :9-14, :40, :81, :86 comments | "byte-identity", "line count" | reword |

**`test/e497-raw-text-tests.test.mjs`**. S2 is renamed, so `docs/tickets/E497.md` :66 changes. S1, S3 and their
`SW_STEP2_BEFORE` / `TR_CHECK3_BEFORE` pin other SOPs and stay (R1).

| # | where | pin | becomes |
|---|---|---|---|
| 497-a | :69-71 `INTEGRATOR_SOP_LINES = 269`, :123-124 raw read + assert | line count | delete both (the `raw` read too, if nothing else uses it) |
| 497-b | :66-67 `IN_STEP1_BEFORE`, :121 frozen guard `IN_STEP1_BEFORE === [IN_HEAD, IN_TAIL].join(" ")` | frozen before-text of Stage 1 step 1 | delete the constant and the :121 guard |
| 497-c | **:127 `assert.equal(step1, [IN_HEAD, SOP_INT, IN_TAIL].join(" "), …)`** | whole-line comparison | **KEEP unchanged** (discussion R5; wave-3 ticket E499 re-pins it). `IN_HEAD`, `IN_TAIL`, `IN_GREP_SENTENCE_END` and :122 therefore stay too. This line does not fail under the S1 trial edit |
| 497-d | :119 S2 title "…, and the SOP keeps 269 lines" | title names removed assertion | rename, e.g. `S2 — integrator Stage 1 step 1 holds sop.int once, right after the grep sentence` |
| 497-e | :8-11, :48, :69 comments | "frozen pre-change lines", "line count" | reword only what refers to the removed integrator pins |

**`test/e430-mailbox-outside-lane.test.mjs`**. No done ticket names its tests, so no ticket line changes. Renaming
is still required by R11 where a title names a removed assertion.

| # | where | pin | becomes |
|---|---|---|---|
| 430-a | :155-156 `count(SOP, "\n") === 269` | line count | delete |
| 430-b | :25 `BASE_WATCH`, :64 `watch === BASE_WATCH.replace(OLD_WATCH_SENTENCE, C_IN4)` | frozen before-text | delete the constant and the equality. The other Watch-bullet checks (:58-63: `C_IN4` once, the lanes-only sentence gone, the five still-named phrases) stay and carry the rule |
| 430-c | :26 `BASE_MAILBOX_READY`, :66-67 | Stage 3 check 3 frozen whole | the one line starting `3. **Mailbox ready**` sits in `## Stage 3` and holds its rule anchors: `to-integrator.md`, `to-lane.md`, and `arm the watch **before** handing out prompts` |
| 430-d | :27 `BASE_TAKEOVER_STEP4`, :106 lookup by equality | Take-over step 4 frozen whole | find step 4 as the one `## Take-over` line starting `4. Only on exit 0, continue from the handoff.`. Assert it holds `re-arm the mailbox watch from the handoff's \`watch baseline\` line, never from the current count`. The position checks (:107-108, step 5 = `C_IN3`) stay |
| 430-e | :30 `BASE_IDLE_STOP`, :144 sanity, :151-152 `resumeSentence` from base, :153 whole equality | sub-bullet frozen whole | delete the constant, the sanity, the base-derived `endsWith` and the equality. `count(idle, AFTER + C_IN5 + " " + RESUME) === 1` and the `C_IN5` counts stay. Add: the Resuming sentence is still the sub-bullet's last sentence (no sentence starts after `RESUME`; qa-engineer picks the exact form), and the sub-bullet still holds `do not re-arm — stop both watches` |
| 430-f | :82 `ls.slice(iH, i6).join("\n") === C_LP1 + "\n"` | lane-protocol C-LP1 block compared whole | the block found by `### 非 lane 的 session` (position checks :76-81 stay) holds its rule sentences: the lead (`整合者在交出 prompt 前建好它的信箱`), and the four bullet labels with their rule (`**適用的規則**`, `**訊息欄位**`, `**收工回報**` with `type: report`, `**信箱由誰刪除**：整合者`) |
| 430-g | :85-94 `deepEqual` of the eight `##` headings | heading list exact | the eight headings appear in that order, with other `##` headings allowed between them (R13). The finish-sentence and generic-wording checks stay |
| 430-h | titles: AC1 "Stage 3 check 3 unchanged"; AC2 "eight ## lines … kept"; AC3 "Take-over step 4 unchanged"; AC8 "before the byte-unchanged last Resuming sentence; file stays 260 lines" | titles name removed assertions | rename to what each still checks (wording: qa-engineer) |
| 430-i | :1-6, :139-141, :154 comments | "BASE_* … byte-unchanged", line count | reword |

Kept in e430, out of the ticket's list: AC1's `C_IN2` block equality (:56). `C_IN2` is the E430 Copy, not before-text.
The ticket table does not list it, and it passes the S1 trial edit. The adjacency checks (`ls[iH - 2] === LP_RULE6`,
`ls[iEnd] === "## Status (any time)"`, `ls[iSess - 2]`) stay.

**`test/e428-tracker-mirror.test.mjs`**. No done ticket names its tests. The AC6 title "nothing else moves" is
renamed (R11). The `BASE` entries for `SW_FILE`, `CO_FILE` and `TF_FILE` stay (R1), and all Copy checks stay.

| # | where | pin | becomes |
|---|---|---|---|
| 428-a | :174-192 the `[IN_FILE]` entry of `BASE` (sha + revert) and its history comments | whole-file hash of the integrator SOP | delete the entry. `baseOf` then serves only the three remaining files |
| 428-b | :419 `baseOf(IN_FILE)` in AC6 | uses 428-a | delete |
| 428-c | :410 `count(integ, BASE_IN_OWN_COMMITS + "\n\n" + C_IN1 + "\n\n## Git operations\n") === 1`; :143-144 `BASE_IN_OWN_COMMITS` | frozen paragraph compared whole | delete the constant. Assert `count(integ, C_IN1 + "\n\n## Git operations\n") === 1`. Assert the paragraph right before `## Tracker items` (the previous non-blank line) starts with `**Your own commits**` and holds `never local \`main\``. The `prevH2` and `### Sessions outside a lane` → `## Stage 5` checks stay |
| 428-d | :568-573 AC12 loop over `[SW_FILE, IN_FILE, CO_FILE, TF_FILE]` with `baseOf(rel)` | AC12 for the integrator diffs against the hash base | for `IN_FILE`, scan the non-blank lines of `C_IN1` (`linesOf(C_IN1)`) instead of the lines added since the base. The three other files keep the base diff. All banned-term checks apply unchanged. The `added.length > 0` and `scanned > 20` sanity checks still hold |
| 428-e | :406 AC6 title "…; nothing else moves" | title names a removed whole-file check | rename, e.g. `AC6: integrator \`## Tracker items\` (C-IN1) sits after the Stage 6 *Your own commits* paragraph and before \`## Git operations\`` |
| 428-f | :158, :197-199, :407-408 comments | hash / "nothing else moves" | reword only what refers to the integrator entry |

### Done-ticket verification lines
Only the `Verification: test` line of a renamed test changes, and it must equal the new title exactly. Nothing else in
the ticket file changes (R11, `docs/ticket-format.md` "Renaming a test that a `done` ticket names"):
`docs/tickets/E495.md` :75 · `docs/tickets/E496.md` :48 · `docs/tickets/E497.md` :66.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string; test titles are listed in Acceptance Criteria and are interface details (qa-engineer) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any change to `content/**` (the served files), `docs/lane-protocol.md`, `specs/fanout-*.md`, `NEW-TICKETS.md`,
  `package*.json` or `CHANGELOG.md`. No `dist/` rebuild, because there is no source change.
- `test/e497-raw-text-tests.test.mjs:127`, the whole-line comparison of integrator Stage 1 step 1, stays as it is
  (R5; wave-3 ticket E499 re-pins it).
- Pins on files other than the three served files (R1): e497 `SW_STEP2_BEFORE` / `TR_CHECK3_BEFORE`, and e428 `BASE`
  entries and frozen constants for the spec-workshop SOP, the coordinator and the ticket format.
- Any other part of the done tickets besides the named `Verification: test` lines.
- A shared section-lookup helper (R9: no new helper file). Each test file keeps its own helpers.

## Dependencies / Prerequisites
None. Batch lane (manifest `specs/fanout-merged-waves.md` row e511d, wave 1, no `相依`). No external references.
The Resource Audit found no URL, figma, tracker or `see <ticket>` reference beyond the in-repo ticket and rulings
record. There is no `design/<feature>.md`, so the mode is no-design and Visual Structural Assertions are omitted.
Base `501035a5`: 27/27 green on the tree. The S1 trial edit fails 7 tests (e428 AC6, e428 AC12, e430 AC2, e430 AC8,
e495 S5, e496 S1, e497 S2). e430 AC1/AC3 pass the trial but carry frozen before-text listed by the ticket, so they are
rewritten too.

## Gate Summary
- Visual State-Count / Geometric-Density split: not triggered (no design).
- Parallel-Lane Cut: not triggered (one lane). Split into three tasks for the task_size budget (≤5 files), by test-file group.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none. Every pin is in the ticket table or classified above by R1–R3, R5, R11 and R13.
  Test-title wording is an interface detail left to qa-engineer.
- Option choice: none. `needs human ruling` items: none.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E511D-01 | qa-engineer: rewrite the pins in e495 and e496 per Pin inventory 495-a..d, 496-a..e. Rename e495 S5 and e496 S1, and update E495.md :75 and E496.md :48. Self-check: both files green, and green under the S1 trial edit on a scratch copy. sr-engineer: nothing to build. code-reviewer: S1 on these two files, S2 Reverse check in `review_reports/review_T-E511D-01.md`, S3 on these files | none | 4 | `test/e495-same-wave-deps.test.mjs`, `test/e496-checks-wait.test.mjs`, `docs/tickets/E495.md`, `docs/tickets/E496.md` | — |
| T-E511D-02 | qa-engineer: rewrite the pins in e497 and e430 per Pin inventory 497-a..e, 430-a..i, keeping e497:127 unchanged. Rename e497 S2 and update E497.md :66. Rename e430 AC1/AC2/AC3/AC8 (no ticket line). Self-check as T-E511D-01. sr-engineer: nothing to build. code-reviewer: S1 on these two files, S2 Reverse check in `review_reports/review_T-E511D-02.md`, S3 on these files | none | 3 | `test/e497-raw-text-tests.test.mjs`, `docs/tickets/E497.md`, `test/e430-mailbox-outside-lane.test.mjs` | — |
| T-E511D-03 | qa-engineer: rewrite the pins in e428 per Pin inventory 428-a..f (drop the integrator hash entry, AC6 paragraph check, AC12 scans `C_IN1` for the integrator), and rename AC6. Self-check as T-E511D-01. sr-engineer: nothing to build. code-reviewer: S2 Reverse check in `review_reports/review_T-E511D-03.md`. Then, with T-E511D-01/02 landed, the full S1 command (all five files, committed tree) and the full S3 command | T-E511D-01, T-E511D-02 | 1 | `test/e428-tracker-mirror.test.mjs` | — |
