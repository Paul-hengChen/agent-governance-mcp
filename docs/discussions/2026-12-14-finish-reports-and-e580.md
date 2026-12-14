# finish 刪多票 lane 的報告，與 E580（E577-NEW-1）的票檔

來源：`specs/fanout-wave1-observations.md` 待人類決定段：finish 只刪了 lane e574 以 lane 名命名的報告，E577 的 4 份仍 tracked；lane 發現 E577-NEW-1 已配號 E580（`docs/backlog.md:710`），尚無票檔。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-14 | E580 的分工 | `docs/tickets/E552.md` 的 S3a、S4 Then 句與 S5 command（拿掉「等它結束再重跑」）由 spec-workshop 在本紀錄的 docs commit 改；E580 只改 `test/e552-resume-ruled-ticket.test.mjs` 的 S3a 測試標題並同一改動改 S3a 的 Verification 行 | — |
| R2 | 2026-12-14 | finish 認定 lane 的報告 | 除檔名帶 lane 名者外，再加 lane 自己的非 merge commit 在記錄的 fork point 之後新增、`--base` 上仍 tracked 的 `qa_reports/`、`review_reports/` 第一層檔（同 E564 刪 spec 的規則）；沒有 fork point 記錄時只照檔名 | — |
| R3 | 2026-12-14 | `--abandoned` 要不要一起改 | 只改 `--shipped` | — |
| R4 | 2026-12-14 | main 上留下的 E577 4 份報告 | 交修 finish 那張票的 lane `git rm`，4 個檔列進它的 allowed paths | — |
| R5 | 2026-12-14 | `--abandoned` 要不要一起改（重開 R3；R3 的理由誤以為 `--abandoned` 搬目錄，實為在保留分支上 `git rm` 帶 lane 名的報告） | `--abandoned` 也照 R2：再加 lane 自己的 commit 在 fork point 之後新增、保留分支頂端仍有的報告 | R3 |
| R6 | 2026-12-14 | 地圖引用 | 修 finish 的新票 E585 依賴 E578；不另開地圖票，改已核准的 E584：加上 `bin/agc-init.mjs` 的引用，依賴改為 E581、E583、E585 | — |
| R7 | 2026-12-14 | E580 的時機 | E580 `depends on: []`，本紀錄第 1 波，不等 E578 | — |
| R8 | 2026-12-14 | E585 的文件 | E585 一併改 `docs/lane-protocol.md:44`（仍一行，總行數不變）與 finish 說明文字 `bin/agc-init.mjs:1495-1496`、`:1504-1505` | — |
| R9 | 2026-12-14 | 多票 lane e578 留下的 E579 報告 | E585 也 `git rm` `qa_reports/review_T-E579-01.md`、`qa_reports/review_T-E579-02.md`、`review_reports/review_T-E579-01.md`（隨本波 PR 進 `main`），列進 allowed paths 與 S8 | R4 |
| R10 | 2026-12-14 | `docs/install.md` 的 finish 說明 | E585 一併改 `docs/install.md:290`（`--shipped`）與 `:301`（`--abandoned`），列進 allowed paths，S6 涵蓋 | R8（部分：加一個檔；`docs/lane-protocol.md:44` 與 usage 文字仍依 R8） |
| R11 | 2026-12-14 | R1 的文字 | E552 由 spec-workshop 改：S3a 標題、Given（any manifest → same manifest）、Then；S4 的 Then；S5 的 Then 與 command（拿掉「等它結束再重跑」）；S3a 的 Verification 行留給 E580 | R1 |

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E580 | — |
| 1 | E585 | — |

E585 的票檔 `depends on: [E578]`：E578 在別的紀錄的第 3 波，E585 要等 E578 合進 `main` 才開；E580 不等（R7）。E584（`docs/discussions/2026-12-14-wave1-review-followups.md` 第 2 波）依 R6 改為也依賴 E585，並涵蓋 `bin/agc-init.mjs` 的引用。

本紀錄也依 R11 改了 `docs/tickets/E552.md` 的 S3a 標題與 Given、Then，S4 的 Then，S5 的 Then 與 command（拿掉「等它結束再重跑」）；S3a 的 Verification 行留給 E580。

## Review

- 2026-12-14 ticket-reviewer，full mode，兩輪：第 1 輪 2 項 blocking（E579 報告也留著、`docs/install.md` 不在 allowed paths）由人類裁定 R9、R10 結案；4 項 advice 中 E552 改動超出 R1 由 R11 結案，E580 兩項改票，E584 另一份波次表不列 E585 照原樣；第 2 輪 `close`，餘 1 項 advice（紀錄引用 R1 改 R11）已改。

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-14 | human | 核准 R1–R11、票 E580、E585 與波次表（第 1 波 E580、E585；E585 待 E578 合併後開），E584 依 R6 的修改，`docs/tickets/E552.md` 依 R11 的修改 | 本 session |
