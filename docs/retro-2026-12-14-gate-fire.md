# Gate 觸發檢討 — 2026-12-14

依 `docs/gate-retro-procedure.md` 執行。只做分析，不改任何程式或規則；每一項退役或合併都要人類裁定後另開票。
上一次是 2026-11-10 的檢討（E418–E420；紀錄可用 `git show daa628f2:docs/discussion-2026-11-10-gate-retro-and-full-auto.md` 讀取）。

## 資料來源

| workspace | 期間 | 拒絕次數 | 備註 |
|---|---|---|---|
| 本 repo | 2026-07-10 至 2026-12-14 | 163 | `metrics.jsonl` 有 84 個 feature：one-pass 0.69，review rounds 平均 0.36（最高 2），hops 平均 4.87（最高 10） |
| adopter A（API gateway，非設計稿） | 2026-09-29 至 2026-10-27 | 29 | 無 metrics |
| adopter B（有設計稿的裝置端 app） | 2026-07-22 至 2026-10-27 | 121 | 無 metrics；未去重前 198 行 |
| adopter C（有設計稿的 web app） | 2026-11-23 至 2026-12-09 | 6 | 唯一在 v5 流程上有資料的 adopter |
| adopter D | 2026-11-04 | 3 | 樣本很小 |

合計 322 次。本 repo 與 adopter B 用 `tw_gate_stats` 計數（已去重）；其餘三個直接讀 `telemetry.jsonl`。
**注意：** adopter A、B 從 2026-10-27 之後就沒有資料，所以它們反映的全是 v5.0.0（2026-11-25）之前的流程。
v5 之後的資料只有本 repo 和 adopter C（共 30 次）。

## 觸發次數（目前 registry 有 33 個 code）

| code | 本 repo | A | B | C | D | 合計 | v5 之後 |
|---|---|---|---|---|---|---|---|
| `TRANSITION_REJECTED` | 66 | 8 | 65 | 0 | 1 | 140 | 8 |
| `AC_EXECUTION_LOG_MISSING` | 26 | 12 | 6 | 3 | 0 | 47 | 6 |
| `EXPECTED_RED_DIFF_MISSING` | 30 | 1 | 10 | 0 | 0 | 41 | 1 |
| `NON_JUDGE_COMPLETED_TASKS_REJECTED`（舊名 `NON_QA_…`） | 11 | 0 | 9 | 0 | 0 | 20 | 0 |
| `QA_COMPLETION_EVIDENCE_MISSING` | 5 | 0 | 7 | 0 | 0 | 12 | 0 |
| `REPRO_MANIFEST_MISSING` | 11 | 0 | 0 | 1 | 0 | 12 | 12 |
| `VISUAL_EVIDENCE_MISSING` | 0 | 2 | 7 | 2 | 0 | 11 | 1 |
| `FEATURE_LEASE_HELD` | 5 | 0 | 3 | 0 | 0 | 8 | 1 |
| `MISSING_REVIEW_EVIDENCE` | 2 | 1 | 3 | 0 | 2 | 8 | 0 |
| `VISUAL_REPORT_INCOMPLETE` | 0 | 1 | 5 | 0 | 0 | 6 | 0 |
| `CUT_APPROVAL_REQUIRED` | 3 | 2 | 0 | 0 | 0 | 5 | 0 |
| `AGENT_ID_REQUIRED` | 1 | 0 | 3 | 0 | 0 | 4 | 0 |
| `HOP_CAP_EXCEEDED` | 0 | 0 | 2 | 0 | 0 | 2 | 0 |
| `SOURCE_CREDIBILITY_UNVERIFIED` | 0 | 2 | 0 | 0 | 0 | 2 | 0 |
| `MISSING_EVIDENCE` | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| `QA_REVIEW_TARGET_REQUIRED` | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| `PASS_TASKS_INCOMPLETE` | 1 | 0 | 0 | 0 | 0 | 1 | 1 |
| `VISUAL_PROVENANCE_MISSING` | 0 | 0 | 1 | 0 | 0 | 1 | 0 |

