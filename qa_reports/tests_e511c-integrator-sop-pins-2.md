# Tests — e511c-integrator-sop-pins-2

Ticket: `docs/tickets/E511c.md`. Spec: `specs/e511c-integrator-sop-pins-2.md` (Pin inventory).
Test-file placement: brief line `Test-file placement` (existing files, modified in place; no new test file).

## T-E511C-02 — e482 and e486

### Scenario → Test Map

| scenario | covered by |
|---|---|
| S1 (trial edit) | command — the ticket's S1 command restricted to `test/e482-integrator-test-impact.test.mjs` and `test/e486-insertion-lane.test.mjs`; no test of its own |
| S2 (reverse check) | command — the judge's `## Reverse check` in `review_reports/review_T-E511C-02.md` |
| S3 (suite + named-test check) | command — full run of the changed files (and, in T-E511C-04, the whole suite) |

E511c's scenarios are commands, so this ticket adds no test; it rewrites existing tests' pins. Renamed tests and their done-ticket lines:

| test file | old title (tail) | new title |
|---|---|---|
| `test/e482-integrator-test-impact.test.mjs` | — | unchanged (`docs/tickets/E482.md` unchanged) |
| `test/e486-insertion-lane.test.mjs` | S1 "…, and the SOP keeps 269 lines" | `S1: the integrator prompt serves sop.insertion-lane on the first line of Mid-wave base fix, right after the human-decision sentence` |
| `test/e486-insertion-lane.test.mjs` | S2 "the rest of … are byte-identical to before the change" | `S2: the Mid-wave base fix first line, its five conditions, Stage 6 step 7 and the Decision rights insertion-lane row still hold their rules` |
| `test/e486-insertion-lane.test.mjs` | S3 "…, and the rest of the line after its status line reads is unchanged" | `S3: Stage 6 step 1 Close the manifest starts with sop.close-manifest after its three-space indent, and the rest of the line still holds the close rules` |

`docs/tickets/E486.md`: only the three `Verification: test` lines (S1, S2, S3) changed, each now equal to the new title (checked by `grep -F` against the test file: 3/3 match).

### What changed per pin

| pin | change |
|---|---|
| 482-a | `INTEGRATOR_SOP_LINES = 269` and its assert deleted. |
| 482-b | `STEP4_LINE` (whole-line constant) and `steps[3]` equality deleted. Step 4 found by prefix `4. **On conflict**` among Stage 1's numbered lines (exactly one); asserts it holds `goes back to PM or to the human` and `you never edit a ticket yourself`. |
| 482-c | `steps[0]` replaced by lookup on prefix `1. **Full file surface per ticket**` (exactly one); the equality with `fillInstallRoot(STEP1_LINE)`, the order check, the seven S1 bullets and the served-text rules stay on that line. |
| 482-d | Header and in-test comments reworded (placement contract, no line-count mention). |
| 486-a | `SOP_LINES = 269` and its assert deleted; S1 renamed. |
| 486-b | `BEFORE_FIRST_LINE` deleted. First line (found by `### Mid-wave base fix`) asserted to start with `Getting a shared-base fix into running lanes.` and to hold `HUMAN_DECISION` and `All five must hold before you merge the target branch into a lane`. |
| 486-c | `BEFORE_CONDITIONS` deleted. The section's `^[1-5]\. ` lines are numbered exactly 1–5 in order; each holds its anchor: `git merge-base --is-ancestor`, `fanout.mjs owners`, `status --porcelain`, `git merge-tree --write-tree`, `merge --no-ff origin/<target>`. |
| 486-d | `BEFORE_STEP7` deleted. Exactly one `## Stage 6` line starting `7. `, holding `` a later `波次` of this approved manifest is not a next wave: re-run the lane launcher for it (Stage 3) ``. |
| 486-e | `BEFORE_DECISION_ROW` deleted. Exactly one `## Decision rights` row names `opening an insertion lane`, and it is in the row's last cell (`always the human`). |
| 486-f | `BEFORE_CLOSE_REST` equality deleted; `startsWith("   " + CLOSE_MANIFEST)` and `count(sop, OLD_CLOSE_HEAD) === 0` kept. The rest of the line holds `` `**狀態：已結案 <日期>。…**` ``, `` treats a manifest as closed only when the status text starts `已結案` right after `狀態：` `` and `exits 0 before step 2's push`. |
| 486-g | Header comment reworded (no line count, no byte-identity); S2 renamed; S3 renamed. |

