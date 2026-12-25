# Fan-out: E710–E717（發版前的文件檢查，README 寫出專案的強項）
base: 2e4db85a    integration branch: integ/e710-e717
target: main
mailbox: ../agent-governance-mcp-lanes/_mailbox
**狀態：已結案 2026-12-25。兩波、八條 lane：E710–E716 與 E717 都經 `integ/e710-e717` 合進 `main`，票都是 `done`；尚未發版。**

範圍由調節器開窗指定（integrator prompt「fan-out docs/discussions/2026-12-25-doc-check-and-readme-highlights.md」，2026-12-25）。票面以 `docs/tickets/E710.md`–`E717.md` 與該討論紀錄的 R1–R13 為準、不重開。每一波一個 PR 合進 `main`。6.1.0 的發版（R9）與 R10 的三個缺陷不在本清單。

## 派工前核對（整合者，2026-12-25）

- `main` = `origin/main` = `92989e50`（PR #496）；`git status` 只有未追蹤的 `docs/drafts/`（人類的草稿，不屬於本清單，不 commit）；`git worktree list` 只有 primary；`../agent-governance-mcp-lanes/_mailbox` 是空的；沒有 `feat/*` branch，本機沒有 `integ/*` branch。`target` 取自 `agc-conductor.json` 的 `main`。
- primary handoff 停在 `release-cd-v6.0.1`（PASS）；drift：任務清單比 handoff 多 6 個舊 release task（`T-REL4-02`、`T-E421-01`、`T-E421-02`、`T-RELCD8-01`..`03`），與前幾份清單相同，照規則只回報、不 sync。`.current/.config.json`：`artifacts` = `repo`、`cutApprovalAutoTier` = `{ "manifest": true, "allowSchemaChange": true }`、`prAutoMerge` = `true`、`prHost` = `github`、`unattendedAfterMinutes` = `30`；沒有 `knowledge`、`laneLaunchLimit`（一次三條 lane）、`waveDoneAt`（預設 `merged`）。無人值守模式的四個條件都成立。
- 已結案清單：`specs/fanout-e709.md` 的狀態行以 `狀態：已結案` 開頭，與本清單同一 commit 刪除；它的待人類決定項目還有發版時間、重啟還開著的 session 的 MCP server，帶進本清單的收尾回報。
- 票檔：八張的 `status` 都是 `not started`、`needs device or person` 都是 `no`，`check-tickets` 8 檔 102 個情境 0 問題；允許路徑對不到已追蹤檔案的，只有要新建的 `LICENSE`、`test/lane-override-copy.test.mjs`、`test/e713-served-texts.test.mjs`、`test/e714-served-rules.test.mjs`、`test/e717-adapter-guide-path.test.mjs`。
- 票的行號以 `137b31b7` 為準；到 `92989e50` 只多了 PR #496 的紀錄、票檔、patch 與 `docs/backlog.md`。

### 讀者測試

- 依據是討論紀錄 *Ready patches* 段：八張票的改動都做成 patch，第 1 波七張逐 lane 合在一起、E717 疊上去之後，全套 5396 個測試 0 失敗、0 跳過。
- 整合者在 `92989e50` 的暫存複本上逐票單獨套用第 1 波的 patch：七張都套得上、沒有 reject，沒有任何檔案同時出現在兩張票裡。
- 八張票的指令情境整合者在 `92989e50` 上各跑一次，全部是 exit 1（還沒做）。
- 每張票單獨套用自己的 patch 時全套是否也綠，由唯讀的驗證者另外跑，結果寫在 Decisions 的派工列。
- 共用生成物（補充規則 §2）：第 1 波 `docs/agent-map.md` 與 `dist/**` 歸 e713（它擁有生成來源 `tools/registry.ts`、`gates/registry.ts`、`tools/handoff-orchestrator.ts`），`content/**`、compose golden、`test/context-budget.test.mjs` 歸 e714；第 2 波 `docs/agent-map.md` 歸 e717。同一波沒有兩條 lane 共用檔案。

## Lanes

| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |
|---|---|---|---|---|---|---|---|---|---|
| e713 | E713 | feat/e713-served-texts | ../agent-governance-mcp-lanes/e713 | `dist/**`、`docs/agent-map.md`、`gates/ac-execution.ts`、`gates/registry.ts`、`index.ts`、`prompts/sr-engineer.ts`、`tools/drift.ts`、`tools/gate-stats.ts`、`tools/handoff-orchestrator.ts`、`tools/rag.ts`、`tools/registry.ts`、`tools/sync.ts`、`test/e178a-integrator-role.test.mjs`、`test/e424-ac-execution-exports.test.mjs`、`test/e424-per-scenario-acceptance.test.mjs`、`test/e434-reviewer-visual.test.mjs`、`test/e441-tool-description-contracts.test.mjs`、`test/e448-judge-evidence-checks.test.mjs`、`test/e452-allowed-differences.test.mjs`、`test/e459-pass-evidence-rule.test.mjs`、`test/e713-served-texts.test.mjs`、`specs/e713-*.md`、`.current/e713/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、`bin/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**` | 做：E713——工具、欄位與 prompt 的說明、gate 的提示、架構地圖照伺服器的實際行為寫（情境以 `docs/tickets/E713.md` 為準）。`docs/agent-map.md` 與 `dist/**` 本波歸本 lane。不做：名稱、enum、schema、錯誤碼的任何改動，架構地圖引用的行號（E717），兩個視覺證據的提示（R34 保留），擁有欄以外的檔案。 | 無 | 1 |  |
| e714 | E714 | feat/e714-served-rules | ../agent-governance-mcp-lanes/e714 | `content/const-05-core-standards.md`、`content/const-06-chain-31-head.md`、`content/const-07-design-chain-gates.md`、`content/const-08-chain-31-mid.md`、`content/const-10-chain-31-tail.md`、`content/const-13-design-chain-s4.md`、`content/const-15-core-tail.md`、`content/constitution-rationale.md`、`content/coord-03-core-fallback.md`、`content/server-introduction.md`、`content/skill-architect.md`、`content/skill-code-reviewer.md`、`content/skill-conductor.md`、`content/skill-integrator.md`、`content/skill-pm.md`、`content/skill-reviewer-visual.md`、`test/compose-equivalence.test.mjs`、`test/context-budget.test.mjs`、`test/e130-lane-default.test.mjs`、`test/e226-integrator-sop-portable.test.mjs`、`test/e292-integrator-sop.test.mjs`、`test/e295-hop-cap-and-sop-halves.test.mjs`、`test/e425-stop-ticket-batch.test.mjs`、`test/e443b-served-text.test.mjs`、`test/e447-served-text.test.mjs`、`test/e466-integrator-sop.test.mjs`、`test/e472-integrator-merge.test.mjs`、`test/e492-stage6-any-host.test.mjs`、`test/e494-launcher-refusal.test.mjs`、`test/e508-fresh-session.test.mjs`、`test/e556-fields-schema.test.mjs`、`test/e568-close-old-manifests.test.mjs`、`test/e604-core-sop-wins.test.mjs`、`test/e606-code-reviewer-core.test.mjs`、`test/e620-integrator-post-split.test.mjs`、`test/e700-sop.test.mjs`、`test/e714-served-rules.test.mjs`、`test/fixtures/compose-golden/**`、`test/fixtures/e606/expected-core.md`、`test/fixtures/e607/expected-core.md`、`test/fixtures/e609/expected-core.md`、`specs/e714-*.md`、`.current/e714/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、其他 `content/**`、`docs/**`、`README.md`、`CLAUDE.md`、所有伺服器與 `agc` 程式碼、`dist/**`、`package.json`、`package-lock.json`、其他 `test/**`、`templates/**` | 做：E714——憲法、協調者片段與角色 SOP 照伺服器的實際行為寫（情境以 `docs/tickets/E714.md` 為準）。`content/**`、compose golden、`test/context-budget.test.mjs` 本波歸本 lane。不做：`pr-open` 搭配調節器時整合者怎麼做（R10）、其他文件裡證據檔的檔名寫法、擁有欄以外的檔案。 | 無 | 1 |  |
| e712 | E712 | feat/e712-contributor-docs | ../agent-governance-mcp-lanes/e712 | `CLAUDE.md`、`CONTRIBUTING.md`、`.claude/skills/agc-architect/SKILL.md`、`.claude/skills/agc-design-extract/SKILL.md`、`.claude/skills/agc-pm/SKILL.md`、`.claude/skills/agc-release-engineer/SKILL.md`、`.claude/skills/agc-release-engineer/references/release-cd.md`、`.claude/skills/agc-release-engineer/scripts/release.mjs`、`.claude/skills/agc-research/SKILL.md`、`.claude/skills/agc-sr-engineer/SKILL.md`、`multi-agent-scripts/**`、`pnpm-lock.yaml`、`test/release-staging.test.mjs`、`test/e394-release-script.test.mjs`、`test/fixtures/e603/role-guide-body.txt`、`test/fixtures/e607/role-guide-body.txt`、`test/fixtures/e609/architect-body.txt`、`test/fixtures/e611/design-extract-body.txt`、`test/fixtures/e613/research-body.txt`、`specs/e712-*.md`、`.current/e712/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、`docs/**`、`README.md`、`content/**`、所有伺服器與 `agc` 程式碼、`dist/**`、`package.json`、`package-lock.json`、其他 `.claude/**`、其他 `test/**`、compose golden、`templates/**` | 做：E712——貢獻者文件與專案 skill 對上程式碼，刪掉 `multi-agent-scripts/` 與 `pnpm-lock.yaml`（情境以 `docs/tickets/E712.md` 為準）。不做：`docs/agent-map.md`、`.claude/skills/agc-architect/SKILL.md` 第 11 行那一句、擁有欄以外的檔案。 | 無 | 1 |  |
| e711 | E711 | feat/e711-lane-override-copy | ../agent-governance-mcp-lanes/e711 | `bin/agc-init.mjs`、`test/agc-adapters.test.mjs`、`test/e444-claude-local-adapter.test.mjs`、`test/lane-override-copy.test.mjs`、`specs/e711-*.md`、`.current/e711/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、`docs/**`、`README.md`、`CLAUDE.md`、`content/**`、其他 `bin/**`、所有伺服器程式碼、`dist/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、`templates/**` | 做：E711——`agc feature start` 把覆寫檔與 `exemptions.json` 一起複製進 lane，三則 `agc` 的訊息改正（情境以 `docs/tickets/E711.md` 為準）。不做：讓執行中的 lane 更新的指令、使用者指南（E717）、擁有欄以外的檔案。 | 無 | 1 |  |
| e710 | E710 | feat/e710-sharp-upgrade | ../agent-governance-mcp-lanes/e710 | `package.json`、`package-lock.json`、`docs/dependency-advisories.md`、`specs/e710-*.md`、`.current/e710/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、所有伺服器與 `agc` 程式碼、`dist/**`、`test/**`、compose golden、`templates/**` | 做：E710——`sharp` 升到 0.35.6 以上、改正相依套件公告紀錄、讓 checkout 在 npm 12 下可用（情境以 `docs/tickets/E710.md` 為準）。不做：換掉 `@xenova/transformers`（R10）、moderate 與 low 的公告、擁有欄以外的檔案。 | 無 | 1 |  |
| e715 | E715 | feat/e715-process-docs | ../agent-governance-mcp-lanes/e715 | `docs/lane-protocol.md`、`docs/lane-protocol-addendum.md`、`docs/ticket-format.md`、`docs/gate-retro-procedure.md`、`docs/architecture.md`、`docs/schema-versions.md`、`specs/e715-*.md`、`.current/e715/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、所有伺服器與 `agc` 程式碼、`dist/**`、`package.json`、`package-lock.json`、`test/**`、compose golden、`templates/**` | 做：E715——流程與架構文件照伺服器與工具的實際行為寫（情境以 `docs/tickets/E715.md` 為準）。不做：`content/constitution-rationale.md`（E714）、`docs/lane-protocol.md` 裡新 lane 拿到什麼的那一句與架構地圖的行號（E717）、擁有欄以外的檔案。 | 無 | 1 |  |
| e716 | E716 | feat/e716-readme-licence | ../agent-governance-mcp-lanes/e716 | `README.md`、`LICENSE`、`specs/e716-*.md`、`.current/e716/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`docs/discussions/**`、`specs/fanout-*.md`、`docs/backlog.md`、`CHANGELOG.md`、`.current/.config.json`、`.github/**`、`docs/**`、`CLAUDE.md`、`content/**`、所有伺服器與 `agc` 程式碼、`dist/**`、`package.json`、`package-lock.json`、`test/**`、compose golden、`templates/**` | 做：E716——README 寫出十個強項、安裝指令支援 npm 12、加上 `LICENSE`（情境以 `docs/tickets/E716.md` 為準）。README 的文字是人類核准的一部分。不做：和其他工具比較、版本號與測試數、擁有欄以外的檔案。 | 無 | 1 |  |
| e717 | E717 | feat/e717-user-guides | ../agent-governance-mcp-lanes/e717 | `CHANGELOG.md`、`docs/agent-map.md`、`docs/arming.md`、`docs/config.md`、`docs/http-mode.md`、`docs/install.md`、`docs/lane-protocol.md`、`templates/agent-adapters/claude.md`、`test/e717-adapter-guide-path.test.mjs`、`docs/discussions/2026-12-25-doc-check-and-readme-highlights/**`、`specs/e717-*.md`、`.current/e717/**`、`qa_reports/`、`review_reports/` | 擁有欄以外的所有檔案，含其他票檔、`specs/fanout-*.md`、`docs/backlog.md`、`.current/.config.json`、`.github/**`、其他 `docs/**`、`README.md`、`CLAUDE.md`、`content/**`、所有伺服器與 `agc` 程式碼、`dist/**`、`package.json`、`package-lock.json`、其他 `test/**`、compose golden、其他 `templates/**` | 做：E717——使用者指南照這一版的實際行為寫、新 lane 拿到什麼、架構地圖的行號改正、刪掉現成 patch 的資料夾（情境以 `docs/tickets/E717.md` 為準）。`docs/agent-map.md` 本波歸本 lane。不做：`README.md`、任何行為改動、擁有欄以外的檔案。 | e711, e713, e715 | 2 |  |

## 所有權重劃（相對於 lane-protocol 預設與補充規則）

- 沒有併 lane、沒有拆票：八張票各一條 lane，擁有欄 = 票的 allowed paths 加 lane bookkeeping（`specs/<lane>-*.md`、`.current/<lane>/**`、`qa_reports/`、`review_reports/`）；lane 自己的票檔是隱含 bookkeeping。
- 第 1 波的列順序是啟動順序：改動大的先開，一次三條。

### 交給 lane 的 PM（寫進 cut）

- **走法**：v5 鏈。有 `<票>-tests.diff` 的票（E711、E712、E713、E714、E717）由 qa-engineer 套用測試 patch、寫 `qa_reports/expected-red_<feature>.txt`；sr-engineer 套用 `<票>.diff`，不改 qa 的測試；沒有角色兩個都套。E710、E715、E716 沒有測試 patch，每個情境都是指令：qa-engineer 寫下不需要新測試的紀錄。code-reviewer 裁判、跑票面的指令情境、寫 PASS、`tw_complete_task`。
- **套用 patch**：在 worktree 根目錄用 `patch --no-backup-if-mismatch -p1 < <file>`，不用 `git apply`；整份只套一次，跟著第一個 task，之後的 task 各自核對並 commit 自己的檔案。pm 在 spec 裡點名 patch 檔，不抄它的文字。
- **task 大小**：每個 task 最多 5 個檔案、300 行；例外只有 R13：E712 刪掉的六個檔、E717 刪掉的 patch 資料夾，各算一個 task，裁判用指令（E712 S9、E717 S23）核對。每個 AC 都要有實作 task，不只 qa task。
- **e710**：先套 patch，再 `rm node_modules`（只刪 symlink），再 `npm ci`；lock 檔要重寫時只用 `npx -y npm@10 install --package-lock-only`。
- **e712**：`multi-agent-scripts/` 與 `pnpm-lock.yaml` 不在 patch 裡，要自己刪；只套測試 patch 時的四個紅燈照票面列進預期紅燈清單。
- **e713**：`dist/` 不在 patch 裡，由 `npm run build` 產生；build 之後 `npm run agent-map` 不得再改出差異；架構地圖引用的行號不動（E717 做）。
- **e714**：文字改好之後 `node scripts/capture-constitution-golden.mjs` 不得改出差異；`content/` 的檔案行數不變。
- **e716**：README 的句子是人類核准的：要改句子就停票問人類，除非裡面的事實是錯的。
- **e717**：先看前一波實際合併的內容；架構地圖的行號照票面的 `--cites` 指令核對；patch 資料夾在最後一個 build commit 刪掉，在審查之前。
- **approval 全部留空（manifest tier）**：cut 經整合者信箱預審 `close` 後，coordinator 照憲法 §3.1 manifest tier 寫 `cut_approved: true` 與 `pending_notes` 行 `cut-approved: manifest-tier (specs/fanout-e710-e717.md, Decisions <核准該 cut 的那一列的日期>)`。Gate Summary 不得有選項或 needs human ruling 項；有就停票。
- cut 預審的信件 `type: proposal`，`re:` 一定要含 `cut`（例如 `re: cut e713`）；每一跳都在信箱回報進度。
- 程式碼與測試都不寫註解（`check:no-comments` 會擋）；禁止 `git commit --amend`，只做後續 commit。
- 要試改再丟棄，用 `node bin/agc-init.mjs trial`；不用 `git checkout --`。收工前 grep 證據檔有沒有絕對路徑。
- 收工回報前跑 `node scripts/lane-status.mjs --lanes <lane>`，確認最後的 PASS 證據 `covers:` 行只列出每個已完成的 task id，後面不接說明文字。

## 完成定義 → 票

| 完成定義條目 | 由哪張票讓它成立 | 同一波？ |
|---|---|---|
| `docs/tickets/E710.md` 的 S1–S5（R2，R10、R11 的紀錄部分） | e710 | ✓（第 1 波） |
| `docs/tickets/E711.md` 的 S1–S7（R7 的程式部分） | e711 | ✓（第 1 波） |
| `docs/tickets/E712.md` 的 S1–S12（R6、R13） | e712 | ✓（第 1 波） |
| `docs/tickets/E713.md` 的 S1–S17 | e713 | ✓（第 1 波） |
| `docs/tickets/E714.md` 的 S1–S17 | e714 | ✓（第 1 波） |
| `docs/tickets/E715.md` 的 S1–S15 | e715 | ✓（第 1 波） |
| `docs/tickets/E716.md` 的 S1–S6（R3、R4、R5） | e716 | ✓（第 1 波） |
| `docs/tickets/E717.md` 的 S1–S23（R7、R10、R11 的指南部分、R13） | e717 | ✓（第 2 波） |
| 每波合併後 build 無差異、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments` exit 0、CI 綠 | 整合者（5b） | ✓（每波） |
| done-mark（not yet released）；`npm run check:bookkeeping` exit 0 | 整合者（5c） | ✓（每波） |
| 每波寫 `## 接手步驟`；最後一波結案，狀態行以「已結案」開頭 | 整合者（6） | ✓（每波） |

R8 與 R12 在核准當天已完成；R9 與 R10 的缺陷不屬於本清單。

## 整合後（整合者自己的 commit／接線）

- e713 的 merge 標題必須以 `Merge lane e713 ` 開頭：E717 的 S22 用這個標題找比對的基準。
- 每次 merge 後 `node scripts/merge-invariants.mjs`；第 1 波合併後在 primary 跑 `npm ci`（E710 換了 lock 檔，第 2 波的 lane 連到 primary 的 `node_modules`），再 `npm run build` 確認 `dist/` 無差異、`npm run check:agent-map` exit 0，並重啟 primary 的 MCP server（補充規則 §5）。
- 沒有拆出的接線票。

## 合併順序

1. 第 1 波：`integ/e710-e717` 自當時的 `main` 開 ← `--no-ff` 依序 e713、e714、e710、e711、e712、e715、e716，每次 merge-invariants → build、audit、`check:agent-map`、`check:bookkeeping`、記帳 commit → 逐條 `finish <lane> --shipped --base integ/e710-e717` → `fanout.mjs handoff --closing` → push、CI、PR、auto-merge → pull `main`、`git branch -d` → 回報調節器 wave-done。
2. 第 2 波（e717）由調節器開的新整合者照 `接手` 執行，lane 自第 1 波合併後的 `main` 開，收尾步驟相同並結案。

## Dispatch pins

- e710、e711、e712、e713、e714、e715、e716、e717：`pm=opus`、`architect=opus`、`qa-engineer=opus`、`sr-engineer=opus`、`code-reviewer=opus`

## 接手步驟
（事實欄位由 `node scripts/fanout.mjs handoff` 產生；接手時先跑 `node scripts/fanout.mjs handoff --check <manifest>`。`<待填：…>` 由整合者填寫。）
### 核對 primary
- 目標分支：main @ 4e9cd95
- 目標分支對 origin：一致
- git status：1 項：?? docs/drafts/
- worktree：primary（main ← integ/e710-e717 @ 781d35c）
- lane-status：primary（main ← integ/e710-e717 @ 781d35c）release-cd-v6.0.1／PASS／code-reviewer，hop 4，commits 0，dirty
### 已結案
- 第 1 波：E710–E716 七條 lane 經 PR #498 合進 `main`（merge `4e9cd957`），票都是 `done`。lane merge：e713 `8a09472f`、e714 `035fd034`、e710 `63df1412`、e711 `36f56e93`、e712 `292e1f12`、e715 `99923cd8`、e716 `7c07c01c`。
- 第 2 波：E717（lane merge `8da76313`）經 `integ/e710-e717` 合進 `main`，票是 `done`，第 1 輪審查就通過。兩波都沒有停票，沒有新發現要開票。
- lane 紀錄在 `.current/history/2026-12/<lane>/`；lane 的 spec 與報告已由 finish 從目前的樹移除，要看就讀 lane 的 merge。現成 patch 的資料夾由 E717 刪除，歷史裡在 commit `149ef835` 之後、`e48237fe` 之前都讀得到。
- 和核准的 patch 不同的地方：E711 的 `overrideNames` 改為逐一嘗試檔名（追加情境 S8、S9）；E714 的測試收得更緊，文字相同；E716 的 README 多一句；E717 的 `docs/install.md` eject 表那一句寫明 `AGENTS.md` 與 `.antigravityrules` 的 exclude 規則也會留下，`docs/agent-map.md` 的 `bin/agc-init.mjs` 行號照合併後的程式改。
- E717 沒有另外查證的地方：lane 沒有用 npm 12 再跑一次安裝指令（討論紀錄在核准前用 npm 9 到 12 跑過）；裁判在廠商目前的文件裡查不到 Devin 設定檔的 Windows 路徑，也查不到 VS Code 版 Cline 的 `cline_mcp_settings.json` 檔名。
- code-reviewer 的 recommended 意見（不開票）：E714——`content/const-07-design-chain-gates.md` 第 3 行沒說只有設計模式不是 `no-design`、也不是空的時候，server 才驗證視覺報告的章節與列；E711——agc 安裝的 `content/` 存在但不能列出時，`agc feature start` 在 branch 與 worktree 建好之後才失敗，再跑一次會被擋。E710 的那一則（公告紀錄要等 E717 合併才完全成立）已隨 E717 解決。
- code-reviewer 的 optional 意見（不開票）：E717——`docs/install.md` 第 375 行的「every rule that `--knowledge=local` added is kept」稍寬，`CLAUDE.local.md` 的規則會隨檔案移除，同一格前面有寫；第 1 波——`gates/registry.ts` 的檔名提示只講小寫字母；`docs/agent-map.md` 的註解規則少了「由文件產生器讀取」這個條件；`content/const-06-chain-31-head.md` 的 in file mode 比 server 寬一點；S16 的 `docs/` branch 不觸發 CI、S10 的 `wave-done` 兩部分沒有測試；`docs/gate-retro-procedure.md` 的表少說一個改名的錯誤碼；`docs/architecture.md` 講 `lease_override` 的一句沒提稽核句；`allowScripts` 涵蓋 `better-sqlite3` 之後的所有版本；`.current/` 連搜尋都不行或覆寫檔是失效連結時沒有警告；README 的「pin one per role」沒說 `integrator` 與 `conductor` 沒有範本。
- `scripts/check-no-comments.mjs` 的 `--cites` 會略過混用範圍與清單的引用（例如 `1881-1920,1966`）；目前地圖上只有兩處，都已人工核對正確，不開票。
### 待人類決定
- 什麼時候發 6.1.0：6.0.1 之後合進 `main` 的票都還沒發版。README 與公告紀錄提到的安裝說明已由 E717 補齊，整合者建議現在可以發。本清單沒有待人工驗收的票，不會擋發版。
- README 比核准的文字多一句：``The exclude rules that `--knowledge=local` adds stay in `.git/info/exclude` until you delete them by hand.`` 不滿意寫法可以在發版前改。
- README 有兩個核准的說法這次沒有重新量測：第一次下載約一分鐘、省 250 MB 以上（討論紀錄量到 306 MB 對 52 MB）。
- R10 的三個缺陷不在本清單，要不要另外切票。
- 重啟還開著的 session 的 MCP server，之後的 `tw_*` 呼叫才會跑合併後的程式與憲法。
- 要不要開下一波：本清單沒有下一波，結案。
- 這次執行沒有把任何 pull request 當成人類的回答，也沒有代理裁決。
### 進行中的背景工作
無

## Decisions

| 日期 | 裁決者 | 內容 | 出處 |
|---|---|---|---|
| 2026-12-25 | 人類 | 核准票檔 E710–E717、波次表（第 1 波 E710–E716；第 2 波 E717，相依 E711、E713、E715）、裁決 R1–R13、E716 的 README 文字與 *Settled while cutting* 各點；對模型與是否要看 pm 的 cut 沒有要求 | `docs/discussions/2026-12-25-doc-check-and-readme-highlights.md`（`## Approval`，spec-workshop 核准），commit `149ef835` |
| 2026-12-25 | 整合者 | 自動：只改順序或分組 — 票組與核准的波次表相同（8 張票），核准的 3 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內（`node scripts/fanout.mjs waves` exit 0，Stage 2 不停）；Dispatch pins 全 `opus`、`approval` 欄留空走 manifest tier；同一 commit 刪除已結案的 `specs/fanout-e709.md` | 本整合者 session |
| 2026-12-25 | 整合者 | 派工第 1 波：清單經 PR #497 合進 `main`（merge `2e4db85a`），`base:` 改為該 sha；沒有新的人類回答，`cap` 0／10；Stage 3 核對 1–3 通過（票的允許路徑都在或標明新建，完成定義每列有票，build 無差異，`check:agent-map` exit 0，七個信箱建好、監看 baseline 0）；唯讀驗證者把 E711–E716 的 patch 各自單獨套用後跑全套，沒有任何失敗來自 patch（每次 3 個失敗都是暫存複本的目錄名含大寫票號，小寫目錄名重跑通過），E710 沒有另外跑；`lane-launch.mjs` 啟動，一次三條 lane | 本整合者 session |
| 2026-12-25 | 整合者 | cut 預審：e712（T-E712-01..06，S1–S12，lane commit `8f29f32f`）`close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；刪檔 task 依 R13；略過 architect | e712 to-integrator#1 |
| 2026-12-25 | 整合者 | cut 預審：e713（T-E713-01..07，S1–S17，lane commit `ccfe89f8`）`close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；416 行的新測試檔分兩個 task 核對；略過 architect | e713 to-integrator#1 |
| 2026-12-25 | 整合者 | cut 預審：e714（T-E714-01..13，S1–S17，lane commit `ce0bac7c`）`close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；允許路徑外的 6 個測試檔只列進預期紅燈清單、不改檔案；略過 architect | e714 to-integrator#1 |
| 2026-12-25 | 整合者 | cut 預審：e711（T-E711-01、T-E711-02，S1–S7，lane commit `009d0964`）`close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；S4、S5 的三個測試改動前就成立，不列進預期紅燈清單；略過 architect | e711 to-integrator#1 |
| 2026-12-25 | 整合者 | lane 驗證：e712 @ `28fbdf26`，CI run 51771366097 綠，`fanout check` 38 檔 0 out of bounds，T-E712-01..06 的 PASS 證據相符（第 1 輪通過，全套 5357/5357），票檔只動 `status:` 與兩行 `Verification:`，S1–S10 的指令、`check:agent-map`、`check:no-comments` exit 0，沒有新發現 | e712 to-integrator#4 |
| 2026-12-25 | 整合者 | cut 預審：e710（T-E710-01..03，S1–S5，lane commit `11da4ed4`）`close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；沒有測試 patch，qa-engineer 寫不需要新測試的紀錄；略過 architect | e710 to-integrator#1 |
| 2026-12-25 | 整合者 | lane 驗證：e713 @ `de8e5348`，CI run 51771863373 綠，`fanout check` 57 檔 0 out of bounds，T-E713-01..07 的 PASS 證據相符（第 1 輪通過，全套 5370/5370），票檔只動 `status:` 與 `Verification:` 行，S9、S15–S17 的指令、`check:agent-map`、`check:no-comments` exit 0，build 無差異，沒有新發現；它提到的 `content/const-07-design-chain-gates.md` 由 e714 改正 | e713 to-integrator#5 |
| 2026-12-25 | 整合者 | lane 驗證：e714 @ `37cb9e08`，CI run 51773615030 綠，`fanout check` 73 檔 0 out of bounds，T-E714-01..13 的 PASS 證據相符（第 1 輪通過，全套 5374/5374），`content/**` 與核准的 patch 逐字相同，票檔只動 `status:`、`Verification:` 行與 `## Decisions made during the work`，`capture-constitution-golden`、build 無差異，`check:agent-map`、`check:no-comments` exit 0，沒有新發現 | e714 to-integrator#5 |
| 2026-12-25 | 整合者 | cut 預審：e715（T-E715-01..03，S1–S15，lane commit `0c6ba27f`）`close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；沒有測試 patch，qa-engineer 寫不需要新測試的紀錄；略過 architect | e715 to-integrator#1 |
| 2026-12-25 | 整合者 | lane 驗證：e715 @ `12a7ef15`，CI run 51776982215 綠，`fanout check` 17 檔 0 out of bounds，T-E715-01..03 的 PASS 證據相符（第 1 輪通過，全套 5357/5357），六份文件與核准的 patch 逐字相同，票檔只動 `status:` 與 `## Decisions made during the work`（S5 的指令一度改嚴，已還原成核准的原文，較嚴的版本留在測試紀錄），S1–S15 的指令、`check:agent-map`、`check:no-comments` exit 0，build 無差異，沒有新發現 | e715 to-integrator#3、#4、#6 |
| 2026-12-25 | 整合者 | cut 預審：e716（T-E716-01、02，S1–S6，lane commit `55d34e67`）`close`；`check --cut` 0 out of bounds；它不接受未追蹤、沒有副檔名的根目錄檔，所以 `LICENSE` 由整合者人工核對：在票的 allowed paths 與本 lane 的擁有欄內，沒有其他 lane 擁有；沒有追加情境，不需要更新基準；沒有測試 patch，qa-engineer 寫不需要新測試的紀錄；略過 architect | e716 to-integrator#1 |
| 2026-12-25 | 整合者 | lane 驗證：e710 @ `36425420`，CI run 51777835177 綠，`fanout check` 15 檔 0 out of bounds，T-E710-01..03 的 PASS 證據相符（第 1 輪通過，全套 5357/5357），三個檔案與核准的 patch 逐字相同，票檔只動 `status:`，S1–S5 的指令、`npm audit --audit-level=high`、`check:agent-map`、`check:no-comments` exit 0，build 無差異，沒有新發現；合併後 primary 要跑 `npm ci` | e710 to-integrator#4 |
| 2026-12-25 | 整合者 | lane 驗證：e711 @ `1957de09`，CI run 51778479051 綠，`fanout check` 15 檔 0 out of bounds，T-E711-01、02 的 PASS 證據相符（第 1 輪退回、第 2 輪通過，全套 5367/5367），`bin/agc-init.mjs` 和核准的 patch 只差 `overrideNames`：不再列出 primary 的 `.current/`，改為逐一嘗試檔名，訊息文字相同；追加 S8、S9（延伸 S1、S6）；票檔只動 `status:`、`Verification:` 行、`## Decisions made during the work` 與 `## Added during build`；`check:agent-map`、`check:no-comments` exit 0，build 無差異，沒有新發現 | e711 to-integrator#3 |
| 2026-12-25 | 整合者 | e716 第 1 輪審查退回：README「Try it without leaving a trace」一段的事實有誤，`agc init --knowledge=local` 再 `agc eject --yes` 之後，`.git/info/exclude` 還留七條規則（出處：`docs/install.md` 的 eject 表；整合者在空的 repo 實測相同）。依 E716 Context「unless a fact in it is wrong」同意在該段加一句 ``The exclude rules that `--knowledge=local` adds stay in `.git/info/exclude` until you delete them by hand.``，標題與其他句子不動；已在整合者視窗告知人類，收尾報告再列一次 | e716 to-integrator#4、#5 |
| 2026-12-25 | 整合者 | lane 驗證：e716 @ `ad8f6162`，CI run 51780686765 綠，`fanout check` 在 lane 的 worktree 跑是 12 檔 0 out of bounds（在 primary 跑會把 `LICENSE` 列為越界：primary 還沒追蹤這個沒有副檔名的檔，是誤報），T-E716-01、02 的 PASS 證據相符（第 1 輪退回、第 2 輪通過，全套 5357/5357），`README.md` 和核准的 patch 只差同意加的一句，`LICENSE` 逐字相同，票檔只動 `status:` 與 `## Decisions made during the work`，S1–S6 的指令、`check:agent-map`、`check:no-comments` exit 0，build 無差異，沒有新發現。給 E717 參考：`docs/install.md` 的 eject 表沒提 `--knowledge=local` 加的 `/AGENTS.md`、`/.antigravityrules` 規則也會留下 | e716 to-integrator#8 |
| 2026-12-25 | 整合者 | 合併第 1 波：整合 branch 自 `main` @ `2e4db85a` 開，`--no-ff` 依序合併 e713 `8a09472f`、e714 `035fd034`、e710 `63df1412`、e711 `36f56e93`、e712 `292e1f12`、e715 `99923cd8`、e716 `7c07c01c`，沒有衝突，每次 merge-invariants 都通過；build 無差異，audit（沒有 high）、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check-md-tables`、`check-transitions-sync`、`check-tickets` 與七張票的指令情境 exit 0；整合層 CI run 51781425498 綠；`finish --shipped` 沒有配號、沒有新發現 | 本整合者 session |
| 2026-12-25 | 整合者 | 派工第 2 波：接手核對 `handoff --check` exit 0（0 DIFF、3 MOVED），沒有新的人類回答，`cap` 0／10；`main` = `origin/main` = `4e9cd957`，`sharp` 0.35.6，build 無差異，`npm audit --audit-level=high`、`check:agent-map` exit 0；E717 的兩份 patch 在暫存複本上都套得上，S1–S11、S13–S21 的指令 exit 0；E711 合併的內容比它的 patch 少 3 行，所以 `E717.diff` 裡指向 `bin/agc-init.mjs` 的行號要由 lane 照 S22 再改；信箱建好、監看 baseline 0；`lane-launch.mjs` 啟動 e717（base `4e9cd957`） | 本整合者 session |
| 2026-12-25 | 整合者 | cut 預審：e717（T-E717-01..04，S1–S23，lane commit `72815c45`）`close`；`check --cut` 0 out of bounds，沒有追加情境，不需要更新基準；和 patch 不同的兩處寫在 spec：`docs/install.md` eject 表補上 `/AGENTS.md`、`/.antigravityrules` 規則也會留下，架構地圖的行號照合併後的 `bin/agc-init.mjs` 改（含檢查器讀不到的 `1849-1888,1934`）；刪 patch 資料夾依 R13；略過 architect | e717 to-integrator#1 |
| 2026-12-25 | 整合者 | lane 驗證：e717 @ `e8390e64`，CI run 51787560463 綠，`fanout check` 35 檔 0 out of bounds，T-E717-01..04 的 PASS 證據相符（第 1 輪通過，全套 5398/5398），八個檔案和核准的 patch 只差 cut 預審列記下的兩處，票檔只動 `status:`、S12 的 `Verification:` 行與 `## Decisions made during the work`，S1–S11、S13–S23 的指令、`check:agent-map`、`check:no-comments` exit 0，build 無差異，沒有新發現 | e717 to-integrator#2 |
| 2026-12-25 | 整合者 | 合併第 2 波並結案：整合 branch 自 `main` @ `4e9cd957` 開，`--no-ff` 合併 e717 `8da76313`，沒有衝突，merge-invariants 通過；build 無差異，audit（沒有 high）、`agc check`、`check:agent-map`、`check:no-comments`、`check:bookkeeping`、`check-md-tables`、`check-tickets` 與票的指令情境 exit 0；整合層 CI run 51788128490 綠；`finish --shipped` 沒有配號、沒有新發現；沒有代理裁決，`cap` 0／10 | 本整合者 session |
