import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import {
  checkCutPrereview,
  isCutPrereviewMessage,
  parseMailboxHeaders,
  runLaneStatusCli,
  LANE_TO_INTEGRATOR_FILE,
} from "../dist/tools/lane-status.js";
import { parseMessageHeaders } from "../scripts/mailbox-watch.mjs";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const MAILBOX = path.join(ROOT, "test", "fixtures", "e178b", "mailbox");
const FEATURE = "e901-fixture-feature";

function mkParent(t) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e178b-prereview-")));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function mkLane(parent, lane, { spec = true, feature = FEATURE } = {}) {
  const ws = path.join(parent, lane);
  fs.mkdirSync(ws, { recursive: true });
  if (spec) {
    fs.mkdirSync(path.join(ws, "specs"), { recursive: true });
    fs.writeFileSync(path.join(ws, "specs", `${feature}.md`), `# ${feature}\n`);
  }
  return ws;
}

function provider(lanes) {
  return () => ({
    source: "local-fallback",
    degraded: false,
    lanes: lanes.map((l) => ({
      workspacePath: l.ws,
      branch: null,
      activeFeature: l.feature === undefined ? FEATURE : l.feature,
      status: "In_Progress",
      hopCount: 1,
      lastAgent: "pm",
      lastUpdated: null,
      readable: l.readable !== false,
      ...(l.readable === false && { error: "handoff could not be parsed (fixture)" }),
      completedTasks: [],
    })),
  });
}

function reader(lanes) {
  return (ws) => {
    const l = lanes.find((x) => x.ws === ws);
    return { active_feature: l.feature === undefined ? FEATURE : l.feature, review_round: 0, completed_tasks: [] };
  };
}

function cli(argv, lanes) {
  return runLaneStatusCli(argv, { laneListProvider: provider(lanes), handoffReader: reader(lanes), gitTimeoutMs: 5000 });
}

function check(ws, lane, extra = {}) {
  return checkCutPrereview({ workspacePath: ws, lane, activeFeature: FEATURE, readable: true, mailboxRoot: MAILBOX, ...extra });
}

const mailboxFile = (lane) => path.join(MAILBOX, lane, LANE_TO_INTEGRATOR_FILE);

test("AC10 sent", { timeout: 30000 }, (t) => {
  const parent = mkParent(t);
  const cases = [
    ["sent-first", "3", "E177a PM cut pre-review"],
    ["v-cut-draft", "1", "cut-draft"],
    ["v-cut-task", "5", "cut T-E204-01"],
    ["v-yushen", "2", "e126 cut 預審"],
    ["v-yushen-only", "7", "請預審 spec"],
    ["v-upper", "9", "PM CUT Pre-Review"],
  ];
  for (const [lane, seq, re] of cases) {
    const ws = mkLane(parent, lane);
    const c = check(ws, lane);
    assert.equal(c.state, "sent", `${lane}: state`);
    assert.equal(c.text, `sent (to-integrator#${seq})`, `${lane}: text`);
    assert.equal(c.seq, seq, `${lane}: seq`);
    assert.equal(c.re, re, `${lane}: re`);
    assert.equal(c.mailboxFile, mailboxFile(lane));
    assert.equal(c.mailboxFileExists, true);
    assert.equal(c.specFile, `specs/${FEATURE}.md`);
  }

  const lanes = [{ ws: path.join(parent, "sent-first") }];
  const text = cli(["--mailbox-root", MAILBOX], lanes);
  assert.equal(text.exitCode, 0);
  assert.ok(text.output.split("\n").includes("  cut pre-review: sent (to-integrator#3)"), text.output);
  const json = JSON.parse(cli(["--mailbox-root", MAILBOX, "--json"], lanes).output);
  assert.equal(json.lanes[0].cutPrereview.state, "sent");
  assert.equal(json.lanes[0].cutPrereview.seq, "3");
});

