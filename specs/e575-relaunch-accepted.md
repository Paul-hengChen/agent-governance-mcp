# e575-relaunch-accepted

## Problem Statement
A batch-lane ticket with a device-or-person scenario stops at `stopped — awaiting manual verification` after
code-reviewer PASS (`docs/lane-protocol.md:69`). Once the human has accepted it, nothing sets its status to `done`:
`--relaunch <lane>` refuses any lane with a stopped ticket (`tools/lane-launch.ts:783`, text `refRelaunchStopped` at
`:115`) and requires the last report to be answered by a `type: reply` (`:784-788`); `--resume-ruled` accepts only a
question stop (`isQuestionStop`, `:360`; `isStopped` at `:358`) and its session resets the ticket to `not started` and
rebuilds it (`docs/lane-protocol.md:68`). This feature lets `--relaunch` restart such a lane once every stopped ticket
in it is accepted by a `人類` Decisions row, with a session that only marks those tickets `done`, commits and reports
(rulings R5, R12, R13, R14 of `docs/discussions/2026-12-12-wave1-observations.md`).

## User Stories
- As the integrator, I want `--relaunch <lane>` to restart a lane whose stopped tickets the human accepted, so that the accepted tickets reach `done` without a lane window left open by hand.
- As the human, I want an acceptance recorded once as a `人類` Decisions row to be the session's sole basis, so that a mailbox `close` on the old report does not block it.
- As a lane maintainer, I want every other stopped lane to keep today's refusal, so that acceptance never smuggles an unanswered question back into a build.

## Acceptance Criteria
Ticket: docs/tickets/E575.md

Scenarios: S1, S2, S3, S4, S5, S6 (no `## Added during build` scenarios at cut time).

### Implementation surfaces (verified against the code at the lane base `66d6216c`)

