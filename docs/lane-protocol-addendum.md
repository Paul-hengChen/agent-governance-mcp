# Lane protocol 補充規則（agent-governance-mcp）

> 本 repo 對 `docs/lane-protocol.md`（agc 通用規則）的補充：只填通用規則寫「見補充規則」的地方，不改寫通用規則。
> `.current/.config.json` 的 `laneProtocolAddendum` 指向本檔，`fanout.mjs render` 產生的派工 prompt 會要 lane 兩份都讀。

## §1 開工

- `agc` 在本 repo 不在 PATH 上，一律用 `node bin/agc-init.mjs` 呼叫（adopter 裝了套件後才有 `agc`），例如 `cd <primary> && node bin/agc-init.mjs feature start <ticket-slug> --base <base> --path <worktree>`。
- worktree 建好之後，先在 worktree 裡跑 `npm run build`。
- 要改相依套件：先 `rm node_modules`（只刪 symlink），再 `npm ci`；不要直接在 lane 裡跑 `npm ci` / `npm install`。

## §2 檔案邊界

- 共享生成物：`content/**`、`test/fixtures/compose-golden/**`、`test/context-budget.test.mjs`、`docs/agent-map.md`。
- `docs/agent-map.md` 的歸屬：fan-out 時交給該 wave 中自有檔案含生成來源（`tools/registry.ts`、`gates/registry.ts`、`tools/handoff-orchestrator.ts`、`prompts/constitution-manifest.ts`、`prompts/skill-manifest.ts`、`tools/role.ts`）的那條 lane；它跑 `npm run agent-map`，把結果和自己的改動一起 commit。兩條 lane 都需要時，分到不同 wave，或併成一條 lane。
- 測試目錄是 `test/`（含 `test/fixtures/**`），歸 qa-engineer；例外照憲法 §2 與 `docs/lane-protocol.md` §2。

## §3 執行與驗證

- tracked 建置產物是 `dist/`（`npm run build` 產生，`npx` 使用者直接執行它），在自己的 branch 上和原始碼一起 commit。
- `.current/` 頂層要 commit 的例外只有兩個：`.current/tasks-index-receipt.json`（root `tasks.md` 索引的 receipt：遷移當下索引內容的雜湊，tracked）與 `.current/.config.json`（tracked 設定）。
- 只看已追蹤檔案的檢查：`scripts/check-md-tables.mjs` 與 `scripts/check-doc-reads.mjs` 都只看 `git ls-files` 列出的 `.md` 檔，`scripts/check-bookkeeping.mjs` 只看已追蹤的 `specs/fanout-*.md`；還沒 commit 的檔案它們看不到。
- 常駐測試釘歷史 SHA 的例外，範例見 `test/e432-judge-report-checks.test.mjs`（開頭的 `BASE_SHA` 檢查，與用到 `BASE` 的測試裡的 `t.skip`）。
- code-reviewer 寫 PASS 前的全套依序是：`npm run pretest`（下一步的指令不經 npm，不會觸發 `pretest` hook，所以先跑）；`node scripts/test-lock.mjs -- node --test --test-reporter=tap --test-reporter-destination=stdout --test-reporter=./scripts/scenario-results-node.mjs --test-reporter-destination=<file> test/*.test.mjs`（CI `Test` 步的兩組 reporter，`<file>` 是結果檔路徑）；`node scripts/check-scenario-tests.mjs --results <file>`。檢查器 exit 0 才能 PASS。不另跑一次全套（不用 `--run`，它會再跑一次全套）。

## §5 信箱

- `fanout.mjs` 在本 repo 用 `node scripts/fanout.mjs …` 呼叫，例如 cut 預審之後跑 `node scripts/fanout.mjs check --cut specs/fanout-<id>.md <lane> specs/<feature>.md`。
- 整合者 SOP 與 coordinator 呼叫的其他 agc 工具，在本 repo 一樣用 repo 相對路徑：`node scripts/mailbox-watch.mjs`、`node scripts/lane-status.mjs`、`node scripts/merge-invariants.mjs`、`node scripts/test-lock.mjs`（全套一律 `node scripts/test-lock.mjs -- npm test`）、`node scripts/batch-summary.mjs`、`node scripts/lane-launch.mjs`、`node scripts/conductor.mjs`。
- 整合者 SOP 的「repo 的 CI 檢查」在本 repo 是 `node .claude/skills/agc-release-engineer/scripts/verify-release.mjs --ci-check --strict --sha <sha>`（只在本 repo 能用：它從自己的位置找 repo）。一定要帶 `--strict`：不帶時，`gh` 不能用或查詢失敗只印 `WARN`，照樣 exit 0。exit 1 時看 `FAIL` 行：有 `concluded` 的是 CI 沒過；`no completed CI run` 是等到時限（預設 480 秒）還沒有跑完的 run：還在跑就等它跑完再查一次，沒有觸發就看下面 *lane 層 CI* 那一條的觸發條件；`gh CLI unavailable` 或 `gh run list failed` 是查不到結果，照整合者 SOP 的 *CI fallback* 處理。通過時它不印 run id；要記錄的 run id 用 `gh run list --commit <sha> --workflow CI` 讀，這裡的 `<sha>` 要寫完整的 40 碼：短 sha 什麼都查不到，也不報錯。
- 整合者 5c 的記帳檢查是 `npm run check:bookkeeping`：記帳 commit 前跑、要 exit 0。`npm test` 只拿 fixture repo 測這支腳本，`.github/workflows/ci.yml` 也不跑它；它下一次跑是在 release prepare 的 7c 步（`.claude/skills/agc-release-engineer/scripts/release.mjs`，不過就以 `BOOKKEEPING_CHECK` 停下）。
- 整合者 5a 的 lane 層 CI：本 repo 的 `.github/workflows/ci.yml` 在 push 到 `feat/**`（另有 `main`、`integ/**`、`release/**`）時觸發，所以整合者 push lane branch 就會跑 CI。push 到 `docs/**` 不會觸發 CI，對 `main` 開的 pull request 才會：整合者自己的 `docs/<date>-<slug>` branch 先開 pull request，再對它的 HEAD 跑 CI 檢查。
- 整合者 SOP 的「repo 的全套指令」在本 repo 是 `npm test`，一律包成 `node scripts/test-lock.mjs -- npm test`。
- 整合者 5b-4 的合併後重啟：本 repo 就是 agc 的 MCP server，合併並建置之後重啟 primary 的 MCP server，下一次 `tw_*` 呼叫才會跑合併後的程式。
- 整合者 flake rule 的負載敏感測試清單（只有清單上的測試在 CI 紅時可以 `gh run rerun --failed` 一次）：`test/e108-eject.test.mjs` 的六個測試（名稱以 `AC1:`、`AC15:`、`AC19:`、`AC20:` 開頭的四個測試，加上名稱以 `AC7` 開頭的兩個測試）、`test/verify-release.test.mjs` 名稱以 `VR-20` 開頭的測試。其他測試不在清單上：紅了就是紅，照一般紅燈送回 lane。

## §7 中途修 base

- 恢復通知點名要重建的建置產物就是 `dist/`：確認 HEAD 之後把它 commit 掉。
- 本 repo 要對 merge-base 算的 scope 檢查：`node scripts/fanout.mjs check <清單> <lane> --base <ref>` 的 `--base` 傳 `origin/<目標分支>`（工具對它與 HEAD 的 merge-base 算），不傳派工 base sha；整合者 merge 進 lane 的是 `integ/<feature>` 時，傳 `integ/<feature>`。