test("AC11 missing explicit", { timeout: 30000 }, (t) => {
  const parent = mkParent(t);

  const wsA = mkLane(parent, "no-match");
  const a = check(wsA, "no-match");
  assert.equal(a.state, "missing");
  assert.equal(a.mailboxFileExists, true);
  assert.equal(a.text, `missing — specs/${FEATURE}.md exists but ${mailboxFile("no-match")} has no cut proposal`);

  const wsB = mkLane(parent, "empty-dir");
  const b = check(wsB, "empty-dir");
  assert.equal(b.state, "missing");
  assert.equal(b.mailboxFileExists, false);
  assert.equal(b.text, `missing — specs/${FEATURE}.md exists but ${mailboxFile("empty-dir")} has no cut proposal`);

  const lanes = [{ ws: wsA }, { ws: wsB }];
  const out = cli(["--mailbox-root", MAILBOX], lanes).output.split("\n");
  for (const [ws, lane] of [[wsA, "no-match"], [wsB, "empty-dir"]]) {
    const header = out.indexOf(`[${lane}] ${ws}`);
    assert.ok(header >= 0, `lane block header for ${lane} present:\n${out.join("\n")}`);
    const block = [];
    for (let i = header + 1; i < out.length && out[i].startsWith("  "); i++) block.push(out[i]);
    assert.ok(
      block.includes(`  cut pre-review: missing — specs/${FEATURE}.md exists but ${mailboxFile(lane)} has no cut proposal`),
      `missing line inside ${lane}'s block:\n${block.join("\n")}`,
    );
  }

  const json = JSON.parse(cli(["--mailbox-root", MAILBOX, "--json"], lanes).output);
  assert.deepEqual(json.lanes.map((r) => r.cutPrereview.state), ["missing", "missing"]);
  assert.equal(json.lanes[0].cutPrereview.mailboxFile, mailboxFile("no-match"));
});

test("AC11 non-proposal ignored", () => {
  const text = fs.readFileSync(mailboxFile("no-match"), "utf8");
  const headers = parseMailboxHeaders(text);
  assert.deepEqual(headers.map((h) => h.type), ["proposal", "report", "ack"]);
  assert.equal(headers[0].re, "api shape for the watch line", "body lines never overwrite header fields");
  assert.equal(headers.some(isCutPrereviewMessage), false);

  assert.equal(isCutPrereviewMessage({ type: "report", re: "cut pre-review" }), false);
  assert.equal(isCutPrereviewMessage({ type: "ack", re: "cut 預審" }), false);
  assert.equal(isCutPrereviewMessage({ type: "question", re: "cut" }), false);
  assert.equal(isCutPrereviewMessage({ type: "proposal" }), false, "a proposal with no re: is not a cut proposal");
  assert.equal(isCutPrereviewMessage({ re: "cut" }), false, "no type: is not a proposal");
  assert.equal(isCutPrereviewMessage({ type: "proposal", re: "CuT" }), true, "case-insensitive");
  assert.equal(isCutPrereviewMessage({ type: "proposal", re: "預審" }), true);
});

test("AC12 other states", { timeout: 30000 }, (t) => {
  const parent = mkParent(t);

  const wsNa = mkLane(parent, "sent-first", { spec: false });
  assert.equal(check(wsNa, "sent-first").state, "n/a");
  assert.equal(check(wsNa, "sent-first").text, "n/a");

  assert.equal(check(wsNa, "sent-first", { readable: false }).state, "not-checked");
  assert.equal(check(wsNa, "sent-first", { activeFeature: null }).state, "not-checked");
  assert.equal(check(wsNa, "sent-first", { activeFeature: "  " }).state, "not-checked");

  const wsNm = mkLane(parent, "lane-without-mailbox");
  const nm = check(wsNm, "lane-without-mailbox");
  assert.equal(nm.state, "no-mailbox");
  assert.equal(nm.text, `no-mailbox — ${path.join(MAILBOX, "lane-without-mailbox")}/ does not exist`);

  const wsBad = mkLane(parent, "unreadable-lane");
  const lanes = [{ ws: wsNa }, { ws: wsNm }, { ws: wsBad, readable: false }];
  const out = cli(["--mailbox-root", MAILBOX], lanes).output.split("\n");
  assert.ok(out.includes("  cut pre-review: n/a"), out.join("\n"));
  assert.ok(out.includes(`  cut pre-review: no-mailbox — ${path.join(MAILBOX, "lane-without-mailbox")}/ does not exist`));
  assert.ok(out.includes("  cut pre-review: not-checked"));
  const json = JSON.parse(cli(["--mailbox-root", MAILBOX, "--json"], lanes).output);
  assert.deepEqual(json.lanes.map((r) => r.cutPrereview.state), ["n/a", "no-mailbox", "not-checked"]);

  const plain = cli([], lanes).output;
  assert.doesNotMatch(plain, /cut pre-review/);
  const plainJson = JSON.parse(cli(["--json"], lanes).output);
  for (const row of plainJson.lanes) {
    assert.equal(Object.hasOwn(row, "cutPrereview"), false, "no cutPrereview key without --mailbox-root");
  }
  for (const mode of [["--rollup", FEATURE], ["--lanes", "a"], ["--all"]]) {
    const r = cli([...mode, "--mailbox-root", MAILBOX], lanes);
    assert.equal(r.exitCode, 64, `${mode[0]} + --mailbox-root is a usage error`);
    assert.match(r.output, /^lane-status: /);
  }
});

