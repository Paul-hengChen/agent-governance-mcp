# 2026-12-07 — E521 安裝 pin 與 v5 文件全面翻新

狀態：已核准（2026-12-07）。

## 問題

`docs/install.md` 的安裝指令仍 pin `#v4.0.0`（`docs/install.md:25,34,56,88,101,114,130,339,362,405`），`package.json:3` 與 `README.md:119,126` 已是 `5.0.0`。原因：發版腳本的 bump 步驟只改 README 的 pin（`scripts/release.mjs:1334-1346` `bumpVersionFiles`；前置檢查 `scripts/release.mjs:383-385` 也只看 README）。backlog 列：`docs/backlog.md:651`（E521，readme-v5.1.0 fan-out 中由人類裁定開立，見 `specs/fanout-readme-v5.1.0.md` Decisions 表 2026-12-07 人類列）。

已裁定的範圍（開票時）：(a) `docs/install.md` 所有 pin 改為目前版本；(b) 發版腳本與 README 一起改 `docs/install.md` 的 pin。限制：E521 須在 v5.1.0 發版前合併到 `main`，合併後 v5.1.0 的 release cut 從頭重切。

已有的：
- `docs/` 已在 release commit 可提交的目錄清單（`scripts/release.mjs:53`）。
- 發版腳本測試的假 repo 都沒有 `docs/install.md`：`test/e405-release-runner.test.mjs:71`、`test/e394-release-script.test.mjs:118`、`test/e463-release-gh-checks.test.mjs:127`；整串比對 `test/e405-release-runner.test.mjs:576`、bump 單元測試 `:223-229`。
- release-engineer SOP 寫 README pin：`content/skill-release-engineer.md:27,43`；逐字比對這兩行的測試只有 `test/e394-release-sop.test.mjs:261-265`；SOP 大小上限 15000 bytes（`test/e394-release-sop.test.mjs:46,75`），目前 14671 bytes；compose goldens 與 `test/context-budget.test.mjs` 不含此 SOP。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-07 | 人類指示（Q1–Q4 作答前提出） | 範圍擴大：檢查專案中所有文件，不只 `docs/install.md`；依 v5.0.0 之後的版本全面翻新修正，可刪除重寫 | 開票時的範圍 (a)(b)（擴大，不取消） |
| R2 | 2026-12-07 | Q1 缺 pin 就停 | `docs/install.md` 沒有 `#v<舊版>` pin 時，`bumpVersionFiles` 以 `VERSION_INCOHERENT` 停下，與 README 相同 | — |
| R3 | 2026-12-07 | Q2 prepare 前置檢查 | `scripts/release.mjs:383-385` 同時要求 `docs/install.md` 有 `#vX.Y.Z`、沒有上一個 tag 的 pin | — |
| R4 | 2026-12-07 | Q3 (a) 目標版本 | `docs/install.md` 全部 10 處 pin（含 `:25`、`:405` 兩行說明文字）改為 `#v5.0.0`；v5.1.0 發版時由腳本與 README 一起改 | — |
| R5 | 2026-12-07 | Q4 release-engineer SOP | `content/skill-release-engineer.md:27,43` 同時寫入 `docs/install.md` 的 pin；`test/e394-release-sop.test.mjs:261-265` 隨之更新 | — |
| R6 | 2026-12-07 | Q5 文件範圍 | 翻新只限現行參考文件：`README.md`、`CONTRIBUTING.md`、`CLAUDE.md`、`AGENTS.md`、`docs/` 下 install、config、architecture、arming、http-mode、lane-protocol（含 addendum）、release-cd、schema-versions、ticket-format、migration-v5、gate-retro-procedure、dependency-advisories；歷史紀錄（`CHANGELOG.md`、`docs/backlog.md`、`docs/discussions/`、`docs/tickets/`、`specs/`、`research/`、qa / review 報告）不動 | — |
| R7 | 2026-12-07 | Q6 帶日期的舊報告 | `docs/` 下帶日期的舊報告與根目錄 `NEW-TICKETS.md` 原地保留、不改內容 | — |
| R8 | 2026-12-07 | Q7 `content/**`、`templates/` | 排除在翻新之外，只做 R5 的兩行 | — |
| R9 | 2026-12-07 | Q8 拆票與發版 | E521 維持窄範圍（install.md pin、發版腳本、R5 兩行），放第 1 波；文件翻新另開新票號（E522 起）放後續波次；v5.1.0 等全部合併後才發版 | — |
| R10 | 2026-12-07 | 人類指示（隨 Q1–Q8 作答提出） | 範圍再擴大：`docs/discussions/2026-12-03-stale-test-audit.md` 的測試重查一併納入本輪；並確保測試不再涵蓋文件，改文件不應讓測試變紅 | 該紀錄 Rulings 第 1 列「本次不切票」、`docs/discussions/2026-12-07-readme-v5.1.0.md` R15「另開一輪」 |
| R11 | 2026-12-07 | Q9 「測試不涵蓋文件」的定義 | 沒有測試讀取任何受 git 追蹤的 `.md` 原文（`content/**`、`templates/**` 除外）；`docs/lane-protocol.md`、`docs/ticket-format.md` 雖會發給代理，也算文件；測程式行為而以文件為輸入的測試（render 不抄 lane-protocol 內容、缺檔回報 `LANE_PROTOCOL_ABSENT`）改用暫存目錄的假檔案，經 `installRoot`（`tools/fanout-manifest.ts:1536-1540`，前例 `test/e469-*.test.mjs:41,200`） | — |
| R12 | 2026-12-07 | Q10 「文件內容 = 程式常數」的檢查 | 一併刪除，不換成其他機制；文件與程式是否一致由人工審閱與 spec-workshop 現況調查處理 | — |
| R13 | 2026-12-07 | Q11 防止再犯 | 新增守門測試：掃描 `test/*.test.mjs`，任何測試讀取 R11 範圍內的文件就失敗；`docs/ticket-format.md` 加一句規則；qa SOP 不改（R8） | — |
| R14 | 2026-12-07 | Q12 已完成票的 verification 行 | 刪除被 done 票點名的測試時，該票的 `Verification: test <檔> — <標題>` 改成不具名寫法並註明由哪張票刪除；這是 R6「`docs/tickets/` 不動」唯一的例外 | R6（加一項例外） |
| R15 | 2026-12-07 | Q13 12-03 重查的範圍 | 本輪只刪「改文件就會變紅」的測試；12-03 盤點中與文件無關的項目照原計畫另開一輪（本輪的重查結果留給該輪使用） | R10（縮小：不含與文件無關的過時測試） |
| R16 | 2026-12-07 | Q14 `docs/migration-v5.md` | 刪除該檔，並從 `MIGRATION_HINT`（`tools/transitions.ts:157-158`）拿掉指向它的那句話；比對 hint 字串的行為測試隨之更新；`CHANGELOG.md:33` 的連結不動（R6） | — |
| R17 | 2026-12-07 | Q15 lane-protocol 補充檔 | `docs/lane-protocol-addendum.md` 維持獨立，不併入 `docs/lane-protocol.md` | — |
| R18 | 2026-12-07 | Q16 翻新驗收 | 每張翻新票：一次性指令檢查已知錯誤已消失，加一個 `device-or-person` 情境由人類在 PR 上讀完整份文件驗收，票設 `needs device or person: yes` | — |
| R19 | 2026-12-07 | Q17 `CLAUDE.md` adapter 區塊 | `CLAUDE.md:238-252` 的 `agc-adapter` 區塊原樣保留，只翻新區塊外的內容 | — |
| R20 | 2026-12-07 | Q18 對整個 repo 跑檢查的測試 | 依 R11 全部刪除（HEAD 資訊衛生掃描、真 backlog 的表格與 bookkeeping 檢查、`specs/fanout-*.md` 的 validate 掃描、backlog 逐行餵 qa_review）；真正的把關留在發版腳本 7c 的 `check-bookkeeping.mjs`（`scripts/release.mjs:596`）與 `agc check` 的衛生提示（`bin/agc-init.mjs:1303`） | — |
| R21 | 2026-12-07 | Q19 README | `README.md` 排除在翻新票之外（E520 剛依 v5.1.0 重寫並驗收） | R6（文件範圍去掉 README） |
| R22 | 2026-12-07 | Q20 拆票與波次 | 第 1 波 E521；第 2 波依測試檔分約 8 張刪除票、檔案不重疊，各自負責 R14 的 verification 行；第 3 波依文件分 6 張翻新票（install+arming+http-mode／config／CLAUDE+AGENTS+CONTRIBUTING／architecture+schema-versions／lane-protocol+addendum+ticket-format／release-cd+gate-retro+dependency-advisories+R16）加一張守門測試票（R13） | R9（波次細化） |
| R23 | 2026-12-07 | Q21 守門機制拆兩半 | 第 1 波新增檢查腳本（給測試檔清單，列出會讀 repo 文件原文者，有則 exit 1）及其以假測試檔驗證的測試，與 E521 平行；第 2 波每張刪除票以該腳本對自己的測試檔 exit 0 驗收；第 3 波另一張小票加「整個 `test/` 跑該腳本須 exit 0」的測試；`docs/ticket-format.md` 的規則句放進第 3 波 ticket-format 翻新票 | R13（實作方式）、R22（守門票拆成第 1 波與第 3 波兩張） |
| R24 | 2026-12-07 | Q22 `docs/http-mode.md` 的 pin | 兩條指令（`docs/http-mode.md:8,25`）不寫死版本，改寫成用 `docs/install.md` 的同一個 pin，並說明去哪裡看目前的 tag | — |
| R25 | 2026-12-07 | Q23 `release.yml` 過時註解 | `.github/workflows/release.yml:4` 的「qa PASS write」註解放進 release-cd 翻新票一起改為 code-reviewer | R6（加一個 yml 檔） |
| R26 | 2026-12-07 | Q24 誰執行 gate retro | `docs/gate-retro-procedure.md` 改成與 `content/skill-release-engineer.md:52` 一致：由 release-engineer 約每五次發版執行 | — |
| R27 | 2026-12-07 | Q25 版本沿革文字 | 翻新後的文件只描述現在的工具，刪除「since vX」與以票號敘述的沿革；例外：`docs/schema-versions.md` 的各版本表格保留並標明是歷史 | — |
| R28 | 2026-12-07 | Q26 `test/fixtures/` 底下的 `.md`（來源：ticket-reviewer 第 1 輪 H1） | `test/fixtures/**` 是測試輸入，不算文件，測試可照常讀取 | R11（文件定義再排除 `test/fixtures/**`） |

