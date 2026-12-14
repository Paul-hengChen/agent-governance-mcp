# wave1-observations 審查建議開票

來源：`specs/fanout-wave1-observations.md` 的「待人類決定」段與 Decisions 表裡 E572、E575、E577 的審查建議（recommended 與 optional）。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-14 | 分票 | 開 3 張票：E581 讓 `fanout check` 改用 `git cat-file --batch`（建議 1）；E582 補多票 lane 驗收後重啟的測試（建議 2）；E583 修排隊請求與啟動鎖（建議 3、4、5、6，全在 `tools/lane-launch.ts` 與 e577 測試檔） | — |
| R2 | 2026-12-14 | run 拋錯時已排隊的請求 | 不拒絕，直接處理：鎖釋放後照原本的迴圈重新拿鎖並處理同一份清單的已排隊請求，每個請求最多處理一次；原例外在處理完後照樣讓 run 以錯誤結束。若重新拿鎖失敗，照現行「釋放後再看一眼」的規則處理 | — |
| R3 | 2026-12-14 | 當掉留下的檔案 | run 啟動時刪掉寫入者 pid 已死的 `.<name>.tmp`；寫在本 run 啟動前的請求照樣處理（檢查與直接下指令相同），但處理前印一行說明，指出這個請求是在本 run 啟動前排的與排入時間 | — |
| R4 | 2026-12-14 | 剛建立、尚未寫入內容的鎖 | 讀不到 pid 的鎖，mtime 在 10 秒內當作被持有（busy 或排隊）；超過 10 秒才當 stale 刪掉 | — |
| R5 | 2026-12-14 | 波次與地圖 | E581、E582、E583 都依賴 E578，同一波，都不改 `docs/agent-map.md`；另開 E584 依賴 E581、E583，把地圖裡移位的 `tools/fanout-manifest.ts` 與 `tools/lane-launch.ts` 引用改回所指內容 | — |
| R6 | 2026-12-14 | E581 的驗證 | 測試在 PATH 前放一個記錄 argv 再轉呼叫真 git 的 `git` 替身，建 20 張票檔的 lane branch，斷言 `check` 只開一個 `git cat-file --batch`、沒有逐檔 `git show`，且輸出與改前逐字相同；不用秒數門檻 | — |
| R7 | 2026-12-14 | E582 的情境 | 一個情境：雙票 lane，T1、T2 都停在 `stopped — awaiting manual verification`、各有 `驗收 <id>` 人類列，lane 被重開，prompt 依票序帶兩列全文，重開行列出兩張票（現行 `ACCEPTED` 格式） | — |
| R8 | 2026-12-14 | e577 測試檔頭註解 | 縮成至多 7 行，指向 `docs/tickets/E577.md`，不指向 qa 報告 | — |
| R9 | 2026-12-14 | E581 的 batch 數 | 每個被讀的 revision 至多一個 `git cat-file --batch`（lane branch 一個；lane 改了自己的票且非記帳變更時，merge-base 一個），沒有逐檔 `git show`；S1 的 lane 改了自己的一張票（非記帳變更），S2 新增與刪除的票都屬於該 lane | R6（部分：只改 batch 數與 Given；輸出逐字相同、不用秒數門檻仍依 R6） |
| R10 | 2026-12-14 | E583 S4 的預期結果 | 讀不到 pid、mtime 在 10 秒內的鎖：不刪鎖檔、exit 1、印現行 busy 拒絕行（pid 照現行印 `-1`），一般 run 與 `--relaunch` 相同；不排隊（沒有 manifest 的鎖一律拒絕） | R4（部分：只改 10 秒內鎖的處理；超過 10 秒當 stale 刪掉仍依 R4） |
| R11 | 2026-12-14 | 10 秒的比較基準 | 鎖檔 mtime 與注入的時鐘 `deps.clock.now()`（`acquireLaunchLock` 的 `now` 參數）比，不用 `Date.now()`；測試以 `fs.utimesSync` 把 mtime 設成 fake clock 減 5 秒與減 15 秒 | — |
| R12 | 2026-12-14 | 善後再出錯與說明行輸出 | 錯誤後處理佇列時又拋錯：第二個錯誤印到 stderr 後丟棄，run 仍以原錯誤結束；R3 的說明行印到 stdout | — |

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E581 | — |
| 1 | E582 | — |
| 1 | E583 | — |
| 2 | E584 | E581, E583 |

第 1 波的三張票檔都 `depends on: [E578]`：E578 在別的紀錄的第 3 波，所以第 1 波要等 E578 合進 `main` 才開（R5）。

## Review

- 2026-12-14 ticket-reviewer，full mode，兩輪：第 1 輪 3 項 blocking（E581 未涵蓋全部 caller、E583 S4 排隊走不到、10 秒比較時鐘未定）由人類裁定 R9、R10、R11 結案；6 項 advice 中 5 項改票（含 R12），R2 後半句交現行程式與 E577 測試；第 2 輪 `close`，餘 2 項 advice（R9、R10 標為部分取代）已改。

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-14 | human | 核准 R1–R12、票 E581–E584 與波次表（第 1 波 E581、E582、E583 待 E578 合併後開；第 2 波 E584） | 本 session |
