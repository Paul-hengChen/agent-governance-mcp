import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, cleanup, dump, conduct, gitOk, addDecisions, writeHandoffSection, readManifest, listSection,
  LIST, OUT, HUMAN, AGENT, INTEGRATOR,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const ruling = (topic, check = "test/a.test.mjs") =>
  `裁決 ${topic}：維持 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫；檢查：${check}`;
const simulated = (ticket, ids) => `模擬驗收 ${ticket} ${ids}：通過；依據：在模擬器裡跑過；輸出：s3.log、s4.png`;
const agentRows = (...contents) => contents.map((c, i) => [`2026-12-${10 + i}`, AGENT, c]);
const numbersOf = (lines) => lines.map((l) => /^代理第 (\d+) 項/.exec(l)?.[1]).filter((n) => n !== undefined).map(Number);

async function list(C, env, options = {}) {
  const h = await conduct(C, env, ["list", "--manifest", env.manifestKey], options);
  assert.equal(h.code, 0, dump(h));
  return h.lines;
}

test("E699-S1: list prints every unanswered ruling with its number, date and parts, the ones without a check first, and a simulated acceptance with its result, basis and output files", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  addDecisions(
    env,
    ["2026-12-20", AGENT, "裁決 T1：重試 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫上限；檢查：test/a.test.mjs"],
    ["2026-12-21", AGENT, "裁決 PR #12：用 a \\| b；依據：docs/x.md；改回：還原 commit；起因：兩種寫法都行；檢查：無"],
    ["2026-12-22", AGENT, "裁決 T2：上限改 3 次；依據：src/b.ts:4；改回：改回 5 次；起因：票自相矛盾；檢查：test/b.test.mjs；改前：上限 5 次；改後：上限 3 次"],
    ["2026-12-23", AGENT, "模擬驗收 T1 S3、S4：通過；依據：在模擬器裡跑真的程式；輸出：s3.log、s4.png"],
  );
  assert.deepEqual(await list(C, env), [
    LIST.title(env.manifestKey),
    LIST.heading("rulings", 4),
    "代理第 2 項（2026-12-21）PR #12：用 a | b",
    "  依據：docs/x.md",
    "  改回：還原 commit",
    "  起因：兩種寫法都行",
    "  檢查：無",
    "代理第 1 項（2026-12-20）T1：重試 3 次",
    "  依據：src/a.ts:10",
    "  改回：改成 5 次",
    "  起因：票沒寫上限",
    "  檢查：test/a.test.mjs",
    "代理第 3 項（2026-12-22）T2：上限改 3 次",
    "  依據：src/b.ts:4",
    "  改回：改回 5 次",
    "  起因：票自相矛盾",
    "  檢查：test/b.test.mjs",
    "  改前：上限 5 次",
    "  改後：上限 3 次",
    "代理第 4 項（2026-12-23）模擬驗收 T1 S3、S4：通過",
    "  依據：在模擬器裡跑真的程式",
    "  輸出：s3.log、s4.png",
  ]);

  const marks = makeEnv();
  addDecisions(marks, ...agentRows(simulated("T1", "S1"), ruling("T1"), ruling("T1", "無。"), ruling("T1", "無；"), ruling("T1", "無法自動檢查")));
  assert.deepEqual(numbersOf(await list(C, marks)), [3, 4, 1, 2, 5], "a closing mark after 無 is ignored; each group goes by number");
});

test("E699-S2: a ruling that a human row ratified or overturned leaves the list on every run, and the unanswered one stays", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  addDecisions(
    env,
    ...agentRows(ruling("T1"), ruling("T2"), ruling("T1"), ruling("T2")),
    ["2026-12-20", HUMAN, "追認 代理第 1、2 項"],
    ["2026-12-20", HUMAN, "推翻 代理第 3 項：改成 5 次"],
    ["2026-12-20", HUMAN, "追認 代理第 44 項"],
    ["2026-12-20", INTEGRATOR, "追認 代理第 4 項"],
  );
  for (const run of ["first", "second"]) {
    const rulings = listSection(await list(C, env), "rulings");
    assert.deepEqual(numbersOf(rulings.lines), [4], `${run} run`);
    assert.equal(rulings.count, 1, `${run} run`);
  }

  addDecisions(env, ["2026-12-21", HUMAN, "追認 代理第 4 項"]);
  assert.deepEqual(await list(C, env), [LIST.empty(env.manifestKey)], "nothing waits once every ruling has an answer");
});

