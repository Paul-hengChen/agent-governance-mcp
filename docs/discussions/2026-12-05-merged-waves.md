# 2026-12-05 — 20 張未開工票的合併波次表

狀態：已核准（2026-12-05）。

## 範圍

E483、E499–E510、E511a–E511f、E512 共 20 張 `status: not started` 的票。六份已核准的討論紀錄各有一份波次表：

- `docs/discussions/2026-12-02-pin-rebaseline-no-stop.md`
- `docs/discussions/2026-12-05-e483-e502.md`
- `docs/discussions/2026-12-05-e503-e504.md`
- `docs/discussions/2026-12-05-e505-e510.md`
- `docs/discussions/2026-12-05-e511.md`
- `docs/discussions/2026-12-05-config-key-cleanup.md`

本紀錄把它們合成一份。原本的相依全部保留；組與組之間唯一已核准的先後，是 `2026-12-05-e511.md` 的 R7（E511a–f 排在 E499–E501、E505–E510 之前）。

## 跨組重疊（2026-12-05）

比對方式：逐對比對各票 frontmatter 的 `allowed paths`（第 6 行），glob 展開後比對。下表只列兩張票分屬不同組、而且還沒有任何已核准相依或 R7 涵蓋的重疊。

| 票 | 票 | 共用路徑 |
|---|---|---|
| E500 | E503 | `tools/fanout-manifest.ts`（含 dist） |
| E500 | E508 | `tools/fanout-manifest.ts`（含 dist） |
| E503 | E508 | `tools/fanout-manifest.ts`（含 dist） |
| E499 | E505 | `content/skill-integrator.md`、`test/e428-tracker-mirror.test.mjs` |
| E499 | E506 | `content/skill-integrator.md`、`test/e428-tracker-mirror.test.mjs`、`test/e482-integrator-test-impact.test.mjs`、`test/e497-raw-text-tests.test.mjs`（R5 之後） |
| E499 | E508 | `docs/lane-protocol.md`、`content/skill-integrator.md`、`test/e425-stop-ticket-batch.test.mjs`、`test/e428-tracker-mirror.test.mjs` |
| E501 | E505 | `content/skill-conductor.md` |
| E501 | E506 | `content/skill-conductor.md` |
| E501 | E507 | `content/skill-conductor.md` |

另有一組 allowed paths 比對不到的重疊（審票第 1 輪 B1）：E499 改到的 integrator Stage 1 step 1，被 E511d 擁有的 `test/e497-raw-text-tests.test.mjs:127` 整行比對；由 R5 處理。

E483、E502、E504、E512 跟其他 19 張票都沒有重疊。E511a–f 跟 E499、E505–E508 的重疊已由 R7 排好先後。E509 與 E510 的重疊已在 `2026-12-05-e505-e510.md` 排好。

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-05 | E500 與 E503 同改 `tools/fanout-manifest.ts`：E503 第 1 波，E500 依賴 E503？ | 是 | — |
| R2 | 2026-12-05 | E499 與 E505、E506、E508 同改 `content/skill-integrator.md`：排成 E505 → E499 → E506，E499 與 E507 同波？ | 是 | — |
| R3 | 2026-12-05 | E501 與 E505、E506、E507 同改 `content/skill-conductor.md`：E501 依賴三者，與 E508 同排最後一波？ | 是 | — |
| R4 | 2026-12-05 | R7 只用波次編號表示、不寫進 depends on；E483、E502、E503、E504、E512 與 E511a–f 同排第 1 波；E508 另依賴 E500、E499？ | 是 | — |
| R5 | 2026-12-05 | 審票 B1：E499 把句子接在 integrator Stage 1 step 1 結尾，`test/e497-raw-text-tests.test.mjs:127` 整行比對 step 1，E511d 不拿掉這條比對，E499 的 allowed paths 也沒有這個檔：在 E499 的 allowed paths 與 S7 指令加上它？ | 是。已改 `docs/tickets/E499.md` 第 6 行與 S7 | — |
| R6 | 2026-12-05 | 審票 A1：刪掉 E499 S2 的「the file has as many lines as before」，不再釘 `docs/lane-protocol.md` 總行數（E508 第 5 波會在 §3 加一條）？ | 是。已改 `docs/tickets/E499.md` S2 | — |

## 波次表

depends on 欄 = 各組已核准的相依，加上 R1–R4 新增的相依。R7（E511a–f 先做）只由波次編號表示（R4）。E499 對 E500 的相依沿用 `2026-12-02-pin-rebaseline-no-stop.md`；E499–E501 等待的 E490、E492 已是 `done`。

| wave | ticket | depends on |
|---|---|---|
| 1 | E511a | — |
| 1 | E511b | — |
| 1 | E511c | — |
| 1 | E511d | — |
| 1 | E511e | — |
| 1 | E511f | — |
| 1 | E483 | — |
| 1 | E502 | — |
| 1 | E503 | — |
| 1 | E504 | — |
| 1 | E512 | — |
| 2 | E500 | E503 |
| 2 | E505 | — |
| 2 | E509 | — |
| 3 | E499 | E500, E505 |
| 3 | E507 | E505 |
| 3 | E510 | E509 |
| 4 | E506 | E505, E507, E499 |
| 5 | E508 | E506, E507, E500, E499 |
| 5 | E501 | E505, E506, E507 |

檢查（2026-12-05）：`node scripts/check-tickets.mjs` 20 檔、112 個情境、0 問題；試用 manifest（scratch，一票一 lane、擁有欄 = 該票 allowed paths、相依欄照上表，不 commit）`fanout.mjs validate` exit 0、`fanout.mjs waves <試用 manifest> <本紀錄> --primary <repo>` 輸出 `fanout waves: ok — 20 ticket(s) in 20 lane(s), 15 approved dependency(ies) kept`，exit 0。

`fanout.mjs waves` 比對的是本紀錄自己的表；六份來源表的相依由審票者逐條手動核對，全部保留（審票第 1 輪 A3）。

## 給 lane 的提醒（審票第 1 輪建議，不改票檔）

- E501 落在已有 `test/e505-*`、`test/e506-*`、`test/e507-*` 的 base 上；E505–E507 的新測試不要凍結 conductor SOP 的 *Limits* 段（A2）。
- E500 在 E503 之後：E500 收尾時加跑 `test/e503-*`（A4）。
- E483 改的 `scripts/scenario-results-node.mjs` 是 E511 各票 S3 驗證用的 reporter；第 1 波合併後整合層用的是新版（A5）。

## 審票

2026-12-05，ticket-reviewer 子代理，完整步驟，2 輪。第 1 輪阻擋 1、建議 5；第 2 輪阻擋 0、建議 1，`close`。收尾：B1（E499 少列 `test/e497-raw-text-tests.test.mjs`，審票者在 scratch 套用 E499 跑完整套件確認）→ R5；A1（E499 S2 釘 lane protocol 行數）→ R6；A2、A4、A5 → 記入 *給 lane 的提醒*；A3 → 記入檢查段；R2-A1（重疊表 E499／E506 列補 e497）→ 自行補。第 2 輪審票者重跑 checker：20 檔 112 情境 0 問題；`fanout.mjs validate`、`waves` exit 0。

## 核准

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-05 | human | 核准合併波次表（第 1 波 E511a–f、E483、E502、E503、E504、E512；第 2 波 E500、E505、E509；第 3 波 E499、E507、E510；第 4 波 E506；第 5 波 E508、E501）、裁定 R1–R6，以及依 R5、R6 對已核准未開工的 E499 所做的修改；人類確認照建議接受的裁定是自己的決定 | 本 session |
