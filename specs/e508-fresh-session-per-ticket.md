# e508-fresh-session-per-ticket

## Problem Statement

A multi-ticket batch lane runs every ticket in one session: the lane launcher opens one window per lane and sends one
prompt listing every ticket, so the lane's context carries each earlier ticket, and the launcher counts the lane
finished on its first `## Lane report:`. Rulings R8 and R10 (`docs/discussions/2026-12-05-e505-e510.md`) make each
ticket of such a lane its own session: the session works one ticket, sends that ticket's report and stops; the
launcher closes the window and opens a fresh session in the same worktree for the tickets still neither `done` nor
`stopped — …`; the lane finishes only when every ticket has settled and a report arrived after the last one.

## User Stories

- As an integrator running a multi-ticket batch wave, I want the launcher to give each ticket a fresh session, so that no ticket's context carries the earlier tickets.
- As a lane session of a multi-ticket batch lane, I want my prompt to list only the tickets left to do and to stop after my one ticket's report, so that I neither redo settled work nor wait for a `close` that comes after the lane's last ticket.
- As an integrator, I want the launcher to count a multi-ticket lane finished only after its last ticket settles, so that I verify the lane once, after its last report.

## Acceptance Criteria

Ticket: docs/tickets/E508.md

Scenarios S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, and under `## Added during build` S12, S13, S14 (each
scenario carries its own verification line in the ticket file).

## Build contract

Code references verified at base `a4a9c172` (line numbers in the ticket drifted after E507; the code they name is
present): the launch loop `LaunchRun.start` / `resume` / `session` / `observe` / `run` in `tools/lane-launch.ts`; the
finished probe `probeFinished` (`reports.some(isLaneReport)` finishes any lane today); the statuses reader
`laneTicketStatuses` (reads the lane worktree); the record guard `isRecord` (rejects a record missing a required
field); the batch render `batchSummaryAndReading` in `tools/fanout-manifest.ts` (lists every ticket of the lane from
primary's ticket files, no regard to status).

The planner's decisions below are recorded in the ticket file's `## Decisions made during the work`; interface names
(option, field, function names) are qa-engineer's to fix in the tests.

1. **Render skip list** (`tools/fanout-manifest.ts`): `RenderOptions` gains one optional list of ticket ids to leave
   out of the batch summary (`<一句話>`) and reading list. Absent or empty → output byte-identical to today (S8). The
   `fanout.mjs render` CLI gains no flag.
2. **Session ticket list** (`tools/lane-launch.ts`): `LaneLaunchRecord` gains one optional field naming the tickets
   the current session's prompt lists. `isRecord` accepts it absent (S11; `bin/agc-init.mjs` and
   `test/e473-close-before-finish.test.mjs` build records without it); absent means every ticket of the lane.
