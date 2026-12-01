# Conductor：跳過已完成的波次（2026-12-01）

來源：操作者在本 session 提出（無 tracker 項目）。暫定票號 E485（`docs/backlog.md` 目前最大為 E484）。

## 現況查證

- `tools/conductor.ts:256-259` `nextWave()`：只取清單 Lanes 表 dispatchable lane 中大於目前波次的最小波次號；不看 lane 是否已 finish、不看清單狀態行。
- `tools/conductor.ts:447-450`（`conductorWaveDone`）：wave-done 核對通過、關掉整合者、跑一次 `closeFinished` 後，`nextWave` 有值就 `conductorOpen` 開下一波整合者；無值才寫 `step: done` 並印 `all waves done — <manifest>`（`CONDUCTOR_OUT.allDone`，`tools/conductor.ts:57`）。
- 清單讀自 `origin/main`（`readOnMain`，`tools/conductor.ts:187`，E476）。
- 既有判斷可重用：
  - `isManifestClosed()`（`tools/fanout-manifest.ts:1151`）：狀態行冒號後緊接 `已結案` 才算結案。
  - `hasFinishRecord()`（`tools/lane-launch.ts:320`）：`.current/history/<YYYY-MM>/<lane>` 目錄存在即算 finish——但它讀工作樹，不讀 `origin/main`。
- 實例：`git ls-tree origin/main` 有 `.current/history/2026-11/e480`、`2026-12/e481`、`2026-12/e484`；`specs/fanout-e480.md` 狀態行為「已結案 2026-12-01」；三波都在 PR #246（merge `c7f61fa`）。finish 紀錄是 tracked 檔，合併後在 `origin/main` 上看得到。
- 實際執行順序（操作者 2026-12-01 指出，已查證）：第 2、3 波不是由新的整合者 session 做的。
  - 第 1 波整合者在同一個 session 內依人類裁定開了插入 lane e481（`specs/fanout-e480.md` Decisions 第 74 列「本波開第 2 波 lane e481 … 讓 PR 能過」）與 e484（第 77 列「開第 3 波插入 lane e484 … 合回後與本波一起開 PR」），三條 lane 都合進 `integ/e480`，以同一個 PR #246 合併。
  - 調節器信箱 `to-lane.md`（git common dir 下 `agc-conductor/`）：seq 6 `wave-done 1` 06:19:33Z、seq 7 `wave-done 2` 06:20:34Z、seq 8 `wave-done 3` 06:21:21Z；seq 7、8 的內文都寫「無 lane 可開、未跑 lane 啟動器」。`agc-conductor.json` 最後為 `wave: 3`、`step: done`。
  - 因此 R1（`docs/discussions/2026-11-27-integrator-session-rotation.md`「每個波次換一個新的 integrator session」）在這次實際上沒有發生：真正的工作都在第 1 波的 session 裡做完，調節器開的兩個 session 沒有做事。
  - 插入 lane 是人類的決定（`content/skill-integrator.md:129`）；integrator SOP 允許人類說「在同一個 session 繼續」（`content/skill-integrator.md:215`）。e481、e484 為何標成第 2、3 波而不是第 1 波：未查證。
- 測試：
  - wave-done 行為測試在 `test/e466-wave-done.test.mjs`（S5 (c)(d)：開下一波、最後一波印 all-done），經 `test/fixtures/e466/harness.mjs`；harness 的 `makeEnv` 建兩波清單（無狀態行）並 push 到本地 bare `origin`，測試可自行再 commit + push。
  - `test/e476-origin-main-reads.test.mjs:103-110`：兩波清單、第 1 波完成後開第 2 波、不印 all-done。
  - 整段比對 conductor 輸出（`deepEqual(h.out|h.err, [...])`）的只有：`test/e466-wave-done.test.mjs:171`（`check`）、`test/e466-window-state.test.mjs:134`（`state`）、`test/e474-question-relay.test.mjs:144-184`（`check`）、`test/e476-origin-main-reads.test.mjs:134-171`（`open` 拒絕）。**沒有任何測試整段比對 `wave-done` 的輸出**；wave-done 的斷言都是 `includes`。
  - 無 conductor 的 golden 檔（`test/fixtures/` 只有 `compose-golden`、`e466`）。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-01 | 「下一波已完成」的判定 | 兩者都看，都讀 `origin/main`：清單狀態行為「已結案」→ 不開任何後續波次；否則由下一波往後，該波每條 lane 都有 `.current/history/<YYYY-MM>/<lane>` finish 紀錄即跳過，開第一個仍有 lane 未 finish 的波次。`pr-open` 下 PR 未合併、無 finish 紀錄 → 照舊開下一波。 | — |
