# e511c-integrator-sop-pins-2

## Problem Statement
Five tests of closed tickets (E482, E486, E491, E492, E494) read `content/skill-integrator.md` and pin more than the
rule they check: the file's total line count (269), a fixed numbered-step index, or a frozen "before" copy of a whole
line. Those pins proved an in-place edit when their ticket was open; now they only detect that the file changed, so
any later edit to the integrator SOP turns them red (on the base, the S1 trial edit fails 5 of the 16 tests in these
files). This ticket rewrites those pins, in the five test files only, to checks that find each line by its own text
or its section heading and still assert the rule sentences the test is about (rulings R2, R3, R11, R13, R14 of
`docs/discussions/2026-12-05-e511.md`).

## User Stories
- As a maintainer editing the integrator SOP, I want these tests to fail only when a rule they check is removed, so
  that an unrelated edit (a line added at the top, a section appended at the end) does not turn them red.
- As the integrator closing the wave, I want every done ticket's `Verification: test` line to name a test that still
  exists, so that `scripts/check-scenario-tests.mjs` finds and passes every named test.

## Acceptance Criteria
Ticket: docs/tickets/E511c.md

Scenarios: S1, S2, S3. (Each carries its own `Verification:` line in the ticket file; the ticket is the contract.)

Scenario mapping across the three tasks (T-E511C-01 was voided: split for the task_size budget):

| scenario | T-E511C-02 (e482, e486) | T-E511C-03 (e491, e494) | T-E511C-04 (e492, then the whole ticket) |
|---|---|---|---|
| S1 | the S1 trial edit run on this task's two test files only (self-check and review) | same, on its two test files | the full S1 command as written in the ticket (all five files), on the committed tree |
| S2 | `## Reverse check` in `review_reports/review_T-E511C-02.md`, one row per assertion this task rewrote | same, in `review_reports/review_T-E511C-03.md` | same, in `review_reports/review_T-E511C-04.md` |
| S3 | `npm test` on the files this task changed | same | the full S3 command (whole suite + named-test check) |

S2 is satisfied by one review report per task, each with its own `## Reverse check` section (no `covers:`
manifest); the ticket's S2 command `grep -l '^## Reverse check' review_reports/review_T-E511C-*.md` lists all
three. T-E511C-04 depends on T-E511C-02 and T-E511C-03 so its review runs S1 and S3 on the complete change.
S1's command runs on `git archive HEAD`, so the coordinator commits before each review that runs it.

### Pin inventory (read from the files at base `cfe73efd`; what each becomes)

Served file = `content/skill-integrator.md` (the only one of the three served files these five tests read).
"Rule check" = the line is found by its text prefix or its section heading (the existing `section` / `only` / `step`
helpers already do this) and the test asserts `includes` / `startsWith` / `endsWith` / `count` of the rule
sentences, never equality with a frozen whole line.

**`test/e482-integrator-test-impact.test.mjs`** (one test, S1; title unchanged → `docs/tickets/E482.md` unchanged)

| # | where | pin | becomes |
|---|---|---|---|
| 482-a | :53-54 `INTEGRATOR_SOP_LINES = 269`, :104 assert | line count | delete both (R2) |
| 482-b | :49-51 `STEP4_LINE`, :114 `assert.equal(steps[3], STEP4_LINE)` | step 4 by fixed index, compared whole | find the step by its own text (the Stage 1 numbered line starting `4. **On conflict**`); assert it holds `you never edit a ticket yourself` and `goes back to PM or to the human` (the rule in.s1.back points at). Drop the whole-line constant |
| 482-c | :113 `steps[0]`, :118 `line = steps[0]` | step 1 by fixed index | find step 1 by its own text (the Stage 1 numbered line starting `1. **Full file surface per ticket**`); the content assertions on it (equal to `fillInstallRoot(STEP1_LINE)`, order, the seven S1 bullets, served-text rules) stay — `STEP1_LINE` is this ticket's own current Copy, not a before-text |
| 482-d | :12-13, :102 comments | mention the line-count contract | reword to match (comments only) |