3. **Report floor**: `reportFloor` is raised at each observation while none of the session's tickets is `done` or
   `stopped — …` (today: while the lane's tickets are not all settled). A session reports at every hop; a floor taken
   only at session start would close the window between a ticket's `done` commit and its lane report.
4. **Next-ticket transition** (multi-ticket lane, worktree resolved, slot-holding record): when at least one of the
   session's tickets is `done` or `stopped — …` and the mailbox's report count is above `reportFloor`, and at least
   one ticket of the lane is still neither → run the shared `closeWindow`; on `closed`, open a new window in the same
   worktree, render `--batch` with the recorded `baseSha` and the settled tickets skipped, record the new `windowId`,
   the remaining tickets as the session list, `reportFloor` = current count, fresh signals, `windowClosed` cleared,
   status `running`, and print `next ticket <lane> — window <id> (after <ticket id> <done|stopped>)` (S1, S3). On
   `not closed` → print the existing `not closed <lane> — window <id>` line and retry at the next poll; never two
   sessions in one worktree. The transition check runs before the window-gone check, so a session that closed its own
   window still gets its next session in this run.
5. **Finished rule**: a multi-ticket lane is finished when every ticket is `done` or `stopped — …` and the report
   count is above `reportFloor` (`lane report` when a new report is a `## Lane report:`, else `batch stop`, as today);
   a `## Lane report:` while a ticket is unsettled does not finish it (S4, S5, S6). A one-ticket lane, and a lane
   whose worktree cannot be resolved, keep today's rule (S7). The finish-record path is unchanged.
6. **Resume** (S10): `resume` of a window-gone / start-failed lane renders with the worktree's settled tickets skipped
   and records the remaining list. With no ticket left to list, it renders the full list as today. `start` is
   unchanged.
7. **Texts** (S9): exact sentences in *Copy / Strings* below. Constraints from outside the owned paths:
   `test/e466-integrator-sop.test.mjs` — the launcher sentence still ends `or is paused. ` directly before
   `Re-run it after each`, the fixture passage `test/fixtures/e466/integrator-relaunch.expected.md` stays verbatim and
   once, no heading naming the conductor is added; `test/e499-batch-rebaseline.test.mjs` — the `### 批次 lane`
   opening paragraph and the *只在兩種情況停票* bullet stay byte-identical (the new bullet is not the first line after
   the heading); `test/e491-target-branch.test.mjs` — the `### 5a. Lane layer` heading and the 5a table rows stay
   unchanged; `test/e430-mailbox-outside-lane.test.mjs` — the *非 lane 的 session* subsection stays unchanged;
   `test/e425-stop-ticket-batch.test.mjs` AC1's repo-only-string list (no `dist/`, `test/`, `content/**`,
   `node scripts/fanout.mjs` in the lane protocol). No absolute path or full host URL in `content/**`.
8. **Shared fixture harness**: `test/fixtures/e443b/harness.mjs` is used by tests outside the owned paths
   (`test/e465-config.test.mjs`, `test/e468-close-window.test.mjs`, `test/e507-iterm-timeout.test.mjs`); any
   extension keeps its existing exports and behaviour.

**Generated inputs and budgets**: `content/skill-integrator.md` is composed into no compose golden
(`test/fixtures/compose-golden/**` holds none of its text) and carries no `test/context-budget.test.mjs` cap or byte
cap in any test; `test/e428-tracker-mirror.test.mjs` pins no sha for it. `docs/lane-protocol.md` is in no golden or
budget. No re-baseline outside the owned paths is expected.

