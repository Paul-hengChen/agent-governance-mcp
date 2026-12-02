# 測試只更新比對基準時不停票（2026-12-02）

來源：操作者在本 session 提出（無 tracker 項目）。起因：conductor precheck 第 1 波 integrator 在派工前發現 E485 的 import 讓 `test/lane-paths.test.mjs` 的 importer 名單變紅，停下來問人類（見 `docs/discussions/2026-11-30-conductor-launcher-precheck.md` R32）。操作者回饋：自動化流程常因這類問題停下問人，體驗很差。本紀錄只處理方向 A（這類測試改動不再找人）；方向 B（減少釘死的測試）之後另開。

## 現況查證（agc `main` @ `67655cc4`）

- **批次停票規則**：`docs/ticket-format.md:233-236`、`docs/lane-protocol.md:63`——工作需要允許路徑以外的檔案就停票，沒有例外。
- **integrator 派工前**：`content/skill-integrator.md:89` Stage 1 步驟 1 要找出整份比對輸出的測試；不在票的 allowed paths 就在 Stage 2 前送回票檔作者，integrator 不改票檔（同檔 :92 步驟 4）。
- **常設規則「無主紅檔直接劃給該 lane」**：人類 2026-11-25 在 `specs/fanout-pre-v5-w2.md:67` 採用，之後每份 manifest 都抄一份（例：`specs/fanout-conductor-precheck.md:36`）。它只改 manifest 的擁有欄，不改票的 allowed paths；只在 manifest 層，不在 agc 的通用文件裡。
- **常設規則用過的次數**：`specs/fanout-post-v5-w2..w8.md` 共 8 列 `整合者` Decisions。其中兩次就是 `test/lane-paths.test.mjs`：`specs/fanout-post-v5-w6.md:121`（REG1 名單 8 → 9 條）、`specs/fanout-post-v5-w8.md:103`（CALLERS2 名單加 `tools/lane-launch.ts`，和這次 E485 同一種）。那兩次都沒有停下問人類。
- **為什麼這次停了**：批次 lane（`docs/lane-protocol.md:63`）以票的 allowed paths 為準，常設規則只改 manifest，管不到票檔；integrator 又不能改票檔，只能送回票檔作者，於是找人。
- **釘死的測試數量**（`test/` 333 個檔）：20 個釘檔案行數（`grep -lE 'split\("\\n"\)\.length|lines\.length, [0-9]{2,}' test/*.test.mjs`），16 個比對 golden／expected 檔（`grep -lE '\.expected\.md|compose-golden' test/*.test.mjs`），另有 `test/lane-paths.test.mjs` 的 CALLERS1–3 等名單比對。
- **誰審測試改動**：lane 內 qa-engineer 寫測試、code-reviewer 審測試與 diff 後才 PASS（憲法 §2、§4）。

## 票

| id | 標題 | 裁定 |
|---|---|---|
| E499 | A batch lane updates a test that only needs a re-baseline instead of stopping for a person | R1–R4、R6、R8、R13、R14、R16–R18（憲法措辭依 R5） |
| E500 | The fan-out check lets a lane re-baseline a test it does not own when an added scenario runs that test | R5、R10、R11、R15 |
| E501 | The conductor never writes its own supplement for an integrator | R7 |

## 波次表

| wave | ticket | depends on |
|---|---|---|
| 1 | E500 | — |
| 1 | E499 | E500 |
| 1 | E501 | — |

建議的 lane 分組（由 integrator 在 Stage 1 定）：規則 lane（E500 → E499），conductor lane（E501）。E499 依賴 E500 是因為它寫進文件的放行規則由 E500 實作。三張票都在 `specs/fanout-conductor-precheck.md` 第 2 波合併後才開工（R9）：票檔的 `depends on` 寫 E492（E499、E500）與 E490（E501），波次表只能列本表的票，所以不列。

