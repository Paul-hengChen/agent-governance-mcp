# 2026-12-14 — gate 觸發檢討的後續裁定

來源：`docs/retro-2026-12-14-gate-fire.md`（commit `a0ce4b7d`）第 1–5 項，以及「工具本身的小問題」。
同時進行中：E589（只改 `docs/agent-map.md:216`）、E590（`docs/tickets/E590.md:6` 的 allowed paths）。

## 查證

| 項目 | 現況 | 依據 |
|---|---|---|
| 1 `VISUAL_ROUND_EXCEEDED` | 沒有寫入能觸發；cap 在 `tools/transitions.ts:391`，計數在 `:652-664`；handoff 欄位 `tools/handoff-types.ts:81`；metrics `tools/metrics.ts:21,124`、`scripts/summarize-metrics.mjs:95`、`tools/gate-stats.ts:59,104`；handoff schema 目前 17 | `gates/registry.ts:67`；`schema/versions.ts:8` |
| 2 E420 | 仍寫「先在新流程重新量測」；v5 後視覺 gate 只有 adopter C 一次（2026-12-09），該 feature 是否收尾：未查證 | `docs/backlog.md:543`；報告第 2 項 |
| 3 lease override | 只在 lease-held 分支、file mode 內檢查 | `tools/handoff-orchestrator.ts:349-375`；`gates/lease-override.ts:17` |
| 3 scope decision | 只在 build-entry 邊、design 檔 Mode ≠ no-design 時啟用；`feature-split.md` 也可解；不分 storage mode。cut approval 只在 file mode | `tools/handoff-orchestrator.ts:413-421,459-460`；`gates/visual.ts:81-94`；`gates/scope-decision.ts:15-16` |
| 3 dispatch pin tier | 不在 pipeline；zod 在 tool boundary 擋下，registry 只存說明 | `tools/registry.ts:286-295`；`gates/registry.ts:620-630` |
| 3 external refs | file mode only；只有 `unresolved` 擋 | `tools/handoff-orchestrator.ts:495-504`；`tools/registry.ts:423` |
| 4 三個證據 gate | 沒有嚴格包含關係；唯一可能的子集（file mode judge PASS 的新 id）未查證 | `tools/handoff-orchestrator.ts:816-835,899-947,1300-1317` |
| 5 `REPRO_MANIFEST_MISSING` | 主要擋在 qa→sr 交接，被拒的是 sr 的第一筆寫入，缺的是 qa 的檔；sr、qa SOP 都有寫，coordinator SOP 沒寫 | `tools/handoff-orchestrator.ts:606-610`；`tools/telemetry.ts:57`；`content/skill-sr-engineer.md:29`；`content/skill-qa-engineer.md:56`；`grep expected-red content/coord-*.md` 0 筆 |
| registry 數量 | 33；`test/e26-gate-stats.test.mjs:80` 與 `test/e308-single-source-tier-enum.test.mjs:96` 釘住 | `grep -c 'errorCode: "' gates/registry.ts` |

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-14 | Q1 — 範圍 | 只處理報告第 1–5 項與 `tw_gate_stats` 舊名計數；第 6、7 項不討論 | — |
| R2 | 2026-12-14 | Q2 — 第 1 項拆票 | 移除 `VISUAL_ROUND_EXCEEDED` 從 E420 拆出另開新票；E420 刪掉第 (3) 步 | — |
| R3 | 2026-12-14 | Q3 — E420 時機 | 本次不切 E420，只把 adopter C 2026-12-09 的數據補進票 | — |
| R4 | 2026-12-14 | Q4 — 第 5 項修法位置 | 修在 coordinator SOP 的 Dispatch Brief Template 與 lane brief 範本：每次 qa 派工都要交 expected-red manifest 或 no-new-test record；不改 sr SOP、不做工具骨架 | — |
| R5 | 2026-12-14 | Q5 — 第 1 項新票範圍 | 一起移除 `VISUAL_ROUND_CAP`、handoff `visual_round`／`visual_rounds_total`（handoff schema 17→18，舊檔 lazy migration 刪欄）、metrics `visual_rounds` 與 `one_pass` 的 visual 條件、`scripts/summarize-metrics.mjs` 與 `tools/gate-stats.ts` 的 visual 欄位；舊 `metrics.jsonl` 不改寫，讀到舊欄位忽略 | — |
| R6 | 2026-12-14 | Q6 — lease override | `LEASE_OVERRIDE_AUDIT_MISSING` 併入 `FEATURE_LEASE_HELD`：無 audit note 的 override 回 `FEATURE_LEASE_HELD`，hint 註明補 `lease-override:` note；移除該 code、`gates/lease-override.ts`、const-08 對應段 | — |
| R7 | 2026-12-14 | Q7 — scope decision | `SCOPE_DECISION_REQUIRED` 併入 `CUT_APPROVAL_REQUIRED`：design-armed 時 cut approval gate 同時要求 scope decision（`scope_decision: single-feature` 或 `.current/feature-split.md`）；接受 SQLite 模式不再檢查 scope decision | — |
| R8 | 2026-12-14 | Q8 — dispatch pin tier | 從 `gates/registry.ts` 移除 `DISPATCH_PIN_TIER_REJECTED`，保留 zod enum；`content/coord-02-host-dispatch.md:36` 改為不點名該 code | — |
| R9 | 2026-12-14 | Q9 — external refs | `EXTERNAL_REFS_UNRESOLVED` 維持現狀 | — |
| R10 | 2026-12-14 | Q10 — 第 4 項證據 gate 重疊 | 不開票，結案：三者無嚴格包含關係，無可移除 | — |
| R11 | 2026-12-14 | Q11 — `AC_EXECUTION_LOG_MISSING` | 本次不開票，下次檢討再看：SOP 已寫、telemetry 不記觸發分支，原因不可考 | — |
| R12 | 2026-12-14 | Q12 — `tw_gate_stats` 改名對照 | `tools/gate-stats.ts` 加舊名→新名對照表（目前一筆 `NON_QA_COMPLETED_TASKS_REJECTED`→`NON_JUDGE_COMPLETED_TASKS_REJECTED`），舊名次數算到新名；R2、R6、R7、R8 移除的 code 不入表，仍列 `unregistered` | — |
| R13 | 2026-12-14 | Q13 — R4 修正 | 只改 `content/coord-02-host-dispatch.md` 的 Dispatch Brief Template：加一行僅 qa-engineer 派工時出現的固定行，要求交接 sr 前寫好 expected-red manifest 或 no-new-test record（刪除型、無新測試的票也一樣）；不存在的「lane brief 範本」刪除 | R4 |
| R14 | 2026-12-14 | Q14 — 分票與波次 | 三張票：A = R2+R5+R12；B = R6+R7+R8；C = R13。第 1 波 A、C，第 2 波 B；都排在 E589 合進 `main` 之後 | — |
| R15 | 2026-12-14 | Q15 — 優先度與 E420 | 三張票皆 P3；E420 那一列由 spec-workshop 在本次 commit 刪第 (3) 步並補 adopter C 2026-12-09 數據 | — |
| R16 | 2026-12-14 | Q16 — `computeNewRound` 參數位置 | `tools/transitions.ts` 的 `prev_visual_round` 與 `tools/storage.ts` 的 `visualRound` 位置參數保留但不讀（E435 qa 參數先例），只移除回傳值與 handoff 欄位 | — |
| R17 | 2026-12-14 | Q17 — SQLite 欄位 | SQLite `visual_round` 欄留在表中不讀，SQLite schema 維持 2 | — |
| R18 | 2026-12-14 | Q18 — R6 修正 | `gates/lease-override.ts` 保留，`classifyLeaseOverride` 照舊判斷 audited；只有 unaudited 改回 `FEATURE_LEASE_HELD` | R6（僅「移除 `gates/lease-override.ts`」一句） |
| R19 | 2026-12-14 | Q19 — 撤回 R8 | `DISPATCH_PIN_TIER_REJECTED` 維持現狀：zod 錯誤文字帶該 code、契約測試要求登記、只有登記的 code 寫 telemetry；registry 最終 33→32（E591）→30（E592） | R8 |
| R20 | 2026-12-14 | Q20 — cut approval 與 scope decision 都缺 | design-armed 寫入兩者都缺時，回一次 `CUT_APPROVAL_REQUIRED`，hint 同時列出兩者；E592 加一個情境驗證 | — |
| R21 | 2026-12-14 | Q21 — `prev_visual_rounds_total` | `computeNewRound` 最後一個參數 `prev_visual_rounds_total` 直接刪除（尾端有預設值，不移位） | — |

## Wave table

E589 is in flight (`specs/fanout-e589-e590.md`) and is not part of this table. E591 and E592 change `docs/agent-map.md`, so this table starts only after E589 is merged into `main` (E591's ticket names E589 in `depends on`).

| wave | ticket | depends on |
|---|---|---|
| 1 | E591 | — |
| 1 | E593 | — |
| 2 | E592 | E591, E593 |

## Ticket review

2026-12-14，ticket-reviewer 子代理，兩輪：第 1 輪 3 個阻擋項、10 個建議；第 2 輪 `close`。2 個阻擋項（E591 漏 `test/drift-skew.test.mjs`、E593 S2 的指令在未改動時也會通過）與建議 4–7、9–12 由 spec-workshop 修正票面；阻擋項 3 由人類裁定 R20，建議 8 由人類裁定 R21。

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-14 | human | 裁定 R1–R21（R4 由 R13 取代、R8 由 R19 撤回、R6 由 R18 修正）、票檔 E591、E592、E593、波次表（第 1 波 E591、E593，第 2 波 E592，排在 E589 合進 `main` 之後）、backlog 三列與 E420 修改；人類確認裁定皆為本人決定 | 本 session（spec-workshop） |
