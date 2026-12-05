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