**Expected red at qa hand-off** (in the owned paths, re-baselined by qa per S12–S14):
`test/e425-stop-ticket-batch.test.mjs` AC1, `test/e443b-served-text.test.mjs` A2-19,
`test/e443b-scheduling.test.mjs` A2-27; plus every new `test/e508-*.test.mjs` scenario test except S8 and S11 (both
hold on today's code).

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| out.next-ticket | `next ticket <lane> — window <id> (after <ticket id> <done\|stopped>)` | docs/tickets/E508.md Copy / Strings |
| lp.s3-session-per-ticket | `- **一張票一個 session**：多張票的批次 lane，一張票開一個 session。session 只做 prompt 列出的第一張票；那張票 `done` 或停下之後，送出只點名這張票的回報（§6 的 `## Lane report: <lane> / <票>`，或下一條的停票回報）就結束 session，不等 `close`。啟動器看到回報數增加、且有票變成 `done` 或 `stopped — …`，就關掉這個視窗，在同一個 worktree 用記錄的 base 開下一個 session，prompt 只列還不是 `done` 也不是 `stopped — …` 的票；每張票都是 `done` 或 `stopped — …`、且最後一張之後有回報送到，lane 才算結束。只有一張票的 lane 照舊。` — inserted as its own line directly before the *怎麼停* bullet | docs/tickets/E508.md Text changes (§3 new bullet), R8, R10; wording authored-here — the ticket fixes the content, not the sentence |
| lp.s3-stop-tail | in *怎麼停*, `然後結束 session，不等。與這張票無關的票照跑。` becomes `然後結束 session，不等；與這張票無關的票，由啟動器開下一個 session 接著跑（見 *一張票一個 session*）。` | docs/tickets/E508.md Text changes (*怎麼停*); wording authored-here |
| lp.s5-rule3 | in §5 rule 3, directly after `唯一可以停止監看的時機，是整合者對你的收工回報（§6）回 `close`。` insert `批次 lane 的 session 例外：送出這個 session 那張票的回報（§6，或 §3 *批次 lane* 的停票回報）就停止監看、結束 session，不等 `close`。` | docs/tickets/E508.md Text changes (§5 rule 3); wording authored-here |
| lp.s6-tail | §6's last line `送出後照 §5 規則 3 繼續掛著等，直到整合者回 `close`（驗證通過）或要求修正。` gains, appended directly with no space, `批次 lane 的 session 不等：送出回報就結束 session（§5 規則 3）。` | docs/tickets/E508.md Text changes (§6); wording authored-here |
| int.lifecycle4 | Lifecycle row 4's `the lane launcher opens one session per lane (a wave it refuses:` becomes `the lane launcher opens one session per lane, one per ticket of a multi-ticket batch lane (a wave it refuses:`; the rest of the row unchanged | docs/tickets/E508.md Text changes (Lifecycle row 4); wording authored-here |
| int.launcher-poll | in the Stage 3 launcher sentence, `and polls until each started lane has sent its final report (a lane report, or the report after a batch stop) or is paused.` becomes `and polls until every ticket of each started lane has settled (`done` or `stopped — …`, a report arriving after the last one) — a multi-ticket lane gets a fresh session in the same worktree for each next ticket — or is paused.` (still followed by one space and `Re-run it after each`) | docs/tickets/E508.md Text changes (launcher sentence); wording authored-here; ending fixed by `test/e466-integrator-sop.test.mjs` |
| int.5a-batch | appended to the 5a line `Pass → `type: close` on the report; otherwise `type: reply` naming what is missing.` after one space: `A multi-ticket batch lane sends one report per ticket and its session ends without waiting: a report for a ticket that is not the lane's last is neither verified nor closed, and you verify the lane after its last ticket's report.` | docs/tickets/E508.md Text changes (5a); wording authored-here |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- A stopped ticket's dependents (existing `stopped — waiting on <id>` rule); the feature lease and open-task check between tickets (E509, E510); one-ticket lanes (behave as today).
- The conductor SOP (lane e501); the `fanout.mjs render` CLI (no new flag); the integrator's send-back handling after a lane's last report (unchanged).
- Release bookkeeping (version, CHANGELOG, backlog done-mark) — release-engineer, post-PASS.

## Dependencies / Prerequisites

- E506 and E507 are merged into the base `a4a9c172` (E507's `OSASCRIPT_TIMEOUT_MS` and E506's rotation section are present).
- No design file (mode no-design); no external references (Resource Audit: the ticket names only repo paths).
- Batch lane: no human approval is awaited; the cut is approved by manifest tier after the integrator's mailbox pre-review.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E508-01a | qa-engineer: write S1–S11 as tests (red except S8, S11) with the backwards-compatible harness extension, capturing the S8 plain-render baseline before any code change; expected-red list | none | 3 | `test/e508-fresh-session.test.mjs`、`test/fixtures/e508/**`、`test/fixtures/e443b/**` | — |
| T-E508-01b | qa-engineer: re-baseline S12–S14 (e425 AC1, e443b-served-text A2-19, e443b-scheduling A2-27; titles unchanged) | none | 3 | `test/e425-stop-ticket-batch.test.mjs`、`test/e443b-served-text.test.mjs`、`test/e443b-scheduling.test.mjs` | — |
| T-E508-02 | sr-engineer: render skip list in the batch render (Build contract 1) and rebuild its dist | T-E508-01a, T-E508-01b | 3 | `tools/fanout-manifest.ts`、`dist/tools/fanout-manifest.*` | — |
| T-E508-03 | sr-engineer: launcher per-ticket sessions — optional session list, report floor, next-ticket transition, finished rule, filtered resume (Build contract 2–6) and rebuild its dist | T-E508-02 | 3 | `tools/lane-launch.ts`、`dist/tools/lane-launch.*` | — |
| T-E508-04 | sr-engineer: lane protocol §3 / *怎麼停* / §5 rule 3 / §6 and integrator SOP Lifecycle row 4 / launcher sentence / 5a per Copy / Strings | T-E508-01a, T-E508-01b | 2 | `docs/lane-protocol.md`、`content/skill-integrator.md` | — |
