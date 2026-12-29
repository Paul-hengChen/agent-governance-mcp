import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeLanesEnv, cleanup, dump, conduct, addDecisions, writeTicketFile, LIST, HUMAN, AGENT,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const NOW = "2026-12-29T10:05:00.000Z";
const TIME = "2026-12-29T10:00:00Z";
const MANIFEST = "specs/fanout-x.md";
const EVENTS_ON = { conductorEvents: true };
const TIMED = { ...EVENTS_ON, unattendedAfterMinutes: 30 };
const AWAITING = "stopped — awaiting manual verification";

function eventsOf(env, type) {
  const file = path.join(env.gitCommonDir, "agc-conductor-events.jsonl");
  if (!fs.existsSync(file)) return [];
  const events = fs.readFileSync(file, "utf8").split("\n").filter((l) => l !== "").map((l) => JSON.parse(l));
  return events.filter((e) => e.type === type).map(({ v, seq, at, type: _type, ...fields }) => fields);
}

async function runs(C, env, argv, options = {}) {
  const h = await conduct(C, env, argv, { now: NOW, ...options });
  assert.equal(h.code, 0, `${argv.join(" ")} exits 0\n${dump(h)}`);
  return h;
}

const bodyOf = (seq) => `Question ${seq}: which one?\n\n  A — the first (recommended)\n  B — the second`;

function sendQuestions(env, mails) {
  const blocks = mails.map(({ re, time = TIME }, i) =>
    `--- msg\nseq: ${i + 1}\nfrom: integrator\ntype: question\nre: ${re}\ntime: ${time}\nhop: —\n---\n${bodyOf(i + 1)}\n`);
  fs.mkdirSync(path.dirname(env.toLane), { recursive: true });
  fs.writeFileSync(env.toLane, blocks.join("\n"));
}

async function questionLines(C, config, mailsFor) {
  const env = makeEnv({ config });
  const { driver } = await runs(C, env, ["open", "--record", env.record]);
  const window = driver.opens.at(-1).id;
  sendQuestions(env, mailsFor(env));
  await runs(C, env, ["check"], { driver });
  const line = (mail, fields) => ({ kind: "human-only", text: bodyOf(mail), mail, window, ...fields });
  return { lines: eventsOf(env, "question"), line };
}

test("S1: a question line names when the question was asked, its manifest and its ticket, from the subject of the integrator's mail", async () => {
  const C = await loadConductor();
  const re = `question timed manifest=${MANIFEST} ticket=T1`;
  const mails = () => [{ re }, { re: "question timed" }, { re, time: "2026-12-29T18:00:00.250+08:00" }];
  const named = { asked: TIME, manifest: MANIFEST, ticket: "T1" };
  const limit = { kind: "timed-question", deadline: "2026-12-29T10:30:00Z" };

  const timed = await questionLines(C, TIMED, mails);
  assert.deepEqual(timed.lines, [
    timed.line(1, { ...limit, ...named }),
    timed.line(2, { ...limit, asked: TIME }),
    timed.line(3, { ...limit, ...named }),
  ], "the two words add their fields and change nothing else, and a time with a fraction and an offset is the same UTC second");

  const unset = await questionLines(C, EVENTS_ON, mails);
  assert.deepEqual(unset.lines, [unset.line(1, named), unset.line(2, { asked: TIME }), unset.line(3, named)], "without unattendedAfterMinutes the fields stay, and there is no deadline");
});

