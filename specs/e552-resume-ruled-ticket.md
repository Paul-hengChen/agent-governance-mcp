# e552-resume-ruled-ticket

## Problem Statement
A batch lane stops a ticket that needs a human ruling: it sets the ticket to `stopped — <reason>`, writes the question in `## Open question`, reports and ends its session (`docs/lane-protocol.md` §3 *怎麼停*). The launcher (`tools/lane-launch.ts`) opens sessions only for tickets that are neither `done` nor `stopped — …`, records the lane `finished` once every ticket is settled, and exits when no lane of the wave is running. E550's `--relaunch <lane>` restarts only a lane whose tickets are all done. So when the human rules mid-batch, nothing gives the stopped ticket a session again; the only way is to type into the lane's idle window, which the rules do not define. After this change the integrator records the ruling as a `人類` Decisions row whose `內容` begins `裁決 <ticket id>：`, sends the lane a `type: reply` naming that row, and re-runs the launcher with a new option naming the lane and the ticket. The launcher reads the row from the manifest it was given (the primary checkout's), closes the lane's old window, and starts a new session in the same worktree with the recorded base, its prompt carrying the row's full text and the first step: set the ticket and the lane's `stopped — waiting on <id>` tickets back to `not started` and commit.

## User Stories
- As an integrator who has the human's ruling on a stopped batch ticket, I want to give that ticket a session again from my own session, so that the batch goes on without anyone typing into the lane's idle window.
- As a resumed batch lane session, I want the ruling's full text and my first step in my prompt, so that I act on the recorded ruling (not on mail, not on my worktree's older manifest copy) and put the stopped tickets back in play.
- As an integrator, I want a resume without a recorded ruling refused, so that a lane never restarts on an unrecorded decision.

## Acceptance Criteria
Ticket: docs/tickets/E552.md

- S1: A ruled ticket resumes in a new session.
- S1a: The new session's prompt carries the ruling and the first step.
- S2: No ruling row, no resume.
- S3: Same-lane dependents resume after it.
- S3a: A resume while another launcher run is live is refused.
- S4: The rules say what the integrator and the lane do.
- S5 (`## Added during build`): The lane protocol carries the resume bullet. Command-verified, because a test never reads `docs/lane-protocol.md` (ticket format, *Tests never read documents*).
- S6 (`## Added during build`): The launcher's usage line and script header name the resume option. Re-baseline of `test/e465-config.test.mjs` and `test/e550-relaunch-after-sendback.test.mjs`.
- S7 (`## Added during build`): The integrator's batch-lane and batch-summary sub-bullets allow a recorded ruling. Re-baseline of `test/e425-stop-ticket-batch.test.mjs`.

Every scenario carries its own verification line in the ticket file. code-reviewer runs S5's command verbatim. S1–S4, S6 and S7 are automated tests that qa-engineer writes or re-baselines.

### Mechanism (fixed at the cut; the lane row's 範圍切線 chose "a new option, separate from `--relaunch`", the prompt text appended in `tools/lane-launch.ts` like `withSendBack`)
- **Option**: `node scripts/lane-launch.mjs <manifest> --resume-ruled <lane> <ticket>`. `--resume-ruled` takes exactly two values, a lane id then a ticket id; neither may start with `-`. It may be combined with `--wake-weekly`. Combined with `--close-finished` or `--relaunch`, given twice, or given with fewer than two values, it is a usage error: exit 2, the usage line, no seam called. `--relaunch <lane>` parsing, its errors and its refusal reasons are unchanged (lane row: 保持不動). With no `--resume-ruled`, `parseLaneLaunchArgv` returns exactly what it returns today (no new key).
- **Run order**: manifest refusals, host refusals, the lock (`refusedBusy` when another run holds it — S3a, the existing busy reason, no new string) and the launch-state read are unchanged. In `LaunchRun.run()`, after the first `observe` pass, the resume step runs in the same place as the relaunch step (they never both run). A refusal prints `lane-launch: refused — <reason>` on stderr and exits 1; nothing is opened or closed and the launch state is not written. After a successful resume the run continues exactly as a plain run does (wake, wave pick, fill, poll); the exit rule (`OUT.exit` when no lane of the wave is running) is unchanged. The resumed lane is `running`, so the run polls it; a multi-ticket lane's next ticket (S3) gets its session through the existing `nextTicket` path, with no second resume.
- **Checks, in this order (the first that fails is the refusal)**:
  1. The lane is a dispatchable lane of the manifest (`e552.ref-unknown`).
  2. The ticket is one of the lane's `票` ids (`e552.ref-not-ticket`).
  3. The lane's launch record exists and its status is `finished` (`e550.ref-not-finished`, reused verbatim).
  4. The lane's worktree exists (`e550.ref-no-worktree`, reused verbatim).
  5. The ticket's status in the worktree is `stopped — <reason>` and does not begin `stopped — waiting on ` (`e552.ref-not-stopped`; `<status>` is `none` when the ticket file has no status).
  6. The manifest (the file the run was given, `ctx.manifestPath`, which the integrator runs from the primary checkout) has a Decisions row with `裁決者` = `人類` whose `內容` starts with `裁決 <ticket>：` (U+FF1A after the id, so the id matches as a whole token: `裁決 E5521：` and `裁決 E55：` do not name `E552`). When several rows match, the last one in table order is used. None → `e552.ref-no-ruling`. Mail is never read: a `type: reply` in `to-lane.md` without such a row resumes nothing (S2).