| Q2 | 2026-12-01 | 已完成波次的處理 | 直接跳過，每跳過一波印一行；清單已結案時另印一行原因，再印既有的 `all waves done`。不停下來問人類。措辭在票的 Copy / Strings，隨核准定案。 | — |
| Q3 | 2026-12-01 | 測試放哪 | 新檔 `test/e485-*.test.mjs`，沿用 `test/fixtures/e466/harness.mjs`，在新檔內改寫 temp primary 的清單與 finish 紀錄並 push 到 harness 的 bare `origin`；不改共用 fixture（`test/fixtures/e466/**`、`test/fixtures/e443b/**`）。`test/e466-wave-done.test.mjs`、`test/e476-origin-main-reads.test.mjs` 列入 allowed paths（鎖住「開下一波」行為的讀者）。 | — |
| Q4 | 2026-12-01 | 本票範圍 | 只修調節器（Q1–Q3）。「插入 lane 在當前波次的整合者 session 內執行、波次號卻標成較後波次」另開一次討論，不在本票定。 | — |
| Q5 | 2026-12-01 | 結案行何時印 | `out.closed-manifest` 只在清單還有比回報波次更晚的波次時印；回報的已是最後一波時只印 `all waves done`，同今日。 | — |
| R-ext | 2026-12-01 | Q1 的讀取位置（由 `2026-11-30-conductor-launcher-precheck.md` R5 改寫） | 兩處讀取改走 conductor 的共用讀取 helper：`knowledge: local` 時從 primary 工作目錄讀 manifest，`artifacts: local` 時從工作目錄讀 finish record，其他情況從 `origin/<目標分支>` 讀。E485 改成依賴那張票，同一條 lane、那張票先做；S4 已改寫，另加 S6（local 模式），Copy 的 `out.skipped`、`out.closed-manifest` 拿掉「on origin/main」；`depends on: [E488]` | Q1 裡「都讀 `origin/main`」這一部分 |

Q1–Q4 皆照建議接受、未改動；人類 2026-12-01 在本 session 確認裁定是自己的。

## 後續（不在本票）

- 插入 lane 的處理（Q4）：擋住本波 PR 的插入（如 e481、e484）與不擋的插入要不要分開處理、波次號怎麼標、是否交給新的整合者 session——另開討論。
- conductor SOP（`content/skill-conductor.md:18`）仍寫「開下一個整合者」，未提跳過行；最後一行仍是 `opened integrator` 或 `all waves done`，可運作。審票者建議記為後續。

審票：2026-12-01，ticket-reviewer 子代理（subagent 模式）一輪，回覆 `close`；4 項建議：S1 補 finish 紀錄前提與「無 `out.skipped`」（已改票）、`out.closed-manifest` 印出時機（轉為 Q5 由人類裁定）、record 名稱改用 `tools/lane-paths.ts` 匯出（已改票 Context）、conductor SOP 未提跳過行（記為後續）；另將 `test/e466-rotation.test.mjs` 加入 allowed paths 與 S5 驗證指令。

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E485 | — |

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-01 | human | 核准票檔 `docs/tickets/E485.md`（S1–S5、Copy / Strings 依 Q2、Q5）與波次表（第 1 波 E485，無相依）；`check-tickets` 0 problem、`fanout.mjs waves`（試算清單，未提交）ok；審票 `close` | 本 session 對話 |
