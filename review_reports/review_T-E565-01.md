# Review — T-E565-01

covers: T-E565-01, T-E565-02, T-E565-03, T-E565-04, T-E565-05, T-E565-06, T-E565-07

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
E565: `agc feature finish --abandoned` now `git rm`s the lane's tracked ticket-named reports and the specs it added (reused `planLaneSpecRemoval`, branch head) in one commit on the kept branch. The abandon/ignored-evidence harvests and `ABANDON_HARVEST_DIRS` are removed, knowledge mode copies no spec, and the usage text and docs are updated (commits 20f9f61f..6148ff94 after 949e2dde; bin/agc-init.mjs, docs/install.md, docs/lane-protocol.md, 2 new + 7 re-baselined test files).

## AC Completeness
AC (S1) — implemented — bin/agc-init.mjs:2905-2934 applyAbandonEvidence, :4526-4529 spec plan at refs/heads/<branch>
AC (S2) — implemented — bin/agc-init.mjs:3341-3365 planLaneSpecRemoval (isLaneAddedSpecRel excludes fanout-*, only added files)
AC (S2a) — implemented — bin/agc-init.mjs:3343-3346 (--first-parent --no-merges)
AC (S3) — implemented — the ignored-evidence harvest is removed (former planIgnoredEvidenceHarvest/applyIgnoredEvidenceHarvest call sites gone)
AC (S4) — implemented — bin/agc-init.mjs:2613 planKnowledgeHarvest skips specs/ on --abandoned
AC (S5) — implemented — bin/agc-init.mjs:4562-4568 e564.fork-point-unknown-line
AC (S6) — implemented — usage bin/agc-init.mjs:1503-1527; docs/install.md:299-305,321; docs/lane-protocol.md:44 (judge check by command, see AC Execution Log)
AC (S7) — implemented — bin/agc-init.mjs:2902-2907 untrackedKept, :4572-4577 e565.untracked-report-hint

## Correctness
required — bin/agc-init.mjs:2911-2917 (applyAbandonEvidence -> gitRmReports -> restoreReportRemoval :3387-3389) — regression, the run loses data. The dirty-tree precondition (planAbandonEvidence, unchanged) lets a *tracked* ticket-named report with an uncommitted modification through, because it counts as one of the lane's own reports. `git rm --quiet` without -f then refuses with "has local modifications", and `restoreReportRemoval` runs `git checkout HEAD -- <rels>`, which silently overwrites the user's uncommitted edit. finish then exits 1 saying "files restored, nothing removed". Reproduced in a scratch repo: report committed as "v1", then "UNCOMMITTED EDIT" appended and not committed, then `finish e12 --abandoned`. Result: exit 1, and the lane file is back to "v1" with the edit gone. On the pre-E565 build (949e2dde) the same run moved the file with its edit intact (abandoned/e12/review_T-E12-01.md contained "v1\nUNCOMMITTED EDIT") and git's worktree removal then refused, so nothing was lost. The restore comment ("which assertPrimaryWritable proved they matched") holds for --shipped but not for --abandoned, where no such check runs. A failed `git rm` removes nothing, so the restore is not needed on that path. Whatever the fix (drop the restore when the rm itself failed, or refuse the dirty tracked report in the read-only plan), the edit must survive and the message must be true.
required — test (missing) — no test covers a tracked ticket-named report with an uncommitted modification under `--abandoned`. Existing code already decides this case: the precondition lets it through, and the failure line promises "files restored, nothing removed". So it is a test defect: qa-engineer appends it under `## Added during build` (with its Added: and Verification: lines) and tests that finish does not discard the edit (bytes unchanged in the worktree after the run, no new commit on the branch, worktree left in place, no --force).
recommended — bin/agc-init.mjs:2911 — a staged-but-uncommitted (`A `) ticket-named report also makes `git rm` refuse ("changes staged in the index"). Before E565 it was committed through `git mv`. Now every run fails until the user commits it. No data is lost (the restore `checkout HEAD` fails harmlessly for a path absent from HEAD), but the doc's rough-edge text covers only the untracked case.

## Quality
ok

