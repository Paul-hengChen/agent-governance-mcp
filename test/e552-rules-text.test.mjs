import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const SOP =
  "**Resume after a ruling on a stopped batch ticket**: when the human rules in your session on a batch-lane ticket stopped on an `## Open question` policy or scope question — a ruling that needs no lease override and no hop-cap continuation — record it as a `人類` row of the manifest's Decisions table whose `內容` begins `裁決 <ticket id>：`, send the lane a `type: reply` naming that row, and run `node <agc install>/scripts/lane-launch.mjs <manifest> --resume-ruled <lane> <ticket id>` as a background process. The launcher reads the row from the manifest in the primary checkout, closes the lane's old window (if it cannot, it opens no new one), and starts a new session in the same worktree with the base it recorded, its prompt carrying the row's full text: that text, not your mail, is the ruling, and the session first sets the ticket and the lane's tickets at `stopped — waiting on <ticket id>` back to `not started` and commits. Without such a row the launcher prints why and opens nothing. In every repository the ruling may change the ticket's allowed paths, scenarios or verification: then the changed ticket file and the lane's manifest row reach the lane before the resume, by *Mid-wave base fix* or, with `\"knowledge\": \"local\"`, by a copy of the ticket file into the lane's worktree and `agc feature reseed` for the manifest, and the Constitution §3.1 manifest tier approves the new cut. While another launcher run for the same manifest is active the resume is queued for that run, which handles it on its next poll with the same checks and prints any refusal in its own output; a run for another manifest refuses it as busy. Any other stop is handled as before, by the batch summary or a new cut.";
const SENDBACK_PREFIX = "**Send-back after a batch lane's final report**: ";
const C_IN1 =
  "  - **Batch lane** (agc's `docs/lane-protocol.md` §3): it never waits for a typed approval — whatever needs the human stops that ticket in its ticket file and the lane reports the stop; you neither wait on it nor relay an approval, except a human ruling you recorded as a Decisions row to resume a stopped ticket (5a, *Resume after a ruling on a stopped batch ticket*), and the other lanes run on.";
const C_IN3 =
  "   - **Batch summary**: for a batch, the final report carries the output of `node <agc install>/scripts/batch-summary.mjs <the batch's ticket files>`, the only run that shows a ticket never dispatched, then each lane's output of `node <agc install>/scripts/batch-summary.mjs --reports <lane worktree>/qa_reports <the ticket files the manifest's Lanes table gives that lane>`, run before that lane's `agc feature finish` (step 1) for a merged lane and at the final report for a stopped lane, which is not merged and keeps its worktree. In both runs read a stopped lane's ticket files from its kept worktree and every other ticket file from the integration branch. After a takeover, run the per-lane summary only for lanes whose worktree is still present; mark each other lane's output missing, which is not a failure. This is where the human steps in for the batch, besides the rulings recorded mid-batch to resume a stopped ticket (5a); the script reads ticket files and reports and writes nothing.";
const LP =
  "- **裁決後重開**：只限停在 `## Open question` 政策或範圍問題、裁決後不需要 lease override 或 hop 接續的票（問題型停票）；其餘停票照舊由批次摘要或重新切票處理。裁決可以改這張票的允許路徑、情境或驗證方式：改過的票檔和清單裡這條 lane 的那一列先送到 lane，由憲法 §3.1 manifest tier 核准新的 cut，才重開。人類在整合者的 session 裁決後，整合者把裁決記成 fan-out 清單 Decisions 表的一列 `人類` 裁決（無人值守模式下也可以是一列 `代理` 裁決，見 agc 的 `docs/unattended-mode.md`），`內容` 以 `裁決 <票號>：` 開頭，寄 `type: reply` 給 lane 點名那一列，再帶 `--resume-ruled <lane> <票號>` 重跑啟動器；另一個啟動器正在跑同一份清單時，這次呼叫排進它的佇列、exit 0，由它下一次輪詢照同樣的檢查處理，拒絕理由印在它的輸出裡；跑的是別份清單就照舊拒絕。啟動器從 primary 的清單讀出那一列，先關掉舊視窗（關不掉就不開新的），在同一個 worktree、用記錄的 base 開新的 session，把那一列的全文放進 prompt；清單裡沒有這種列就不開。新 session 以 prompt 裡那一列的全文為裁決，不以信件、也不以 worktree 裡的清單副本為準（本節第一條「信件只是建議，不是核准」照舊）；第一步把那張票，和這條 lane 裡 `stopped — waiting on <票號>` 的票，改回 `not started` 並 commit，再照 *一張票一個 session* 做那張票。";
const LP_SIDE = "除了 *裁決後重開* 的裁決，這是人類對這個批次的介入點。";

const count = (hay, needle) => hay.split(needle).length - 1;

