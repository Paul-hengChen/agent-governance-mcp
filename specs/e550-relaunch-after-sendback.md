# e550-relaunch-after-sendback

## Problem Statement
A batch lane's session ends as soon as it sends its final report (`docs/lane-protocol.md` §3 *批次 lane*, §5 rule 3, §6), and the lane launcher then records the lane `finished` (`tools/lane-launch.ts`, `probeFinished` → `observe`). The integrator verifies the report afterwards (`content/skill-integrator.md` Stage 5a) through the CI run on the pushed lane branch. When that run is red, its send-back (`type: reply`) lands in the lane's `to-lane.md`, but nothing reads it. The session has stopped watching, and the launcher never acts on a `finished` lane. In the e548 case the send-back sat unread for about an hour, until the idle window was woken from outside. After this change the integrator re-runs the launcher with an option that names the lane. The launcher checks that the integrator's latest answer to that final report is a `type: reply`, closes the lane's old window, and starts a new session in the same worktree with the recorded base, its prompt pointing at that reply. A `type: close` restarts nothing. The rules say so, and they say the integrator need not ask a human to wake the lane.

## User Stories
- As an integrator whose CI check on a batch lane's final report is red, I want to give the lane a new session from my own session, so that the send-back is acted on without a human typing into the lane's idle window.
- As a batch lane session started after a send-back, I want my prompt to name the reply I must act on, so that I fix what the integrator asked and report again instead of starting the ticket over.
- As an integrator who closed a lane's final report, I want a relaunch attempt to be refused, so that a finished lane never gets a session it does not need.

## Acceptance Criteria
Ticket: docs/tickets/E550.md

- S1: A send-back after the final report starts a new session.
- S2: A `close` does not restart the lane.
- S3: The rules say what the lane and the integrator do.
- S4 (`## Added during build`): The lane protocol carries the send-back bullet. It is command-verified, because a test never reads `docs/lane-protocol.md` (ticket format, *Tests never read documents*).
- S5 (`## Added during build`): The launcher's usage line and script header name `--relaunch`. This is a re-baseline of `test/e465-config.test.mjs`.

Every scenario carries its own verification line in the ticket file. code-reviewer runs S4's command verbatim. S1, S2, S3 and S5 are automated tests that qa-engineer writes.

### Mechanism (fixed at the cut; the lane row's 範圍切線 chose "the integrator re-runs the launcher with an option naming the lane")
- **Option**: `node scripts/lane-launch.mjs <manifest> --relaunch <lane>`. `--relaunch` takes exactly one value, a lane id. It may be combined with `--wake-weekly`. Combined with `--close-finished`, given twice, or given without a value (including a value that starts with `-`), it is a usage error: exit 2, the usage line, no seam called. The manifest stays the first argument, as today.
- **Run order**: manifest refusals, host refusals, the lock (`refusedBusy` when another run holds it) and the launch-state read are unchanged. In `LaunchRun.run()`, after the first `observe` pass (so a lane whose final report arrived since the last run is marked `finished` first), the relaunch step runs. A relaunch refusal prints `lane-launch: refused — <reason>` on stderr and exits 1. Nothing is opened or closed and the launch state is not written. After a successful relaunch the run continues exactly as a plain run does: wake, wave pick, fill, poll. The exit rule is unchanged: the run exits 0 when no lane of the wave is running (`OUT.exit`). The relaunched lane is `running`, so the run polls it until it reports again.
- **Checks, in this order (the first that fails is the refusal)**:
  1. The lane is a dispatchable lane of the manifest.
  2. Its launch record exists and its status is `finished`.
  3. The manifest's mailbox resolves (`resolveMailboxHeader`).
  4. The lane's worktree (`resolveWorktree` of the manifest row) exists.
  5. None of the lane's tickets in the worktree is `stopped — …`. Resuming a stopped ticket after a ruling is E552.
  6. `<mailbox>/<lane>/to-integrator.md` has at least one `type: report` message. The last one is the *final report*. Its number `<n>` is its `seq:` header when that is an integer, else its 1-based position among the file's messages.
  7. In `<mailbox>/<lane>/to-lane.md` (parsed with `parseMailboxMessages`), take the messages whose `re:` holds `to-integrator#<n>` not followed by a digit and whose `type` is `reply` or `close`. The last of them decides. `reply` → relaunch. `close` → the close refusal. None → the no-reply refusal. A reply to an earlier report never counts, so after the relaunched session reports again, a new relaunch needs a new reply.