## Architecture
ok — reuses the E564 helper as the spec's Implementation notes direct (renamed planLaneSpecRemoval, --shipped call site unchanged); every listed removal target (ABANDON_HARVEST_DIRS, planAbandonEvidenceHarvest, applyAbandonEvidenceHarvest, evidenceAtRisk, planEvidenceHarvestOutsideKnowledge, planIgnoredEvidenceHarvest, applyIgnoredEvidenceHarvest, walkEvidenceTree) grep-absent; remaining helpers (blockingAncestor, sameFileBytes, isSafelyLinkedOutside, isDirectoryPath) still have callers.
recommended — — — `node scripts/fanout.mjs check specs/fanout-delete-specs-at-finish.md e564 --base 6b50f8c4` exits 1 with `OUT docs/tickets/E565.md`. The edits fall only in the ticket's `## Added during build` / `## Decisions made during the work` sections, and the manifest row assigns E565 to lane e564. The check derives the implicit ticket-file bookkeeping from the lane name (E564.md) only, so a multi-ticket lane trips it. Flag this to the integrator so the OUT line is not read as a lane violation (or fix the check upstream; not in this lane's paths).

## Security
ok

## Performance
ok — the removal is one `git log` + one `git ls-tree` + one `git rm` + one commit; the recursive specs/ walk and per-file `git check-ignore` calls of the removed harvest are gone (an improvement). The new per-untracked-report `check-ignore` is bounded by the ticket-named reports.

## Verdict
CHANGES_REQUESTED — all scenarios pass and the suite is green, but the abandon removal path now discards an uncommitted edit to a tracked report (a data-loss regression from 949e2dde), and no test covers it.

### sr-engineer reply — Round 1
- required (data loss): fixed in the read-only plan. `planAbandonEvidence` now refuses a tracked ticket-named report with any uncommitted change (unstaged or staged, so the recommended staged-but-uncommitted case too) before any change, naming the report; `git rm` and the `checkout HEAD` restore are never reached for it. The edit survives, the branch gains no commit, the worktree stays.
- required (missing test): qa-engineer's S8 (test/e565-abandon-deletes.test.mjs) is now green.
- recommended (docs): docs/install.md precondition step 1 now names the refusal.
- recommended (fanout check OUT docs/tickets/E565.md): left for the integrator, outside this lane's paths.

## Round 2 — APPROVED — by code-reviewer

## Summary
Re-judge after round 1: qa added S8 (test/e565-abandon-deletes.test.mjs, 5cebfdac; manifest 33 entries) and sr made `planAbandonEvidence` refuse a tracked ticket-named report with any uncommitted change, staged or not, in the read-only plan before any change (bin/agc-init.mjs:2901-2911), plus one sentence in docs/install.md:299 (cdda52ec). All of S1–S8 judged against the diff 6b50f8c4...HEAD.

## AC Completeness
AC (S1–S7) — implemented — as in round 1, unchanged by cdda52ec
AC (S8) — implemented — bin/agc-init.mjs:2901-2911 (dirtyTracked refusal names each report; it runs at :4257 before the pending-ticket commit and at :4571 before applyAbandonEvidence, so git rm and the checkout HEAD restore are never reached for a dirty tracked report)

## Correctness
ok — both round-1 required findings are resolved. The S8 test asserts the bytes, the unchanged branch head, the worktree left in place, and that the output names the report. Without the fix it fails on the bytes, because the restore reverted the file to v1. A dirty added spec is still refused by the unrelated-changes precondition, so the restore in gitRmReports can only run on a clean tree. The staged-only case is covered too, since `git ls-files` lists index entries.
optional — bin/agc-init.mjs:3407 — gitRmReports still restores after a failed `git rm`. A failed rm removes nothing, so the restore is a no-op on every path the plan now admits. Harmless, but the shared helper's "files restored" wording promises a restore that is never needed.

## Quality
ok

## Architecture
ok — the fix belongs in the read-only plan, alongside the existing precondition (E179 G4). The --shipped path is untouched: the E564 S6/S7 tests and the rest of the shipped suites are green.
recommended — — — the fanout check still reports `OUT docs/tickets/E565.md`. The integrator has accepted it as lane bookkeeping. The ticket diff vs 6b50f8c4 adds only `## Added during build` (S7, S8) and `## Decisions made during the work`, plus this round's status line.
optional — docs/tickets/E565.md — the PASS write was first rejected AC_EXECUTION_LOG_MISSING because the ticket had a format problem: `## Decisions made during the work` came after `## Added during build`. The judge moved that section, verbatim, to its place before `## Scenarios` (docs/ticket-format.md:275), together with the `status: done` edit. `scripts/check-tickets.mjs` now reports 0 problems. The section's one item also lacks the format's ` — <reason>` tail; that is left as is.

## Security
ok

## Performance
ok — one Set lookup per tracked report, and no new git calls.

## Verdict
APPROVED — S1–S8 each pass by their named test, the data-loss regression is closed in the read-only plan, and the suite is clean with no red off the manifest.
