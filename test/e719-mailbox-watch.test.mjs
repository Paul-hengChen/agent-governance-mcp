import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { main, buildMessageBlock, EXIT_EXPIRED, EXIT_NEW_MESSAGE } from "../scripts/mailbox-watch.mjs";

const PROPOSAL_RE = "base-fix main@abc1234";
const EXPIRING = "expiring — re-arm";

function mkMailbox(t, lanes) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e719-mbx-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const lane of lanes) fs.mkdirSync(path.join(root, lane));
  return {
    file: (lane, name = "to-integrator.md") => path.join(root, lane, name),
    send(lane, name, ...messages) {
      const from = name === "to-lane.md" ? "integrator" : lane;
      const blocks = messages.map(([seq, type, re]) =>
        buildMessageBlock({ seq, from, type, re, time: "2026-01-01T00:00:00Z", hop: "1/14", body: `body of ${type}` }));
      fs.appendFileSync(path.join(root, lane, name), blocks.map((block) => `${block}\n`).join(""));
    },
  };
}

async function watch(argv, steps = []) {
  const out = [];
  const err = [];
  const printed = [];
  let now = 0;
  let sleeps = 0;
  let seen = 0;
  const code = await main([...argv, "--interval", "15", "--deadline", "1"], {
    out: (l) => out.push(l),
    err: (l) => err.push(l),
    now: () => now,
    sleep: async (ms) => {
      printed.push(out.slice(seen));
      seen = out.length;
      now += ms;
      if (steps[sleeps]) steps[sleeps]();
      sleeps++;
    },
  });
  const [start = [], ...readings] = printed;
  return { code, out, err, start, readings, end: out.slice(seen) };
}

const rearm = (files, baseline) => `re-arm with: node scripts/mailbox-watch.mjs ${files.join(" ")} --baseline ${baseline} --deadline 1`;

test("S6: an ack that answers no proposal does not wake the integrator — nothing is printed while the watch runs, and a watch of one file does not exit", async (t) => {
  const m = mkMailbox(t, ["alpha", "beta", "gamma", "delta"]);
  for (const lane of ["alpha", "beta"]) {
    m.send(lane, "to-lane.md", [1, "close", "to-integrator#1"]);
    m.send(lane, "to-lane.md", [2, "reply", "to-integrator#2"]);
  }
  const several = await watch([m.file("alpha"), m.file("beta"), "--baseline", "0"], [
    () => m.send("alpha", "to-integrator.md", [1, "ack", "to-lane#1"]),
    () => m.send("beta", "to-integrator.md", [1, "ack", "wave closed, nothing left"]),
    () => m.send("alpha", "to-integrator.md", [2, "ack", "to-lane#2"]),
  ]);
  assert.equal(several.code, EXIT_EXPIRED, several.err.join("\n"));
  assert.equal(several.start.length, 2, "only the two armed lines at the start");
  assert.deepEqual(several.readings, [[], [], []], "no ack is printed when it arrives");

  const single = await watch([m.file("alpha"), "--baseline", "0"], [
    () => m.send("alpha", "to-integrator.md", [3, "ack", "to-lane#1"]),
    () => m.send("alpha", "to-integrator.md", [4, "ack", "a topic of the lane"]),
  ]);
  assert.equal(single.code, EXIT_EXPIRED, "the watch of one file runs to its deadline");
  assert.equal(single.start.length, 1, "the acks between --baseline and the count at the start are held too");
  assert.deepEqual(single.readings, [[], [], []]);
  assert.doesNotMatch(single.out.join("\n"), /new message/);

  m.send("gamma", "to-lane.md", [1, "proposal", PROPOSAL_RE]);
  m.send("gamma", "to-lane.md", [2, "close", "to-integrator#1"]);
  const beside = await watch([m.file("gamma")], [
    () => m.send("gamma", "to-integrator.md", [1, "ack", "to-lane#2"]),
    () => m.send("gamma", "to-integrator.md", [2, "ack", "base-fix"]),
  ]);
  assert.equal(beside.code, EXIT_EXPIRED, "a proposal in the file wakes nobody for an ack that answers something else");
  assert.deepEqual(beside.readings, [[], [], []]);

  const noLaneFile = await watch([m.file("delta")], [() => m.send("delta", "to-integrator.md", [1, "ack", "a topic of the lane"])]);
  assert.equal(noLaneFile.code, EXIT_EXPIRED, "a to-lane.md that does not exist holds no proposal");
  assert.deepEqual(noLaneFile.readings, [[], [], []]);
});

const PROPOSAL_SEQ = 2;
const withProposal = (m) => {
  m.send("alpha", "to-lane.md", [1, "close", "to-integrator#1"]);
  m.send("alpha", "to-lane.md", [PROPOSAL_SEQ, "proposal", PROPOSAL_RE]);
};
const WAKING_ACKS = [
  ["the number of the proposal", withProposal, `to-lane#${PROPOSAL_SEQ}`],
  ["the topic of the proposal", withProposal, `paused for ${PROPOSAL_RE}, tree clean`],
  ["a number that the file does not hold", withProposal, "to-lane#99"],
  ["a number while to-lane.md does not exist", () => {}, "to-lane#1"],
  ["any topic while to-lane.md cannot be read", (m) => fs.mkdirSync(m.file("alpha", "to-lane.md")), "a topic of the lane"],
];

