# Tests — e585-finish-lane-added-reports

Placement: dispatch brief `Test-file placement` line (new file pre-authorized), branch acted on: brief.

## Scenario → Test Map
- S1 → test/e585-finish-lane-added-reports.test.mjs — S1: finish --shipped removes the first-level reports lane e9's own commits added after the fork point (E10) in the same commit as the name-matched e9 report
- S2 → test/e585-finish-lane-added-reports.test.mjs — S2: finish --shipped keeps a report tracked on --base before the fork point (E11) and one merged into the lane from main, while removing the lane's own
- S3 → test/e585-finish-lane-added-reports.test.mjs — S3: with no .current/e9/base-sha fork point record, finish --shipped removes only the report named with e9 and the E10 reports stay tracked
- S4 → test/e585-finish-lane-added-reports.test.mjs — S4: finish --abandoned removes the E10 reports lane e9 added after the fork point in the kept branch's new commit, with the name-matched e9 report, and keeps the branch
- S5 → command (judge runs): npm run build && node --test test/e180-abandoned-harvest.test.mjs test/e213-shipped-ignored-shape.test.mjs (green before the build, unchanged)
- S6 → device-or-person (judge reads usage text, docs/lane-protocol.md:44, docs/install.md :290/:301)
- S7, S8 → command (judge runs the ticket's command lines)
- Updated: test/agc-feature-lifecycle.test.mjs "AC22/AC23/AC24: ..." — decoy review_T-E22X0-01.md now committed on main before `feature start` (not lane-added), keeping the bounded-token intent; green before and after the build.

## Open Interface Details
- No assertion on the stdout removal line's wording for lane-added reports (S1/S4 leave it open); tests check git state and commits only.
- "Merged in from the target branch" (S2): a report added on main after the fork and merged INTO the lane via a merge commit is not the lane's own non-merge commit, so it stays — same rule as planLaneSpecRemoval (first-parent, no merges).
- First-level only (spec Out of Scope): a lane-added qa_reports/sub/... report stays (asserted in S1, S4).
- No fork point record is produced by deleting the lane's .current/e9/base-sha after `feature start`.

## Red Reasons
- S1: red — finish --shipped removes only name-matched reports; qa_reports/review_T-E10-01.md stays tracked on main.
- S2: red — same cause (E10 assertion); the E11 survivors already hold.
- S4: red — the kept-branch commit deletes only qa_reports/review_T-E9-01.md.
- S3: GREEN already — today's behaviour is name match only; the test guards that the fork-point rule does not apply without a record. Not on the manifest.

CI runnability: headless, scratch repos in os.tmpdir(), no human interaction.