| scenario | surface | current code / text | change |
|---|---|---|---|
| S1, S2, S3, S4 | `tools/lane-launch.ts` `relaunch()` `:773-799` | `:783` `if (anyTicketStopped(statuses)) return OUT.refRelaunchStopped(laneId);` then `:784-788` require a lane report answered by `type: reply` (a `close` is refused, `:788`) | Before `:783`: when at least one ticket is stopped and **every** stopped ticket is exactly `stopped — awaiting manual verification` **and** has an acceptance row, take the acceptance branch: skip the report / reply / close checks (`:784-788`), keep the mailbox, worktree and finished checks (`:774-781`), close the old window (`:789`, same `refRelaunchNotClosed` refusal), render with `rec.baseSha` and start a session whose prompt is the rendered prompt plus the acceptance paragraph. Any other stopped lane (no row, a row for a different id, one accepted ticket plus any other `stopped — …` ticket) returns `refRelaunchStopped` and opens no window. |
| S1, S2 | `tools/lane-launch.ts` row lookup, modelled on `rulingRow` `:716-723` | reads `this.m.decisions.rows` (the manifest loaded from the primary checkout, `this.ctx.manifestPath`), `d.decider === "人類" && d.content.startsWith(\`裁決 ${ticket}：\`)`, returns the manifest line byte for byte | New acceptance-row lookup over the same rows: `decider === "人類"` and `內容` begins `驗收 <id>` immediately followed by `：` or a space (U+0020), so the id is a whole token (`驗收 E10` does not match `E1`; `驗收 <id>0：` does not match `<id>`). Last matching row in table order wins, as `rulingRow` does. `--resume-ruled` and `rulingRow` themselves are unchanged. |
| S1 | `tools/lane-launch.ts` prompt paragraph, beside `sendBackParagraph` `:129` / `rulingParagraph` `:135` | — | New exported paragraph builder (Copy `e575.accept-paragraph`) carrying the manifest path, each acceptance row's full manifest line, and the instruction to set only those tickets' `status:` lines to `done`, commit, send one lane report naming the commit, and end. |
| S1 | `tools/lane-launch.ts` record + finish: `LaneLaunchRecord` `:143-167`, record validator `:253`, `probeFinished` `:426-452` (call site `:575`), `resume()` `:705-709`, `session()` `:826-844` | a relaunched lane counts only lane reports above `reportFloor` when `relaunched` is true, and `:575` sets it from `rec.relaunch` or `rec.ruling` | The acceptance session's record carries a marker (an optional record field, validated like `relaunch` / `ruling` at `:253`) so `:575` passes `relaunched: true` — the lane's old final report must NOT finish it; only the new lane report above the floor does, the run then ends and releases its lock. A `resume()` of that record re-renders with the acceptance paragraph (re-read rows), as it does for `relaunch` / `ruling`. A new output line `OUT.accepted` (Copy `e575.out-accepted`) beside `OUT.relaunched` `:110`. |
| S3, S4 | `tools/lane-launch.ts:115` `refRelaunchStopped` | `` `${lane} has a stopped ticket; --relaunch restarts only a lane whose tickets are all done` `` | Reworded to name accepted tickets too (Copy `e575.ref-stopped`); still the refusal for S2's third lane, S3 and S4. |
| — | `scripts/lane-launch.mjs:7` header | `// --relaunch <lane> gives a finished lane a new session in its worktree when the integrator's latest answer to its last report is a type: reply, then runs as usual.` | Add the acceptance case (Copy `e575.header-relaunch`); line stays at `:7`, directly after the options line and before the `--resume-ruled` line. |
| S5 | `content/skill-integrator.md` | `:165` send-back paragraph (pinned whole by `test/e550-rules-text.test.mjs:22,37-44`), `:167` resume paragraph (pinned whole and exactly two lines after `:165` by `test/e552-rules-text.test.mjs:46-63`, `:47-48`), `:188` C-IN2 (pinned whole by `test/e425-stop-ticket-batch.test.mjs:52,223,227`) | Add ONE new paragraph (Copy `e575.sop-accept`) **after** `:167` — line `:169`, blank line on each side, still inside `### 5a.`, before the `**CI fallback and flake rule` paragraph. Nothing between `:165` and `:167`; `:165`, `:167`, `:188` byte-unchanged. No bare ticket id, no repo-only path (`<agc install>/…` form only). |
| S6 | `docs/lane-protocol.md:69` 待人工驗收 bullet | `- **待人工驗收**：…整合者不 merge 這條 lane，等人驗收。` | Append to the same line (Copy `e575.lp-accept`) so the bullet's single line contains `--relaunch`; the file stays 177 lines (no new line). |

### Pins and test plan

