# Review — T-E508-01a

covers: T-E508-01a, T-E508-01b, T-E508-02, T-E508-03, T-E508-04

## Round 1 — APPROVED — by code-reviewer

Base a4a9c172, reviewed HEAD 73ea97d4 (suite run at 922834db, which adds only `.current/e508` state). Ticket docs/tickets/E508.md, spec specs/e508-fresh-session-per-ticket.md.

## Summary
- T-E508-02: `RenderOptions.skipTickets` leaves settled tickets out of the batch `<一句話>` and reading list. Absent, empty or naming every ticket, the output is unchanged (tools/fanout-manifest.ts:1552-1558, :1741-1742).
- T-E508-03: the launch record gains optional `sessionTickets`. `probeFinished` gets a multi-ticket branch: it finishes only when every ticket is settled and a report arrived above the floor, and it raises the floor while none of the session's tickets is settled. `observe` makes the next-ticket transition: close first, then a new window with the recorded base and a filtered list, then the `next ticket` line. `resume` gets the same filtered list (tools/lane-launch.ts:208, :336-372, :485-495, :580-627).
- T-E508-04: the lane protocol §3 gets the new bullet, and the *怎麼停* tail, §5 rule 3 and §6 tail change. The integrator SOP changes Lifecycle row 4, the launcher poll clause and the 5a tail. All texts are verbatim per Copy / Strings.
- T-E508-01a/01b: test/e508-fresh-session.test.mjs covers S1–S11; S12–S14 re-baseline e425 AC1, e443b-served-text A2-19 and e443b-scheduling A2-27, with titles unchanged. The harness extension is backward compatible (an optional `tickets` dir).
- Verdict: APPROVED. Full suite 5331/5334 passed, 0 failed, 3 skipped.

## AC Completeness
- S1 — implemented — tools/lane-launch.ts:487-495, :601-618; test S1
- S2 — implemented — tools/lane-launch.ts:487 (the transition needs `reportCount > reportFloor`); test S2
- S3 — implemented — tools/lane-launch.ts:492 (`stopped` for any `stopped — …`); test S3
- S4 — implemented — tools/lane-launch.ts:361 (multi-ticket finish needs `ids.every(settled)`); test S4
- S5 — implemented — tools/lane-launch.ts:361 (`lane report` from `reports.slice(reportFloor)`); test S5
- S6 — implemented — tools/lane-launch.ts:361 (`batch stop`) with `remaining.length > 0` blocking a transition at :491; test S6
- S7 — implemented — tools/lane-launch.ts:358 (`ids.length > 1` guard; the one-ticket path below it is unchanged); test S7
- S8 — implemented — tools/fanout-manifest.ts:1741-1742; test S8 compares with the baseline captured before the change
- S9 — implemented — docs/lane-protocol.md §3/§5/§6, content/skill-integrator.md rows 62/107/163; test S9
- S10 — implemented — tools/lane-launch.ts:584-594; test S10
- S11 — implemented — tools/lane-launch.ts:208 (`sessionTickets` optional in `isRecord`); test S11
- S12 — implemented — test/e425-stop-ticket-batch.test.mjs C-LP2 re-pin
- S13 — implemented — test/e443b-served-text.test.mjs lifecycle4 / launcher re-pin
- S14 — implemented — test/e443b-scheduling.test.mjs A2-27 lane-report case

## Correctness
- Tests are real, not vacuous. Negative controls ran in a scratch copy outside the worktree:
  - With base `dist/tools/{lane-launch,fanout-manifest}.js`, S1, S3, S4, S5 and S10 go red, exactly the code entries of the expected-red manifest. S9 is green there only because the texts at HEAD are edited.
  - Dropping the `reportCount > reportFloor` guard from the transition turns S2 red. S2 passes on the old code but pins "status alone never ends a session" against the plausible wrong build.
  - Restoring the old floor rule (raise while not every ticket is settled) turns S1, S3 and S5 red, so the R10 floor reading is pinned.
  - S6 and S7 pin the no-next-session and one-ticket outcomes on the new branch: S6 needs `remaining.length > 0` and `batch stop` from the multi-ticket branch, and S7 needs the `ids.length > 1` guard.
  - S14 marks both tickets `done` before the lane report, which the new finish rule requires.
- No window where two sessions share a worktree. `nextTicket` (tools/lane-launch.ts:601-606) opens a window only after `closeWindow` returns `closed`. On `not closed` it prints the existing line and returns before the window-gone check, so it retries at the next poll. `rec` is updated in place by `update` (Object.assign), so the floor raise at :485 and the transition guard at :487 read the same value.
- Render failure after a close (tools/lane-launch.ts:612-616) records `start-failed`. A re-run resumes it with the filtered list, which is consistent with Build contract 6.
- Finding `recommended`: no test pins the `not closed` retry of decision 4. The code path is simple and no scenario names it, but a one-case test would lock the "never two sessions" property.
- Finding `optional`: a new session's record is rebuilt without `tip` (tools/lane-launch.ts `session`), as `resume` already did. `recordTip` re-records it while the branch exists, and the branch exists while a lane runs, so there is no behaviour loss.
- Finding `optional`: a multi-ticket lane whose worktree path resolves but whose directory is missing falls back to today's rule (`isDir` guard at :358). This matches decision 5 ("cannot resolve") in spirit.

## Quality
No findings. Naming (`isSettled`, `raiseFloor`, `sessionTickets`, `OUT.nextTicket`) fits the surrounding code. The duplicate `remaining` computation in `observe` and `nextTicket` is small and local. Comments are short and state the contract, with no narration (§6). The `// Coded by @qa-engineer` header and WHY lines in the test follow repo test convention.

## Architecture
No architecture spec. The change stays in the launcher and the render; the CLI gains no flag (Build contract 1). The harness extension keeps its existing exports and default behaviour (Build contract 8); e465, e468 and e507 are green. Scope: every changed path is in the lane's owned set. In the ticket file, only `## Decisions made during the work` and `## Added during build` changed in the build commits, and `status:` changes in this review.

## Security
No findings. No new input crosses a trust boundary. Ticket ids come from the manifest and are filtered with `includes`, so no path construction changes. The texts carry no absolute path or host URL (grep over the content and lane-protocol diff found none). There is no `any` in the diff (§2).

## Performance
No findings. The multi-ticket probe reads the lane's ticket statuses once per observation, as the old `ticketsSettled` call did. `skip.includes` runs over a lane's handful of tickets.

## Verdict
APPROVED — every scenario S1–S14 has a test that fails on a wrong build. The implementation matches Build contract 1–8 and Copy / Strings verbatim, and the full suite is green (5331/5334, 0 failed, 3 skipped).