test("S7: an ack that answers a proposal wakes the integrator, and so does one the watch cannot place", async (t) => {
  for (const [what, prepare, re] of WAKING_ACKS) {
    const one = mkMailbox(t, ["alpha"]);
    const single = await watch([one.file("alpha")], [
      () => prepare(one),
      () => one.send("alpha", "to-integrator.md", [1, "ack", re]),
    ]);
    assert.equal(single.code, EXIT_NEW_MESSAGE, `${what}: the watch of one file exits`);
    assert.deepEqual(single.out.slice(1), [`new message: count 1 (baseline 0) — ${one.file("alpha")}`], what);

    const two = mkMailbox(t, ["alpha", "beta"]);
    const several = await watch([two.file("alpha"), two.file("beta")], [
      () => prepare(two),
      () => two.send("alpha", "to-integrator.md", [1, "ack", re]),
    ]);
    assert.equal(several.code, EXIT_EXPIRED);
    assert.deepEqual(several.readings, [[], [`changed: alpha count 1 (was 0) — ${two.file("alpha")}`], []], what);
    assert.deepEqual(several.end, [EXPIRING, rearm([two.file("alpha"), two.file("beta")], "alpha=1,beta=0")], what);
  }
});

test("S8: held acks are listed with the next other mail and at expiry, each once, and only a to-integrator.md holds an ack back", async (t) => {
  const arm = () => {
    const m = mkMailbox(t, ["alpha", "beta"]);
    m.send("alpha", "to-integrator.md", [1, "report", "to-lane#1"]);
    m.send("beta", "to-integrator.md", [1, "report", "to-lane#1"]);
    m.send("beta", "to-integrator.md", [2, "report", "to-lane#1"]);
    return { m, files: [m.file("alpha"), m.file("beta")] };
  };
  const bothAck = (m) => () => {
    m.send("alpha", "to-integrator.md", [2, "ack", "a topic of the lane"]);
    m.send("beta", "to-integrator.md", [3, "ack", "a topic of the lane"]);
  };

  for (const [asker, seq, alphaCount, betaCount] of [["alpha", 3, 3, 3], ["beta", 4, 2, 4]]) {
    const { m, files } = arm();
    const r = await watch(files, [bothAck(m), () => m.send(asker, "to-integrator.md", [seq, "question", "cut size"])]);
    assert.equal(r.code, EXIT_EXPIRED);
    assert.deepEqual(r.readings[0], [], "the acks alone print nothing");
    assert.deepEqual(r.readings[1].toSorted(), [
      `changed: alpha count ${alphaCount} (was 1) — ${files[0]}`,
      `changed: beta count ${betaCount} (was 2) — ${files[1]}`,
    ], `a question of ${asker} brings the held ack of the other file in the same reading`);
    assert.deepEqual(r.readings[2], []);
    assert.deepEqual(r.end, [EXPIRING, rearm(files, `alpha=${alphaCount},beta=${betaCount}`)], "a reported ack is not listed again");
  }

  const quiet = arm();
  const q = await watch(quiet.files, [bothAck(quiet.m)]);
  assert.equal(q.code, EXIT_EXPIRED);
  assert.deepEqual(q.readings, [[], [], []]);
  assert.deepEqual(q.end.slice(0, -2).toSorted(), [
    `held: alpha count 2 (was 1) — ${quiet.files[0]}`,
    `held: beta count 3 (was 2) — ${quiet.files[1]}`,
  ]);
  assert.deepEqual(q.end.slice(-2), [EXPIRING, rearm(quiet.files, "alpha=2,beta=3")]);

  const one = arm();
  const s = await watch([one.files[0]], [bothAck(one.m)]);
  assert.equal(s.code, EXIT_EXPIRED);
  assert.deepEqual(s.end, [`held: count 2 (baseline 1) — ${one.files[0]}`, EXPIRING, rearm([one.files[0]], "2")]);

  const mixed = arm();
  const x = await watch([mixed.files[0]], [bothAck(mixed.m), () => mixed.m.send("alpha", "to-integrator.md", [3, "question", "cut size"])]);
  assert.equal(x.code, EXIT_NEW_MESSAGE);
  assert.deepEqual(x.out.slice(1), [`new message: count 3 (baseline 1) — ${mixed.files[0]}`]);

  const other = mkMailbox(t, ["alpha"]);
  const o = await watch([other.file("alpha", "to-lane.md")], [() => other.send("alpha", "to-lane.md", [1, "ack", "a topic"])]);
  assert.equal(o.code, EXIT_NEW_MESSAGE, "a watched file with another name reports an ack at once");
  assert.deepEqual(o.out.slice(1), [`new message: count 1 (baseline 0) — ${other.file("alpha", "to-lane.md")}`]);
});

