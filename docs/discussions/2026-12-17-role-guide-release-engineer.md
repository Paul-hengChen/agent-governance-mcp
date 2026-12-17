# 2026-12-17 — release-engineer 的 core／craft 切分

來源：延續 `docs/discussions/2026-12-16-stack-pack-portability.md`（R1–R40）、`docs/discussions/2026-12-17-role-guide-design-auditor.md`（R1–R14；E611、E612）、`docs/discussions/2026-12-17-role-guide-researcher.md`（R1–R8；E613）。已切完的場次：qa（E605）、code-reviewer（E606）、pm（E607、E608）、architect（E609；其 R6、R10、R12、R14 本場適用）。共用機制（R10、R13、R14、R15／R16、R19–R30、R39、R40）已定案，本場不重開。

行號以 `2d9f503a`（PR #399 合併後的 main）的 `content/skill-release-engineer.md`（106 行、14723 bytes）為準。release-engineer 不在 `prompts/stack-manifest.ts:10`（`StackRole` 只有 sr-engineer、qa-engineer、code-reviewer）。E601–E613 都不改這個檔：`grep -l release-engineer docs/tickets/E60?.md docs/tickets/E61?.md` 只命中 E604（`:38`，CHANGELOG 由發版時寫的說明）與 E613（`tools/transitions.ts:323` 的 `release-engineer:PASS` 鍵拿掉通往 researcher 的邊；`test/e394-release-sop` 的過時清單），都不改 SOP 本文。

## 查證（列表之前，design-auditor 與 researcher 場的教訓）

| 項目 | 現況 | 依據 |
|---|---|---|
| coordinator 路由 | 路由表沒有 release-engineer 列；PASS 為終點，發版是人類決定，「never an auto-hop」 | `content/coord-01-core-head.md`；`content/coord-03-core-fallback.md:26,61` |
| integrator | 「integrated is not released」，發版另由人類決定 | `content/skill-integrator.md:52` |
| server 進入邊 | `code-reviewer:PASS`、舊 `qa-engineer:PASS` → `release-engineer:In_Progress` | `tools/transitions.ts:259,288` |
| 其他入口 | 人類呼叫 `/release-engineer` prompt、`tw_switch_role`、subagent 範本 | `tools/registry.ts:1311-1314`；`templates/claude-code-agents/release-engineer.md:9` |
| 本 repo 的發版路徑 | `.github/workflows/release.yml`（`f712abfd`，2026-11-04 起）跑 `scripts/release.mjs` 五個 phase，不讀 SOP；SOP 只是手動備援 | `docs/release-cd.md:3,111`；`.github/workflows/release.yml:105-149` |
| workflow 的狀態寫入 | runner 以 `agent_id:"release-engineer"` 寫開場與收尾 | `scripts/release.mjs:1277,1563` |
| 發版紀錄 | workflow 啟用後每個 `chore(release)` commit 都由 `github-actions[bot]` 作者；v4.23.0 在維護分支 tag，main 只補記錄 | `git log --format='%h %an %s' --grep 'chore(release)'` |
| 使用紀錄 | `.current/` 下 321 個 jsonl；`_primary/dispatch.jsonl` 有 75 筆 release-engineer Task 派工（opus），2026-09-24 至 2026-11-25；v4.20.0、v5.0.0-r2 是 workflow 做 commit、agent 做收尾；v4.21.0、v4.22.0、v5.1.0、v5.2.0、v5.3.0 無派工紀錄（workflow）。dispatch 紀錄 2026-09-24 前不可查 | subagent 調查；`tools/handoff-orchestrator.ts:1594-1595`（只有帶 `dispatch_mechanism` 的寫入才記派工） |
| SOP 只適用本 repo | `scripts/release.mjs` 的 `ROOT` 是腳本所在目錄（agc 安裝處），不是工作區；寫死 `index.ts` Server literal、`README.md`／`docs/install.md` 的 `#v` pin；SOP step 4 起點名 `scripts/verify-release.mjs`、`scripts/check-version.mjs`、`check:transitions-sync`、`docs/dependency-advisories.md`；Escalation 表 33 列中 31 列是 `release.mjs` 退出碼。`content/**` 送到每個採用者 | `scripts/release.mjs:16,384-389,1298-1310`；`content/skill-release-engineer.md:34-106`；`CLAUDE.md`（Dev workflow 末段） |
| 讀 SOP 文字的角色 | pm 把版號、CHANGELOG、done-mark 指派給 release-engineer；doc-writer 核對 release-engineer 寫的 CHANGELOG；qa、integrator 是「不歸我」的反向引用；coord-03 三處 | `content/skill-pm.md:80`；`content/skill-doc-writer.md:32`；`content/skill-qa-engineer.md:16`；`content/skill-integrator.md:52`；`content/coord-03-core-fallback.md:11,26,61` |
| 讀收尾寫入的 server 程式 | metrics 唯一寫入點；feature lease 終止標記（PASS 本身已釋放 lease）；open-tasks gate 免檢 release-engineer 開頭的列；`driftBaselineIds`；stale-dispatch 提示 | `tools/handoff-orchestrator.ts:1624-1640`；`gates/feature-lease.ts:6,29-44`；`gates/open-tasks.ts:17`；`docs/config.md:119`；`tools/handoff-parse.ts:727` |
| Constitution | §6 給 `release-engineer` 的 `release/*` 命名空間 | `content/const-15-core-tail.md:15` |