五個 workspace 都**從未觸發**的有 15 個：`REVIEW_ROUND_EXCEEDED`、`VISUAL_ROUND_EXCEEDED`、`SR_RETURN_CAP_EXCEEDED`、
`SCOPE_DECISION_REQUIRED`、`EXTERNAL_REFS_UNRESOLVED`、`LEASE_OVERRIDE_AUDIT_MISSING`、`VISUAL_BASELINES_REQUIRED`、
`VISUAL_WIDGETS_UNVERIFIED`、`VISUAL_ASSERTIONS_REQUIRED`、`BASELINE_MANIFEST_MISSING`、`BASELINE_PROVENANCE_INCOMPLETE`、
`PIXEL_GATE_ATTESTATION_MISSING`、`REVIEW_VERDICT_STATUS_MISMATCH`、`NON_REVIEWER_VERDICT_REJECTED`、`DISPATCH_PIN_TIER_REJECTED`。

## 建議清單

### 1. 直接移除：死碼（1 個 code）

**`VISUAL_ROUND_EXCEEDED`**：v5 之後不可能觸發，不只是「零觸發」而已。
- `visual_round` 只在 `qa-engineer:FAIL`（且 notes 帶 `visual_fail:`）時加一（`tools/transitions.ts` 的 `computeNewRound`）。
- 從 E435 起，路由矩陣裡沒有任何邊能到 `qa-engineer:PASS` 或 `qa-engineer:FAIL`；self-loop 快速通道也只放行 `In_Progress→In_Progress` 和 `Blocked→Blocked`。本次以 `allowedSuccessors()` 走完整個矩陣確認過。
- 程式註解（`computeNewRound`）和 registry 註解也都說這段已經休眠。
- 可以一起移除的：`VISUAL_ROUND_CAP`、`visual_round` 和 `visual_rounds_total` 這兩個計數器、metrics 的 `visual_rounds`（v5 之後永遠是 0），以及 `one_pass` 裡的 visual 項。這會牽動 handoff schema，需要一次 migration。
- 這項本來就在 E420 範圍內，可以從 E420 抽出先做，因為它不需要等重新量測。

### 2. 合併：視覺系列 9 個 code 合成 3 個（已有票 E420）

9 個視覺 code 只有 3 個觸發過：`VISUAL_EVIDENCE_MISSING` 11 次、`VISUAL_REPORT_INCOMPLETE` 6 次、`VISUAL_PROVENANCE_MISSING` 1 次。
另外 6 個在三個有設計稿的 workspace 裡全部是零。

**給 E420 的新數據：** adopter C 在 2026-12-09 由 `code-reviewer` 觸發了 `VISUAL_EVIDENCE_MISSING`。這是 v5 流程上第一次視覺 gate 觸發，
證明 E434 之後這條路徑還碰得到。E420 要求的「先在新流程上重新量測」已經有第一筆資料，但樣本還不夠。

建議的合併方式（predicate 全部保留，只合併錯誤碼和說明文字）：

| 合併後 | 吸收的 code | 意思 |
|---|---|---|
| `VISUAL_EVIDENCE_MISSING` | （不變） | 沒有視覺證據檔 |
| `VISUAL_REPORT_INCOMPLETE` | `VISUAL_WIDGETS_UNVERIFIED`、`VISUAL_PROVENANCE_MISSING`、`PIXEL_GATE_ATTESTATION_MISSING` | 報告內容不齊 |
| 新的 design 前置條件 code | `VISUAL_BASELINES_REQUIRED`、`VISUAL_ASSERTIONS_REQUIRED`、`BASELINE_MANIFEST_MISSING`、`BASELINE_PROVENANCE_INCOMPLETE` | 設計檔缺必要段落 |

說明文字的分量：`skill-reviewer-visual.md` 18.5 KB、`skill-design-auditor.md` 22.6 KB、`const-07` 加 `const-13` 3.8 KB。
這些只在 design-armed 模式下載入，所以省下的 context 只有設計稿專案拿得到。

### 3. 退役或合併候選：要人類裁定（4 個 code）

| code | 建議 | 依據 |
|---|---|---|
| `LEASE_OVERRIDE_AUDIT_MISSING` | 併入 `FEATURE_LEASE_HELD`：沒附 audit note 的 override 直接回 `FEATURE_LEASE_HELD`，hint 註明要補 `lease-override:` | 0 次。adopter B 用了 9 次 `lease_override`，每次都有寫 audit note。拿掉後少一個 code、一個 gate 模組（`gates/lease-override.ts`）、const-08 一段 |
| `SCOPE_DECISION_REQUIRED` | 併入 cut approval：人類批准 cut 時一起確認 scope | 0 次。和 `CUT_APPROVAL_REQUIRED` 擋的是同一條 build-entry 邊、同一個前一狀態（`pm:In_Progress`）。`scope_decision` 是 attested 欄位，每個 feature 都有填。只在 design-armed 時啟用 |
| `DISPATCH_PIN_TIER_REJECTED` | 從 gate registry 拿掉，保留 zod enum 當一般輸入驗證 | 0 次。它就是 schema 驗證，不是治理規則，不需要 telemetry 也不需要 prose 說明 |
| `EXTERNAL_REFS_UNRESOLVED` | 較弱的候選：降成 advisory，或維持現狀 | 0 次，兩個 adopter 共 56 份 handoff 都有填 `external_refs`。但 `unresolved` 狀態是 agent 自己回報的，所以這個 gate 只擋得住「自己承認沒處理完又硬往下走」的情況，實際把關效果有限 |