| scenario | test (in `test/e575-relaunch-accepted.test.mjs` unless named) | what it drives / asserts |
|---|---|---|
| S1 | `S1 — an accepted ticket's lane is relaunched` | Fixture as `test/e550-relaunch-after-sendback.test.mjs` (fake driver, recorded `finished` state with baseSha, mailbox with a lane report answered `type: close`), single ticket at `stopped — awaiting manual verification`, manifest Decisions row `人類` / `驗收 <id> S1：…`. Run `--relaunch <lane>`: old window closed, one new window in the same worktree, prompt starts with the render at the recorded base and ends with the acceptance paragraph containing the row line byte for byte and the `done` / commit / one-lane-report instruction; output line `OUT.accepted`. Then: the old lane report alone does not finish the lane; appending a new lane report records it `finished` and the run exits 0. |
| S2 | `S2 — the acceptance prefix is a whole id followed by a colon or a space` | Three lanes/fixtures with rows `驗收 <id>：…`, `驗收 <id> S1：…`, `驗收 <id>0：…`: first two relaunched (window opened), third refused with `lane-launch: refused — ` + `e575.ref-stopped`, no window. |
| S3 | `S3 — no acceptance row, no relaunch` | S1 fixture without the `人類` row (include a `裁決 <id>：` row and a non-`人類` `驗收 <id>：` row as near-misses): refused with `e575.ref-stopped`, driver opened no window, exit 1. |
| S4 | `S4 — another stopped ticket keeps the refusal` | Two-ticket lane: one accepted `awaiting manual verification`, the other `stopped — <a question>`: refused with `e575.ref-stopped`, no window. |
| S5 | `S5 — the integrator SOP names the acceptance relaunch` | Reads `content/skill-integrator.md`; `e575.sop-accept` occurs once as its own line inside `### 5a.`, served verbatim through `stripOriginTags` (dist `prompts/build.js`); contains `人類`, `驗收 <ticket id>`, `--relaunch <lane>`; no bare ticket id. |
| S6 | ticket's verification command | `grep -n '待人工驗收' docs/lane-protocol.md \| grep -q -- '--relaunch'` exits 0 (run verbatim by code-reviewer); also asserted in the e575 test as a frozen literal per the ticket format (tests never read documents). |
| regression | `test/e550-relaunch-after-sendback.test.mjs:59` | `REF.stopped` re-baselined to `e575.ref-stopped`; every other assertion unchanged (send-back relaunch behaviour intact). |
| regression | `test/e465-config.test.mjs:43-52,134-135` | `HEADER_RELAUNCH` re-baselined to `e575.header-relaunch`; ordering assertions (`:134-135`) unchanged. |
| regression | `test/e550-rules-text.test.mjs`, `test/e552-rules-text.test.mjs`, `test/e425-stop-ticket-batch.test.mjs` | Must stay green **unchanged** — they guard `:165`, `:167` (and their two-line adjacency) and `:188`. |
| floors | `wc -l` + `npm run check:agent-map` | `docs/lane-protocol.md` ≥ 177, `content/skill-integrator.md` ≥ 206, `tools/lane-launch.ts` ≥ 921 lines; `npm run check:agent-map` exit 0; `docs/agent-map.md` untouched. |

## Copy / Strings
Exact wording below is authored here; qa-engineer freezes it in the test as written, sr-engineer ships it byte for byte.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| e575.ref-stopped | `${lane} has a stopped ticket; --relaunch restarts only a lane whose tickets are all done, or whose every stopped ticket is awaiting manual verification and accepted by a 人類 Decisions row whose 內容 begins 驗收 <id>` | authored-here — ticket Context: reword `refRelaunchStopped` to name accepted tickets too |
| e575.out-accepted | `relaunched ${lane} — window ${id} (accepted ${tickets})` (`${tickets}` = accepted ids joined with `, ` in 票 order) | authored-here — parallels `OUT.relaunched` / `OUT.ruled` |
| e575.header-relaunch | `// --relaunch <lane> gives a finished lane a new session in its worktree when the integrator's latest answer to its last report is a type: reply, or when its every stopped ticket is awaiting manual verification with a 人類 Decisions row whose 內容 begins 驗收 <id>, then runs as usual.` | authored-here — ticket Context: add the acceptance case to `scripts/lane-launch.mjs:7` |
| e575.accept-paragraph | Line 1: `` 驗收：人類已驗收停在 `stopped — awaiting manual verification` 的票 ${tickets}，記在 ${manifestAbs} 的 Decisions 表；這個 session 以下面各列的全文為準，不以 worktree 裡的清單副本或信箱的信為準： `` · then each acceptance row's manifest line byte for byte, one per line, in 票 order · last line: `` 這個 session 只做這件事：先 tw_get_state，只把 ${tickets} 票檔的 `status:` 那一行改成 `done`，不改其他東西，commit；再照 lane protocol §6 送一份收工回報，點名那個 commit，然後結束 session，不等 close。 `` | authored-here — R5, R13, R14; parallels `rulingParagraph` `:135-141` |
| e575.sop-accept | `**Relaunch after the human accepts a ticket awaiting manual verification**: when the human accepts, in your session, a batch-lane ticket at `stopped — awaiting manual verification`, record it as a `人類` row of the manifest's Decisions table whose `內容` begins `驗收 <ticket id>` followed by `：` or a space, and run `node <agc install>/scripts/lane-launch.mjs <manifest> --relaunch <lane>` as a background process; no `type: reply` is needed, and a `type: close` on the lane's last report does not block it. Once every stopped ticket of the lane is accepted this way, the launcher reads the rows from the manifest in the primary checkout, closes the lane's old window and starts a new session in the same worktree with the base it recorded, its prompt carrying each acceptance row's full text; the session only sets those tickets' status to `done`, commits and sends one lane report, which finishes the lane. A lane with any other stopped ticket is refused as before.` | authored-here — ticket Context last bullet; R5, R12, R13, R14 |
| e575.lp-accept | appended to the `docs/lane-protocol.md:69` bullet after `等人驗收。`: `人類驗收後，整合者把驗收記成清單 Decisions 表的一列 `人類` 列，`內容` 以 `驗收 <票號>` 接 `：` 或空格開頭，再帶 `--relaunch <lane>` 重跑啟動器，不必先寄 `reply`；lane 裡每張停票都這樣驗收過，啟動器才從 primary 的清單讀出那些列，關掉舊視窗，在同一個 worktree、用記錄的 base 開新的 session，prompt 帶每一列的全文；新 session 只把那些票的 `status` 改成 `done`、commit，送一份收工回報（§6）就結束。其他停票照舊拒絕。` | authored-here — ticket Context last bullet; R5, R12, R13, R14 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Queuing a relaunch while another launcher run is active (E577, wave 2 lane e574).
- `--resume-ruled` itself and `rulingRow` behaviour.
- `docs/agent-map.md` and its citations (E578, wave 3); never edited here.
- Any change to `:165`, `:167`, `:188` of `content/skill-integrator.md` or to `docs/lane-protocol.md:68`.