test("S2: the topic of a question is the rest of the subject, a ticket leaves no topic, and of two equal words the first counts", async () => {
  const C = await loadConductor();
  const plain = await questionLines(C, EVENTS_ON, () => [
    { re: `question manifest=${MANIFEST} topic=merge order of wave 2` },
    { re: `question manifest=${MANIFEST} ticket=T1 topic=which port` },
    { re: "question topic=about ticket=T1" },
    { re: "question manifest=a.md manifest=b.md ticket=T1 ticket=T2" },
    { re: "question topic=which manifest=a.md" },
  ]);
  assert.deepEqual(plain.lines, [
    plain.line(1, { asked: TIME, manifest: MANIFEST, topic: "merge order of wave 2" }),
    plain.line(2, { asked: TIME, manifest: MANIFEST, ticket: "T1" }),
    plain.line(3, { asked: TIME, topic: "about ticket=T1" }),
    plain.line(4, { asked: TIME, manifest: "a.md", ticket: "T1" }),
    plain.line(5, { asked: TIME, topic: "which manifest=a.md" }),
  ]);

  const timed = await questionLines(C, TIMED, () => [
    { re: `question timed manifest=${MANIFEST} topic=merge order of wave 2` },
    { re: `question manifest=${MANIFEST} topic=the timed job` },
  ]);
  assert.deepEqual(timed.lines, [
    timed.line(1, { kind: "timed-question", asked: TIME, deadline: "2026-12-29T10:30:00Z", manifest: MANIFEST, topic: "merge order of wave 2" }),
    timed.line(2, { asked: TIME, manifest: MANIFEST, topic: "the timed job" }),
  ], "the word timed counts in front of the topic only");
});

test("S3: a word of the subject that is missing or does not fit leaves its field out, and the line is written all the same", async () => {
  const C = await loadConductor();
  const { lines, line } = await questionLines(C, EVENTS_ON, (env) => [
    { re: "question" },
    { re: "question timed" },
    { re: "question manifest=../outside.md ticket=T1" },
    { re: `question manifest=${path.join(env.dir, "outside.md")} topic=x` },
    { re: `question manifest=${MANIFEST} ticket=` },
    { re: `question manifest=${MANIFEST} topic=` },
    { re: `question manifest=${MANIFEST} topic=a：b` },
    { re: `question manifest=${env.manifest} ticket=T1` },
    { re: `question manifest=./${MANIFEST} ticket=T1` },
    { re: `question manifest=${MANIFEST} ticket=T1`, time: "this afternoon" },
  ]);
  assert.deepEqual(lines, [
    line(1, { asked: TIME }),
    line(2, { asked: TIME }),
    line(3, { asked: TIME, ticket: "T1" }),
    line(4, { asked: TIME, topic: "x" }),
    line(5, { asked: TIME, manifest: MANIFEST }),
    line(6, { asked: TIME, manifest: MANIFEST }),
    line(7, { asked: TIME, manifest: MANIFEST }),
    line(8, { asked: TIME, manifest: "specs/fanout-e466-fixture.md", ticket: "T1" }),
    line(9, { asked: TIME, manifest: MANIFEST, ticket: "T1" }),
    line(10, { manifest: MANIFEST, ticket: "T1" }),
  ]);
});

test("S8: the first of two equal words counts when it does not fit too, an empty ticket leaves the topic, and a time that no calendar has is not read", async () => {
  const C = await loadConductor();
  const { lines, line } = await questionLines(C, TIMED, () => [
    { re: "question manifest=../outside.md manifest=b.md ticket= ticket=T2 topic=which port" },
    { re: "question manifest= topic=which port" },
    { re: `question timed manifest=${MANIFEST} ticket=T1`, time: "2026-13-29T10:00:00Z" },
  ]);
  assert.deepEqual(lines, [
    line(1, { asked: TIME, topic: "which port" }),
    line(2, { asked: TIME, topic: "which port" }),
    line(3, { kind: "timed-question", manifest: MANIFEST, ticket: "T1" }),
  ]);
});

const ruling = (topic, check) => `裁決 ${topic}：維持 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫；檢查：${check}`;
const rulingText = (n, topic, check) =>
  [`代理第 ${n} 項（2026-12-20）${topic}：維持 3 次`, "  依據：src/a.ts:10", "  改回：改成 5 次", "  起因：票沒寫", `  檢查：${check}`];