- **Relaunch**: first the shared `closeWindow` on the record's `windowId` (a window already gone counts as closed). If it is not closed → refusal, and no new window. Then the prompt is rendered as `resume` renders it: `renderPrompt(m, lane, { batch: true, base: rec.baseSha, primary })`. Settled tickets are left out while at least one ticket is left, and with none left (the usual case) every ticket is listed. The send-back paragraph (`e550.prompt`) follows after one blank line. Then `session(...)` with the record's `wave` and `baseSha` and the lane's worktree, and the output line `e550.relaunched`. The new record is `running`, with `reportFloor` = the report count at the start (as `session` sets it), and carries `relaunch: { toLane: <seq of the reply>, report: <n> }`.
- **Finishing again**: in `probeFinished`, for a one-ticket lane whose record carries `relaunch`, only the reports after the record's `reportFloor` count for the `lane report` signal. The old final report must not finish the lane at the next `observe`. The multi-ticket path already counts only reports above the floor and is unchanged. A record without `relaunch` behaves exactly as today.
- **Launch-state compatibility**: `relaunch` is optional. `isRecord` accepts its absence, or an object with two integer fields `toLane` and `report`. A state file written before this change still loads, and `LAUNCH_STATE_VERSION` stays `1`.
- **Window gone after a relaunch**: `resume` of a record that carries `relaunch` appends the same send-back paragraph, rebuilt from the record (so the prompt is byte-identical), and carries `relaunch` into the new record.

