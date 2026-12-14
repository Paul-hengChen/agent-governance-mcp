# 2026-12-14 — wave1-observations 收尾留給人類的審查建議與 drift

來源：`specs/fanout-wave1-observations.md` 的「待人類決定」段第 3、4 項（該檔已刪，`git show f1364cf0:specs/fanout-wave1-observations.md` 第 106–107 行），以及 E578、E579 的審查報告（`git show f1364cf0:review_reports/review_T-E578-01.md` 第 14、17 行；`git show e8e3d945:review_reports/review_T-E579-01.md` 第 15 行）。第 1、2 項已處理：v5.2.0 已發布（tag `1f035e41`），E577、E579 的報告已不再被追蹤（`git ls-files` 無結果）。

## 查證

| 項目 | 現況 | 依據 |
|---|---|---|
| 3a E578 commit 訊息數字 | commit `2e5d74c2` 寫「23 citations moved, 49 unchanged」，審查重算為 25／47；審查自己寫「committed history is left as is」；只影響訊息，不影響地圖 | 審查報告第 17 行；憲法 §6 禁 `--amend` |
| 3b 地圖 Resume 句 | `docs/agent-map.md:216` 的 Resume 子句列出兩種恢復：問題型停票的人類裁定、全部待人工驗收且有 `驗收` 列的 `--relaunch`；沒提批次 lane 最終報告後的送回 `--relaunch`（`content/skill-integrator.md:165`）。審查說這在 E578 範圍外，且「only」已刪，不再矛盾 | `docs/agent-map.md:216`；審查報告第 14 行 |
| 3c E579 引用範圍 | `docs/agent-map.md:139` 引 `scripts/release.mjs:443-452`；`:443` 是 `specTracked`、`:452` 是刪除；`git add --update` 的 staging 在 `:455-456`。審查說 443-452 已足以支撐「only when git tracks it」 | `grep -n` 於 `scripts/release.mjs`；審查報告第 15 行 |
| 3d `lane-status --rollup` 對多票 lane 報 EVIDENCE MISMATCH | 假警報。`active_feature` 換了，`completed_tasks` 就從空開始（`tools/handoff-write.ts:416`）；票 token 取自 feature 名稱開頭的 lane 名（`tools/lane-status.ts:209-212`），lane e578 第二張票的 feature 是 `e578-e579-agent-map-lines`（`git show e8e3d945:.current/e578/handoff.md`），token 仍是 `e578`；`qa_reports/` 裡 E578 的 PASS 報告帶這個 token 卻不在帳上，落入 `evidenceWithoutClaim`（`tools/lane-status.ts:348,369,380`）。子代理用 `dist/` 的 `checkLaneEvidence` 在暫存 workspace 重現：`mismatch: true`、`evidenceWithoutClaim: [T-E578-01, T-E578-02]`；feature 改成 `e579-…` 則無。兩張票都有 PASS 報告。後果：integrator Stage 6 step 4 每次收波跑 `--rollup`（`content/skill-integrator.md:205`），VERDICT 印「reconcile before closing」（`tools/lane-status.ts:962`）；exit code 一律 0（`:1189`）。引用 `checkLaneEvidence`／rollup 的測試：`test/e177b-lane-status`、`e459-pass-evidence-rule`、`e367-lane-status-decode`、`e178b-lane-watch`、`e432-judge-report-checks`、`e462-stale-comments-wording`、`e556-judge-report-record`、`e178b-cut-prereview`（是否有雙票 lane 情境：未查證） | 子代理重現；本 session `sed -n` 抽查 |
| 4 drift 的 6 個舊 task | `tw_detect_drift` 仍報 `T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01..03`，都在 `.current/_primary/tasks.md`；6 個都不在 `.current/.config.json` 的 `driftBaselineIds`（165 筆）；`driftBaselineIds` 由 release step 7b 依 handoff `completed_tasks` 加入（`scripts/release.mjs:462-489`），手動加也允許（`docs/config.md:104-118`）。這 6 個為何漏加：未查證 | `tw_detect_drift`；`node -e` 讀 config |

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-14 | Q1 — 3a E578 commit 訊息數字 | 不處理、不開票：commit 歷史不改（§6 禁 `--amend`），訊息錯不影響地圖 | — |
| R2 | 2026-12-14 | Q2 — 3b 地圖 Resume 句 | 開票：`docs/agent-map.md:216` 的 Resume 子句補批次 lane 最終報告後送回的 `--relaunch`，引 `content/skill-integrator.md:165`，只改這一行 | — |
| R3 | 2026-12-14 | Q3 — 3c `:139` 引用範圍 | 不改：`scripts/release.mjs:443-452` 已支撐「only when git tracks it」 | — |
| R4 | 2026-12-14 | Q4 — 4 drift 的 6 個舊 task | 把 `T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01..03` 加進 `.current/.config.json` 的 `driftBaselineIds`，由人類手動或下次 release 的 release-engineer 做；不開票（spec-workshop 不寫 `.current/`） | — |
| R5 | 2026-12-14 | Q5 — 3d 多票 lane 的 EVIDENCE MISMATCH 假警報 | 開票（P3）修；修法另題 | — |
| R6 | 2026-12-14 | Q6 — 3d 修法 | 只改 `featureTicketToken`（`tools/lane-status.ts:209-212`）：feature 名稱為「lane 票號-第二段-…」且第二段是同字母開頭的「字母+數字」票號時取第二段，否則照舊取開頭；不改命名規則、不改 handoff | — |
| R7 | 2026-12-14 | Q7 — 3d 驗證 | 自動測試：雙票 lane（feature `e578-e579-x`，4 份 PASS 報告，帳上只有 T-E579-01、02）`checkLaneEvidence` 無 mismatch、rollup VERDICT 為 agrees 那行；另一情境單票 lane 行為不變；測試檔由 qa-engineer 定，比對整段 rollup 輸出的現有測試列進 allowed paths | — |
| R8 | 2026-12-14 | Q8 — R6 的誤判邊界 | 第二段須與 lane 票號字母相同、且純數字部分大於 lane 票號，才取第二段；`e486-e2e-tests` 照舊取 `e486`（`TICKET_ID_RE` 會把 `e2e` 認成票號，`node -e` 實測） | R6（部分：只改取第二段的條件） |
| R9 | 2026-12-14 | Q9 — 分票與波次 | 兩張 P3 票、同一波、互不依賴：E589 地圖 `:216` Resume 句（R2）；E590 lane-status 票號（R6–R8） | — |
| R10 | 2026-12-14 | Q10 — R6／R8 的適用位置 | 新取法只用在證據核對（`checkLaneEvidence`，`tools/lane-status.ts:346`），另寫一個取法；`featureTicketToken` 與 `laneIdFromBranch`（`:221-224`，`laneId` 欄 `:559`）不改；E590 加情境：分支 `feat/e578-e579-x` 的 `laneId` 仍為 `e578` | R6（部分：只改適用位置，取法條件照 R6、R8） |
| R11 | 2026-12-14 | Q11 — R8 的字母與數字（審票 A4） | 字母 = 第一個數字之前的部分；數字 = 第一段連續數字，忽略其後的字母尾碼；數字相同照舊取領頭票號（`e511a-e511b-x` → `e511a`） | R8（部分：定義字母與數字） |