檢查（2026-12-02）：`node scripts/check-tickets.mjs` 3 個票檔（E499 8、E500 14、E501 2 個情境）、0 problem；試算 manifest（scratch，不 commit）`fanout.mjs validate` exit 0、`fanout.mjs waves` exit 0（3 張票、1 條相依保留）。測試影響以 subagent 在 scratch 複本試套各處文字並跑完整套件為準（結果見各票 allowed paths；審票第 1 輪另找到 `e422`、`e455` 兩檔，原因是票檔格式文件引用了別的路徑，已改寫法避開）。R18 的 PM 那句另在 scratch 複本單獨試套跑完整套件：唯一新紅是 `test/context-budget.test.mjs:484`（skill-pm 的 token 上限，零餘裕），照 R13 同一原則放寬，已在 E499 allowed paths。R13 的行號以 2026-12-02 為準，e486 lane 重設 context-budget 後會移動。

## 審票

### 第 1 輪（2026-12-02，ticket-reviewer subagent，票檔未 commit）

在 scratch 複本試套 E499 五處文字與 E501 一句並跑完整套件；E500 讀 `check`／`check --cut` 的輸出測試。6 個阻擋、8 個建議，E501 無問題。

| # | 票 | 質疑 | 處理 |
|---|---|---|---|
| 1 | E499 | R2 的 integrator 寫擁有欄會讓 `fanout.mjs waves` `OWNED_OUTSIDE_ALLOWED` 失敗，Stage 2 仍停 | 挑戰裁定 → Q14 → R14 |
| 2 | E499、E500 | `check --cut` 在 qa 之前跑，情境若由 qa 補，cut 時找不到 | 併入 Q14 → R14（誰先發現誰補，cut 時由 PM 在 `check --cut` 前補） |
| 3 | E499、E500 | golden／fixture 不會出現在驗證指令裡，R12 放行不了，兩票矛盾 | 挑戰裁定 → Q15 → R15 |
| 4 | E499 | 共享生成物的既有規則（`docs/lane-protocol.md:36`、`content/skill-integrator.md:161`）沒處理 | 挑戰裁定 → Q16 → R16 |
| 5 | E499 | `tf.rebaseline` 引用別的路徑，弄紅 `e422`、`e455` | 事實錯誤，已修：不寫路徑；E499 加 S7 |
| 6 | E499 | R4 寫步驟 1 與 4，票說步驟 4 不改 | R14 取代 R4 的「步驟 4」 |
| A1–A8 | E500、E499、紀錄 | S5 指名的 token、`check --cut` 輸出位置、`check --cut` 怎麼找工作樹（加 e447 兩檔）、「擁有」的比對方式與缺 `波次` 值、S8 的「unchanged」、`tf.rebaseline` 缺 R11、缺負向情境、R13 行號會移動 | 全部照改：E500 S5、Copy、Context、allowed paths、S9、S10、新 S7；`tf.rebaseline` 補沒有波次時的規則；紀錄註明行號日期 |

### 第 2 輪（2026-12-02，ticket-reviewer subagent，票檔未 commit）

第 1 輪 6 個阻擋與 A1–A8 確認已解決；試套後完整套件沒有 allowed paths 以外的紅。4 個阻擋、8 個建議。

| # | 票 | 質疑 | 處理 |
|---|---|---|---|
| B1 | E500、E499 | 任何被指名的無主路徑都放行，含票檔、fan-out manifest、原始碼 | 事實錯誤，已修：E500 排除票檔目錄、`specs/fanout-*.md` 與 `touches` 的 glob，加 S11；`cr.rebaseline` 涵蓋工具列為基準更新的每個檔，且須為測試、fixture 或 golden（R1(a)） |
| B2 | E499 | 新例外覆寫 `docs/lane-protocol.md:34`，但 `:59` 只說覆寫四處 | 事實錯誤，已修：`lp.override` 改五處並點名 §2 第一條 |
| B3 | E499、E500 | 同一波兩條 lane 都要更新同一個無主測試 | 挑戰裁定 → Q17 → R17 |
| B4 | E499 | PM SOP 沒寫 cut 前要補情境 | 挑戰裁定 → Q18 → R18 |
| A1–A8 | E500、E499、紀錄 | 情境數、知識檔留本機時的 `check`、worktree 內的 `--cut`、`--cut` 的負向情境、`touches` glob、讀 config 不寫檔與票檔查找失敗、標點與 `Added:` 行、`int.rebaseline` 只限批次 lane | 全部照改：E500 Context、S9、S10、S11；E499 `tf`／`lp` 要求反引號、`int.rebaseline` 限批次 lane |