const OWN_TOPIC = "a topic of the lane";
const PARTLY_HELD = [
  ["a question, then an ack that answers no proposal", ["question", "cut size"], ["ack", OWN_TOPIC]],
  ["an ack that answers no proposal, then a question", ["ack", OWN_TOPIC], ["question", "cut size"]],
  ["the ack of the proposal, then another ack", ["ack", `to-lane#${PROPOSAL_SEQ}`], ["ack", OWN_TOPIC]],
  ["another ack, then the ack of the proposal", ["ack", OWN_TOPIC], ["ack", `to-lane#${PROPOSAL_SEQ}`]],
];

test("S15: several new messages of one file in one reading are held only when all of them are — one that is not is reported at once, in either order", async (t) => {
  for (const [what, first, second] of PARTLY_HELD) {
    const together = (m) => () => m.send("alpha", "to-integrator.md", [1, ...first], [2, ...second]);

    const one = mkMailbox(t, ["alpha"]);
    withProposal(one);
    const single = await watch([one.file("alpha")], [together(one)]);
    assert.equal(single.code, EXIT_NEW_MESSAGE, `${what}: the watch of one file exits`);
    assert.deepEqual(single.readings, [], `${what}: it exits at the first reading that finds them`);
    assert.deepEqual(single.end, [`new message: count 2 (baseline 0) — ${one.file("alpha")}`], what);

    const two = mkMailbox(t, ["alpha", "beta"]);
    withProposal(two);
    const files = [two.file("alpha"), two.file("beta")];
    const several = await watch(files, [together(two)]);
    assert.equal(several.code, EXIT_EXPIRED);
    assert.deepEqual(several.readings, [[`changed: alpha count 2 (was 0) — ${files[0]}`], [], []], what);
    assert.deepEqual(several.end, [EXPIRING, rearm(files, "alpha=2,beta=0")], what);
  }
});

test("S16: an ack that holds the topic of a close or a reply is held — only the topic of a proposal counts", async (t) => {
  for (const type of ["close", "reply"]) {
    const m = mkMailbox(t, ["alpha"]);
    m.send("alpha", "to-lane.md", [1, type, "cut of the export"], [2, "proposal", PROPOSAL_RE]);
    const r = await watch([m.file("alpha")], [
      () => m.send("alpha", "to-integrator.md", [1, "ack", "cut of the export"]),
      () => m.send("alpha", "to-integrator.md", [2, "ack", "read: cut of the export, going on"]),
    ]);
    assert.equal(r.code, EXIT_EXPIRED, `the topic of a ${type} wakes nobody`);
    assert.deepEqual(r.readings, [[], [], []], type);
    assert.deepEqual(r.end, [`held: count 2 (baseline 0) — ${m.file("alpha")}`, EXPIRING, rearm([m.file("alpha")], "2")], type);
  }
});

test("S17: an ack that names the message in another form the send command accepts is read as to-lane#<n> — reported for the proposal, held for the close", async (t) => {
  for (const form of [(n) => `to-lane.md#${n}`, (n) => `#${n}`, (n) => `${n}`]) {
    const answering = mkMailbox(t, ["alpha"]);
    withProposal(answering);
    const a = await watch([answering.file("alpha")], [
      () => answering.send("alpha", "to-integrator.md", [1, "ack", form(PROPOSAL_SEQ)]),
    ]);
    assert.equal(a.code, EXIT_NEW_MESSAGE, `re: ${form(PROPOSAL_SEQ)} answers the proposal`);
    assert.deepEqual(a.end, [`new message: count 1 (baseline 0) — ${answering.file("alpha")}`]);

    const other = mkMailbox(t, ["alpha"]);
    withProposal(other);
    const o = await watch([other.file("alpha")], [
      () => other.send("alpha", "to-integrator.md", [1, "ack", form(1)]),
    ]);
    assert.equal(o.code, EXIT_EXPIRED, `re: ${form(1)} names the close`);
    assert.deepEqual(o.end, [`held: count 1 (baseline 0) — ${other.file("alpha")}`, EXPIRING, rearm([other.file("alpha")], "1")]);
  }
});

test("S18: a file that lost messages is printed as reset while the ack of another file is held, and leaves that ack held", async (t) => {
  const m = mkMailbox(t, ["alpha", "beta"]);
  m.send("beta", "to-integrator.md", [1, "report", "to-lane#1"], [2, "report", "to-lane#1"]);
  const files = [m.file("alpha"), m.file("beta")];
  const r = await watch(files, [
    () => m.send("alpha", "to-integrator.md", [1, "ack", OWN_TOPIC]),
    () => fs.writeFileSync(m.file("beta"), ""),
  ]);
  assert.equal(r.code, EXIT_EXPIRED);
  assert.deepEqual(r.readings, [[], [`[beta] reset: count 0 is below baseline 2 — re-basing to 0 — ${files[1]}`], []]);
  assert.deepEqual(r.end, [`held: alpha count 1 (was 0) — ${files[0]}`, EXPIRING, rearm(files, "alpha=1,beta=0")]);
});