- **Resume**: first the shared `closeWindow` on the record's `windowId` (a window already gone counts as closed). Not closed → `e550.ref-not-closed` (reused verbatim), and no new window. Then the listed tickets: every `票` id except those that are `done` and those `stopped — …` other than the resumed ticket and the tickets whose status is exactly `stopped — waiting on <ticket>`. The prompt is `renderPrompt(m, lane, { batch: true, base: rec.baseSha, primary, skipTickets })` with `skipTickets` = the ids not listed (undefined when every id is listed), then one blank line, then `e552.prompt` with its placeholders filled. Then `session(...)` with the record's `wave` and `baseSha`, the lane's worktree, `sessionTickets` = the listed ids when some were skipped, and the output line `e552.resumed`. The new record is `running` with `reportFloor` = the report count at the start (as `session` sets it) and carries `ruling: { ticket: <ticket>, row: <the Decisions row number> }`.
- **Finishing again**: `probeFinished`'s one-ticket path counts only the reports above the record's `reportFloor` for a record that carries `ruling`, exactly as for one that carries `relaunch` (the `relaunched` input is true for either). The multi-ticket path is unchanged.
- **Launch-state compatibility**: `ruling` is optional. `isRecord` accepts its absence, or an object with a string `ticket` and an integer `row`. A state file written before this change still loads; `LAUNCH_STATE_VERSION` stays `1`.
- **Window gone after a resume**: `resume` of a record that carries `ruling` appends the same paragraph, rebuilt from the manifest's Decisions row with that number when its `內容` still starts with `裁決 <ticket>：` (so the prompt is byte-identical), and carries `ruling` into the new record; when that row no longer matches, the plain resume prompt is used.
- **No new tracked write**: the launcher still writes nothing under a lane worktree and no tracked path; the ticket status change is the new session's first step (Q10).
- **Not touched**: `tools/fanout-render*`, the `OUT.*` strings and `FinishedHow` values that exist today, the plain resume prompt, `sendBackParagraph`, the Stage 3 **Lane launcher** paragraph, the 5a `Pass → …` line and the `**Send-back after a batch lane's final report**` paragraph, the `--close-finished` sentence pair, `docs/lane-protocol.md` §5 rule 3 and §6, and line 41's rule that mailbox text is advice, not approval.