## Open questions

所有問題已裁定（R1–R11）。人類 2026-12-14 確認 R1–R11 全照建議的裁定是自己的決定。

審票：2026-12-14，ticket-reviewer 子代理（subagent 模式）第 1 輪：1 項阻擋、7 項建議。B1（`TICKET_ID_RE` 未 export，「reuse」走不通）→ 已改：E590 改寫為對領頭票號後的文字呼叫 `resolveLaneName`、不碰 `tools/lane-paths.ts`；A1（voided 帳本 fallback 仍用領頭票號）→ 已寫進 E590；A2（`:370` 應為 `:369`）、A6（3a 引文）→ 已改；A3（E589 第三種情況使「either request」不對，`content/skill-integrator.md:165` 的送回 relaunch 同樣排隊）→ 已寫進 E589 與 S1；A5（漏列讀原始碼的測試）、A7（S6 措辭）→ 已改；A4（帶字母尾碼的票號怎麼比）→ 轉 Q11。

審票第 2 輪：2026-12-14，同一子代理：`close`，0 項阻擋、2 項建議。B1 確認已修；建議一（第二段不是票號時 `resolveLaneName` 回 `LEGACY_LANE`）→ 已寫進 E590 Context；建議二（R11 的 replaces 欄）→ 已改為 R8（部分）。

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E589 | — |
| 1 | E590 | — |

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-14 | human | 核准 R1–R11、票 E589、E590 與波次表（第 1 波 E589、E590，互不依賴） | 本 session |