Kept, not in scope: the `["1".."6"]` six-numbered-steps check (:111) and the raw-file `count(raw, "\n"+STEP1_LINE+"\n") === 1` (:105) — neither is a line count, index, hash or before-text, and neither fails under the S1 trial edit.

**`test/e486-insertion-lane.test.mjs`** (S1, S2, S3; all three titles renamed → `docs/tickets/E486.md` :66, :73, :80)

| # | where | pin | becomes |
|---|---|---|---|
| 486-a | :56-57 `SOP_LINES = 269`, :106 assert | line count | delete both; S1 title drops ", and the SOP keeps 269 lines" |
| 486-b | :40-42 `BEFORE_FIRST_LINE`, :115 | frozen before-text of the Mid-wave base fix first line | first line found by `### Mid-wave base fix` (helper stays); assert it still holds `Getting a shared-base fix into running lanes.`, `HUMAN_DECISION` and `All five must hold before you merge the target branch into a lane` |
| 486-c | :43-49 `BEFORE_CONDITIONS`, :119 | five conditions frozen whole | the section's lines matching `^[1-5]\. ` are exactly five, numbered 1–5 in order, and each holds its rule anchor: 1 `git merge-base --is-ancestor`, 2 `fanout.mjs owners`, 3 `status --porcelain`, 4 `git merge-tree --write-tree`, 5 `merge --no-ff origin/<target>` |
| 486-d | :50-51 `BEFORE_STEP7`, :123 | Stage 6 step 7 frozen whole | the one `## Stage 6` line starting `7. ` holds `a later \`波次\` of this approved manifest is not a next wave: re-run the lane launcher for it (Stage 3)` (the rule sop.insertion-lane points at) |
| 486-e | :52-53 `BEFORE_DECISION_ROW`, :127 | Decision rights row frozen whole | exactly one `## Decision rights` row names `opening an insertion lane`, and it sits in the row's last cell (the `always the human` column) |
| 486-f | :54-55 `BEFORE_CLOSE_REST`, :138 | rest of the close line frozen | keep `startsWith("   " + CLOSE_MANIFEST)` and `count(sop, OLD_CLOSE_HEAD) === 0`; replace the equality with: the line holds `` `**狀態：已結案 <日期>。…**` ``, `treats a manifest as closed only when the status text starts \`已結案\` right after \`狀態：\``, and `exits 0 before step 2's push` |
| 486-g | :9-14 header comment | "keeps its line count", "byte-identical" | reword |

Renamed titles (proposed wording; qa-engineer may refine, but the ticket line must equal the final title):
- S1: `S1: the integrator prompt serves sop.insertion-lane on the first line of Mid-wave base fix, right after the human-decision sentence`
- S2: `S2: the Mid-wave base fix first line, its five conditions, Stage 6 step 7 and the Decision rights insertion-lane row still hold their rules`
- S3: `S3: Stage 6 step 1 Close the manifest starts with sop.close-manifest after its three-space indent, and the rest of the line still holds the close rules`

**`test/e491-target-branch.test.mjs`** (S1 and S6 renamed → `docs/tickets/E491.md` :80, :118)

| # | where | pin | becomes |
|---|---|---|---|
| 491-a | :68-71 `SOP_LINES = 269`, :213 | line count | delete |
| 491-b | :210 S6 title "the SOP still has 269 lines and …" | title names removed assertion | rename to `S6: the Stage 6 heading is unchanged`; the heading `deepEqual` (:214) stays, so the test keeps an assertion |
| 491-c | :54-59 `BEFORE_STEP6`, `WAVE_TAIL`; :114 sanity; :121 `endsWith(WAVE_TAIL)`; :122; :127 equality | frozen before-text of Stage 1 step 6 | delete `BEFORE_STEP6`, `WAVE_TAIL` and the :114 sanity. Served and content step 6 (found by `step(…, 6, …)`): `count(TARGET_LINE) === 1` (kept), `includes(BRANCH_NAMING + " " + TARGET_LINE)` (kept, now also on the content file), and `TARGET_LINE` sits before the anchor `**Wave and dependency columns**`, which step 6 still holds with its rule `a lane never depends on a lane of its own wave` |
| 491-d | :60-64 `BEFORE_OVERVIEW6`, `BEFORE_LIFECYCLE6`; :181-182 | frozen before-rows | Work overview row 6 (found by `\| 6. `): starts with `\| 6. Bookkeeping, main, teardown \|` (label other tests use), holds `pull the target branch, prune`, holds no `` pull `main` ``. Lifecycle row 6 (found by `\| 6 \|`): holds `landed on the target branch by pull request`, holds no `` landed on `main` `` |
| 491-e | :1-16 header comment | "keeps its line count", "Byte-identity, line-count" | reword |

