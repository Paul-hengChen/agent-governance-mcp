import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadLaunch, makeEnv, makeDeps, runCore, cleanup } from "./fixtures/e443b/harness.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");
const SOP_FILE = path.join(ROOT, "content", "skill-integrator.md");
const count = (hay, needle) => hay.split(needle).length - 1;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e495-")));
after(() => {
  fs.rmSync(TMP, { recursive: true, force: true });
  cleanup();
});
let seq = 0;
const tmpFile = (name, text) => {
  const p = path.join(TMP, `${seq++}-${name}`);
  fs.writeFileSync(p, text);
  return p;
};

const CODE = "DEPS_SAME_WAVE";
const message = (lane, n) => `相依 cell names "${lane}", which is in the same wave (${n})`;
const SOP_DEPS = "each in an earlier wave — a lane never depends on a lane of its own wave";
const OLD_DEPS = "each in the same or an earlier wave";
const STEP6_ANCHORS = [
  "**Write the manifest**",
  "**Wave and dependency columns**",
  "Notes go in `範圍切線`, never in `相依`",
];

function twoLaneManifest(waves) {
  const head = ["lane", "票", "branch", "worktree", "擁有", "禁止", "範圍切線", "相依"];
  const rows = [
    ["a", "TA", "feat/a-fixture", "../lanes/a", "`src/a.ts`", "`src/b.ts`", "做：a　不做：b", "無"],
    ["b", "TB", "feat/b-fixture", "../lanes/b", "`src/b.ts`", "`src/a.ts`", "做：b　不做：a", "a"],
  ];
  if (waves) {
    head.push("波次");
    rows[0].push(String(waves[0]));
    rows[1].push(String(waves[1]));
  }
  const line = (cells) => `| ${cells.join(" | ")} |`;
  return [
    "# Fan-out: e495 same-wave fixture",
    "base: abc1234    integration branch: integ/e495-fixture",
    "mailbox: ../lanes/_mailbox",
    "",
    "Synthetic manifest for test/e495-same-wave-deps.test.mjs: lane b lists lane a in 相依.",
    "",
    "## Lanes",
    line(head),
    `|${head.map(() => "---").join("|")}|`,
    ...rows.map(line),
    "",
    "## Dispatch pins",
    "- a、b：無 pin。",
    "",
    "## Decisions",
    "| 日期 | 裁決者 | 內容 | 出處 |",
    "|---|---|---|---|",
    "| 2026-12-03 | 人類 | fixture approval | test fixture |",
    "",
  ].join("\n");
}

function validate(text) {
  const r = spawnSync(process.execPath, [FANOUT, "validate", tmpFile("m.md", text)], { cwd: ROOT, encoding: "utf8" });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}
const errLines = (r) => r.stderr.split("\n").filter((l) => l.startsWith("fanout: error:"));
const lineOf = (text, lane) => text.split("\n").findIndex((l) => l.startsWith(`| ${lane} |`)) + 1;
const rowError = (lane, text, msg) => `fanout: error: ${CODE}: lane ${lane} (section "## Lanes" line ${lineOf(text, lane)}): ${msg}`;
const OK_TWO = "fanout: ok — 2 dispatchable lane(s), 0 provisional, 1 decision(s)\n";

test("S1: validate exits 2 and reports DEPS_SAME_WAVE with the message for lane b when b lists a lane of its own wave", () => {
  for (const n of [1, 2]) {
    const text = twoLaneManifest([n, n]);
    const r = validate(text);
    assert.equal(r.status, 2, `wave ${n}: exit 2 like every other manifest error\n${r.stdout}${r.stderr}`);
    assert.deepEqual(errLines(r), [rowError("b", text, message("a", n))], `wave ${n}: exactly one row error, for lane b`);
  }
});

test("S2: the same manifest with lane b moved to wave 2 validates with exit 0", () => {
  const r = validate(twoLaneManifest([1, 2]));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, OK_TWO);
  assert.equal(r.stderr, "");
});