## content/** 以外的引用（subagent 調查）

- 登記：`tools/registry.ts:641,1173`（`tw_switch_role` enum）、`:1310-1315`（PROMPT_REGISTRY）、`:445,474,915,942`（`next_role`、`dispatch_pins`）；`tools/role.ts:48-52`；`prompts/release-engineer.ts`；`templates/claude-code-agents/release-engineer.md`；已提交的 `dist/prompts/release-engineer.*`、`dist/tools/role.js:38`。`prompts/build.ts:202` 的 `ARCHITECTURE_MAP_SKILL_FILES` 不含此 SOP。
- 刪檔即壞：`docs/agent-map.md:163` 引用 `content/skill-release-engineer.md:36,37,52`，`check:agent-map`（`pretest`）會檢查；`:40` 生成的 prompts 區塊、`:153` 角色對照。
- 程式註解指向 SOP 步驟號：`tools/transitions.ts:304-307,311-312`；`tools/metrics.ts:33,55`；`tools/evidence-lookup.ts:44-45`；`gates/registry.ts:80`；`scripts/release.mjs:39,410,462,492,554,595,621,648,754,770,819,1271,1492,1556,1568`（`:771` 是錯誤訊息文字）；`scripts/verify-release.mjs:143,185,395`。
- 角色數或清單：`CLAUDE.md:8-11,38,131,215-216`；`CONTRIBUTING.md:25,133,240`；`docs/install.md:439,451`；`docs/architecture.md:18-22,145,248`；`docs/config.md:577`；`index.ts:3`（已是錯的「11」）。
- 指向 SOP 的文件：`docs/release-cd.md:5-13,89,91,97,99,107,111`；`docs/gate-retro-procedure.md:4-5`。指 `agent_id`、可不改：`docs/config.md:119`、`docs/arming.md:41`、`docs/qa-flow-enforcement-architecture.md:178-185`。
- 無引用：`README.md`（只有 `:144` 的範本通用複製步驟）、`AGENTS.md`、`.antigravityrules`、`templates/agent-adapters/*`、`bin/agent-governance-context.mjs`、`scripts/measure-context-cost.mjs`、`.github/workflows/release.yml`、`scripts/gh-compat.mjs:38`（只指 `docs/release-cd.md`）。
- `prompts/role-guide.ts` 不存在；`.current/.config.json` 沒有 `roleGuides`；`.claude/skills/` 不存在（E613 才建）。

## 測試盤點（subagent 調查，未執行；數量為 E613 之後 → E614 之後）

E613 之後：13 個 prompt、9 個 `tw_switch_role` 角色、11 個範本、13 個 skill 檔、6 個 `dispatch_pins` 鍵；E614 之後 12、8、10、12。