## 現況調查摘要（`main` @ `fd387d58`）

- 基準：`npm test` 5,358 tests、5,355 pass、0 fail、3 skipped。
- 讀文件原文的測試：88 個測試檔（第一次盤點 85 個、第二次補 3 個：`test/baseline-manifest-gate.test.mjs`、`test/pixel-gate-attestation.test.mjs`、`test/visual-evidence-gate.test.mjs`），約 240 個測試；15 個比對文件與程式常數、20 個把文件餵給程式（其中 5 個以 lane-protocol 測 render）、其餘為措辭／結構／hash 鎖。done 票點名其中 12 行 verification（E465、E471、E479、E481、E489、E490、E498、E499、E513）。
- 12-03 盤點重查（R15：留給下一輪）：第 5.1–5.6 節 102 處全在、新增 31 處「舊措辭不存在」斷言（皆在 `content/**`）；第 5.7–5.10 節消失 9 處（E511a–f 已處理行數釘）、新增 12 處（1 個 gate 數、2 個重複、2 個行數釘、7 個凍結檢查）；E499、E500 未減少此類測試。

## 波次表

| wave | ticket | depends on |
|---|---|---|
| 1 | E521 | — |
| 1 | E522 | — |
| 2 | E523 | E522 |
| 2 | E524 | E522 |
| 2 | E525 | E522 |
| 2 | E526 | E522 |
| 2 | E527 | E522 |
| 2 | E528 | E522 |
| 2 | E529 | E521, E522 |
| 2 | E530 | E521, E522 |
| 2 | E531 | E522 |
| 3 | E532 | E521, E523, E524, E525, E526, E527, E528, E529, E530, E531 |
| 3 | E533 | E523, E524, E525, E526, E527, E528, E529, E530, E531 |
| 3 | E534 | E523, E524, E525, E526, E527, E528, E529, E530, E531 |
| 3 | E535 | E523, E524, E525, E526, E527, E528, E529, E530, E531 |
| 3 | E536 | E523, E524, E525, E526, E527, E528, E529, E530, E531 |
| 3 | E537 | E523, E524, E525, E526, E527, E528, E529, E530, E531 |
| 3 | E538 | E521, E522, E523, E524, E525, E526, E527, E528, E529, E530, E531 |

