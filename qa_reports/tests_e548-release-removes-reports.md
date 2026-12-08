# Test report — e548-release-removes-reports (qa-engineer)

Ticket `docs/tickets/E548.md`; spec `specs/e548-release-removes-reports.md`. Tasks T-E548-01..06.
Test-file placement: the brief's `Test-file placement` line was used. New file
`test/e548-release-removes-reports.test.mjs` (pre-authorized). Six owned files were updated in place.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e548-release-removes-reports.test.mjs | E548 S1: prepare removes the root reports of both trees in the release commit, makes no archive folder, and leaves qa_reports/archive/ untouched |
| S1a | test/e548-release-removes-reports.test.mjs | E548 S1a: with no archive left, the removal of the only two reports is still staged — the release commit removes them and prepare does not stop STAGING_INCOMPLETE |
| S2 | test/e548-release-removes-reports.test.mjs | E548 S2: with no previous tag and root reports, a prepare dry-run does not stop EMPTY_BASELINE and step 7a plans their removal |
| S3 | test/e548-release-removes-reports.test.mjs | E548 S3: with no file directly under qa_reports/ or review_reports/ (absent folders, or only subfolders), a prepare dry-run plans nothing in step 7a and continues |
| S4 | test/e548-release-removes-reports.test.mjs | E548 S4: the release-engineer SOP cites the merged pull request number for a claimed review or QA round, and names no report archive or EMPTY_BASELINE |
| S1a (T-E548-09) | test/e548-release-removes-reports.test.mjs | E548 S1a (CI git): with no archive left, prepare never hands `git add --update` a report-folder pathspec that matches no tracked file — the release commit removes both reports and prepare does not stop |
| S5 | — (command scenario) | The judge runs `node -e "process.exit(require('fs').readFileSync('docs/release-cd.md','utf8').includes('archives the evidence')?1:0)"`. I wrote a test for it first, then dropped it: `test/e538-no-doc-reads.test.mjs` forbids a test file from reading `docs/` (E538). |
| S6 | — (command scenario) | The judge runs `npm test`. |