test("E699-S3: list reads the manifest in the primary checkout's working tree, whatever branch is checked out and wherever it runs", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  const linked = path.join(env.dir, "linked");
  gitOk(["worktree", "add", "-q", "-b", "feat/linked", linked], env.primary);
  gitOk(["checkout", "-q", "-b", "integ/fixture"], env.primary);
  addDecisions(env, ["2026-12-20", AGENT, ruling("T1")]);
  assert.ok(!gitOk(["show", `origin/main:${env.manifestKey}`], env.primary).includes("維持 3 次"), "the row is not on the target branch");

  for (const cwd of [env.primary, path.join(env.primary, "src"), linked]) {
    assert.deepEqual(numbersOf(await list(C, env, { cwd })), [1], `run in ${path.relative(env.dir, cwd)}`);
  }

  const opened = await conduct(C, env, ["open", "--manifest", env.manifest, "--wave", "1"]);
  assert.equal(opened.code, 0, dump(opened));
  const recorded = await conduct(C, env, ["list"], { driver: opened.driver });
  assert.equal(recorded.code, 0, dump(recorded));
  assert.deepEqual(numbersOf(recorded.lines), [1], "the manifest that the run recorded is read from the working tree too");
});

test("E699-S5: the third section shows each item under 待人類決定 of the manifest's hand-over section", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  writeHandoffSection(env, ["- 什麼時候發版：還沒發", "- 重啟 MCP server，", "  下一次呼叫才會跑新的程式"]);
  assert.deepEqual(await list(C, env), [
    LIST.title(env.manifestKey),
    LIST.heading("pending", 2),
    "什麼時候發版：還沒發",
    "重啟 MCP server， 下一次呼叫才會跑新的程式",
  ]);

  const none = makeEnv();
  writeHandoffSection(none, ["無"]);
  assert.deepEqual(await list(C, none), [LIST.empty(none.manifestKey)], "無 is no item");
});