### Proof notes for code-reviewer
- S1 and S2 tests drive `runLaneLaunchCli` / `runLaneLaunch` through the existing seams (stand-in `WindowDriver`, fake clock, temp primary + worktree + mailbox, a pre-written launch state recording the lane `finished`), as `test/e508-fresh-session.test.mjs` does. S1 asserts that the opened command is `launchCommand(<lane worktree>, <lane>)`, and that the prompt sent is byte-equal to `renderPrompt(m, lane, { batch: true, base: <recorded baseSha>, primary })` + `"\n\n"` + the `e550.prompt` text with the placeholders filled. It also asserts that the record is `running` with the recorded `baseSha`, that the old window got `closeWindow` before the new one opened, and that the stdout line is `e550.relaunched`. S2 asserts exit 1, the close refusal, no window opened or closed, and the record still `finished` (state file byte-unchanged).
- S3's test reads `content/skill-integrator.md` (a `content/` file, so not a document) and asserts that `e550.sop` occurs exactly once, as its own paragraph inside `### 5a.`. For `docs/lane-protocol.md` it holds `e550.lp` as a frozen literal (the e443b `lpS3` / e425 `C-LP2` pattern) and checks the literal's statements. The document itself is checked by S4's command.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| e550.usage | `usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished \| --relaunch <lane>]` (`LANE_LAUNCH_USAGE`; `\|` is the table escape of one plain pipe character) | authored-here — extends the existing usage line by one alternative |
| e550.header-usage | `// Usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished \| --relaunch <lane>]` (`scripts/lane-launch.mjs` line 5, replacing today's line; `\|` as above) | authored-here — mirrors `e550.usage` |
| e550.header-relaunch | `// --relaunch <lane> gives a finished lane a new session in its worktree when the integrator's latest answer to its last report is a type: reply, then runs as usual.` (a new line 7 of `scripts/lane-launch.mjs`, after the unchanged `--wake-weekly … --close-finished …` line) | authored-here |
| e550.relaunched | `relaunched <lane> — window <id> (send-back to-lane#<seq>)` (stdout) | authored-here — same shape as `OUT.resumed` / `OUT.nextTicket` |
| e550.ref-unknown | `--relaunch names <lane>, which is not a lane of the manifest` | authored-here |
| e550.ref-not-finished | `<lane> is not recorded finished (launch status: <status>)`; `<status>` is `none` when no record exists | authored-here |
| e550.ref-no-mailbox | `the manifest names no mailbox for <lane>` | authored-here |
| e550.ref-no-worktree | `<lane>'s worktree <path> does not exist` | authored-here |
| e550.ref-stopped | `<lane> has a stopped ticket; --relaunch restarts only a lane whose tickets are all done` | authored-here — scope boundary with E552 (manifest lane row 範圍切線) |
| e550.ref-no-report | `<lane> has sent no type: report to to-integrator.md` | authored-here |
| e550.ref-no-reply | `the integrator has not answered <lane>'s last report (to-integrator#<n>) with type: reply` | authored-here |
| e550.ref-closed | `the integrator closed <lane>'s last report (to-integrator#<n>); a close does not restart the lane` | authored-here — S2 |
| e550.ref-not-closed | `<lane>'s old window <id> did not close; close it and re-run` | authored-here — same rule as `nextTicket`: two sessions never share a worktree |
| e550.prompt | `退回：整合者在 <to-lane.md 的絕對路徑> 第 <seq> 則（type: reply，re: to-integrator#<n>）退回了這條 lane 的收工回報。這個 session 只處理這則退回：先 tw_get_state，讀那則訊息，照它修正並 commit，再照 lane protocol §6 送一份收工回報，然後結束 session，不等 close。` (one line, after the rendered batch prompt and one blank line) | authored-here — same language as `WAKE_LINE` and the batch prompt template |
| e550.sop | `**Send-back after a batch lane's final report**: the lane's session has ended and the launcher records the lane `finished`, so nothing reads that send-back until the lane gets a new session — you give it one, and need not ask the human to wake the lane. Send the send-back as `type: reply` with `re:` naming that report (`to-integrator#<n>`), then run `node <agc install>/scripts/lane-launch.mjs <manifest> --relaunch <lane>` as a background process: it closes the lane's old window, starts a new session in the same worktree with the base it recorded for the lane, the prompt pointing at your reply, and polls the lane until it reports again. A `type: close` on that report restarts nothing. While another launcher run is active, `--relaunch` is refused; run it again once that run exits.` (its own paragraph in `content/skill-integrator.md` `### 5a.`, directly after the `Pass → …` line, one blank line each side; inner backticks as written) | docs/tickets/E550.md S3 |
| e550.lp | `- **收工後的退回**：批次 lane 送出最後一份回報、啟動器把它記成結束之後，session 已經結束，沒有人在看 `to-lane.md`。整合者對那份回報的退回（`type: reply`，`re:` 指向那份回報）會讓這條 lane 重新拿到 session：整合者帶 `--relaunch <lane>` 重跑啟動器，啟動器先關掉舊視窗，在同一個 worktree、用記錄的 base 開新的 session，prompt 指向那則 reply；整合者不必請人類叫醒 lane。新 session 讀那則 reply、照它修正並 commit，再送一份收工回報（§6），然後結束 session，不等 `close`。整合者對那份回報回 `close` 不會重開 lane。` (a new bullet in `docs/lane-protocol.md` §3 *批次 lane*, directly after the `**一張票一個 session**` bullet; inner backticks as written) | docs/tickets/E550.md S3 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Resuming a stopped ticket after a ruling (E552, wave 2). `--relaunch` refuses a lane with any `stopped — …` ticket (`e550.ref-stopped`).
- The launcher noticing a send-back on its own while it polls, or waiting on after every lane of the wave is `finished`. The exit rule (`OUT.exit` when no lane of the wave is running) stays as it is (lane row 範圍切線, 保持不動).
- Any change to existing launcher output strings (`OUT.*`, `FinishedHow`), the plain resume prompt, the Stage 3 **Lane launcher** paragraph, the 5a `Pass → …` line, `docs/lane-protocol.md` §5 rule 3 and §6. The new text is added as one new 5a paragraph and one new §3 bullet, so the six re-baseline-only pins in the manifest's 讀者測試 other than `test/e465-config.test.mjs` stay green (confirmed on a scratch copy, see the PM probe).
- Every file outside the lane row's 擁有 cell.
- Release bookkeeping (version, CHANGELOG, backlog done-marking): release-engineer, post-PASS.

## Dependencies / Prerequisites
None blocking. There is no design file (mode = no-design), so Visual Structural Assertions are omitted. Resource Audit: the ticket and the manifest cite only repository paths, with no URL, Figma or tracker link, so there are zero external references. Fan-out manifest: `specs/fanout-resume-stopped-ticket.md`, lane e550, wave 1. This lane owns `content/skill-integrator.md` for the wave. `tools/lane-launch.ts` compiles to the tracked `dist/tools/lane-launch.{js,d.ts,js.map,d.ts.map}`, which the lane commits after `npm run build`.

Chain (manifest "交給 lane 的 PM"): the v5 chain. qa-engineer writes the tests first and writes `qa_reports/expected-red_e550-relaunch-after-sendback.txt`. sr-engineer implements and does not change qa-engineer's tests. code-reviewer judges, runs S4's command, writes PASS and calls `tw_complete_task`. There is no `chain_path` field and no `git commit --amend`. Before the final report, grep the evidence files for absolute paths, and run `node scripts/lane-status.mjs --lanes e550`.

PM probe: see `## PM probe` below.

## PM probe
Full suite `node scripts/test-lock.mjs -- npm test` on the lane base `f117e401` (current tree) exited 0: 5246 tests, 5243 pass, 0 fail, 3 skipped. The baseline is green, so every red test after qa-engineer's step comes from this lane.

Scratch copy (`git archive HEAD` into a temp directory, never the lane tree) with `e550.sop` and `e550.lp` applied exactly as specified: the 117 test files that mention `skill-integrator`, `lane-protocol` or `integrator` (`node --test` on them) ran 1136 tests, with 1131 pass and 1 fail. The fail is `test/release-staging.test.mjs` *Partition (E66, T-E66-02)*, which runs `git ls-files` and fails only because the scratch copy is not a git repository. It is green in the lane tree and reads neither document. So the doc edits turn no existing test red. S4's command exits 0 on the scratch copy and 1 on the lane tree (red before T-E550-04).

### Expected-red tests (after qa-engineer, before sr-engineer), per file
- `test/e550-relaunch-after-sendback.test.mjs` (new): S1, S2, the refusals, the argv cases and the launch-state compatibility case. Red until T-E550-03.
- `test/e550-rules-text.test.mjs` (new): S3. Red until T-E550-04.
- `test/e465-config.test.mjs`: the S7 usage/header test re-baselined to `e550.usage`, `e550.header-usage` and `e550.header-relaunch` (S5). Red until T-E550-03 (usage) and T-E550-04 (header). The S7 usage-error test keeps its cases and adds none. Its `USAGE` constant takes the new line.
- No other file. The manifest's 讀者測試 listed `test/e443b-served-text.test.mjs`, `test/e466-integrator-sop.test.mjs` + `test/fixtures/e466/integrator-relaunch.expected.md`, `test/e508-fresh-session.test.mjs` and `test/e494-launcher-refusal.test.mjs` as possible re-baselines. This cut edits none of the text they pin (Stage 3 **Lane launcher** line, 5a `Pass → …` line), so they stay green and are not touched. Nothing in the forbidden column goes red. The launcher code change is additive. The new branch runs only under `--relaunch` or for a record that carries `relaunch`, `isRecord` gains one optional field, and no `OUT` string, `FinishedHow` value or exit rule changes. The 14 test files that load `tools/lane-launch.ts` (`e425`, `e443b-scheduling`/`-window`/`-config-ancestry`/`-served-text`, `e465-config`, `e466-prompt`, `e468`, `e473`, `e476`, `e489`, `e495`, `e507`, `lane-paths`) pin no record shape wholesale (no `deepEqual` of a whole record) and no usage line other than `e465-config`'s. So only `test/e465-config.test.mjs` S7 is predicted red outside `test/e550-*`.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E550-01 | qa-engineer: S1, S2, S5. New `test/e550-relaunch-after-sendback.test.mjs`: S1 (reply after the final report → old window closed, new window in the lane worktree, prompt byte-equal to the batch render with the recorded base + `e550.prompt`, record `running` with `relaunch`, `e550.relaunched`, the run then polls the lane until a new lane report finishes it and exits 0); S2 (`close` → exit 1, `e550.ref-closed`, no window, state file unchanged); one case per other refusal; argv usage errors (`--relaunch` without a value, twice, with `--close-finished`); a pre-change state file without `relaunch` still loads; a one-ticket relaunched lane is not finished by its old report. Re-baseline `test/e465-config.test.mjs` S7 per S5. Write `qa_reports/expected-red_e550-relaunch-after-sendback.txt` (both T-E550-01 and T-E550-02 reds). | none | 3 | `test/e550-relaunch-after-sendback.test.mjs`, `test/e465-config.test.mjs` | — |
| T-E550-02 | qa-engineer: S3. New `test/e550-rules-text.test.mjs`: `e550.sop` once in `content/skill-integrator.md` as its own paragraph inside `### 5a.`, with no bare ticket id; `e550.lp` held as a frozen literal whose statements (send-back restarts the session, `--relaunch <lane>`, the same worktree and recorded base, no human wake, `close` does not restart) are asserted. The test never reads `docs/lane-protocol.md`. Fill the S1, S2, S3 and S5 test names into the ticket file's verification lines (ticket bookkeeping). | T-E550-01 | 1 | `test/e550-rules-text.test.mjs` | — |
| T-E550-03 | sr-engineer: S1, S2, S5. `tools/lane-launch.ts`: `--relaunch <lane>` argv parsing and `LANE_LAUNCH_USAGE` (`e550.usage`), the relaunch step in `LaunchRun.run()` (checks 1–7, `closeWindow`, render + `e550.prompt`, `session` with `relaunch`), the `OUT` lines and refusals per Copy / Strings, the `relaunch` record field + `isRecord`, the one-ticket floor rule in `probeFinished`, and `resume` carrying `relaunch`. `npm run build` and commit `dist/tools/lane-launch.*` (four generated files). | T-E550-01 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` | — |
| T-E550-04 | sr-engineer: S3, S4, S5. Insert `e550.sop` into `content/skill-integrator.md` 5a and `e550.lp` into `docs/lane-protocol.md` §3 *批次 lane*, verbatim, at the places Copy / Strings names; the `scripts/lane-launch.mjs` header (`e550.header-usage` replacing line 5, `e550.header-relaunch` as a new line after line 6). Run S4's command and the full suite last. | T-E550-02, T-E550-03 | 3 | `content/skill-integrator.md`, `docs/lane-protocol.md`, `scripts/lane-launch.mjs` | — |

## Scenario → task map
Every scenario has a qa task and an implementation task, and each task fits the `task_size` budget (≤5 files, ≤300 lines). T-E550-03 is the largest: about 150 lines of `tools/lane-launch.ts` plus the four generated `dist/tools/lane-launch.*` files.
- S1, S2 → T-E550-01 + T-E550-03
- S3 → T-E550-02 + T-E550-04
- S4 → T-E550-04 (command-verified; code-reviewer runs it)
- S5 → T-E550-01 (re-baseline) + T-E550-03 (usage line) + T-E550-04 (script header)

## Gate Summary (this cut)
- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: already done by the fan-out manifest. One ticket, serial inside the lane.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none. The ticket leaves the mechanism to the PM, and the lane row's 範圍切線 fixes its kind (re-run the launcher with an option naming the lane; the exit rule stays). The details above follow existing launcher rules: `resume`'s render with the recorded base, `nextTicket`'s close-before-open, and the 5a rule that a send-back's `re:` names the report. Interface names and strings are authored here.
- Cut-Approval: batch lane, manifest tier. This cut has no option for the human to choose and no needs-human-ruling item.

manifest-tier: no option choice, no needs-human-ruling item