S1 renamed: `S1: Stage 1 step 6 holds sop.target-line once, right after the branch-naming sentence and before its wave and dependency sentences`.

Kept, out of scope (R1, constitution pin): `BEFORE_CONST_LINE14`, `lines[13]` and the whole S5 test; `STAGE6_HEADING` equality (:183-184, :214 — a heading other tests find the section by, not a line count or before-text); `PULL_COUNT` (:73, :198 — a count of a rule's command, not of the file's lines).

**`test/e492-stage6-any-host.test.mjs`** (S1 and S3 renamed → `docs/tickets/E492.md` :90, :106)

| # | where | pin | becomes |
|---|---|---|---|
| 492-a | :70-71 `SOP_LINES = 269`, :135 | line count | delete |
| 492-b | :62-63 `BEFORE_STEP3`, :106-111 `expectedStep3()`, :117, :131, :134 | frozen before-text of Stage 6 step 3 | delete constant and helper. On the composed line (existing assertions :122-128 stay) and on the content file's step 3 (found by `step3Of`): each of `HOST_FIRST`, `MERGED_ARMED`, `AUTO_MERGE`, `HOSTS` once; no `MERGED_OLD`; and it still holds the clean-status wait (`When GitHub refuses that command with *Pull request is in clean status*`) and the pr-open rule (`Under \`waveDoneAt\` \`pr-open\`, do not run \`gh pr merge --auto\``) |
| 492-c | :60-61 `BEFORE_LAUNCHER`, :181-182 | frozen launcher line | the Stage 3 `**Render**: ` line holds `WATCH_ANCHOR + WATCH_HOST` once |
| 492-d | :66-67 `BEFORE_GITOPS`, :185-186 | frozen Git operations line | the paragraph holds `GRANT_ANCHOR + SOP_GRANT` once |
| 492-e | :64-65 `BEFORE_STEP4`, :189-190 | frozen step 4 | step 4 holds `ARMED_TRIGGER` once and no `ARMED_OLD` |
| 492-f | :58-59 `BEFORE_OVERVIEW6`, :193-194 | frozen overview row | row 6 holds `OVERVIEW_NEW` once and no `OVERVIEW_OLD` |
| 492-g | :6-14, :57 comments | "byte-identical", "line count" | reword |

Renamed titles:
- S1: `S1: Stage 6 step 3 of the served integrator SOP starts with sop.host-first, holds sop.merged-armed, ends with sop.auto-merge then sop.hosts, and still holds the clean-status wait and the pr-open rule`
- S3: `S3: the pr-open watch holds sop.watch-host, the Git operations grant holds sop.grant, step 4 holds sop.armed-trigger and the Work overview row holds sop.overview, each in place of the text it replaced`

