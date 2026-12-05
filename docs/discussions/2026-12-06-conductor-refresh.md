# 2026-12-06 — 調節器每波換新 session

狀態：已核准（2026-12-06）。

## 問題

調節器是唯一跨波次存活的 session（`content/skill-conductor.md:8`）。一個波次合進 `main` 後，有兩處仍是舊的：

- 調節器 context 裡的 SOP 是 session 開始時注入的那份。伺服器每次服務 prompt 都重讀磁碟（`prompts/build.ts:54`），但已注入的那份不會換。
- 調節器的 MCP 伺服器 process 在 session 開始時載入程式碼；本 repo 自用時，它跑的是本 repo 的 `dist/index.js`，合併後不會重新載入。

腳本（`conductor.mjs`、`lane-launch.mjs`）每次以 `node` 重新執行，拉下 `main` 後就是新版；每波新開的整合者是新 session。所以只有調節器自己是舊的。

本例：`specs/fanout-merged-waves.md` 第 1 波沒有改到調節器的檔案（`git diff --stat 501035a5 d13e9050 -- content tools/conductor.ts dist/tools/conductor.js` 無輸出）；第 2–5 波各改 `content/skill-conductor.md`（E505、E507、E506、E501，`specs/fanout-merged-waves.md:48`），第 2、3 波另改 `tools/conductor.ts`。

已有的：新的調節器 session 跑 `conductor.mjs state` 就從記錄的步驟接手（`content/skill-conductor.md:33`）；`wave-done` 能從 `wave-closed` 接著跑（`tools/conductor.ts:636`）；腳本已能開關視窗、送 prompt（`tools/conductor.ts:545-554`）。backlog 與票檔沒有涵蓋此事的票；E506 管的是換整合者。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-06 | Q1 換新的時機 | 每一波結束都換一個新的調節器 session，不判斷該波有沒有改到調節器的檔案 | — |
| R2 | 2026-12-06 | Q2 誰開新的調節器 | 調節器自己以腳本開一個新的調節器視窗並送 `conductor` prompt，新的那個關掉舊視窗；開視窗失敗時才通知人類手動開 | — |
| R3 | 2026-12-06 | Q3 換的時間點 | 在 `wave-done` 各項事實成立、整合者已關閉（狀態 `wave-closed`）之後先換調節器，由新的調節器開下一波的整合者 | — |
| R4 | 2026-12-06 | Q4 這一輪怎麼跑 | `specs/fanout-merged-waves.md` 第 2–5 波期間，每波 PR 合併後由人類關掉舊調節器、開新的，照狀態接手；修正另開票，排在第 5 波之後，不插入已核准的波次表 | — |
| R5 | 2026-12-06 | Q5 關舊視窗 | 新的調節器只關由腳本開出、視窗 id 記在狀態檔的舊調節器視窗；人類親手開的第一個調節器由新的調節器提醒人類關一次，不關就閒置；最後一個調節器顯示完成通知後保持開著 | — |
| R6 | 2026-12-06 | Q6 交接順序 | 舊調節器在腳本確認新 session 已啟動後，先停掉自己的信箱監看再結束，不再執行任何指令；之後的信箱訊息只由新的調節器處理 | — |
| R7 | 2026-12-06 | Q7 最後一波 | `wave-done` 印出 `all waves done` 之後不換調節器 | — |
| R8 | 2026-12-06 | Q8 票號與優先級 | 票號 E515、P3；波次表一列、不依賴任何票，實際排在 `specs/fanout-merged-waves.md` 第 5 波之後（R4） | — |
| R9 | 2026-12-06 | Q9 提醒旗標 | 新增狀態欄位 `conductorReminderDue`（布林）：換手時只有前一個調節器不是腳本開的才設 true，印出提醒後清掉，舊版狀態檔讀成 false | — |
| R10 | 2026-12-06 | Q10 前一個視窗關不掉 | 印 `not closed conductor — window <id>; close it by hand`，照樣收尾並開下一波整合者 | — |
| R11 | 2026-12-06 | Q11 換手失敗 | 腳本印 `conductor not opened — …` 時，舊調節器通知人類手動開調節器，然後停止監看並結束 | — |
| R12 | 2026-12-06 | Q12 開新調節器送出的一行 | `conductor` prompt 指令之後送 `接手調節 <manifest>，第 <n> 波次已關閉`；新的調節器仍照狀態檔接手 | — |

R1–R8 人類全數照建議作答，未改任何一題；人類於 2026-12-06 確認這些裁定是自己的決定（R9–R12 同）。

## 審票

| date | mode | challenges | how closed |
|---|---|---|---|
| 2026-12-06 | ticket-reviewer 子代理，第 1 輪 | 3 阻擋、6 建議 | 皆為票面缺漏、非挑戰裁定：補 *Copy / Strings*、S5 失敗後欄位值、S6 欄位跨每次狀態寫入保留、S1 先存 id 再送字、只在 `integrator-open`→`wave-closed` 換手、S2 關不掉時續行、E507 例外、fixture 註記、保留 `e466-prompt` 子字串 |
| 2026-12-06 | ticket-reviewer 子代理，第 2 輪（末輪） | 1 阻擋、1 建議 | 阻擋（`previousConductorWindowId` 為 null 兼兩義）改票加 `conductorReminderDue`，交人類裁定為 R9；建議（S6 措辭）照改。第 1 輪其餘 8 項確認已修 |

## 票

- `docs/tickets/E515.md` — 調節器在每個波次邊界交給新的調節器 session（S1–S8 自動測試，S9 真人兩波實跑）。

## 波次表

| wave | ticket | depends on |
|---|---|---|
| 1 | E515 | — |

## 核准

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-06 | human | 票 E515（S1–S9）、裁定 R1–R12、波次表（E515 一列） | 本紀錄；`docs/tickets/E515.md` |
