import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { loadConductor, makeEnv, cleanup, dump, conduct, addDecisions, writeTicketFile, LIST, OUT, AGENT } from "./fixtures/e466/harness.mjs";

after(cleanup);

const NOW = "2026-12-29T10:05:00.000Z";
const ASKED = "2026-12-29T10:00:00Z";
const TOPIC = "merge order of wave 2";
const TEXT = "Retry 3 times, or 5?\nA — 3 (recommended), B — 5";
const SHOWN = TEXT.replace("\n", "<br>");
const LABEL = "U123";
const MODE_ON = { unattendedAfterMinutes: 30, prAutoMerge: true, conductorEvents: true, conductorAnswers: true };
const ruling = (subject) => `裁決 ${subject}：維持 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫；檢查：無`;

function workspace() {
  const env = makeEnv({ config: MODE_ON });
  addDecisions(env, ...[1, 2, 3, 4].map((n) => ["2026-12-20", AGENT, ruling(`PR #${n}`)]));
  writeTicketFile(env.primary, {
    id: "T2",
    status: "stopped — awaiting manual verification",
    scenarios: ["S4", "S5"].map((id) => [id, `Look at ${id}`, `device-or-person: 看 ${id}`]),
  });
  const question = { v: 1, at: ASKED, type: "question", window: "100", text: TEXT, asked: ASKED, manifest: env.manifestKey };
  const questions = [
    { ...question, seq: 7, kind: "timed-question", mail: 63, ticket: "T1", deadline: "2026-12-29T10:30:00Z" },
    { ...question, seq: 8, kind: "human-only", mail: 64, topic: TOPIC },
  ];
  fs.writeFileSync(eventsFile(env), questions.map((q) => `${JSON.stringify(q)}\n`).join(""));
  return env;
}

const eventsFile = (env) => path.join(env.gitCommonDir, "agc-conductor-events.jsonl");
const readLines = (file) => fs.readFileSync(file, "utf8").trimEnd().split("\n").map((l) => JSON.parse(l));

test("S4: every reply stored from outside is one reply line that says what was answered and by which label, and nothing else writes such a line", async () => {
  const C = await loadConductor();
  const env = workspace();
  const on = ["--manifest", env.manifestKey];
  const by = ["--by", LABEL];
  const undone = "不採用代理第 3 項的決定「維持 3 次」，照它的改回做：改成 5 次";
  const cases = [
    [["--mail", "63", "--pick", "B"], `裁決 T1：問題「${SHOWN}」：選 B`, { answer: "pick", mail: 63, token: "B" }],
    [["--mail", "64", "--recommended"], `裁決 ${TOPIC}：問題「${SHOWN}」：照整合者的建議`, { answer: "recommended", mail: 64 }],
    [["--ratify", "2,4", ...on], "追認 代理第 2、4 項", { answer: "ratify", rulings: [2, 4] }],
    [["--overturn", "3", ...on], `推翻 代理第 3 項：${undone}`, { answer: "overturn", rulings: [3] }],
    [["--accept", "T2", "--scenarios", "S5", ...on], "部分驗收 T2 S5：驗收通過", { answer: "accept", ticket: "T2", scenarios: ["S5"] }],
  ];
  for (const [i, [args, row, fields]] of cases.entries()) {
    const number = i + 1;
    const before = readLines(eventsFile(env));
    const h = await conduct(C, env, ["reply", ...args, ...by], { now: NOW });
    assert.deepEqual([h.code, h.err], [0, []], `${args.join(" ")}\n${dump(h)}`);
    assert.equal(h.out[0], LIST.recorded(number, row));
    const line = {
      v: 1, seq: before.at(-1).seq + 1, at: "2026-12-29T10:05:00Z", type: "reply", kind: "progress", text: h.out[0], reply: number, manifest: env.manifestKey, ...fields, by: LABEL,
    };
    assert.deepEqual(readLines(eventsFile(env)), [...before, line], args.join(" "));
  }
  const store = readLines(path.join(env.mailbox, `replies-${encodeURIComponent(env.manifestKey)}.jsonl`));
  assert.deepEqual(store.map((l) => [l.number, l.by]), cases.map((_, i) => [i + 1, LABEL]), "every line of the store has the label");

  const settled = fs.readFileSync(eventsFile(env), "utf8");
  const refused = await conduct(C, env, ["reply", "--mail", "63", "--pick", "A", ...by], { now: NOW });
  assert.deepEqual([refused.code, refused.err], [1, [OUT.refused("mail 63 has reply #1 already")]], dump(refused));
  const wrong = await conduct(C, env, ["reply", "--mail", "63", ...by], { now: NOW });
  assert.equal(wrong.code, 2, dump(wrong));
  const answered = await conduct(C, env, ["answer", "--ticket", "T1", "--text", "改成 5 次", ...on], { now: NOW });
  assert.equal(answered.code, 0, dump(answered));
  assert.equal(fs.readFileSync(eventsFile(env), "utf8"), settled, "neither a refused reply, nor a wrong command line, nor answer writes a line");

  const whole = workspace();
  const accepted = await conduct(C, whole, ["reply", "--accept", "T2", "--manifest", whole.manifestKey], { now: NOW });
  assert.equal(accepted.code, 0, dump(accepted));
  assert.deepEqual(readLines(eventsFile(whole)).at(-1), {
    v: 1, seq: 9, at: "2026-12-29T10:05:00Z", type: "reply", kind: "progress", text: LIST.recorded(1, "驗收 T2：驗收通過"), reply: 1, manifest: whole.manifestKey, answer: "accept", ticket: "T2",
  }, "no scenarios and no by");
});
