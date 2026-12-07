# 2026-12-07 — E540：CONTRIBUTING 的任務清單位置與 install.md 的 hook 逾時

狀態：已核准（2026-12-07）。

## 問題

v5 文件翻新後留下兩個矛盾（`specs/fanout-install-pins-e521.md:112` 列出、未開票）：

- `CONTRIBUTING.md:3` 說 `tasks.md` 在根目錄；實際任務清單是 `.current/<lane>/tasks.md`，根目錄 `tasks.md` 自標為 `tw_*` 不寫的索引（`tasks.md:2`、`tools/tasks-lane-migrate.ts:25`），lane 關閉時在其 `## Closed Lanes` 加一行（`docs/install.md:284`）。
- `docs/install.md` 的 hook `timeout`：`:7` 與 `:428` 以 60 秒為界，`:407` 卻說小於 30 是頭號原因；範例設定為 60（`:400`）；`:499` 的 `"timeout": 10` 屬於 PostToolUse usage hook，不在此列。

已有的：
- 提到這兩份文件的 7 個測試檔跑 `node scripts/check-doc-reads.mjs` 結束碼 0，沒有測試讀它們的原文。
- 兩條驗收指令在現況皆為紅（結束碼 1），套上預定修法的文字後皆為綠（記憶體中模擬）。
- 入口規則：一兩個檔、非 tracker 項目的工作本應轉 coordinator；人類明確要求開票（R1）。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-07 | Q4 開成一張票 | 兩項合成一張 E540，不轉 coordinator intake | — |
| R2 | 2026-12-07 | Q5 CONTRIBUTING 寫法 | `CONTRIBUTING.md:3` 改為：任務清單在 `.current/<lane>/tasks.md`，與 handoff 同處；根目錄 `tasks.md` 是 `tw_*` 從不寫的索引，lane 關閉時在其 Closed Lanes 加一行 | — |
| R3 | 2026-12-07 | Q6 install.md 門檻 | 全文統一 60 秒：`:407` 改為低於 60 秒首次冷啟動的 npx 安裝可能逾時、是 hook 沒反應最常見的原因；`:7`、`:428` 不動 | — |

## 審票

- 2026-12-07，ticket-reviewer，簡短流程，2 輪，共 3 項（S2 指令太鬆、行號 `:401`→`:400`、`:499` 未點名），皆為事實或驗收指令問題，已直接修正；另自行修正 S2 指令中的反引號（改為 `\x60`，避免 shell 執行）；第 2 輪回覆 `close`，其建議「S2 註明該行開頭不變」已採納。

## 核准

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-07 | human | E540 票檔（S1–S2）、R1–R3（人類確認三項裁定為其決定）、`docs/backlog.md` 的 E540 列 | 本 session |