- 整檔在 module 層讀 SOP，刪檔後整檔崩（含只測腳本的測試）：`release-staging:20`、`verify-release:28`、`e548:26`、`e567:28`、`e394-release-sop:20`、`e164-e167-content:18`、`e130-lane-default:28`、`e297-main-protected-sop:17`、`e295:23`、`e18-write-provenance:318`、`e166:22`；讀範本：`e404:13`、`e436:12`、`release-staging:24`、`e166:21`。
- 釘 SOP 原文：`e394-release-sop`（整檔）、`e548:191`、`e567:220`、`e164:24-110`、`e130:265`、`e297:61-95`、`e295:123`、`e18:335`、`e391:18-21`、`e433:425`、`e336:41,82`、`skill-evolution-v3.11:31-34,94-97,127`、`e166`、`release-staging:337,829,835,893,1111-1135`、`verify-release:1037,1163`、`feature-lease:393,408,611,654,799,916,1206,1227,1259,1339,1371,1419`（範本 `:415,1286,1315,1378,1390`）；只釘範本：`e404`（整檔）、`e436`、`e392:191`、`subagent-templates:441`。
- 不受影響（只測腳本或文件）：`e394-release-script`、`e405-release-runner`、`e405-release-docs`、`e405-release-workflow`、`e463`。
- 整段輸出：12 個 golden 都含 release-engineer，但只經由 `const-15:15`、`coord-03:11,26,61`，不含 SOP；改這些 prose 時連動 `compose-equivalence`、`skill-manifest:105-108`、`e516:51,93`、`e178a:238`、`e297:103`、`e492:59`、`e425:65`、`e5-intake:338`、`e543:34,79`。`e469:100` 斷言 `PROMPT_REGISTRY.length >= 13`，12 會紅。
- 上限：`context-budget`、`e516`、`scripts/measure-context-cost.mjs` 都沒有 release-engineer 項。
- 索引、行數：`e178a:131-161,169-177`、`e423:60-66`、`e466:112-119`、`e481:313,333`。
- 角色迴圈：`render-structure:144-160,197-230,269-293`、`skill-manifest:47-56`、`e478:41-54`、`subagent-templates:33-46,58-73,94`、`e481:68-71,373-374`、`test/eval/lib/bundle.mjs:42`（`e434:763` 匯入）。
- 不含角色名的計數：`e481:312,496,498,500`、`e178a:168,431`（連 `skill-frontmatter:108`）、`e466:110,124`、`e423:59`、`e434:412`、`e392:120,156`、`e453:110-112,169`、`error-code-contract:539`（讀 `gates/registry.ts:80` 註解；連 `e462:93,328-335`）、`e408:111`（`tools/role.ts` 要有 `"release-engineer"` 字串）。
- E612、E613 的新測試（尚未存在）依票檔會釘 prompt 清單、enum、`next_role`、`dispatch_pins`、`PIN_ROLES`、prompt 數，E614 須重釘。
- 保留項目照常綠：轉移（`qa-flow:47-56`、`e431`、`e128`、`e446:204`、`e151`、`e591:205`、`e139:75`、`reviewer-completed`）、lease（`feature-lease` gate 測試、`stale-dispatch:522-625`）、metrics（`success-metrics:512-623`、`e132:567`）、open-tasks（`e247`、`e510`）、`release.mjs` record。
- 若 `next_role`／`dispatch_pins` 也去掉，另動：`e38:268,294-310`、`e461:127-130`、`e28`、`dispatch-pins:805,858,985-995`、`e453:146,156`、`e394-release-sop:23`、`e177a-manifest:464`、`tools/fanout-manifest.ts:70` 註解。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-17 | Q1 — 方向 | 保留 `release-engineer` 這個 `agent_id` 與其轉移邊（workflow 的狀態寫入、metrics、feature lease 依賴它）；刪除送給採用者的 prompt（PROMPT_REGISTRY、`prompts/release-engineer.ts`）、SOP（`content/skill-release-engineer.md`）與 subagent 範本（`templates/claude-code-agents/release-engineer.md`）；SOP 全文搬到本 repo `.claude/skills/agc-release-engineer/SKILL.md`，當手動備援的發版手冊。不做 core／craft 切分。理由：流程中沒有規則派它，workflow 啟用後近一個月使用 0 次，SOP 綁本 repo 的腳本與檔案、採用者跑不起來 | `2026-12-16-stack-pack-portability.md` R40（部分：名單去掉 release-engineer） |
| R2 | 2026-12-17 | Q1 重開 — 角色刪除是否連 `agent_id` | 人類提出整個角色刪掉、變成自己的 skill、不綁任何 core SOP；確認 R1 已做到這點，維持 R1：`agent_id` 與轉移邊保留（`scripts/release.mjs:1277,1563`、`tools/handoff-orchestrator.ts:1624-1640`、`docs/release-cd.md:69` 依賴它），`.claude/skills/agc-release-engineer/SKILL.md` 是個人 skill，不掛任何 core、不進 `roleGuides` | — （確認 R1，不取代） |
| R3 | 2026-12-17 | Q2 — `content/**` 的引用 | `content/skill-pm.md:80` 改為留給 PASS 之後專案自己的發版流程（不切給 qa、sr 照留）；`content/skill-qa-engineer.md:16` 的「release-engineer's job」改為「the project's release process」；`content/skill-doc-writer.md:32` 改為「the release entry」不點名角色；`content/skill-integrator.md:52` 改為「**a release** — …」；`content/coord-03-core-fallback.md:26` 刪括號「(agc role: release-engineer)」，`:61` 改為「auto-hops to a release」；`coord-03:11`、`content/const-15-core-tail.md:15` 不改 | — |
| R4 | 2026-12-17 | Q3 — 登記 | `tw_switch_role` role enum、`next_role` enum、`dispatch_pins` 鍵與 `PIN_ROLES`（`tools/fanout-manifest.ts:79`）去掉 release-engineer；`agent_id` enum 保留 | — |
| R5 | 2026-12-17 | Q4 — SKILL.md 內容與指向 | `content/skill-release-engineer.md:4-106` 全文搬到 `.claude/skills/agc-release-engineer/SKILL.md`，frontmatter 改為 `name`、`description`（不帶 `recommended_model`）；不加進 `roleGuides`；`docs/release-cd.md:107,111` 改指新路徑 | — |
| R6 | 2026-12-17 | Q5 — 升級說明 | 6.0.0 CHANGELOG 與 `docs/install.md`「Upgrade / pin a version」寫明：`/release-engineer` prompt 與 `tw_switch_role("release-engineer")` 已移除，發版用專案自己的流程；請刪 `~/.claude/agents/release-engineer.md`；`.current/skill-release-engineer.md` 不再讀取；`agent_id` 保留，停在 release-engineer 的 handoff 不受影響；不加自動清理指令 | — |
| R7 | 2026-12-17 | Q1 再重開 — agc 是否管發版 | 從 agc 完全拿掉 release-engineer，`agent_id` 與其轉移邊也拿掉。agc 只管開發的工作流程；工作完成之後如何發 pull request、如何發版，由使用者自己定義，agc 任何地方都不綁 release-engineer。理由（人類）：每個使用者的發版步驟、要求與條件都不同，綁在 agc 裡會很奇怪，甚至造成影響。本 repo 的發版步驟全部搬進人類自己的 skill（`.claude/skills/agc-release-engineer/SKILL.md`，R5）。後果（`scripts/release.mjs` 的狀態寫入、metrics、舊 handoff、範圍邊界）另題裁定 | R1（部分：`agent_id` 與轉移邊不再保留）、R2、R4（部分：`agent_id` enum 也去掉）、R3（部分：`coord-03:11`、`const-15:15`「不改」另題重裁）、R6（部分：「`agent_id` 保留，handoff 不受影響」一句另題重裁） |
| R8 | 2026-12-17 | Q9 — `scripts/release.mjs` 的狀態寫入 | 拿掉 `start` 的開場寫入（`scripts/release.mjs:1277`）與整個 `record` phase（收尾寫入與讀回，`:1563`，workflow `.github/workflows/release.yml:135-141`）；`start` 讀 handoff 確認 `(code-reviewer, PASS)` 的前提保留（只讀）；`close-out` 不再檢查收尾寫入（`CLOSING_WRITE_ABSENT`，`:1118`）；二次發版改由 `CHANGELOG_ENTRY_MISSING`（`:1335`）擋，`docs/release-cd.md:69` 隨之改寫。腳本與 workflow 留在 repo，當本 repo 自己的工具 | — |
| R9 | 2026-12-17 | Q10 — metrics 的產生時機 | `emitFeatureMetrics` 由 release-engineer 收尾寫入（`tools/handoff-orchestrator.ts:1624-1640`）改為 code-reviewer 的 PASS 寫入；記錄格式不變，`released_version` 改名 `version`，語意為 PASS 時 `package.json` 的版號；讀者（`tools/gate-stats.ts:349`、`tools/lane-registry.ts:81-116,176`）讀到舊列的 `released_version` 時當作 `version` | — |
| R10 | 2026-12-17 | Q11 — 停在 release-engineer 的舊 handoff | `tools/transitions.ts` 的 `release-engineer:In_Progress`、`:Blocked`、`:PASS` 三鍵各只留 `→ pm:In_Progress` 一條出口（比照 E435 舊 qa 鍵）；所有通往 release-engineer 的邊（`:259,288` 等）拿掉；`agent_id` 與 `next_role` 不再接受 release-engineer。理由：本 repo 的 handoff 目前就停在 `release-engineer:In_Progress` | — |
| R11 | 2026-12-17 | Q12 — 範圍邊界與連帶項目 | 本場只拿掉發版。一併處理：刪 `content/const-15-core-tail.md:15` 的 `release-engineer` `release/*` 命名空間；刪 `gates/feature-lease.ts:29-44` 的 `isReleaseClosingWrite` 與 `content/coord-03-core-fallback.md:11` 的收尾寫入括號；刪 `tools/handoff-parse.ts:727` 的 stale-dispatch 排除；`gates/open-tasks.ts:17` 拿掉 release-engineer 前綴、保留 doc-writer；`docs/config.md:119`、`docs/arming.md:41` 改為使用者。integrator、coordinator、spec-workshop 開 pull request 的授權不在本場範圍，進「留給檢視」 | R3（部分：`coord-03:11`、`const-15:15` 改為要改） |
| R12 | 2026-12-17 | Q6 — 測試 | 釘 SOP 或範本原文的斷言刪除，不改釘 SKILL.md；`test/e394-release-sop.test.mjs`、`test/e404-release-engineer-template.test.mjs` 整檔刪除；同檔測腳本或 gate 行為的測試保留，只拿掉讀 SOP 的那一行；行為改變的測試（lease、stale-dispatch、metrics、轉移、open-tasks、`record` 與開場寫入、`next_role`／`dispatch_pins`）由 E614 的 qa 依 R8–R11 改釘新行為 | — |
| R13 | 2026-12-17 | Q13 — 升級說明修訂 | 保留 R6 前三點；「`agent_id` 保留」一句改為：`agent_id: "release-engineer"` 已移除，自己的腳本以此身分寫狀態會被拒；停在 release-engineer 的 handoff 只能寫 `pm:In_Progress` 離開；metrics 改在 code-reviewer PASS 時產生，`released_version` 改名 `version`；Constitution §6 不再有 `release/*` 命名空間 | R6（部分：最後一句） |
| R14 | 2026-12-17 | Q14 — SKILL.md 內容 | 照 R5 全文搬，但依 R8 拿掉 step 2、step 14、step 15、Hard rules `:18`（First-class transition citizen）與 `:20`（No-MCP relay）、Output rule 的讀回條件 (a)、Escalation 表 `exit 50 CLOSING_WRITE_ABSENT`、`⛔ rejection from any tw_* call`、`closing write rejected or read-back mismatch` 三列；step 1 的 `tw_get_state` 與 PASS 前提保留 | R5（部分：不再一字不改） |
| R15 | 2026-12-17 | Q15 — 角色 SOP 的發版句子 | 全部刪除，不改寫：`content/skill-pm.md:80`、`content/skill-qa-engineer.md:16`、`content/skill-integrator.md:52` 整條刪；`content/skill-doc-writer.md:32` 改為「confirm the `CHANGELOG.md` entry covers every AC」，`:33` 刪「bump install pins if the version changed」；`content/skill-integrator.md:222` 刪「whether to release」；`content/coord-03-core-fallback.md:26` 只留 terminal success 與 Backlog Intake，`:48` 刪「or a human-decided release just completed」，`:61` 刪 release 半句；`content/constitution-rationale.md:237` 例子改為「discarded committed work」 | R3 |
| R16 | 2026-12-17 | Q17 — 發版腳本與文件的位置 | `scripts/release.mjs`、`scripts/verify-release.mjs`、`scripts/gh-compat.mjs` 搬到 `.claude/skills/agc-release-engineer/scripts/`，`docs/release-cd.md` 搬到 `.claude/skills/agc-release-engineer/references/release-cd.md`；`.github/workflows/release.yml` 留原位、改呼叫新路徑；測腳本行為的測試留在 `test/`、改讀新路徑。`scripts/check-version.mjs`（`prebuild` 用）不動 | R8（部分：腳本不再留在 `scripts/`）、R5（部分：`docs/release-cd.md` 不再指向 SKILL.md，而是搬進同一資料夾） |
| R17 | 2026-12-17 | Q16 — Constitution 的發版內容 | 全部刪除：`content/const-15-core-tail.md:15` 的 `release-engineer` `release/*` 命名空間（同 R11）與 `:12` 基本白名單的 `git tag`；§6 開頭加一句不提發版的範圍說明：這份清單管 agc 角色的 git 操作，人類自己定義的 skill 或流程在 session 不扮演 agc 角色時，它的 git 操作由該流程自己規範。人類先問「憲法不應該是把整段 release 拿掉嗎」，確認 Constitution 沒有獨立的發版段落、只有這兩處後同意 | — |
| R18 | 2026-12-17 | Q7 — 其他檔案的引用 | agc 的通用說明與 server 程式註解拿掉 release-engineer，不改指向個人 skill：`CLAUDE.md:215-216`、`CONTRIBUTING.md:240` 改為「Constitution §6 and the `skill-integrator` SOP」；`docs/gate-retro-procedure.md:4-5` 改為「A maintainer runs it about every five releases」、拿掉引用；`gates/registry.ts:80`、`tools/metrics.ts:3,33,55`、`tools/evidence-lookup.ts:44-45`、`tools/drift.ts:365`、`tools/fanout-manifest.ts:70` 註解不點名 release-engineer；`tools/transitions.ts:298-320` 註解隨 R10 改寫；`docs/release-cd.md` 依 R16 搬進 skill 資料夾，其中的 SOP 用語、`record` phase 與 `:69` 由人類的 skill 處理。腳本裡的「SOP step N」註解與 `release.mjs:771` 隨 R16 搬進個人 skill，不再是 agc 的檢視項目 | — |
| R19 | 2026-12-17 | Q18 — agc 文件剩下的發版說明 | 全部刪除，不改指向個人 skill：`CLAUDE.md:168`、`CONTRIBUTING.md:23` 刪「the release script … rewrites all three」一句（`agc check` 說明保留）；`CONTRIBUTING.md:25` 整條刪；`docs/arming.md:41-42` 改為「Sanctioned writer: the user」；`docs/dependency-advisories.md:12` 刪「The release script reads this file at release time …」一句；`docs/agent-map.md:135-136,139,173,185,198-199,205-208` 刪發版句子與整段「Release」 | R18（部分：`CONTRIBUTING.md:25` 不再指向 `docs/release-cd.md`） |
| R20 | 2026-12-17 | Q19 — `verify-release.mjs` 兼作 integrator 的 CI 檢查 | 照 R16 搬進 skill 資料夾；`docs/lane-protocol-addendum.md:30-31`（本 repo 自己的附錄）改指新路徑 | — |
| R21 | 2026-12-17 | Q20 — 拆票與波次 | 兩張：E614 本 repo 的發版工具（R8、R14、R16、workflow 改路徑、R20、腳本測試改讀新路徑），依賴 E613，第 13 波；E615 agc 本體拿掉發版（R1、R4、R7、R9–R13、R15、R17–R19），依賴 E614，第 14 波；第 1–12 波照抄 E601–E609、E611–E613；`docs/backlog.md` 的 E610 改為只等 doc-writer。理由：E615 拿掉 `agent_id` 後舊的 `scripts/release.mjs:1277` 開場寫入會被拒，E614 必須先合併 | 人類原指示的單張 E614 |
| R22 | 2026-12-17 | Q21 — `close-out` phase | 一併刪除：`scripts/release.mjs` 的 `close-out` phase（`:1063-1190`，`:1581`）、`scripts/verify-release.mjs --close-out`（`:100-135`）、workflow 的「Close out」步驟（`.github/workflows/release.yml:143-149`）與只屬於 close-out 的退出碼 50、52–56；51 `LANE_UNRESOLVED`（`start` 也用）保留。理由：R8 後發版不改 handoff，close-out 每次都停在 `EMPTY_STAGE`（`:1132`） | R8（部分：close-out 不再保留） |
| R23 | 2026-12-17 | Q22 — SKILL.md 的其他調整 | 在 R14 之外：Persona `:7`、Hard rules `:15,22`、step 4、12、13 的腳本路徑改為 `.claude/skills/agc-release-engineer/scripts/…`，`:34` 的 `docs/release-cd.md` 改為 `references/release-cd.md`；依 R22 刪 step 16、Output rule (b) 與退出碼 50、52–56 各列，Output rule 改為 `release: publish OK` 之後回覆 `Done. Released <tag>.`；step 17 刪 `next_role="pm"` handback 一句，step 14 的 gate retro 一句移到 step 17；`:15` 刪「and its `release/*` namespace」；步驟保留原編號；都在 E614 | R14（部分） |
| R24 | 2026-12-17 | Q23 — `release-cd.md` 搬時更新 | E614 搬檔時依 R8、R22 改寫：phase 表刪 `record`、`close-out` 兩列，「SOP steps」欄改為「skill steps」；`:69` 改為再次觸發停在 `CHANGELOG_ENTRY_MISSING`；`:86-89` resume 說明拿掉 `record`、`close-out` 與「Redo SOP steps 1–2」；runner-only 表刪 62 `READBACK_MISMATCH`，61 `STATE_WRITE_REJECTED` 只剩 `start` 讀取失敗；路徑改為新位置 | R16、R18（部分：原文搬改為搬時更新） |
| R25 | 2026-12-17 | 寫票時超出裁定文字的三處 | 人類同意：(1) R19 中引用被搬檔案的修改（`CLAUDE.md:168`、`CONTRIBUTING.md:23,25`、`docs/arming.md:41-42`、`docs/dependency-advisories.md:12`、`docs/agent-map.md` 發版段）移到 E614，否則 E614 搬檔後 pretest 的 `check:agent-map` 失敗；(2) 釘 `docs/release-cd.md` 原文的測試（`e405-release-docs`、`e463` 的文件段落）刪除，不改讀 skill 的 guide（R12；`docs/ticket-format.md` *Tests never read documents*）；(3) `content/skill-doc-writer.md:33` 一併刪掉 release-notes 括號 | R21（部分：R19 的一部分改在 E614）、R15（部分：`:33` 多刪括號） |
| R26 | 2026-12-17 | Q24 — integrator 另兩處發版句子 | 刪：`content/skill-integrator.md:30` 刪「— releasing is the human's call」；`:66`「(a coordinator chain, a lane hop, a release)」改為「(a coordinator chain, a lane hop)」 | R15（補充） |
| R27 | 2026-12-17 | Q25 — 退出碼 61 | `STATE_WRITE_REJECTED`（61）與 62 一起刪：`start` 讀 handoff 失敗拋 `PRECONDITION_NOT_PASS`（`scripts/release.mjs:1224-1235`），61 只由開場寫入與 `record` 用的 `loadOrchestrator`／`stateCall`（`:1246,1263-1268`）拋出 | R24（部分：61 不再保留） |
| R28 | 2026-12-17 | Q26 — R25(2) 的事實錯誤 | 沒有任何測試讀 `docs/release-cd.md`：`test/e405-release-docs.test.mjs:10-16` 只讀腳本，保留並改釘新行為（runner-only 類別拿掉 61、62）；`test/fixtures/e463/doc-paragraphs.json` 沒有測試讀 | R25（部分：(2)） |
| R29 | 2026-12-17 | Q27 — SKILL.md 的懸空引用 | 在 R14、R23 之外只改：step 1（`:35`）「Before the opening write」改為「Before step 4」；Persona（`:7`）刪「and the MCP state writes」；Host kill（`:59`）「(steps 12, 13, 16)」改為「(steps 12, 13)」；Hard rule **STOP on ⛔**（`:19`）整條刪；Artifact（`:29`）刪「(committed by close-out, never edited)」子句 | R23（補充） |