const byPerson = (...ids) => ids.map((id) => [id, `Look at ${id}`, `device-or-person: 看 ${id}`]);
const lane = (id) => ({ lane: id, tickets: [id.toUpperCase()], wave: 1 });

async function listed(C, env) {
  const h = await runs(C, env, ["list", "--manifest", env.manifestKey]);
  return { h, events: eventsOf(env, "list") };
}

test("S4: a list line names the numbers of the rulings without an answer and the checks that a person still has to make", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t2"), lane("t3")], { config: TIMED });
  writeTicketFile(env.primary, { id: "T2", status: AWAITING, scenarios: [["S1", "It works", "automated test"], ...byPerson("S4", "S5")] });
  writeTicketFile(env.primary, { id: "T3", status: AWAITING, scenarios: byPerson("S1", "S2") });
  addDecisions(
    env,
    ["2026-12-20", AGENT, ruling("PR #1", "test/a.test.mjs")],
    ["2026-12-20", AGENT, ruling("PR #2", "test/a.test.mjs")],
    ["2026-12-20", AGENT, ruling("PR #3", "test/a.test.mjs")],
    ["2026-12-20", AGENT, ruling("PR #4", "無")],
    ["2026-12-21", HUMAN, "追認 代理第 1 項"],
    ["2026-12-21", HUMAN, "推翻 代理第 2 項：改成 5 次"],
    ["2026-12-21", HUMAN, "部分驗收 T2 S4：看過了"],
  );

  const { h, events } = await listed(C, env);
  const text = [
    LIST.title(env.manifestKey),
    LIST.heading("rulings", 2),
    ...rulingText(4, "PR #4", "無"),
    ...rulingText(3, "PR #3", "test/a.test.mjs"),
    LIST.heading("waiting", 3),
    "T2 S5：看 S5",
    "T3 S1：看 S1",
    "T3 S2：看 S2",
  ];
  assert.deepEqual(h.lines, text, "the list prints what it printed before, with ruling 4 in front of ruling 3");
  const line = {
    kind: "human-only",
    text: text.join("\n"),
    manifest: env.manifestKey,
    rulings: [3, 4],
    checks: [{ ticket: "T2", scenarios: ["S5"] }, { ticket: "T3", scenarios: ["S1", "S2"] }],
  };
  assert.deepEqual(events, [line]);

  const one = await runs(C, env, ["list", "--ticket", "T2", "--manifest", env.manifestKey]);
  assert.ok(one.out.length > 0, dump(one));
  assert.deepEqual(eventsOf(env, "list"), [line], "list --ticket writes no line");

  const quiet = makeEnv({ config: TIMED });
  const nothing = await listed(C, quiet);
  assert.deepEqual(nothing.events, [{ kind: "progress", text: LIST.empty(quiet.manifestKey), manifest: quiet.manifestKey, rulings: [], checks: [] }], "a list in which nothing waits");
});

test("S9: the checks stand in the order of the lanes, and a ticket whose every check is covered has no entry", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t9"), lane("t5"), lane("t2")], { config: TIMED });
  for (const id of ["T9", "T5", "T2"]) writeTicketFile(env.primary, { id, status: AWAITING, scenarios: byPerson("S1", "S2") });
  addDecisions(env, ["2026-12-21", HUMAN, "部分驗收 T5 S1、S2：看過了"], ["2026-12-21", HUMAN, "部分驗收 T2 S1：看過了"]);

  const { h, events } = await listed(C, env);
  const text = [LIST.title(env.manifestKey), LIST.heading("waiting", 3), "T9 S1：看 S1", "T9 S2：看 S2", "T2 S2：看 S2"];
  assert.deepEqual(h.lines, text, dump(h));
  assert.deepEqual(events, [{
    kind: "human-only",
    text: text.join("\n"),
    manifest: env.manifestKey,
    rulings: [],
    checks: [{ ticket: "T9", scenarios: ["S1", "S2"] }, { ticket: "T2", scenarios: ["S2"] }],
  }]);
});