如果四項全部採納，再加上第 1、2 項：registry 會從 33 個 code 減到 22 個（若 `EXTERNAL_REFS_UNRESOLVED` 保留則是 23 個）。

### 4. 值得查的重疊（還不是建議）

`MISSING_EVIDENCE`（1 次，2026-07）、`QA_COMPLETION_EVIDENCE_MISSING`（12 次，最後一次 2026-10-21）、`MISSING_REVIEW_EVIDENCE`（8 次）
三個都在 judge 的 PASS 寫入時檢查證據檔。E435 之後只有 judge 能增加 `completed_tasks`，`MISSING_EVIDENCE` 的觸發範圍可能已經被
`QA_COMPLETION_EVIDENCE_MISSING` 涵蓋。要確認 pipeline 順序和兩者對「新增的 id」與「全部 id」的差異之後才能下結論。

### 5. 太常觸發：該修上游，不是修 gate

- **`REPRO_MANIFEST_MISSING`**：v5 之後最常觸發的 code（12 次，全部是 `sr-engineer`）。本 repo 自 2026-11-30 起有 11 個 feature 各撞一次，
  等於每條 bugfix lane 的 sr 都會漏一次。gate 有做事，但規則顯然沒傳到 sr 手上。建議在 sr SOP 的完成檢查清單或 lane brief
  範本裡直接列出這一步，或由工具先產生 manifest 骨架。
- **`AC_EXECUTION_LOG_MISSING`**：v5 之後 6 次，全部是 `code-reviewer`。同樣的處理方式。
- **正面結果**：`TRANSITION_REJECTED` 由 `qa-engineer` 觸發的次數，v5 之前 44 次，之後 1 次。E435 的流程改寫確實讓 qa 不再走錯路。

### 6. 保留

| code | 類別 | 理由 |
|---|---|---|
| `REVIEW_ROUND_EXCEEDED` | 安全煞車，沒碰過 | review rounds 最高才 2，上限 4。沒觸發代表流程正常，不代表規則沒用 |
| `HOP_CAP_EXCEEDED` | 有作用 | adopter B 真的撞到 2 次 |
| `SR_RETURN_CAP_EXCEEDED` | 樣本太短 | 2026-11-20 才上線 |
| `REVIEW_VERDICT_STATUS_MISMATCH`、`NON_REVIEWER_VERDICT_REJECTED` | 嚇阻型 | builder ≠ judge 的身份檢查，是整套最核心的原則 |
| `NON_JUDGE_COMPLETED_TASKS_REJECTED` | 有作用 | 舊名下觸發 20 次；改名後的零是假象 |
| `QA_REVIEW_TARGET_REQUIRED`、`PASS_TASKS_INCOMPLETE`、`AGENT_ID_REQUIRED`、`SOURCE_CREDIBILITY_UNVERIFIED` | 很少觸發，成本低 | 下次再看 |

### 7. 已裁定保留，數據沒變

- **Auto-tier**：2026-11-10 裁定保留，本次不再提出。
- **Token budget brake**：2026-11-13 裁定保留。五個 workspace 都沒設 `tokenBudgetPerFeature`，也沒有任何 `usage.jsonl`。只記錄數據，不提新案。
- **Manifest tier**：本 repo 的 `.config.json` 已經開啟 `cutApprovalAutoTier.manifest`，batch lane 也依賴它。已不是候選。

## 工具本身的小問題

`tw_gate_stats` 把舊名 `NON_QA_COMPLETED_TASKS_REJECTED` 列成 `unregistered`，讀的人容易誤以為新名字從沒觸發。
可以在 `tools/gate-stats.ts` 加一張改名對照表，把舊名的次數算到新名下。