Kept, out of scope (R1, constitution pin): `BEFORE_CONST15`, `const15Line` (`[14]`), `CONST_OLD`, and the S4 and S7 tests unchanged (S4's title names the constitution line, not a served file).

**`test/e494-launcher-refusal.test.mjs`** (S1 renamed → `docs/tickets/E494.md` :43)

| # | where | pin | becomes |
|---|---|---|---|
| 494-a | :42-43 `SOP_LINES = 269`, :99-100 | line count | delete |
| 494-b | :36-41 `BEFORE_PREFIX`, :78 sanity, :94-95 | frozen before-text of the launcher line | delete. The content line (found by `launcherLine`) ends with `" " + REFUSAL` (kept), holds `those waiting lanes finish. ` immediately before `REFUSAL` (the sentence it follows on the line), still holds `**Lane launcher**:`; `count(sop, REFUSAL) === 1` and `count(sop, OLD_SENTENCE) === 0` stay |
| 494-c | :5-14 header comment | "byte-identical", "line count" | reword |

S1 renamed: `S1: the integrator prompt serves sop.refusal at the end of the Stage 3 launcher paragraph, right after the pr-open watch sentence, in place of the old unconditional sentence`.

### Done-ticket verification lines
Only the `Verification: test` line of a renamed test changes, to the new title exactly; nothing else in the ticket
file changes (R11, `docs/ticket-format.md` "Renaming a test that a `done` ticket names"):
`docs/tickets/E486.md` :66, :73, :80 · `docs/tickets/E491.md` :80, :118 · `docs/tickets/E492.md` :90, :106 ·
`docs/tickets/E494.md` :43. `docs/tickets/E482.md` stays unchanged unless its test is renamed.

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
- Any change to `content/**` (the served files themselves), `docs/lane-protocol.md`, `specs/fanout-*.md`,
  `NEW-TICKETS.md`, `package*.json`, `CHANGELOG.md`; no `dist/` rebuild (no source change).
- Pins on files other than the three served files (R1): `const-15-core-tail.md` line 14/15 pins in e491 S5 and
  e492 S4/S7 stay.
- Any other part of the done tickets besides the named `Verification: test` lines.
- A shared section-lookup helper (R9: no new helper file); each test file keeps its own helpers.

## Dependencies / Prerequisites
None. Batch lane (manifest `specs/fanout-merged-waves.md` row e511c, wave 1, no `相依`). No external references
(Resource Audit: no URL, figma, tracker or `see <ticket>` reference beyond the in-repo ticket and rulings record).
No `design/<feature>.md` → mode no-design; Visual Structural Assertions omitted. Base `cfe73efd`: the five files
pass 16/16 on the tree; the S1 trial edit fails 5 (e482 S1, e486 S1, e491 S6, e492 S1, e494 S1).

## Gate Summary
- Visual State-Count / Geometric-Density split: not triggered (no design).
- Parallel-Lane Cut: not triggered (one lane). Split into three tasks for the task_size budget (≤5 files), by test-file group.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none — every pin is in the ticket table or classified above by R1–R3, R11, R13, R14;
  test-title wording is an interface detail left to qa-engineer.
- Option choice: none. `needs human ruling` items: none.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E511C-02 | qa-engineer: rewrite the pins in e482 and e486 per Pin inventory 482-a..d, 486-a..g; rename e486 S1/S2/S3 and update E486.md :66/:73/:80 (E482.md only if the e482 test is renamed); self-check: both files green, and green under the S1 trial edit on a scratch copy. sr-engineer: nothing to build. code-reviewer: S1 on these two files, S2 Reverse check in `review_reports/review_T-E511C-02.md`, S3 on these files (~-50/+40 lines) | none | 3 | `test/e482-integrator-test-impact.test.mjs`, `test/e486-insertion-lane.test.mjs`, `docs/tickets/E486.md`, `docs/tickets/E482.md` | — |
| T-E511C-03 | qa-engineer: rewrite the pins in e491 and e494 per Pin inventory 491-a..e, 494-a..c; rename e491 S1/S6 and e494 S1 and update E491.md :80/:118 and E494.md :43; self-check as T-E511C-02. sr-engineer: nothing to build. code-reviewer: S1 on these two files, S2 Reverse check in `review_reports/review_T-E511C-03.md`, S3 on these files (~-40/+35 lines) | none | 4 | `test/e491-target-branch.test.mjs`, `docs/tickets/E491.md`, `test/e494-launcher-refusal.test.mjs`, `docs/tickets/E494.md` | — |
| T-E511C-04 | qa-engineer: rewrite the pins in e492 per Pin inventory 492-a..g; rename e492 S1/S3 and update E492.md :90/:106; self-check as T-E511C-02. sr-engineer: nothing to build. code-reviewer: S2 Reverse check in `review_reports/review_T-E511C-04.md`; then, with T-E511C-02/03 landed, the full S1 command (all five files, committed tree) and the full S3 command (~-30/+25 lines) | T-E511C-02, T-E511C-03 | 2 | `test/e492-stage6-any-host.test.mjs`, `docs/tickets/E492.md` | — |
