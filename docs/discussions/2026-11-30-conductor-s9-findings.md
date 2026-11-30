# 討論紀錄：調節器 S9 真機驗收發現的問題（E467–E476）

- 開始：2026-11-30，spec-workshop
- 來源：E466 S9 真機驗收（拋棄式 repo、兩個波次、人類錄影、整合者用 iTerm2 查視窗）；`docs/backlog.md` E467–E476 列（2026-11-29 整合者照人類要求開立，只有 backlog 列，沒有票檔）

## 現況（2026-11-30 查證）

- E467–E476 只有 backlog 列：沒有票檔、情境、驗證方式、allowed paths，也沒有波次表。
- `tools/lane-launch.ts` 的 `launchCommand` 是 `cd <worktree> && claude --permission-mode bypassPermissions -n <name>`：Claude 結束後 shell 還在，所以視窗不會自己關。iTerm2 的 AppleScript 封裝只有 open / contents / write / exists，沒有 close。
- `EXIT_LINE` = `/exit`。session 有 Monitor 或背景 shell 時，Claude Code 對 `/exit` 回「Background work is running」三選一提示（錄影 b_00210、b_00930）。
- `tools/fanout-manifest.ts` 的 `LANE_PROTOCOL_POINTER` 寫死相對路徑 `docs/lane-protocol.md`；只有設 `laneProtocolAddendum` 時才改指 agc 安裝目錄。
- `content/skill-*.md` 共 33 處寫 `<agc install>`，都沒說怎麼解析。
- e466 仍停在 `stopped — awaiting manual verification`，未合併（`feat/e466-conductor` @ `9574b8c`）。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-11-30 | E467 的修法路線 | 退回 e466 在合併前修好，再重跑 S9；E467 的情境併入 E466 票檔的 `## Added during build`，backlog E467 列標為併入 E466。 | — |
| Q2 | 2026-11-30 | 關視窗的機制 | E467（併入 E466）與 E468 用同一套三段式，做成啟動器與調節器共用的 helper：(1) 送 `/exit`，出現 Background-work 提示時回答 `1`（Exit and stop tasks）；(2) 開 session 的指令改成 Claude 結束後 shell 也結束，視窗隨之關閉；(3) 有上限地等到視窗不存在才記 closed，等不到就以 AppleScript `close` 強制關再確認，仍失敗就回報未關閉，不得記成已關。 | — |
| Q3 | 2026-11-30 | E471 票檔歸屬 | lane 自己的票檔列為隱含 bookkeeping，只限 `status:`、`Verification:`、`## Open question`、`## Added during build`；其他行仍算越界。 | — |
| Q4 | 2026-11-30 | E472 無法 auto-merge 的 repo | `pr-open` 下 integrator 開 PR 後不開 auto-merge，交給人類合併；遇到「clean status」被拒時，等檢查開始跑後重試一次。 | — |
| Q5 | 2026-11-30 | E469＋E470 合併成一張「agc 安裝路徑」票 | 合併。server 組 prompt 時把 `<agc install>` 換成 server 自己所在的實際路徑；`fanout.mjs render` 一律指向該路徑下的 `docs/lane-protocol.md`（改 `prompts/build.ts`、`tools/fanout-manifest.ts`，goldens 重擷取）。 | — |
| Q6 | 2026-11-30 | E474 integrator 問題送達人類 | 調節器底下的 integrator 需要人類回答時，同時寫 `type: question` 到調節器信箱，由調節器通知人類「視窗 <id> 在等你回答」。 | — |
| Q7 | 2026-11-30 | S7 是否為 e466 合併條件 | 不是；S7（週上限叫醒）改為上線後觀察（比照 E443b R5）。 | — |
| Q8 | 2026-11-30 | 新寫法 slash 指令 | 另開小票（E477，P3）：啟動器與調節器遇到 `Unknown command` 時改送新寫法 `/agent-governance-mcp:<prompt>`；與 E468 同一 lane。 | — |
| Q9 | 2026-11-30 | 共用關視窗 helper 由哪張票寫 | E468 在 `tools/lane-launch.ts` 寫 helper（第 1 波），用它修 `--close-finished`；E477 同一 lane。E466 排第 2 波、依賴 E468：E468 合併後 integrator 把 `main` 合進 `feat/e466-conductor`，E466 用該 helper 關 integrator 視窗，再重跑 S9。 | — |
| Q10 | 2026-11-30 | 是否另開「彈窗吃按鍵」票 | 不另開；留在 E474 當可能原因。S9 重跑仍出現 *Declined* 再開新票。 | — |
| Q11 | 2026-11-30 | E469 allowed paths 缺會被改紅的測試檔（integrator fan-out 預檢發現） | 補進 9 個測試檔：e423、e425、e428、e434、e437、e445（字面釘 `<agc install>`）與 `test/e289-*`、`test/e290-lane-protocol-generic`、`test/e443a-batch-render`（釘相對 lane-protocol 指向）。 | — |
| Q12 | 2026-11-30 | 第 1 波 owned set 重疊（integrator fan-out 預檢發現） | E469 與 E471 合為同一 lane（E469 先、E471 後，共用 `tools/fanout-manifest.ts`）；`docs/config.md` 從 E468 的 allowed paths 移除，只留 E469（`docs/config.md` 未記載 `--close-finished`）。 | Q5、Q9 的波次表分組 |
| Q13 | 2026-11-30 | E468 停票：e465 的 S6 測試靠一個不會消失的替身視窗（lane 開放問題） | E468 allowed paths 加 `test/fixtures/e443b/harness.mjs`：替身視窗在 `/exit` 後消失並有 close 動作；`test/e465-window.test.mjs` 不改；其他使用該 harness 的測試須維持綠。 | — |
| Q14 | 2026-11-30 | E477 停票：`test/e443b-window.test.mjs` A2-17 釘「重送舊寫法」（lane 開放問題） | E477 allowed paths 加 `test/e443b-window.test.mjs` 與 `test/fixtures/e443b/harness.mjs`：A2-17 改寫為改送新寫法、失敗上限照舊，替身視窗對新寫法也能回 `Unknown command`。 | — |
| Q15 | 2026-11-30 | E469 停票：`test/e235b-relative-worktree.test.mjs` R3 AC2 逐行比 golden 的相對指向（lane 開放問題） | E469 allowed paths 加 `test/e235b-relative-worktree.test.mjs`：只在測試內把指向那一行的安裝路徑換成固定佔位字串再比；golden 檔不改。 | — |