Re-baselined pins in owned files (each one now asserts the removal behaviour):
- `test/release-staging.test.mjs`. The exit-20 test now asserts that EMPTY_BASELINE is retired (no class, no code 20, no SOP row, no script text). The Escalation Routes order test now also asserts that no exit-20 row exists. The step 7a archive block was removed: the model helpers `codeFromFilename`, `deriveCodesFromWorkingTree`, `deriveGuardFlags`, `deriveCodesUnion` and `resolveMoves`, and their 20 tests. Two pins replace it: "no derivation left", and "7a before the stage and the commit". E71(b) no longer uses `planArchiveMoves`. The E76 participation-flag residual was removed. T-E76-02 fragment 3 now asserts that no code set is derived. The T-E76-02 sanity check on function length went from > 200 to > 50.
- `test/e394-release-script.test.mjs`. The template no longer seeds `qa_reports/archive/old/…`. The exit table asserts 41 classes and the manual table 30, and the `EMPTY_BASELINE` trigger was removed. The L:E36, E37/E38, E45/E46, E49, E50 (×2), E53, E71b/E76, E125c, E142 and E301 tests and E406-3 now drive the removal. Every L: id that AC-L1 needs is still carried.
- `test/e394-release-sop.test.mjs`: L:E17 (merged pull request number) and AC-P7 (no archive entry; the Artifact list names the removal). AC-P4 "one row per exit code, valid next_role": the manual-phase count went from 31 to 30 (commit 21ab9414, sr-engineer return #1). I missed this pin on the first pass. It was green before the build and is not on the expected-red manifest; with exit 20 retired it went red, and it now agrees with AC-R10 in e394-release-script. The bijection assertion and the rest of the file needed no change (28/28 green).
- `test/feature-lease.test.mjs`: E17-S1 (iv) asserts the merged pull request number.
- `test/e405-release-runner.test.mjs` and `test/e463-release-gh-checks.test.mjs`: the archive baseline seed was dropped. e463 X-AC1 asserts `EXIT_CLASSES.length === 41`.

Pins on things that do not change were left alone. They include planStage's `exists` filter, the `git add -- …` and `git add --update -- …` argv, STAGE_PATHS (34 entries), `["describe", "--tags", "--abbrev=0"]`, the no-shell and allow-list assertions, the 7b/7c/7d order and the Record integrity first sentence. The S4 test pins that first sentence by its prefix.

## Open Interface Details

- **Step 7a transcript (spec `release.7a-log`, left open)**: a dry-run plans each removal as one or more `release: DRY-RUN [7a] <action>` lines. Each removed path appears in some such line, and the verb is free (`git rm …`, `remove …`). No `[7a]` line names `archive/`. With nothing to remove, step 7a records no `DRY-RUN [7a]` action; an informational `release: [7a] …` line is allowed. No line contains `<CODES>`. Reason: the runner already prints every recorded mutation this way, so no new output channel is invented.
- **Tracked versus untracked root reports**: S1, S1a and S2 use tracked reports committed after the previous tag. The re-baselined e394 tests also cover untracked root reports, which the spec reading deletes from disk and keeps out of the commit. Tests assert that the file is gone and is not in the commit.
- **Release commit content**: tests read `git diff --name-status --no-renames HEAD~1 HEAD -- qa_reports review_reports` and expect only `D` entries. Nothing may be added under either tree.
- **Retired exports**: `classifyArchiveTree`, `planArchiveMoves`, `deriveCodes` and `codeFromBasename` must no longer be exported (spec: drop the dead derivation helpers). `COVERS_RE` is not asserted either way.
- **SOP wording (S4)**: the Record integrity bullet must contain `code-review or QA round` and `merged pull request number`. It must no longer contain `report under \`review_reports/\` or \`qa_reports/\`` (sop) or `without its report under` (feature-lease, e394-sop). The Artifact section must have one line naming both `qa_reports/` and `review_reports/` together with a form of "remov". It must not contain `qa_reports/archive/**`, `review_reports/archive/**` or `move-only`. These patterns are case-sensitive except "archive evidence" and "evidence archive", which are checked case-insensitively on every line.
- **T-E548-09 CI-git model (reopen after CI red)**: on CI, S1/S1a and e394 :963, :1110, :1117 stopped `MUTATION_FAILED: git add --update exited 128 — error: pathspec 'review_reports/' did not match any file(s) known to git`. Local git 2.39.5 accepts `git add --update -- <dir>/` for an emptied folder still on disk and rejects it only once the folder is gone; step 8a-1's `exists` filter drops absent members, so no faithful fixture drives the folder-absent case on 2.39 (checked in a scratch repo: emptied-folder exit 0, absent-folder exit 128). The new S1a (CI git) test therefore injects a spawn that runs real `git ls-files --error-unmatch -- <pathspecs>` before each real `git add --update -- <pathspecs>` and returns 128 with that check's `error:` lines when a pathspec matches no index entry, which is the invariant the brief states (never a pathspec for a folder with no tracked file, folder present or not). Everything else (fixture, gh/node canned, real git) is S1a's.
- **Function name**: the pins still find step 7a as `function step7a(` in the `PHASES.prepare` literal, which is the existing convention.

## Red Reasons

The red list is `qa_reports/expected-red_e548-release-removes-reports.txt`, 61 tests in 7 files. By group:
- e548 S1, S1a, S2: step 7a stops `EMPTY_BASELINE` (exit 20), or archives instead of removing.
- e548 S3: step 7a still logs `step 7a: <CODES> = {…}`, and the subfolder-only shape still runs `mkdir` on `qa_reports/archive/feat`.
- e548 S4, e394-sop L:E17 and AC-P7, feature-lease E17-S1: the SOP still requires a report file and lists the archive (T-E548-08 not built).
- release-staging (5): `EXIT_CLASSES` still holds `[20, EMPTY_BASELINE]`, the SOP still has the exit-20 row, and the derivation exports and `<CODES>` are still present.
- e394-release-script (38), e405 AC-R14, e463 (9): the archive baseline seed was dropped as the ticket asks, so every `prepare` run stops `EMPTY_BASELINE` until T-E548-07 lands. The table-count pins (41 and 30) are red on the count alone.

- e548 S1a (CI git), T-E548-09: step 8a-1 runs `git add --update -- review_reports/` after 7a staged the deletion of the folder's only tracked file; the CI-git spawn returns 128 "pathspec 'review_reports/' did not match any file(s) known to git", so prepare stops MUTATION_FAILED (red locally, same message as CI).

No scenario test is already green. CI runnability: everything runs headless under `npm test` (real git in os.tmpdir(), with gh and the node scripts canned).