檢查（2026-12-07，`main` @ `fd387d58`）：`node scripts/check-tickets.mjs docs/tickets/E521.md … docs/tickets/E538.md` 18 file(s)、59 scenario(s)、0 problem(s)；`node scripts/fanout.mjs waves <試算 manifest> <波次表> --primary <primary>` exit 0（18 張票、77 條相依；試算 manifest 在 scratch，不提交）。同一波次的票 allowed paths 互不重疊（第 1 波 9 個路徑、第 2 波 97 個、第 3 波 30 個）。

## 審票

2026-12-07，ticket-reviewer 子代理，兩輪。第 1 輪 9 項：B1（E522 定義與 S5 矛盾）、A1–A7 事實或情境問題由 spec-workshop 修正；H1 交人類裁定為 R28。第 2 輪確認第 1 輪全部關閉，新提 N1（E522 S5 應同時排除 `test/e443a-wave-columns.test.mjs`，阻擋，事實錯誤）與 N2（讀取定義補「列出文件資料夾後讀取」，建議），兩項皆由 spec-workshop 照修。

## 核准

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-07 | human | 票 E521–E538、裁定 R1–R28、波次表（第 1 波 E521、E522；第 2 波 E523–E531；第 3 波 E532–E538）；人類確認所有照建議作答的裁定是自己的決定 | 本 session，spec-workshop |