test("S3: a manifest without the 波次 column reports no DEPS_SAME_WAVE and validates as before", () => {
  const r = validate(twoLaneManifest(null));
  assert.ok(!(r.stdout + r.stderr).includes(CODE), `no ${CODE}:\n${r.stdout}${r.stderr}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, OK_TWO);
});

const REFUSED = (reason) => `lane-launch: refused — ${reason}`;
const lane = (id, wave, deps = []) => ({ lane: id, tickets: [id.toUpperCase()], wave, deps });

test("S4: the launcher refuses the same-wave manifest, names the DEPS_SAME_WAVE validation error before each same-wave pair, and starts nothing", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [lane("t1", 1), lane("t2", 1, ["t1"]), lane("t3", 2), lane("t4", 2, ["t3"])] });
  const text = fs.readFileSync(env.manifest, "utf8");
  const h = makeDeps(env);
  const r = await runCore(L, env, h.deps);
  assert.equal(r.code, 1, h.err.join("\n"));

  const invalid = (dependent, dependedOn, n) =>
    REFUSED(`the manifest does not validate: ${CODE} lane ${dependent} (section "## Lanes" line ${lineOf(text, dependent)}): ${message(dependedOn, n)}`);
  const pair = (dependent, dependedOn, n) => REFUSED(`lane ${dependent} depends on ${dependedOn} in the same wave ${n}; move ${dependent} to a later wave`);
  for (const [dependent, dependedOn, n] of [["t2", "t1", 1], ["t4", "t3", 2]]) {
    const v = h.err.indexOf(invalid(dependent, dependedOn, n));
    const p = h.err.indexOf(pair(dependent, dependedOn, n));
    assert.ok(v >= 0, `names the validation error for ${dependent}:\n${h.err.join("\n")}`);
    assert.ok(p >= 0, `still names the pair ${dependent} / ${dependedOn}:\n${h.err.join("\n")}`);
    assert.ok(v < p, `the validation error for ${dependent} comes before its pair line`);
  }

  assert.equal(h.driver.opens.length, 0, "no window opened");
  assert.equal(h.driver.writes.length, 0, "no text sent");
  assert.equal(h.calls.featureStart.length, 0, "no agc feature start");
  assert.ok(!fs.existsSync(env.lockPath), "no lock file left behind");
});

function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  assert.equal(entry.skillFile, "skill-integrator.md");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e495-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

function stage1Step6(text) {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => l.startsWith("## Stage 1"));
  assert.ok(at >= 0, "## Stage 1 present");
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  const hits = lines.slice(at, end < 0 ? lines.length : end).filter((l) => l.startsWith("6. "));
  assert.equal(hits.length, 1, "Stage 1 has exactly one step 6");
  return hits[0];
}

test("S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase", () => {
  const served = composedIntegrator();
  const servedStep6 = stage1Step6(served);
  assert.equal(count(servedStep6, SOP_DEPS), 1, "served Stage 1 step 6 holds sop.deps verbatim");
  assert.equal(count(servedStep6, OLD_DEPS), 0, "served Stage 1 step 6 no longer allows a same-wave dependency");

  const sop = fs.readFileSync(SOP_FILE, "utf8");
  const step6 = stage1Step6(sop);
  assert.equal(count(step6, SOP_DEPS), 1, "content Stage 1 step 6 holds sop.deps once");
  assert.equal(count(step6, OLD_DEPS), 0, "content Stage 1 step 6 no longer holds the same-or-earlier phrase");
  for (const anchor of STEP6_ANCHORS) assert.ok(step6.includes(anchor), `Stage 1 step 6 still holds: ${anchor}`);
  assert.equal(count(sop, SOP_DEPS), 1, "sop.deps occurs exactly once in the content file");
  assert.equal(count(sop, OLD_DEPS), 0, "the same-or-earlier phrase is gone from the content file");
  assert.equal(count(sop, CODE), 0, "the SOP does not quote the error code");
});