## 留給檢視（architect 場 R10，交給 E610）

1. integrator、coordinator、spec-workshop 開 pull request 的授權（`content/const-15-core-tail.md:15` 其餘部分）：R7 說「如何發 pull request 由使用者定義」，R11 只拿掉發版；開發流程中的 pull request 是否也該交給使用者。
2. `gates/open-tasks.ts:17` 的 doc-writer 免檢前綴（R11 保留）：doc-writer 那一場決定後是否仍需要。
3. `driftBaselineIds`（`docs/config.md:105-121`）：寫入者改為使用者（R11）後，這個鍵與 `tw_detect_drift` 的排除是否仍需要。
4. gate retro 的觸發：原本只寫在 SOP step 14，現在只剩 `docs/gate-retro-procedure.md:4-5`「每五次發版由維護者做一次」，沒有任何角色或工具提醒。
5. metrics 的 `version` 欄位（R9）：發版不歸 agc 之後，記 `package.json` 版號是否仍有意義。
6. `content/skill-doc-writer.md:32` 的 CHANGELOG 檢查（R15 改寫後保留）：CHANGELOG 是否屬於開發流程，留給 doc-writer 那一場。


## Review

- 2026-12-17 — ticket-reviewer, subagent mode, two rounds. Round 1: 4 blocking challenges and 6 advice items, no challenge to a ruling. B1 (`test/e432-judge-report-checks.test.mjs:385` imports the script at module scope, missing from E614) and B2 (E614 S6 grep matched the new paths) fixed by spec-workshop; B3 (integrator `:30`, `:66` release wording unruled) closed by human ruling R26; B4 (exit 61 has no raiser after E614) closed by R27. Advice: A1 (R25(2) said two tests read `release-cd.md`; neither does) closed by R28; A4 (SKILL.md dangling references) by R29; A2 (agent-map `:163`, `:203` citations of moved files), A3 (`EXIT_CLASSES` phase letters), A5 (`isAgent` line), A6 (metrics append-time check reads old `released_version`, under R9) fixed by spec-workshop and told to the human. Round 2: `close`. Checkers: `check-tickets` on E614 and E615, 2 files, 14 scenarios, 0 problems; `fanout waves` ok on a trial manifest (scratch, not committed); `check:agent-map` exit 0.

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E601 | — |
| 2 | E602 | E601 |
| 3 | E603 | E602 |
| 4 | E604 | E603 |
| 5 | E605 | E604 |
| 6 | E606 | E605 |
| 7 | E607 | E606 |
| 8 | E608 | E607 |
| 9 | E609 | E608 |
| 10 | E611 | E609 |
| 11 | E612 | E611 |
| 12 | E613 | E612 |
| 13 | E614 | E613 |
| 14 | E615 | E614 |

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-17 | human | Rulings R1–R29 (R1 reopened twice: R2 kept it, R7 replaced it — agc no longer governs releases; R16, R19, R22–R29 widened or corrected earlier rulings as recorded), the wave table (waves 1–12 E601–E609, E611–E613 as approved; wave 13 E614 depends on E613; wave 14 E615 depends on E614), ticket files E614 and E615, backlog rows E614 and E615 and the edited E610 row, agent-map Rulings index lines for R7, R9, R10 and R17, the review list for E610 | this record; `docs/tickets/E614.md`; `docs/tickets/E615.md` |