test("E699-S6: cap counts the agent rulings since the last human answer and exits 1 from ten on, list warns, and both exit 2 without a manifest they can read", async () => {
  const C = await loadConductor();
  const cap = (env, options) => conduct(C, env, ["cap", "--manifest", env.manifestKey], options);
  const assertCap = (h, code, lines, why) => assert.deepEqual([h.code, h.lines], [code, lines], `${why}\n${dump(h)}`);
  const withRulings = (count) => {
    const env = makeEnv();
    addDecisions(env, ["2026-12-01", AGENT, ruling("T1")], ["2026-12-02", HUMAN, "追認 代理第 1 項"]);
    addDecisions(env, ...Array.from({ length: count }, () => ["2026-12-03", AGENT, ruling("T1")]));
    addDecisions(env, ["2026-12-04", AGENT, simulated("T1", "S1")], ["2026-12-04", AGENT, simulated("T1", "S2")]);
    addDecisions(env, ["2026-12-05", INTEGRATOR, "波次照原計劃"]);
    return env;
  };

  const nine = withRulings(9);
  assertCap(await cap(nine), 0, [LIST.cap(9)], "below the limit");
  assert.equal((await list(C, nine))[1], LIST.heading("rulings", 11), "no warning below the limit");

  const eleven = withRulings(11);
  assertCap(await cap(eleven), 1, [LIST.cap(11)], "above the limit");
  assert.equal((await list(C, eleven))[1], LIST.warning(11));

  const answered = withRulings(10);
  assertCap(await cap(answered), 1, [LIST.cap(10)], "at the limit");
  assert.deepEqual((await list(C, answered)).slice(0, 3), [LIST.title(answered.manifestKey), LIST.warning(10), LIST.heading("rulings", 12)]);
  addDecisions(answered, ["2026-12-06", HUMAN, "裁決 T2：照做"]);
  assertCap(await cap(answered), 0, [LIST.cap(0)], "after one more human row");
  assert.ok(!(await list(C, answered)).some((l) => l.startsWith("⚠")), "the warning is gone");

  const stored = withRulings(10);
  const reply = await conduct(C, stored, ["answer", "--ticket", "T1", "--text", "改成 5 次", "--manifest", stored.manifestKey]);
  assert.equal(reply.code, 0, dump(reply));
  const afterReply = await cap(stored);
  assert.equal(afterReply.code, 0, dump(afterReply));
  assert.deepEqual([...afterReply.lines].sort(), [LIST.cap(0), LIST.stored("裁決 T1：改成 5 次")].sort(), "a stored reply is an answer and is printed");
  assert.ok(!(await list(C, stored)).some((l) => l.startsWith("⚠")), "a stored reply ends the warning");

  const env = makeEnv();
  const opened = await conduct(C, env, ["open", "--record", env.record]);
  assert.equal(opened.code, 0, dump(opened));
  const noTable = "specs/no-table.md";
  fs.writeFileSync(path.join(env.primary, noTable), readManifest(env).split("## Decisions")[0]);
  const failures = [
    [[], LIST.noManifest],
    [["--manifest", "specs/absent.md"], LIST.unreadable("specs/absent.md")],
    [["--manifest", noTable], LIST.noTable(noTable)],
    [["--manifest", "../outside.md"], undefined],
  ];
  for (const cmd of ["cap", "list"]) {
    for (const [args, reason] of failures) {
      const h = await conduct(C, env, [cmd, ...args], { driver: opened.driver });
      const why = `${[cmd, ...args].join(" ")}\n${dump(h)}`;
      assert.equal(h.code, 2, why);
      assert.deepEqual(h.out, [], why);
      if (reason !== undefined) assert.deepEqual(h.err, [OUT.refused(reason)], why);
      else assert.ok(h.err.some((l) => l.startsWith("conductor: refused — ")), why);
    }
  }

  const outside = await conduct(C, env, ["cap", "--manifest", env.manifestKey], { cwd: env.dir });
  assert.equal(outside.code, 2, `cap outside a repository never exits 1, which means the limit\n${dump(outside)}`);
  fs.writeFileSync(env.statePath, "not json\n");
  const badState = await cap(env);
  assert.equal(badState.code, 2, `cap with an unreadable conductor state never exits 1\n${dump(badState)}`);
});

test("E699-S14: an agent row that lacks a part keeps its number, is listed with its whole content and counts for cap", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  const malformed = "裁決 T2：用 a \\| b；改回：還原；起因：票沒寫；檢查：test/b.test.mjs";
  addDecisions(env, ...agentRows(ruling("T1"), malformed, ruling("T3")));
  assert.deepEqual(await list(C, env), [
    LIST.title(env.manifestKey),
    LIST.heading("rulings", 3),
    "代理第 1 項（2026-12-10）T1：維持 3 次",
    "  依據：src/a.ts:10",
    "  改回：改成 5 次",
    "  起因：票沒寫",
    "  檢查：test/a.test.mjs",
    "代理第 2 項（2026-12-11）：裁決 T2：用 a | b；改回：還原；起因：票沒寫；檢查：test/b.test.mjs",
    "代理第 3 項（2026-12-12）T3：維持 3 次",
    "  依據：src/a.ts:10",
    "  改回：改成 5 次",
    "  起因：票沒寫",
    "  檢查：test/a.test.mjs",
  ]);
  const cap = await conduct(C, env, ["cap", "--manifest", env.manifestKey]);
  assert.deepEqual([cap.code, cap.lines], [0, [LIST.cap(3)]], dump(cap));
});