No test was left without an assertion, so none was deleted.

### Results

- `node --test test/e482-integrator-test-impact.test.mjs test/e486-insertion-lane.test.mjs`: 4/4 pass.
- S1 trial edit (ticket's S1 command on these two files, working tree copied to a temp dir instead of `git archive HEAD` since nothing is committed yet): 4/4 pass. Same trial on the HEAD versions of the two test files: 2 pass, 2 fail (e482 S1, e486 S1), as the spec's base measurement says.
- Self reverse check (each rule sentence deleted from a scratch copy of `content/skill-integrator.md`, both files run), every deletion failed the intended test: step 4's two rules → e482 S1; the first-line opening, `All five …`, each of the five condition anchors, the step 7 rule, `opening an insertion lane` in the Decision rights row → e486 S2; the three close rules → e486 S3. The judge's own `## Reverse check` (S2) still runs independently.

### Open Interface Details

- e486 S2 numbering check uses the leading number of each `^[1-5]\. ` line (`["1".."5"]` deepEqual), the same form e482 uses for Stage 1's six steps.
- e486 S2 Decision-rights "last cell" is the last non-empty `|`-separated cell of the row.
- Final titles are the spec's proposed wording, unchanged.

### Red Reasons

None: E511c rewrites pins in tests of closed tickets; there is nothing for sr-engineer to build and every rewritten test is green on the current tree.

## T-E511C-03 — e491 and e494

Test-file placement: brief line `Test-file placement` (existing files `test/e491-target-branch.test.mjs`, `test/e494-launcher-refusal.test.mjs`, modified in place; no new test file).

### Scenario → Test Map

| scenario | covered by |
|---|---|
| S1 (trial edit) | command — the ticket's S1 command restricted to `test/e491-target-branch.test.mjs` and `test/e494-launcher-refusal.test.mjs`; no test of its own |
| S2 (reverse check) | command — the judge's `## Reverse check` in `review_reports/review_T-E511C-03.md` |
| S3 (suite + named-test check) | command — run of the changed files (the whole suite in T-E511C-04) |

Renamed tests and their done-ticket lines:

| test file | old title (tail) | new title |
|---|---|---|
| `test/e491-target-branch.test.mjs` | S1 "…, and still ends with its wave and dependency sentences" | `S1: Stage 1 step 6 holds sop.target-line once, right after the branch-naming sentence and before its wave and dependency sentences` |
| `test/e491-target-branch.test.mjs` | S6 "the SOP still has 269 lines and …" | `S6: the Stage 6 heading is unchanged` |
| `test/e494-launcher-refusal.test.mjs` | S1 "…, the text before it is byte-identical to before the change, and the SOP keeps 269 lines" | `S1: the integrator prompt serves sop.refusal at the end of the Stage 3 launcher paragraph, right after the pr-open watch sentence, in place of the old unconditional sentence` |

`docs/tickets/E491.md` (S1, S6) and `docs/tickets/E494.md` (S1): only those `Verification: test` lines changed. Every `Verification: test` line in both tickets matched against the test files with `grep -F 'test("<title>"'`: 7/7 found. No test was deleted (e491 S6 keeps its heading `deepEqual`), so no Verification line names a missing test.

### What changed per pin

| pin | change |
|---|---|
| 491-a | `SOP_LINES = 269` and the S6 line-count assert deleted. |
| 491-b | S6 renamed; its Stage 6 heading `deepEqual` stays. |
| 491-c | `BEFORE_STEP6`, `WAVE_TAIL` and the `count(BEFORE_STEP6, BRANCH_NAMING)` sanity deleted. Served and content step 6 (found by `step(section(…, "## Stage 1"), 6, …)`): `includes(BRANCH_NAMING + " " + TARGET_LINE)`, holds `**Wave and dependency columns**` and `a lane never depends on a lane of its own wave`, and `TARGET_LINE` sits before that anchor; `count(TARGET_LINE) === 1` on served step and content file kept. The `endsWith(WAVE_TAIL)` and whole-line equality are gone. |
| 491-d | `BEFORE_OVERVIEW6`, `BEFORE_LIFECYCLE6` deleted. Work overview row 6 (`\| 6. `): starts with `\| 6. Bookkeeping, main, teardown \|`, holds `pull the target branch, prune`, holds no `` pull `main` ``. Lifecycle row 6 (`\| 6 \|`): holds `landed on the target branch by pull request`, holds no `` landed on `main` ``. |
| 491-e | Header comment reworded (no line count, no byte-identity; notes S5 still pins the constitution line). |
| 494-a | `SOP_LINES = 269` and its assert deleted. |
| 494-b | `BEFORE_PREFIX`, its sanity, the prefix equality and the whole-line equality deleted. Content line (found by `launcherLine`): ends with `" " + REFUSAL` (kept), ends with `those waiting lanes finish. ` + `REFUSAL`, holds `**Lane launcher**:`; `count(sop, REFUSAL) === 1` and `count(sop, OLD_SENTENCE) === 0` kept. S1 renamed. |
| 494-c | Header comment reworded. |

Kept per spec (R1, constitution pin): `BEFORE_CONST_LINE14`, `lines[13]` and e491 S5 unchanged; `STAGE6_HEADING` equality and `PULL_COUNT` unchanged.

### Results

- `node --test test/e491-target-branch.test.mjs test/e494-launcher-refusal.test.mjs`: 7/7 pass.
- S1 trial edit (ticket's S1 node edit on the three served files, working tree copied to a temp dir instead of `git archive HEAD` since nothing is committed yet; only these two files run): 7/7 pass. Same trial with the HEAD versions of the two test files: 5 pass, 2 fail (e491 S6, e494 S1), as the spec's base measurement says.
- Self reverse check (each rule text deleted from a scratch copy of `content/skill-integrator.md`, both files run): `Add a \`target:` no longer right after the branch-naming sentence → e491 S1; `**Wave and dependency columns**` → e491 S1; `a lane never depends on a lane of its own wave` → e491 S1; `| 6. Bookkeeping, main, teardown |` → e491 S3; `pull the target branch, prune` → e491 S3; `landed on the target branch by pull request` → e491 S3; `those waiting lanes finish. ` → e494 S1; `**Lane launcher**:` → e494 S1 (and e491 S4). The judge's own `## Reverse check` (S2) still runs independently.

### Open Interface Details

- e491 S1 "before its wave and dependency sentences" is checked against the lead-in `**Wave and dependency columns**`, plus the rule `a lane never depends on a lane of its own wave` so that deleting the rule (not only the lead-in) fails the test.
- e494 S1 places sop.refusal with `line.endsWith(WATCH_TAIL + REFUSAL)` (`those waiting lanes finish. `), i.e. immediately after the pr-open watch sentence, one space.
- Final titles are the spec's proposed wording, unchanged.

### Red Reasons

None: the rewritten tests are green on the current tree; nothing for sr-engineer to build.

## T-E511C-04 — e492

Test-file placement: brief line `Test-file placement` (existing file `test/e492-stage6-any-host.test.mjs`, modified in place; no new test file).

### Scenario → Test Map

| scenario | covered by |
|---|---|
| S1 (trial edit) | command — the ticket's full S1 command (all five test files); no test of its own |
| S2 (reverse check) | command — the judge's `## Reverse check` in `review_reports/review_T-E511C-04.md` |
| S3 (suite + named-test check) | command — the ticket's full S3 command (whole suite + `scripts/check-scenario-tests.mjs`) |

Renamed tests and their done-ticket lines:

| test file | old title (tail) | new title |
|---|---|---|
| `test/e492-stage6-any-host.test.mjs` | S1 "…, the rest is byte-identical to before, and the SOP keeps 269 lines" | `S1: Stage 6 step 3 of the served integrator SOP starts with sop.host-first, holds sop.merged-armed, ends with sop.auto-merge then sop.hosts, and still holds the clean-status wait and the pr-open rule` |
| `test/e492-stage6-any-host.test.mjs` | S3 "…, each line otherwise byte-identical to before" | `S3: the pr-open watch holds sop.watch-host, the Git operations grant holds sop.grant, step 4 holds sop.armed-trigger and the Work overview row holds sop.overview, each in place of the text it replaced` |

`docs/tickets/E492.md`: only the S1 and S3 `Verification: test` lines changed. Every `Verification: test` line in the ticket matched against the test file with `grep -F 'test("<title>"'`: 5/5 found. No test was deleted.

### What changed per pin

| pin | change |
|---|---|
| 492-a | `SOP_LINES = 269` and the S1 line-count assert deleted. |
| 492-b | `BEFORE_STEP3` and `expectedStep3()` deleted, with both whole-line equalities. On the composed step 3 and on the content file's step 3 (both found by `step3Of`): starts with `"3. " + HOST_FIRST + "\`gh pr create\` with base "`, ends with `" " + AUTO_MERGE + " " + HOSTS`, no `MERGED_OLD`, each of the four strings once in the line and once in the whole text, and the line holds `CLEAN_STATUS_WAIT` (`When GitHub refuses that command with *Pull request is in clean status*`) and `PR_OPEN_RULE` (`` Under `waveDoneAt` `pr-open`, do not run `gh pr merge --auto` ``) once each. |
| 492-c | `BEFORE_LAUNCHER` deleted. The Stage 3 `**Render**: ` line holds `WATCH_ANCHOR + WATCH_HOST` once. |
| 492-d | `BEFORE_GITOPS` deleted. The Git operations paragraph holds `GRANT_ANCHOR + SOP_GRANT` once. |
| 492-e | `BEFORE_STEP4` deleted. Stage 6 step 4 holds `ARMED_TRIGGER` once and no `ARMED_OLD`. |
| 492-f | `BEFORE_OVERVIEW6` deleted. Work overview row 6 holds `OVERVIEW_NEW` once and no `OVERVIEW_OLD`. |
| 492-g | Header comment reworded (no line count, no byte-identity; notes S4 still pins the constitution line). The `FROZEN … skill-integrator.md lines before this ticket` block comment went with its constants. |

Kept per spec (R1, constitution pin): `BEFORE_CONST15`, `const15Line`, `CONST_OLD`, and the S4 and S7 tests unchanged. The composed-prompt `count(composed, …) === 1` checks in S1 and S3 stay (counts of the rule strings, not of lines).

### Results

- `node --test test/e492-stage6-any-host.test.mjs`: 5/5 pass.
- Full S1 trial edit (the ticket's node edit on all three served files; the five test files run; tracked working tree copied to a temp dir instead of `git archive HEAD` since T-E511C-04 is not committed yet): 16/16 pass. Same trial with the HEAD version of e492: 4 pass, 1 fail (e492 S1), as the spec's base measurement says.
- Self reverse check (each rule text deleted from a scratch copy of `content/skill-integrator.md`, e492 run): clean-status wait → S1; pr-open rule → S1 (and S2); sop.host-first → S1; the `prAutoMerge` condition of sop.merged-armed → S1 (and S7); sop.auto-merge's first sentence → S1 (and S2); sop.hosts' `az repos pr create` clause → S1 (and S2, S7); sop.watch-host → S3; sop.grant → S3; sop.armed-trigger → S3; sop.overview's `when the repository allows it` → S3. The judge's own `## Reverse check` (S2) still runs independently.
- Not run here: the full S3 command (whole suite + named-test check); it is the judge's, on the committed tree.

### Open Interface Details

- e492 S1 runs every step-3 check on both the composed prompt and the content file (the old test compared both against one expected line; now both carry the same rule checks), so the content file alone dropping a rule still fails.
- The two kept rules are named constants `CLEAN_STATUS_WAIT` and `PR_OPEN_RULE`, quoted from the spec's 492-b row; each asserted with `count === 1` on step 3.
- Final titles are the spec's proposed wording, unchanged.

### Red Reasons

None: the rewritten tests are green on the current tree; nothing for sr-engineer to build.
