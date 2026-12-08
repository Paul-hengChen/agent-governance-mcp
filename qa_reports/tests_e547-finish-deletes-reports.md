# Tests — e547-finish-deletes-reports (T-E547-01, T-E547-05)

Ticket: docs/tickets/E547.md. Spec: specs/e547-finish-deletes-reports.md.
Placement: the dispatch brief's `Test-file placement` line (modify e213, e351, e385, e130; create
`test/e547-finish-deletes-reports.test.mjs`, creation pre-authorized; golden and cap for T-E547-05 only).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e547-finish-deletes-reports.test.mjs | S1: git-ignored reports are not copied to the primary checkout; specs/ still is |
| S2 | test/e547-finish-deletes-reports.test.mjs | S2: tracked reports named with the ticket id are removed in the lane-close commit on main; E120 and review_merge reports stay |
| S2 (untracked ledger, own commit; spec "Behaviour fixed at the cut") | test/e547-finish-deletes-reports.test.mjs | S2 (untracked ledger): with tasks.md and .current/ git-ignored, the removal is a commit of its own on main |
| S3 | test/e547-finish-deletes-reports.test.mjs | S3: no report named with the ticket id — exit 0, worktree removed, nothing removed |
| S3a | test/e547-finish-deletes-reports.test.mjs | S3a: a re-run after an earlier run committed the lane close removes a still-tracked report in a commit of its own |
| S4 | test/e547-finish-deletes-reports.test.mjs | S4: coord-03 and both agc check symlink warnings no longer say finish copies the reports; the no-symlink rule stays |
| S5 | command (judge runs it) | `node --test test/context-budget.test.mjs` |
| S6 | command (judge runs it) | `npm test` |

Updated pins (old behaviour, now red until the build):
- test/e213-shipped-ignored-shape.test.mjs: AC6, AC8, AC10, AC12, AC17a rewritten to "reports not copied, specs/ still copied". AC7, AC9, AC11, AC17b are rewritten too but stay green: AC9 now holds the differing-destination refusal on `specs/` (it was on `qa_reports/` in AC8), AC17b moves the dangling symlink under `specs/`, AC7/AC11 assert only what is still true. AC16 is unchanged.
- test/e351-lane-protocol-gaps.test.mjs AC-E351-5: `SHIPPED_EVIDENCE_DIRS` expected `["specs"]`.
- test/e385-worktree-evidence.test.mjs AC-E385-1 (coord-03 clause per e547.coord03-17), AC-E385-3 and AC-E385-4 (warning tail per e547.check-warning-tail, ending in `\n`).
- test/e130-lane-default.test.mjs AC6: the harvester assertion is replaced by the keep assertion (torn down only by `agc feature finish`) plus a `doesNotMatch` on the finish-harvests wording; the real-directory assertion was already there.

T-E547-05:
- Scratch copy of the lane tree (outside the repo, `.git` and `node_modules` excluded, `node_modules` linked), e547.coord03-17 applied to its coord-03, `node scripts/capture-constitution-golden.mjs` run there. Golden diffs against the lane: `skill-coordinator-monolith.txt` (line 143, the edited paragraph only) plus the four `build-full-*.txt` fixtures, whose only difference is the install-root path the capture script fills in (the scratch path instead of `<AGC_INSTALL_ROOT>`; verified identical after substituting the path back). Those four come from the scratch location, not the edit (coord-03 is not in the role bundles), so they were not copied and are not a stop. Only the monolith was copied back.
- Teamwork bundle measured in the scratch copy: 20198 ~tok (lane today: 20223). Cap set to 20198 in `test/context-budget.test.mjs` with one `E547 re-baseline` history line, zero headroom.
- Cross-check in the scratch copy with the new texts applied: S4, e385, e130, context-budget and skill-manifest all pass, so the authored strings and the cap are consistent with the Copy / Strings rows.

## Open Interface Details

- e547.removed-line path order: not pinned. The test checks the fixed prefix `agc feature finish — removed <n> tracked report(s) of <ticket-id> on <base>: ` and the set of paths after it (split on `, `). The ticket fixes the paths, not their order.
- S2 "a commit made by that run": the main S2 test also checks that the removal is in the lane-close commit (the one that records `tasks.md`) and is not an own commit. The spec fixes this under "Behaviour fixed at the cut".
- Own commit: exactly one commit holding exactly the deletions, with subject `chore(lanes): remove reports of lane e12 (shipped)` (e547.own-commit-msg).
- S3a fixture: the "already closed" state comes from a first run whose lane-close commit lands but whose `git worktree remove` refuses over an untracked, not-ignored file. The report is then committed again on main (new content), so the test holds whether or not the first run already removed it.
- S4 warnings: checked in the `bin/agc-init.mjs` source (both message lines end with the new tail and say nothing about a harvest). The runtime stderr is pinned by e385 AC-E385-3/4.
- An empty removal set prints no line (S1, S3, e213 AC11: `doesNotMatch /tracked report\(s\)/`).

## Red Reasons

- S1, e213 AC6/AC8/AC10/AC12/AC17a: `finish --shipped` still copies git-ignored `qa_reports/` and `review_reports/` into `<dir>/archive/<lane>/` (AC8: still refuses over a differing archive file).
- e351 AC-E351-5: `SHIPPED_EVIDENCE_DIRS` still lists `qa_reports` and `review_reports`.
- S2, S2 (untracked ledger), S3a: there is no tracked-report removal yet (no `git rm`, no own commit, no removed-line).
- S4, e385 AC-E385-1, e130 AC6: coord-03:17 still has the `agc feature finish` harvests clause.
- e385 AC-E385-3/4: both `agc check` warnings still end with the old finish-harvests tail.
- skill-manifest t-golden-byte-identity: the golden was taken from a scratch coord-03 with the edit; the lane's coord-03 does not have it yet (red from T-E547-05 until T-E547-04; the test is not in the owned set and was not edited).
- context-budget AC8/AC-P2-7: the cap is 20198, the unedited coord-03 measures 20223.
- e516 S5 and e517 S3 (resident tests, not owned, not edited): they re-measure the teamwork bundle (20223 today) and compare it with the cap read from test/context-budget.test.mjs (20198). Found in the full-suite run; green once T-E547-04 applies the coord-03 edit.

Already green (behaviour exists): S3, because an empty removal set is today's behaviour. It is kept as the no-op guard.

Full suite after both commits (`node scripts/test-lock.mjs -- npm test`): 5268 tests, 5246 pass, 19 fail, 3 skipped. All 19 reds are in the manifest, and nothing outside it is red.

CI runnability: all tests are headless (temp git repos, no prompts).