### 收尾確認（2026-12-02，ticket-reviewer subagent，只讀）

第 2 輪 B1、B2 確認已修，B3、B4 由人類裁定為 R17、R18 並已寫進票，A1–A8 已修。結果 `close`。7 個建議已照改：`pm.rebaseline` 的觸發改成「cut 點名只需更新基準的測試（範圍切線的 `需要更新基準` 註記，或自己發現的紅）」；`cr.rebaseline` 寫明清單來源、修正格式註記；E500 另排除受檢的 manifest 本身，加 S12（`touches` 的 glob、票檔查找失敗）；`int.rebaseline` 補禁止欄明確列出的情況；紀錄寫明情境數。

**審票紀錄**：2026-12-02，ticket-reviewer subagent，兩輪加一次收尾確認。第 1 輪 6 個阻擋、8 個建議（3 個事實錯誤自修；#1–#4 中 3 個由人類裁定為 R14–R16）；第 2 輪 4 個阻擋、8 個建議（B1、B2 自修；B3、B4 由人類裁定為 R17、R18；建議全部自修）；收尾確認 `close`，0 個阻擋。

## Open questions

（目前沒有）

平行開發這一層（fan-out、lane、integrator、conductor、批次票、檔案邊界）的重新設計：人類 2026-12-02 決定暫緩，先完成本紀錄的修補，之後另找時間 refactor。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-02 | Q1 什麼算「只更新比對基準」 | 三條都成立才算：(a) 只改測試檔或它比對的 fixture／golden 檔；(b) 斷言的種類和比對對象不變，只換期待值；(c) 新期待值正好是本票自己的改動產生的（行數、名單多／少一項、重新產生的 golden、凍結的 hash）。刪測試、skip、放寬斷言（例：`deepEqual` 改成「至少包含」）、改比對對象都不算，照舊停票 | |
| R2 | 2026-12-02 | Q2 誰處理、要不要停 | 批次 lane 遇到符合 R1 的紅測試不停票：qa-engineer 改測試，code-reviewer 審查時逐條核對 R1；票檔 `## Added during build` 加一條情境，驗證為跑該測試的指令，批次摘要因此會列出。integrator 派工前就發現時，直接寫進 manifest 擁有欄並記一列 `整合者` Decisions，不送回票檔作者 | |
| R3 | 2026-12-02 | Q3 哪些情況仍要停 | 同一波已有別條 lane 擁有該測試檔，或本 lane 的禁止欄明確列出該檔 → 照舊停票。只落在禁止欄概括寫法（例：「其他 `test/**`」）裡的，照 R2 處理 | |
| R4 | 2026-12-02 | Q4 規則放在哪 | 寫進 agc 通用文件（`docs/ticket-format.md` *Batch summary*、`docs/lane-protocol.md` 停票規則、`content/skill-integrator.md` Stage 1 步驟 1 與 4），隨套件發給每個採用方；manifest 不再各自抄「無主紅檔直接劃給該 lane」常設規則 | 常設規則（`specs/fanout-pre-v5-w2.md:67`，人類 2026-11-25） |
| R5 | 2026-12-02 | Q5 工具也要放行 | `fanout.mjs check` 與 `check --cut` 對不在擁有欄的路徑，三條都成立就不算越界：本 lane 票檔 `## Added during build` 有一條情境的驗證指令寫到該路徑；同一波沒有別條 lane 擁有它；本 lane 禁止欄沒有明確列出它（R3）。輸出另列為「基準更新」。R1 的三條仍由 code-reviewer 核對，工具不判斷 | |
| R6 | 2026-12-02 | Q6 數量上限 | 不設上限；每個基準更新都列在批次摘要 | |
| R7 | 2026-12-02 | Q7 conductor 不自行補充 | `content/skill-conductor.md` Limits 一行行內追加：conductor 不寫自己的補充給 integrator；覺得 integrator 少了什麼，告訴人類。檔案維持 41 行 | |
| R8 | 2026-12-02 | Q8 怎麼切票 | 三張：E499 規則文字（R1–R4、R6，含憲法 manifest tier 條件 (3) 依 R5 修正措辭）、E500 工具（R5）、E501 conductor 一句（R7） | |
| R9 | 2026-12-02 | Q9 排程 | 三張票改的檔都被 `specs/fanout-conductor-precheck.md` 的 lane 擁有（`:23-26`）：E499、E500 依賴 E492，E501 依賴 E490，第 2 波合併後才開工；本次 fan-out 期間仍照舊規則 | |
| R10 | 2026-12-02 | Q10 `check --cut` 也讀票檔 | `check --cut` 另讀工作樹裡本 lane 的票檔，套用 R5；仍不跑 git，`runCheckCut` 的「只讀兩個檔」註解改寫（`tools/fanout-manifest.ts:2998-3001`） | |
| R11 | 2026-12-02 | Q11 沒有 `波次` 欄 | 整份 manifest 視為同一波：別條 lane 擁有該檔就停票 | |
| R12 | 2026-12-02 | Q12 「驗證寫到這個路徑」的比對 | `Verification: command` 裡以空白分隔的完整一段等於該路徑，或 `automated test` 情境指名的測試檔就是該路徑；子字串不算 | |
| R13 | 2026-12-02 | Q13 零餘裕的 budget 上限 | E499 把 `test/e118-reviewer-ac-completeness.test.mjs:237` 與 `test/context-budget.test.mjs:614`、`:653`、`:990` 的上限各放寬到新增文字的 bytes，兩檔列進 allowed paths | |
| R14 | 2026-12-02 | Q14 integrator 不寫擁有欄、由誰補情境（審票 #1、#2） | integrator 在 Stage 1 發現這類測試時不寫進擁有欄（否則 `fanout.mjs waves` 第 3 條檢查 `OWNED_OUTSIDE_ALLOWED` 失敗，Stage 2 停下，`tools/fanout-waves.ts:269-273`），只在該 lane 的範圍切線格寫「需要更新基準：`<path>`」；誰先發現誰在 `## Added during build` 加情境，cut 階段就是 PM，且在跑 `check --cut` 前加好；測試本身仍由 qa-engineer 改。Stage 1 步驟 4 不改 | R2 後半（integrator 寫擁有欄）；R4 的「步驟 4」 |
| R15 | 2026-12-02 | Q15 golden、fixture 怎麼算被指名（審票 #3） | 路徑以完整一詞（去掉反引號）出現在本 lane 票檔 `## Added during build` 某條情境的任何一行（標題、Given／When／Then／And、驗證行）就算指名；子字串不算 | R12 |
| R16 | 2026-12-02 | Q16 共享生成物（審票 #4） | repo 的 lane 規則列為共享生成物的檔（本 repo：`content/**`、compose golden、`test/context-budget.test.mjs`，`docs/lane-protocol-addendum.md:14`）不適用本例外，照舊：非擁有者變紅就停（`docs/lane-protocol.md:36`），integrator 合併時退回或合併後由 qa 統一重產一次（`content/skill-integrator.md:161`）。工具讀不到 addendum，這關由規則文字與 code-reviewer 把守 | |
| R17 | 2026-12-02 | Q17 同一波兩條 lane 都要更新同一個無主測試（審票 B3） | 兩條都照做；integrator 依序合併，第二條在該檔衝突時，由 qa 在合併後的樹上統一重做一次基準更新（同 `content/skill-integrator.md:161` 共享生成物的「合併後統一重產一次」），不停 | |
| R18 | 2026-12-02 | Q18 PM SOP（審票 B4） | `content/skill-pm.md` Cut 規則（`:35`）行內加一句：cut 預跑發現只需更新基準的測試時，先在票檔 `## Added during build` 加一條用反引號完整路徑指名它的情境，再跑 `check --cut`；E499 加這個檔 | |

## 核准

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-02 | human | 核准 R1–R18、票 E499–E501、本紀錄的波次表（一波：E500、E499（依賴 E500）、E501；三張都等 `specs/fanout-conductor-precheck.md` 第 2 波合併後開工） | 本 session，人類回覆「核准」；R1–R18 每題人類都照建議回答，未改任何答案，核准時確認為人類的決定；審票紀錄見「審票」一節 |
