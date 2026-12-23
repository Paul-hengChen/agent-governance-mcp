import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import {
  loadConductor, makeEnv, cleanup, dump, conduct, addDecisions, insertRows, readManifest, LIST, HUMAN, AGENT, ROOT, SCRIPT,
} from "./fixtures/e466/harness.mjs";

process.env.TZ = "Asia/Taipei";
const LATE_IN_UTC = "2026-11-28T17:30:00.000Z";
const LOCAL_DAY = "2026-11-29";
const DAYS_LATER = "2026-12-02T09:00:00.000Z";

after(cleanup);

const ruling = (topic) => `裁決 ${topic}：維持 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫；檢查：無`;
const simulated = (ticket, ids) => `模擬驗收 ${ticket} ${ids}：通過；依據：在模擬器裡跑過；輸出：run.log`;
const moved = (content, n) => [LOCAL_DAY, HUMAN, content, `reply #${n}`];
const setManifest = (env, text) => fs.writeFileSync(env.manifest, text);

function commands(C, env, manifestKey = env.manifestKey) {
  const run = async (...args) => {
    const now = args[0] === "answer" ? LATE_IN_UTC : DAYS_LATER;
    const h = await conduct(C, env, [...args, "--manifest", manifestKey], { now });
    assert.equal(h.code, 0, `${args.join(" ")}\n${dump(h)}`);
    return h.lines;
  };
  return { answer: (...args) => run("answer", ...args), take: () => run("take-answers"), cap: () => run("cap") };
}

function answerInItsOwnProcess(env, text) {
  const args = [SCRIPT, "answer", "--ticket", "T1", "--text", text, "--manifest", env.manifestKey];
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: env.primary, stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 });
    let output = "";
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding("utf8").on("data", (d) => (output += d));
    child.on("error", reject);
    child.on("close", (status) => resolve({ status, output }));
  });
}

test("E699-S10: take-answers appends each stored reply once as a human row with its number as source, and changes nothing else in the manifest", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  addDecisions(env, ["2026-12-20", AGENT, ruling("E1")], ["2026-12-20", AGENT, simulated("T1", "S1")]);
  setManifest(env, `${readManifest(env)}\n## 附註\n| a | b |\n|---|---|\n| 1 | 2 |\n\n最後一行沒有換行`);
  const { answer, take, cap } = commands(C, env);

  await answer("--ticket", "T1", "--text", "改成 5 次 | 先試\n再加一句提示");
  await answer("--topic", "PR #12", "--text", "重跑一次");
  addDecisions(env, ["2026-12-21", "整合者", "這列還沒 commit"]);
  let expected = insertRows(readManifest(env), [
    moved("裁決 T1：改成 5 次 \\| 先試<br>再加一句提示", 1),
    moved("裁決 PR #12：重跑一次", 2),
  ]);
  assert.deepEqual(await take(), [
    LIST.appended("裁決 T1：改成 5 次 | 先試<br>再加一句提示"),
    LIST.appended("裁決 PR #12：重跑一次"),
  ]);
  assert.equal(readManifest(env), expected, "two rows at the end of the Decisions table, every other byte as it was");
  const validated = spawnSync(process.execPath, [path.join(ROOT, "scripts", "fanout.mjs"), "validate", env.manifest], {
    cwd: env.primary, encoding: "utf8", timeout: 60_000,
  });
  assert.equal(validated.status, 0, `fanout.mjs validate\n${validated.stderr}`);

  assert.deepEqual(await take(), [], "the second run appends nothing");
  assert.equal(readManifest(env), expected, "the second run leaves the file as it is");

  await answer("--overturn", "1", "--text", "改成 5 次");
  await answer("--overturn", "2", "--text", "燈是紅的");
  expected = insertRows(expected, [
    moved("推翻 代理第 1 項：改成 5 次", 3),
    moved("裁決 E1：改成 5 次", 3),
    moved("推翻 代理第 2 項：燈是紅的", 4),
  ]);
  assert.deepEqual(await take(), ["推翻 代理第 1 項：改成 5 次", "裁決 E1：改成 5 次", "推翻 代理第 2 項：燈是紅的"].map(LIST.appended));
  assert.equal(readManifest(env), expected, "an overturned ruling gives two rows with one source, an overturned simulated acceptance one");

  const otherKey = "specs/fanout-other.md";
  fs.writeFileSync(path.join(env.primary, otherKey), readManifest(makeEnv()));
  const other = commands(C, env, otherKey);
  assert.equal((await other.answer("--ticket", "T1", "--text", "給另一份清單"))[0], LIST.recorded(1, "裁決 T1：給另一份清單"), "each manifest counts its own replies");
  await answer("--topic", "PR #12", "--text", "重跑一次");
  assert.deepEqual((await cap()).sort(), [LIST.cap(0), LIST.stored("裁決 PR #12：重跑一次")].sort(), "cap prints the reply before it is moved, and no other manifest's");
  expected = insertRows(expected, [moved("裁決 PR #12：重跑一次", 5)]);
  assert.deepEqual(await take(), [LIST.appended("裁決 PR #12：重跑一次")], "the same words on the same day are a new reply");
  assert.equal(readManifest(env), expected);
  assert.deepEqual(await cap(), [LIST.cap(0)], "a moved reply is not printed again");
  assert.deepEqual(await other.take(), [LIST.appended("裁決 T1：給另一份清單")], "the other manifest's reply still waits for its own table");

  const base = readManifest(makeEnv());
  const endings = [["\n", base], ["\n", base.trimEnd()], ["\r\n", base.replaceAll("\n", "\r\n")]];
  for (const [eol, text] of endings) {
    const fresh = makeEnv();
    setManifest(fresh, text);
    const c = commands(C, fresh);
    await c.answer("--ticket", "T1", "--text", "好");
    await c.take();
    const why = `${JSON.stringify(eol)} line endings, last bytes ${JSON.stringify(text.slice(-4))}`;
    assert.equal(readManifest(fresh), insertRows(text, [moved("裁決 T1：好", 1)], eol), why);
  }

  const parallel = makeEnv();
  const texts = ["第一個視窗", "第二個視窗"];
  for (const r of await Promise.all(texts.map((t) => answerInItsOwnProcess(parallel, t)))) assert.equal(r.status, 0, r.output);
  assert.deepEqual((await commands(C, parallel).take()).sort(), texts.map((t) => LIST.appended(`裁決 T1：${t}`)).sort());
  const numbers = [...readManifest(parallel).matchAll(/\| (reply #\d+) \|$/gm)].map((m) => m[1]);
  assert.deepEqual(numbers, ["reply #1", "reply #2"], "two answers at the same time get two numbers and two rows");
});
