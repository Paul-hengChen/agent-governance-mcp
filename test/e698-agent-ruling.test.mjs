import { test, after } from "node:test";
import assert from "node:assert/strict";
import { cleanup, loadLaunch } from "./fixtures/e443b/harness.mjs";
import {
  QUESTION, UNATTENDED, agentParagraph, agentRuling, assertRefused, assertResumed, finishedLanes, humanParagraph, humanRow, humanRuling,
  launch, promptOf, rendered, resumeArgs,
} from "./e698-helpers.test.mjs";

after(cleanup);

const STOPPED = { t1: { T1: QUESTION } };
const AGENT = agentRuling("T1", "照選項 B 做");
const HUMAN = humanRuling("T1", "照選項 A 做，範圍不變。");
const NO_HUMAN_RULING = "the manifest has no 人類 Decisions row whose 內容 begins 裁決 T1：; record the ruling there, then re-run";
const NO_RULING = "the manifest has no 人類 or 代理 Decisions row whose 內容 begins 裁決 T1：; record the ruling there, then re-run";

test("E698 S1: with unattendedAfterMinutes set, --resume-ruled resumes a stopped ticket on a 代理 ruling row and the prompt says that an agent ruled", async (t) => {
  const L = await loadLaunch();

  for (const [name, rows, n] of [["the only ruling row", [AGENT], 2], ["the last one, after a 人類 ruling row", [HUMAN, AGENT], 3]]) {
    await t.test(`the 代理 row is ${name}`, async () => {
      const f = await finishedLanes(L, { statuses: STOPPED, rows, config: UNATTENDED });
      const run = await launch(L, f, resumeArgs(), { maxPolls: 1 });
      assertResumed(f, run, n, agentParagraph(f, "T1", n, AGENT));
      assert.equal(promptOf(f), `${await rendered(f.env, "t1", f.baseSha)}\n\n${agentParagraph(f, "T1", n, AGENT)}`);
      assert.ok(!promptOf(f).includes("人類已裁決"), "the prompt does not say that the human ruled");
    });
  }

  await t.test("no row that rules on the ticket: a row of the integrator, a simulated acceptance and a ruling on another ticket resume nothing", async () => {
    const rows = [
      ["整合者", "裁決 T1：照選項 B 做。", "integrator session"],
      ["代理", "模擬驗收 T1 S1：通過；依據：在模擬環境裡跑；輸出：s1.log", "simulated run"],
      agentRuling("T10", "照選項 B 做"),
      humanRow("補充：裁決 T1：不算，因為不在開頭"),
    ];
    const f = await finishedLanes(L, { statuses: STOPPED, rows, config: UNATTENDED });
    assertRefused(f, await launch(L, f, resumeArgs(), { maxPolls: 1 }), 1, NO_RULING);
  });
});

test("E698 S2: without unattendedAfterMinutes a 代理 ruling row opens nothing and the refusal says that there is no 人類 ruling row", async () => {
  const L = await loadLaunch();
  const f = await finishedLanes(L, { statuses: STOPPED, rows: [AGENT] });
  assertRefused(f, await launch(L, f, resumeArgs(), { maxPolls: 1 }), 1, NO_HUMAN_RULING);
});

test("E698 S3: with a 代理 ruling row followed by a 人類 one, the prompt carries the 人類 row and says that the human ruled", async () => {
  const L = await loadLaunch();
  const f = await finishedLanes(L, { statuses: STOPPED, rows: [AGENT, HUMAN], config: UNATTENDED });
  const run = await launch(L, f, resumeArgs(), { maxPolls: 1 });
  assertResumed(f, run, 3, humanParagraph(f, "T1", 3, HUMAN));
  assert.ok(!promptOf(f).includes("代理裁決"), "the prompt does not say that an agent ruled");
});
