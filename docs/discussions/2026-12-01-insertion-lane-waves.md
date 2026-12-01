# 插入 lane：在哪個整合者 session 做、波次號怎麼標（2026-12-01）

來源：操作者在本 session 提出；承接 `docs/discussions/2026-12-01-conductor-skip-done-waves.md` 裁定 Q4（調節器本身的修正已切成 E485，不在此重開）。

## 現況查證

- 原規劃：`docs/discussions/2026-11-27-integrator-session-rotation.md` R1——每個 `波次` 換一個新的整合者 session，調節器是唯一一直開著的 session。
- integrator SOP 對插入 lane 只規定「開插入 lane 是人類的決定」（`content/skill-integrator.md:129`、`:243`），沒有規定它的波次號，也沒有規定由哪個 session 執行。Stage 6 step 7 說較後的 `波次` 由重跑 lane 啟動器開，人類也可要求在同一 session 繼續（`content/skill-integrator.md:215`）。
- 清單驗證沒有「同一波擁有檔不得重疊」的檢查碼；與波次有關的只有 `WAVE_NOT_INTEGER`、`DEPS_LATER_WAVE`（相依不得指向較後波次）（`tools/fanout-manifest.ts:237-242`）。
- lane 啟動器開「第一個還有 lane 未 finish 的波次」（`tools/lane-launch.ts:600`）。
- lane 啟動器拒跑整份清單：只要某 lane 的 `相依` 指向同一 `波次` 的另一 lane，訊息 `lane <x> depends on <y> in the same wave <n>; move <x> to a later wave`（`tools/lane-launch.ts:252-257`、`:267`、`:80`）。審票者 2026-12-01 指出；e481、e484 的 `相依` 都是「無」（`specs/fanout-e480.md:23-24`），這次未觸發。
- integrator SOP Stage 6 step 1 *Close the manifest*（`content/skill-integrator.md:208`）沒有條件，每次收波都把狀態行改成 `已結案`；E485（裁定 Q1，`docs/discussions/2026-12-01-conductor-skip-done-waves.md`）規定調節器遇已結案清單不開任何後續波次。實務上中間波次未結案：`specs/fanout-conductor-s9.md` 在 `15ba210c` 為「第 2 波待開始」、`e8cdb4b8` 為「第 3 波…」，`9d54361e` 才「已結案」。
- 調節器以 wave-done 報告推進；`waveDoneAt` 預設 `merged`，要等該波的 PR 合併（判定 `tools/conductor.ts:252-254` `prFactMet`）。
- 實例 `specs/fanout-e480.md`（`git log` 與 Decisions 表）：
  - 11-30 18:13 規劃第 1 波 e480；19:33 第 1 波 lane 收工、清單第一次結案。
  - 整合層 CI 紅（E481 測試名含雙引號），人類裁定「本波開第 2 波 lane e481 … 讓 PR 能過」（Decisions 第 74 列）；12-01 10:20 清單加第 2 波。
  - e481 合回後 `npm audit` 出現新的 CRITICAL，人類裁定「開第 3 波插入 lane e484 … 合回後與本波一起開 PR」（第 77 列）；13:43 清單加第 3 波。
  - 14:14 清單第二次結案，三波一起以 PR #246 合併。同一個整合者 session 從 11-30 一路做到 12-01。
  - 兩條插入 lane 都是「本波 PR 合不了」的阻擋修正，都以 `integ/e480` 為 base。
  - 為何標成第 2、3 波而不是第 1 波：未查證（清單與信箱都沒寫理由）。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-01 | 擋住本波 PR 的插入 lane | 標本波的波次號，由本波整合者執行；它是本波完成（PR 合併）的一部分。 | — |
| Q2 | 2026-12-01 | 不擋本波 PR 的插入 | 寫成清單較後的一波；本波整合者只記進清單、不開它；本波 PR 合併後由調節器開新的整合者執行。 | — |
| Q3 | 2026-12-01 | 長時間整合者 session 中途換 | 不換。擋住 PR 的修正再久也留在本波整合者 session；只有波次之間換 session。 | — |
| Q4 | 2026-12-01 | 規則放哪 | 只寫進 integrator SOP（`content/skill-integrator.md`），不加工具檢查。 | — |
| Q5 | 2026-12-01 | 誰判定擋不擋 PR | 整合者在插入 lane 的提議裡寫明分類（擋本波 PR／不擋）與理由，人類核准開 lane 時一併裁定，記進清單 Decisions 列。 | — |
| Q6 | 2026-12-01 | 無調節器時 | Q2 只在有調節器時適用；無調節器時維持 `content/skill-integrator.md:215` 現行做法（重跑啟動器，或人類說在同一 session 繼續）。 | — |
| Q7 | 2026-12-01 | 規則放在 SOP 哪裡 | 接在 `### Mid-wave base fix` 第一段「…is the human's decision.」之後，同一行，不另開小節，SOP 行數不變（269）。試跑：另開小節 → 11 個失敗分佈 8 檔；接在原段 → 5089 pass / 2 fail，皆為 `test/e428-tracker-mirror.test.mjs` 的整檔 sha256。基線 5091 pass / 0 fail。 | — |
| Q8 | 2026-12-01 | 本波插入 lane 的 `相依` | Copy 加一句：標在本波的插入 lane 不在 `相依` 寫本波其他 lane（base 是整合分支，已含它們）；避開啟動器同波相依拒跑。 | — |
| Q9 | 2026-12-01 | 收波時結案 | Stage 6 step 1 *Close the manifest* 改為只在沒有更晚的 `波次` 待開時結案，否則狀態行寫下一個要開的波次；同行內修改，併入 E486。試跑（Q7 與 Q9 兩處修改）：5087 pass / 4 fail——`test/e428-tracker-mirror.test.mjs` 整檔 sha256（2）、`test/e329-integrator-sop-followups.test.mjs` 的 `STAGE6_CLOSE` 逐字常數（2）；SOP 仍 269 行。 | — |
| Q10 | 2026-12-01 | Stage 6 step 4 | 不改：CI 紅、無單一負責 lane → 報告人類，人類決定開插入 lane 後走本票規則。 | — |

Q1–Q7 皆照建議接受、未改動；人類 2026-12-01 在本 session 確認裁定是自己的。Q8–Q10 為審票第 1 輪阻擋 B1 與建議 1、3 轉成的問題，同樣照建議接受；人類 2026-12-01 在本 session 確認 Q8–Q10 也是自己的裁定。

審票：2026-12-01，ticket-reviewer 子代理（subagent 模式）兩輪。第 1 輪：1 項阻擋（B1 同波 `相依` 觸發啟動器拒跑 → 轉為 Q8 由人類裁定）、6 項建議（收波結案 → Q9；Stage 6 step 4 → Q10 不改；措辭、S1 指明檔案、紀錄行號 → 已直接改；E485 引用待 PR #247 合併、E486 backlog 列於核准時補）。第 2 輪：`close`；另 1 項建議（S3 行首三格縮排）已直接改票。

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E486 | — |

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-01 | human | 核准票檔 `docs/tickets/E486.md`（S1–S4、Copy / Strings `sop.insertion-lane`、`sop.close-manifest`，依 Q1–Q10）與波次表（第 1 波 E486，無相依）；`check-tickets` 0 problem、`fanout.mjs waves`（試算清單，未提交）ok；審票第 2 輪 `close` | 本 session 對話 |