test("AC13 exit code unchanged", { timeout: 30000 }, (t) => {
  const parent = mkParent(t);
  const lanes = [
    { ws: mkLane(parent, "v-cut-draft") },
    { ws: mkLane(parent, "no-match") },
    { ws: mkLane(parent, "lane-without-mailbox") },
    { ws: mkLane(parent, "v-upper", { spec: false }) },
    { ws: mkLane(parent, "unreadable-lane"), readable: false },
  ];
  for (const argv of [["--mailbox-root", MAILBOX], ["--mailbox-root", MAILBOX, "--json"]]) {
    const r = cli(argv, lanes);
    assert.equal(r.exitCode, 0, `${argv.join(" ")}: a reporting surface exits 0 even with missing lanes`);
    assert.equal(r.stream, "stdout");
  }
  const json = JSON.parse(cli(["--mailbox-root", MAILBOX, "--json"], lanes).output);
  assert.deepEqual(
    json.lanes.map((r) => r.cutPrereview.state),
    ["sent", "missing", "no-mailbox", "n/a", "not-checked"],
  );
});

test("AC14 header parser parity", () => {
  const pick = (hs) => hs.map((h) => ({ type: h.type, re: h.re, seq: h.seq }));
  const files = fs.readdirSync(MAILBOX).map((d) => path.join(MAILBOX, d, LANE_TO_INTEGRATOR_FILE)).filter((f) => fs.existsSync(f));
  assert.ok(files.length >= 8, `fixture corpus present (${files.length} files)`);
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    const mine = pick(parseMailboxHeaders(text));
    assert.ok(mine.length > 0, `${f}: at least one block`);
    assert.deepEqual(mine, pick(parseMessageHeaders(text)), `parity for ${path.relative(ROOT, f)}`);
  }
  for (const text of ["", "no blocks here\n", "--- msg\n", "--- msg\n---\n"]) {
    assert.deepEqual(pick(parseMailboxHeaders(text)), pick(parseMessageHeaders(text)), JSON.stringify(text));
  }
  const edge = pick(parseMailboxHeaders(fs.readFileSync(mailboxFile("parity-edge"), "utf8")));
  assert.deepEqual(edge, [
    { type: "proposal", re: "first re wins", seq: "1" },
    { type: "proposal", re: "crlf cut", seq: "2" },
    { type: " proposal ", re: "no space after colon", seq: "4" },
  ]);
});

test("security smoke: a path-shaped active_feature or lane name is never joined into a path", (t) => {
  const parent = mkParent(t);
  const ws = mkLane(parent, "sent-first");
  for (const feature of ["../etc/passwd", "a/b", "..", "x\0y"]) {
    const c = check(ws, "sent-first", { activeFeature: feature });
    assert.equal(c.state, "not-checked", `feature ${JSON.stringify(feature)}`);
    assert.equal(c.mailboxFile, null);
  }
  for (const lane of ["..", "../sent-first", "a/b"]) {
    assert.equal(check(ws, lane).state, "not-checked", `lane ${JSON.stringify(lane)}`);
  }
});

test("security smoke: an oversized mailbox is read without error and the first match still wins", (t) => {
  const root = mkParent(t);
  const lane = "big-lane";
  fs.mkdirSync(path.join(root, lane));
  const filler = Array.from({ length: 20000 }, (_, i) =>
    `--- msg\nseq: ${i + 1}\nfrom: ${lane}\ntype: report\nre: cut progress ${i}\n---\n${"x".repeat(200)}\n`,
  ).join("");
  fs.writeFileSync(path.join(root, lane, LANE_TO_INTEGRATOR_FILE), `${filler}--- msg\nseq: 20001\ntype: proposal\nre: cut\n---\n`);
  const ws = mkLane(mkParent(t), lane);
  const c = checkCutPrereview({ workspacePath: ws, lane, activeFeature: FEATURE, readable: true, mailboxRoot: root });
  assert.equal(c.state, "sent");
  assert.equal(c.seq, "20001");
});