## 待決問題

無。

不另提問、直接寫情境的票：E473、E475、E476。

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E468 | — |
| 1 | E477 | — |
| 1 | E469 | — |
| 1 | E471 | — |
| 1 | E475 | — |
| 2 | E466 | E468, E477 |
| 3 | E472 | E466 |
| 3 | E473 | E468, E466 |
| 3 | E474 | E466 |
| 3 | E476 | E466 |

E477 與 E468 同一 lane（Q8）；E471 與 E469 同一 lane、排在 E469 之後（Q12）。E470 併入 E469（Q5）；E467 併入 E466（Q1）。E472 依賴 E466 是因為兩張都改 `content/skill-integrator.md`；E473 依賴 E466 也是同一個原因。

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-11-30 | human | 裁定 Q1–Q10（照建議，人類確認為自己的裁定）；票檔 E466（Added during build S10–S12）、E468、E469（含 E470）、E471、E472、E473、E474、E475、E476、E477 與上方波次表；含 spec-workshop 自定的六點（E472 再拒即停、E473 只警告、E476 拒讀工作樹、E469 goldens 佔位路徑、E466 與 E477 的 `depends on` 不改／留空，依賴只記在波次表） | 本 session |
| 2026-11-30 | human | 裁定 Q11、Q12：E469 allowed paths 補 9 個測試檔；E469＋E471 同一 lane；E468 移除 `docs/config.md` | 本 session |
| 2026-11-30 | human | 裁定 Q13–Q15：E468、E477、E469 各補 allowed paths（見 Rulings） | 本 session |