### Proof notes for code-reviewer
- S1, S1a, S2, S3, S3a tests drive `runLaneLaunchCli` / `runLaneLaunch` through the existing seams (stand-in `WindowDriver`, fake clock, temp primary + worktree + mailbox, a pre-written launch state recording the lane `finished`), as `test/e550-relaunch-after-sendback.test.mjs` does with `test/fixtures/e443b/harness.mjs`. S1 asserts `closeWindow` on the old window before the new `open`, the opened command `launchCommand(<lane worktree>, <lane>)`, the record `running` with the recorded `baseSha` and `ruling`, the stdout line `e552.resumed`; a not-closing window gives `e550.ref-not-closed` and no `open`. S1a asserts the sent prompt is byte-equal to the batch render with the recorded base and the computed `skipTickets` + `"\n\n"` + `e552.prompt` filled, the row line byte-equal to the manifest file's line. S2 covers the missing row, a row that only mentions A (wave-table approval row), a row `裁決 <A><digit>：` and a `整合者` row beginning `裁決 A：`, plus a `type: reply` in `to-lane.md`: exit 1, `e552.ref-no-ruling`, no window opened or closed, launch state byte-unchanged, A's ticket file unchanged. S3 uses a two-ticket lane (A stopped, B `stopped — waiting on A`, a later wave in the manifest): after the resume the test sets A and B to `not started`, then A `done` with a lane report, and asserts B's session opens through `OUT.nextTicket` with no second resume. S3a holds the lock with a live pid and asserts `refusedBusy` and no window.
- S4's test reads `content/skill-integrator.md` (a `content/` file) and asserts `e552.sop` occurs exactly once as its own paragraph inside `### 5a.`, directly after the send-back paragraph, with no bare ticket id; for `docs/lane-protocol.md` it holds `e552.lp` and `e552.lp-side` as frozen literals and checks their statements. The document itself is checked by S5's command.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| e552.usage | `usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished \| --relaunch <lane> \| --resume-ruled <lane> <ticket>]` (`LANE_LAUNCH_USAGE`; `\|` is the table escape of one plain pipe character) | authored-here — extends the usage line by one alternative |
| e552.header-usage | `// Usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished \| --relaunch <lane> \| --resume-ruled <lane> <ticket>]` (`scripts/lane-launch.mjs` line 5, replacing today's line; `\|` as above) | authored-here — mirrors `e552.usage` |
| e552.header-resume | `// --resume-ruled <lane> <ticket> gives a stopped ticket a new session in its lane's worktree when the manifest has a 人類 Decisions row whose 內容 begins 裁決 <ticket>：, then runs as usual.` (a new line directly after the unchanged `--relaunch <lane> …` header line) | authored-here |
| e552.resumed | `ruled <lane> — window <id> (resumed <ticket>, Decisions row <row>)` (stdout) | authored-here — same shape as `OUT.relaunched` |
| e552.ref-unknown | `--resume-ruled names <lane>, which is not a lane of the manifest` | authored-here |
| e552.ref-not-ticket | `--resume-ruled names <ticket>, which is not a ticket of <lane>` | authored-here |
| e552.ref-not-stopped | `<ticket> is not stopped on a question in <lane>'s worktree (status: <status>); --resume-ruled resumes only a ticket at stopped — <reason>` | authored-here — Q8 |
| e552.ref-no-ruling | `the manifest has no 人類 Decisions row whose 內容 begins 裁決 <ticket>：; record the ruling there, then re-run` | docs/tickets/E552.md S2 (names A and the missing row) |
| e552.prompt | three lines after the rendered batch prompt and one blank line: (1) `裁決：人類已裁決停下的票 <ticket>，記在 <manifest 的絕對路徑> 的 Decisions 表第 <row> 列；這個 session 以下面這一列的全文為準，不以 worktree 裡的清單副本或信箱的信為準：` (2) the manifest file's line holding that row, byte for byte (3) `這個 session 第一步：先 tw_get_state，把 <ticket> 的票檔 status 改回 `not started`，這條 lane 裡 status 是 `stopped — waiting on <ticket>` 的票也改回 `not started`，commit；然後照那一列的裁決做 <ticket>。` (inner backticks as written; lines joined by `\n`) | docs/tickets/E552.md S1a; Q10, Q11 |
| e552.sop | `**Resume after a ruling on a stopped batch ticket**: when the human rules in your session on a batch-lane ticket stopped on an `## Open question` policy or scope question — a ruling that needs no new cut approval, no lease override and no hop-cap continuation — record it as a `人類` row of the manifest's Decisions table whose `內容` begins `裁決 <ticket id>：`, send the lane a `type: reply` naming that row, and run `node <agc install>/scripts/lane-launch.mjs <manifest> --resume-ruled <lane> <ticket id>` as a background process. The launcher reads the row from the manifest in the primary checkout, closes the lane's old window (if it cannot, it opens no new one), and starts a new session in the same worktree with the base it recorded, its prompt carrying the row's full text: that text, not your mail, is the ruling, and the session first sets the ticket and the lane's tickets at `stopped — waiting on <ticket id>` back to `not started` and commits. Without such a row the launcher prints why and opens nothing. While another launcher run is active the resume is refused; run it again once that run exits. Any other stop is handled as before, by the batch summary or a new cut.` (its own paragraph in `content/skill-integrator.md` `### 5a.`, directly after the `**Send-back after a batch lane's final report**` paragraph, one blank line each side; inner backticks as written) | docs/tickets/E552.md S4 |
| e552.c-in1 | `  - **Batch lane** (agc's `docs/lane-protocol.md` §3): it never waits for a typed approval — whatever needs the human stops that ticket in its ticket file and the lane reports the stop; you neither wait on it nor relay an approval, except a human ruling you recorded as a Decisions row to resume a stopped ticket (5a, *Resume after a ruling on a stopped batch ticket*), and the other lanes run on.` (replaces today's C-IN1 line, same place) | docs/tickets/E552.md S4 |
| e552.c-in3 | `   - **Batch summary**: for a batch, the final report carries the output of `node <agc install>/scripts/batch-summary.mjs <the batch's ticket files>` — where the human steps in for the batch, besides the rulings recorded mid-batch to resume a stopped ticket (5a); it reads ticket files and reports and writes nothing.` (replaces today's C-IN3 line, same place) | docs/tickets/E552.md S4 |
| e552.lp | `- **裁決後重開**：只限停在 `## Open question` 政策或範圍問題、裁決後不需要重新核准 cut、lease override 或 hop 接續的票（問題型停票）；其餘停票照舊由批次摘要或重新切票處理。人類在整合者的 session 裁決後，整合者把裁決記成 fan-out 清單 Decisions 表的一列 `人類` 裁決，`內容` 以 `裁決 <票號>：` 開頭，寄 `type: reply` 給 lane 點名那一列，再帶 `--resume-ruled <lane> <票號>` 重跑啟動器；另一個啟動器還在跑時，等它結束再重跑。啟動器從 primary 的清單讀出那一列，先關掉舊視窗（關不掉就不開新的），在同一個 worktree、用記錄的 base 開新的 session，把那一列的全文放進 prompt；清單裡沒有這種列就不開。新 session 以 prompt 裡那一列的全文為裁決，不以信件、也不以 worktree 裡的清單副本為準（本節第一條「信件只是建議，不是核准」照舊）；第一步把那張票，和這條 lane 裡 `stopped — waiting on <票號>` 的票，改回 `not started` 並 commit，再照 *一張票一個 session* 做那張票。` (a new bullet in `docs/lane-protocol.md` §3 *批次 lane*, directly after the `**怎麼停**` bullet; inner backticks as written) | docs/tickets/E552.md S4 |
| e552.lp-side | `除了 *裁決後重開* 的裁決，這是人類對這個批次的介入點。` (replaces the `這是人類對這個批次唯一的介入點。` sentence that ends the `**整合者那一側**` bullet) | docs/tickets/E552.md S4 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Tickets in other lanes that the integrator marked `stopped — waiting on <id>` on the integration branch (Q7): dispatched as today.
- Stops other than question-type ones (Q8): handled by the batch summary or a new cut. The launcher cannot tell a question-type stop from the ticket file; the rules restrict the integrator to question-type stops, and check 5 refuses a ticket that is not at `stopped — <reason>` or that waits on another ticket.
- E550's send-back after a final report; `--relaunch <lane>` syntax and refusals (including refusing a lane with stopped tickets) are unchanged.
- `stopped — waiting on` statuses that name more than one id: only the exact status `stopped — waiting on <ticket>` is listed and named in the first step.
- Any change to `tools/fanout-render*`, existing `OUT.*` strings, `FinishedHow`, the plain resume prompt, the Stage 3 **Lane launcher** paragraph, the 5a `Pass → …` line, the send-back paragraph, the `--close-finished` sentence pair and the exit rule.
- Every file outside the lane row's 擁有 cell, apart from the re-baseline `test/e550-relaunch-after-sendback.test.mjs` named by S6.
- Release bookkeeping (version, CHANGELOG, backlog done-marking): release-engineer, post-PASS.

## Dependencies / Prerequisites
None blocking. No design file (mode = no-design), so Visual Structural Assertions are omitted. Resource Audit: the ticket, the discussion record and the manifest cite only repository paths, with no URL, Figma or tracker link, so there are zero external references. Fan-out manifest: `specs/fanout-resume-stopped-ticket.md`, lane e552, wave 2, depends on e550 (merged into `main` via PR #325). This lane owns `content/skill-integrator.md` for the wave. `tools/lane-launch.ts` compiles to the tracked `dist/tools/lane-launch.{js,d.ts,js.map,d.ts.map}`, which the lane commits after `npm run build`.

Decisions taken at the cut (interface details the scenarios leave open, recorded in the ticket's `## Decisions made during the work`): the option name and two-value syntax; reuse of E550's not-finished, no-worktree and not-closed refusal strings; the last matching ruling row wins; the row's "full text" is the manifest file's line holding the row; only the exact `stopped — waiting on <ticket>` status is resumed with it; the launch record must be `finished` (a lane still running another ticket's session is resumed after that run exits, as S3a's rule already requires).

Chain (manifest 《交給 lane 的 PM》): the v5 chain. qa-engineer writes or re-baselines the tests first and writes `qa_reports/expected-red_e552-resume-ruled-ticket.txt`. sr-engineer implements and does not change qa-engineer's tests. code-reviewer judges, runs S5's command, writes PASS and calls `tw_complete_task`. No `chain_path` field, no `git commit --amend`. Before the final report, grep the evidence files for absolute paths and run `node scripts/lane-status.mjs --lanes e552`.

## PM probe
Full suite `node scripts/test-lock.mjs -- npm test` on the lane base `3eaab899` (current tree) exited 0: 5262 tests, 5259 pass, 0 fail, 3 skipped. The baseline is green, so every red after qa-engineer's step comes from this lane.

Scratch copy (`git archive HEAD` into a temp directory, never the lane tree) with `e552.sop`, `e552.c-in1`, `e552.c-in3`, `e552.lp` and `e552.lp-side` applied exactly as specified: the 120 test files that mention `skill-integrator`, `lane-protocol` or `integrator` ran 1157 tests, 1150 pass, 3 fail, 4 skipped. The fails: `test/e425-stop-ticket-batch.test.mjs` AC4 and AC14 (the C-IN1 / C-IN3 pins, S7's re-baseline) and `test/release-staging.test.mjs` *Partition (E66, T-E66-02)*, which fails only because the scratch copy is not a git repository (green in the lane tree, reads neither document). S5's command exits 0 on the scratch copy and 1 on the lane tree (red before T-E552-04).

Predicted reds after qa-engineer, before sr-engineer, per file:
- `test/e552-resume-ruled-ticket.test.mjs` (new): S1, S1a, S2, S3, S3a, argv cases, launch-state compatibility. Red until T-E552-03.
- `test/e552-rules-text.test.mjs` (new): S4. Red until T-E552-04.
- `test/e465-config.test.mjs`: S7 usage/header test re-baselined to `e552.usage`, `e552.header-usage`, `e552.header-resume` (S6). Red until T-E552-03 (usage) and T-E552-04 (header).
- `test/e550-relaunch-after-sendback.test.mjs`: the `USAGE` constant at :51 re-baselined to `e552.usage` (S6); every test that prints the usage line. Red until T-E552-03.
- `test/e425-stop-ticket-batch.test.mjs`: C-IN1 and C-IN3 frozen literals re-baselined to `e552.c-in1` / `e552.c-in3` (S7); AC4 and AC14. Red until T-E552-04.
- No other file. The launcher change is additive: the new branch runs only under `--resume-ruled` or for a record that carries `ruling`; `isRecord` gains one optional field; no existing `OUT` string, `FinishedHow` value, argv result or exit rule changes. The pins of the Stage 3 launcher paragraph (`e443b-served-text`, `e466-integrator-sop` + fixture, `e494`, `e491`, `e492`, `e508`) and of the send-back paragraph (`e550-rules-text`) cover text this cut does not edit.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E552-01 | qa-engineer: S1, S1a, S2, S3, S3a, S6. New `test/e552-resume-ruled-ticket.test.mjs` (S1 close-before-open + not-closed case, S1a byte-equal prompt, S2 no-row variants + reply-only mail, S3 two-ticket lane B after A done, S3a busy lock, argv usage errors, pre-change state file loads, one-ticket resumed lane not finished by an old report). Re-baseline `test/e465-config.test.mjs` S7 and `test/e550-relaunch-after-sendback.test.mjs` :51 to `e552.usage` / header lines. Write `qa_reports/expected-red_e552-resume-ruled-ticket.txt` (T-E552-01 and T-E552-02 reds). | none | 3 | `test/e552-resume-ruled-ticket.test.mjs`, `test/e465-config.test.mjs`, `test/e550-relaunch-after-sendback.test.mjs` | — |
| T-E552-02 | qa-engineer: S4, S7. New `test/e552-rules-text.test.mjs`: `e552.sop` once in `content/skill-integrator.md` as its own 5a paragraph directly after the send-back paragraph, no bare ticket id, served verbatim; `e552.lp` / `e552.lp-side` as frozen literals with their S4 statements asserted. Re-baseline `test/e425-stop-ticket-batch.test.mjs` C-IN1 / C-IN3 to `e552.c-in1` / `e552.c-in3`. Fill the scenario verification lines in the ticket file (bookkeeping). | T-E552-01 | 2 | `test/e552-rules-text.test.mjs`, `test/e425-stop-ticket-batch.test.mjs` | — |
| T-E552-03 | sr-engineer: S1, S1a, S2, S3, S3a, S6. `tools/lane-launch.ts`: `--resume-ruled <lane> <ticket>` argv + `LANE_LAUNCH_USAGE` (`e552.usage`), the resume step in `LaunchRun.run()` (checks 1–6, `closeWindow`, render + `e552.prompt`, `session` with `ruling`), the `OUT` lines and refusals per Copy / Strings, the `ruling` record field + `isRecord`, `probeFinished`'s `relaunched` input for `ruling`, `resume` carrying `ruling`. `npm run build` and commit `dist/tools/lane-launch.*`. | T-E552-01 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` | — |
| T-E552-04 | sr-engineer: S4, S5, S6, S7. Insert `e552.sop` into `content/skill-integrator.md` 5a; replace C-IN1 / C-IN3 with `e552.c-in1` / `e552.c-in3`; insert `e552.lp` and apply `e552.lp-side` in `docs/lane-protocol.md` §3 *批次 lane*; `scripts/lane-launch.mjs` header (`e552.header-usage` on line 5, `e552.header-resume` after the `--relaunch` line). Run S5's command and the full suite last. | T-E552-02, T-E552-03 | 3 | `content/skill-integrator.md`, `docs/lane-protocol.md`, `scripts/lane-launch.mjs` | — |

## Scenario → task map
Every scenario has a qa task and an implementation task; each task fits the `task_size` budget (≤5 files, ≤300 lines). T-E552-03 is the largest: about 120 lines of `tools/lane-launch.ts` plus the four generated `dist/tools/lane-launch.*` files.
- S1, S1a, S2, S3, S3a → T-E552-01 + T-E552-03
- S4 → T-E552-02 + T-E552-04
- S5 → T-E552-04 (command-verified; code-reviewer runs it)
- S6 → T-E552-01 (re-baseline) + T-E552-03 (usage line) + T-E552-04 (script header)
- S7 → T-E552-02 (re-baseline) + T-E552-04 (C-IN1 / C-IN3 text)

## Gate Summary (this cut)
- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: already done by the fan-out manifest. One ticket, serial inside the lane.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none. The ticket and rulings Q1–Q11 fix the behaviour; the lane row's 範圍切線 fixes the mechanism's kind (a new option separate from `--relaunch`, the text appended in `tools/lane-launch.ts`). The option name, strings and the decisions listed under Dependencies are interface details, authored here.
- Cut-Approval: batch lane, manifest tier. This cut has no option for the human to choose and no needs-human-ruling item.

manifest-tier: no option choice, no needs-human-ruling item