## Dependencies / Prerequisites
- Fan-out manifest `specs/fanout-wave1-observations.md`, lane row `e575` (wave 1, no dependencies); owned / forbidden cells bind every role. `content/**` in wave 1 belongs only to e575 (`content/skill-integrator.md`); the integrator SOP is in no compose golden and no budget cap, so no golden / `test/context-budget.test.mjs` move.
- `dist/tools/lane-launch.*` is rebuilt by `npm run build` and committed; no other `dist/**` path changes.
- Line floors (agent-map citations): `docs/lane-protocol.md` ≥ 177, `content/skill-integrator.md` ≥ 206, `tools/lane-launch.ts` ≥ 921; `npm run check:agent-map` exit 0.
- External references: none (no URLs, design files or external trackers in the ticket or rulings).
- No design file; mode = no-design (Visual Structural Assertions omitted).
- Task budget (`task_size`: ≤ 5 files / 300 lines per task): implementation split into two tasks; qa-engineer writes the test files first (v5 chain), so they count in no implementation task. Scenario → task: S1, S2, S3, S4 → T-E575-01; S5, S6 → T-E575-02.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E575-01 | E575 S1–S4 + header: `--relaunch` accepts a lane whose every stopped ticket is an accepted `awaiting manual verification` ticket (`人類` row `驗收 <id>` + `：`/space, whole id), no reply needed; prompt = render + acceptance paragraph (only `done`, commit, one lane report); record marks the session relaunched so only the new lane report finishes the lane; reword `refRelaunchStopped`; rebuild dist; header `scripts/lane-launch.mjs:7`. Test files are qa-engineer's (written first), not counted in est. files | none | 3 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*`, `scripts/lane-launch.mjs`, `test/e575-relaunch-accepted.test.mjs`, `test/e550-relaunch-after-sendback.test.mjs`, `test/e465-config.test.mjs` | — |
| T-E575-02 | E575 S5–S6: `content/skill-integrator.md` one new paragraph after `:167` (Copy `e575.sop-accept`; `:165`, `:167`, `:188` byte-unchanged); `docs/lane-protocol.md:69` 待人工驗收 bullet extended on the same line (Copy `e575.lp-accept`; stays 177 lines) | none | 2 | `content/skill-integrator.md`, `docs/lane-protocol.md` | — |