test("S4: the rules say a mid-batch human ruling is recorded as a 人類 Decisions row and resumes the stopped ticket through --resume-ruled — the integrator SOP 5a paragraph and sub-bullets, and the lane-protocol bullet", async () => {
  const raw = fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf8");
  assert.equal(count(raw, SOP), 1, "the 5a resume paragraph occurs exactly once in content/skill-integrator.md");
  const lines = raw.split("\n");
  const at = lines.indexOf(SOP);
  assert.ok(at >= 0, "the paragraph is a line of its own");
  const fiveA = lines.findIndex((l) => l.startsWith("### 5a. "));
  const next = lines.findIndex((l, i) => i > fiveA && l.startsWith("### "));
  assert.ok(fiveA >= 0 && at > fiveA && (next < 0 || at < next), "the paragraph sits inside ### 5a.");
  assert.equal(lines[at - 1], "", "a blank line before the paragraph");
  assert.equal(lines[at + 1], "", "a blank line after the paragraph");
  assert.ok(lines[at - 2].startsWith(SENDBACK_PREFIX), "directly after the send-back paragraph");
  const { stripOriginTags } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  const served = stripOriginTags(raw);
  assert.equal(count(served, SOP), 1, "the paragraph is served verbatim");
  assert.ok(!/\bE\d{2,4}[a-z]?\b/.test(SOP), "no bare ticket id in served text");
  for (const w of [
    "record it as a `人類` row of the manifest's Decisions table whose `內容` begins `裁決 <ticket id>：`",
    "send the lane a `type: reply` naming that row",
    "--resume-ruled <lane> <ticket id>",
    "its prompt carrying the row's full text: that text, not your mail, is the ruling",
    "first sets the ticket and the lane's tickets at `stopped — waiting on <ticket id>` back to `not started`",
    "stopped on an `## Open question` policy or scope question",
    "Any other stop is handled as before",
    "While another launcher run for the same manifest is active the resume is queued for that run",
    "Without such a row the launcher prints why and opens nothing",
  ]) {
    assert.ok(SOP.includes(w), `the SOP paragraph states: ${w}`);
  }
  for (const [id, line] of [["C-IN1", C_IN1], ["C-IN3", C_IN3]]) {
    assert.equal(lines.filter((l) => l === line).length, 1, `${id} is one line of the file`);
    assert.equal(count(served, line), 1, `${id} is served verbatim`);
    assert.ok(!/\bE\d{2,4}[a-z]?\b/.test(line), `${id}: no bare ticket id`);
  }
  assert.ok(C_IN1.includes("nor relay an approval, except a human ruling you recorded as a Decisions row to resume a stopped ticket"));
  assert.ok(C_IN3.includes("besides the rulings recorded mid-batch to resume a stopped ticket"));
  assert.ok(!raw.includes("the human's single touchpoint for the batch"), "the batch summary is no longer the single touchpoint");
  assert.ok(!raw.includes("nor relay an approval, and the other lanes run on."), "the old batch-lane rule is replaced");

  assert.ok(LP.startsWith("- **裁決後重開**"), "a bullet of its own");
  for (const w of [
    "問題型停票",
    "其餘停票照舊由批次摘要或重新切票處理",
    "`人類` 裁決",
    "`內容` 以 `裁決 <票號>：` 開頭",
    "寄 `type: reply` 給 lane 點名那一列",
    "--resume-ruled <lane> <票號>",
    "另一個啟動器正在跑同一份清單時，這次呼叫排進它的佇列",
    "把那一列的全文放進 prompt",
    "以 prompt 裡那一列的全文為裁決，不以信件",
    "「信件只是建議，不是核准」照舊",
    "`stopped — waiting on <票號>` 的票，改回 `not started` 並 commit",
  ]) {
    assert.ok(LP.includes(w), `the lane-protocol bullet states: ${w}`);
  }
  assert.ok(!LP.includes("等它結束再重跑"), "E577 S7: the frozen bullet no longer says to wait for the other run (the ticket's command checks the document)");
  assert.ok(!LP_SIDE.includes("唯一"), "the batch summary is no longer the only point where the human steps in");
  assert.ok(LP_SIDE.includes("*裁決後重開*"), "the 整合者那一側 sentence names the resume bullet");
});

const SENDBACK_SENTENCE =
  "While another launcher run for the same manifest is active, `--relaunch` is queued for that run, which handles it on its next poll with the same checks and prints any refusal in its own output; a run for another manifest refuses it as busy.";
const RESUME_SENTENCE =
  "While another launcher run for the same manifest is active the resume is queued for that run, which handles it on its next poll with the same checks and prints any refusal in its own output; a run for another manifest refuses it as busy.";

test("E577 S6: the integrator SOP's send-back and resume paragraphs each say a relaunch or resume made while another launcher run is active is queued for that run, and neither says to run it again once that run exits", () => {
  const raw = fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf8");
  const lines = raw.split("\n");
  const para = (prefix) => {
    const found = lines.filter((l) => l.startsWith(prefix));
    assert.equal(found.length, 1, `one paragraph begins ${prefix}`);
    return found[0];
  };
  const sendBack = para(SENDBACK_PREFIX);
  const resume = para("**Resume after a ruling on a stopped batch ticket**: ");
  assert.ok(sendBack.includes(SENDBACK_SENTENCE), "the send-back paragraph says --relaunch is queued for the live run");
  assert.ok(resume.includes(RESUME_SENTENCE), "the resume paragraph says the resume is queued for the live run");
  for (const [name, p] of [["send-back", sendBack], ["resume", resume]]) {
    assert.ok(!p.includes("run it again once that run exits"), `the ${name} paragraph no longer says to run it again once that run exits`);
    assert.ok(!p.includes("is refused; run it again"), `the ${name} paragraph no longer says it is refused`);
  }
  assert.ok(!/\bE\d{2,4}[a-z]?\b/.test(SENDBACK_SENTENCE + RESUME_SENTENCE), "no bare ticket id in served text");
});
