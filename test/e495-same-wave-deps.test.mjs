// Coded by @qa-engineer
// Tests (T-E495-01) for docs/tickets/E495.md S1..S5 (specs/e486-e495-same-wave-deps.md, Copy / Strings code,
// message and sop.deps). S6 is the full suite (command npm test), with the two test/fixtures/e443a/ manifests
// moved to earlier-wave dependencies and the re-pins in test/e443a-wave-columns.test.mjs,
// test/e443a-integrator-sop.test.mjs, test/e443b-scheduling.test.mjs and test/e428-tracker-mirror.test.mjs.
// WHY: a lane that depends on another must start after the other has merged, so the two can never share a wave.
// The integrator SOP allowed a same-wave 相依 entry and `fanout.mjs validate` passed it, but the lane launcher
// refuses it: a manifest the human approved at Stage 2 was then refused at Stage 3, and fixing it needed the
// human again. The SOP now allows only earlier waves and validate refuses a same-wave entry (DEPS_SAME_WAVE,
// exit 2 like every other manifest error), so the mistake is caught before approval. The launcher keeps its own
// refusal as the last guard and, since it runs validation first, now names the validation error too.
// S1..S3 run the real `node scripts/fanout.mjs validate` on manifests written to a temp dir; S4 drives the
// launcher core through the stand-in seams of test/fixtures/e443b/harness.mjs (read-only: no window, no
// worktree, nothing started); S5 reads the COMPOSED integrator prompt (what an adopter's integrator receives)
// and the content file. Every title starts with its scenario id.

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

// FROZEN: Copy / Strings of docs/tickets/E495.md, verbatim.
const CODE = "DEPS_SAME_WAVE";
const message = (lane, n) => `相依 cell names "${lane}", which is in the same wave (${n})`;
const SOP_DEPS = "each in an earlier wave — a lane never depends on a lane of its own wave";
// The phrase sop.deps replaces.
const OLD_DEPS = "each in the same or an earlier wave";
// FROZEN: Stage 1 step 6 of content/skill-integrator.md before this ticket (lane base c100abdd), byte for byte.
// Re-pinned by E491 (specs/e486-e491-target-branch.md sop.target-line, rulings R36/R37): only sop.target-line inserted, after one space, right after the branch-naming sentence.
const BEFORE_STEP6 =
  "6. **Write the manifest** at `specs/fanout-<feature>.md` (tracked — the fan-out plan is anchored in a versioned spec, never derived from lane `handoff.md` files). Format: the one `node <agc install>/scripts/fanout.mjs validate <manifest>` accepts<!-- origin:start --> (E177a)<!-- origin:end --> — start from the latest `specs/fanout-*.md`; do not hand-invent a layout. Branch naming `feat/<ticket-id>-<slug>`; the lane name resolves from the branch. Add a `target: <branch>` line under `base:`, naming the branch the wave merges into (`<target>` below): under a conductor, the `target` in `agc-conductor.json`; otherwise the branch the human names in this session, else the branch `git ls-remote --symref origin HEAD` names, else `main` — never the checked-out branch; show it with the manifest at Stage 2. When the wave depends on work in a repo declared in `sisterRepos`, add the optional `## 外部依賴` table (`repo | 票 | branch | sha | 協定出處`, `repo` = the `sisterRepos` name): `validate` checks its format, and `handoff --check` compares each recorded sha with that branch now. **Wave and dependency columns**: when the tickets come with an approved wave table (`| wave | ticket | depends on |`), add the optional `波次` column to the Lanes table, right after `相依`, and fill both columns from that table. `波次` is the lane's wave, a positive integer; a lane holding tickets of several waves takes the latest of them. `相依` is `無` or the comma-separated names of the lanes whose tickets this lane's tickets depend on, each in the same or an earlier wave; a dependency between two tickets of one lane is kept by listing the depended-on ticket first in the `票` cell. Notes go in `範圍切線`, never in `相依`: while the `波次` column is present, `validate` refuses any other `相依` value.";
// FROZEN: content/skill-integrator.md line count (test/e410-task-alias-content-tail.test.mjs and others pin it too).
const SOP_LINES = 269;

// --- validate (S1..S3) -----------------------------------------------------------------------------------------

/** A two-lane manifest: lane b lists lane a in 相依. `waves` = [a's wave, b's wave]; `null` = no 波次 column. */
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
/** 1-based line of lane `lane`'s row in `text`. */
const lineOf = (text, lane) => text.split("\n").findIndex((l) => l.startsWith(`| ${lane} |`)) + 1;
/** The lane-attributed row-error line validate prints for every row error (section + line). */
const rowError = (lane, text, msg) => `fanout: error: ${CODE}: lane ${lane} (section "## Lanes" line ${lineOf(text, lane)}): ${msg}`;
const OK_TWO = "fanout: ok — 2 dispatchable lane(s), 0 provisional, 1 decision(s)\n";

test("S1: validate exits 2 and reports DEPS_SAME_WAVE with the message for lane b when b lists a lane of its own wave", () => {
  // Wave 1 is the scenario's case; wave 2 shows <n> is the shared wave, not a constant. Lane b's row has no
  // other problem, so DEPS_SAME_WAVE is the only error, attributed to b (not to a).
  for (const n of [1, 2]) {
    const text = twoLaneManifest([n, n]);
    const r = validate(text);
    assert.equal(r.status, 2, `wave ${n}: exit 2 like every other manifest error\n${r.stdout}${r.stderr}`);
    assert.deepEqual(errLines(r), [rowError("b", text, message("a", n))], `wave ${n}: exactly one row error, for lane b`);
  }
});

test("S2: the same manifest with lane b moved to wave 2 validates with exit 0", () => {
  // An earlier-wave dependency is the supported shape: the dependent lane starts after the other has merged.
  const r = validate(twoLaneManifest([1, 2]));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, OK_TWO);
  assert.equal(r.stderr, "");
});

test("S3: a manifest without the 波次 column reports no DEPS_SAME_WAVE and validates as before", () => {
  // Without 波次 there are no waves to compare and 相依 stays free text, so every manifest written before the
  // column existed must validate exactly as it did.
  const r = validate(twoLaneManifest(null));
  assert.ok(!(r.stdout + r.stderr).includes(CODE), `no ${CODE}:\n${r.stdout}${r.stderr}`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, OK_TWO);
});

// --- launcher (S4) ---------------------------------------------------------------------------------------------

const REFUSED = (reason) => `lane-launch: refused — ${reason}`;
const lane = (id, wave, deps = []) => ({ lane: id, tickets: [id.toUpperCase()], wave, deps });

test("S4: the launcher refuses the same-wave manifest, names the DEPS_SAME_WAVE validation error before each same-wave pair, and starts nothing", async () => {
  // The launcher test's manifest (test/e443b-scheduling.test.mjs A2-22): t2 depends on t1 in wave 1, t4 on t3 in
  // wave 2. Its own same-wave refusal stays as the last guard, so each pair is still named; validation runs first.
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

// --- SOP (S5) --------------------------------------------------------------------------------------------------

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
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

/** The single `6. ` line of the `## Stage 1` section. */
function stage1Step6(text) {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => l.startsWith("## Stage 1"));
  assert.ok(at >= 0, "## Stage 1 present");
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  const hits = lines.slice(at, end < 0 ? lines.length : end).filter((l) => l.startsWith("6. "));
  assert.equal(hits.length, 1, "Stage 1 has exactly one step 6");
  return hits[0];
}

test("S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase, and the file keeps 269 lines", () => {
  // Served text: what an integrator actually reads.
  const served = composedIntegrator();
  const servedStep6 = stage1Step6(served);
  assert.equal(count(servedStep6, SOP_DEPS), 1, "served Stage 1 step 6 holds sop.deps verbatim");
  assert.equal(count(servedStep6, OLD_DEPS), 0, "served Stage 1 step 6 no longer allows a same-wave dependency");

  // Content file: the phrase is swapped in place, the rest of the line is unchanged, no line is added, and the
  // code is not quoted in the SOP (it ships to every adopter; the rule is prose).
  const sop = fs.readFileSync(SOP_FILE, "utf8");
  const step6 = stage1Step6(sop);
  assert.equal(step6, BEFORE_STEP6.replace(OLD_DEPS, () => SOP_DEPS), "step 6 is the old line with only sop.deps swapped in");
  assert.equal(count(sop, SOP_DEPS), 1, "sop.deps occurs exactly once in the content file");
  assert.equal(count(sop, OLD_DEPS), 0, "the same-or-earlier phrase is gone from the content file");
  assert.equal(count(sop, CODE), 0, "the SOP does not quote the error code");
  const lines = sop.split("\n");
  assert.equal(lines.length - (sop.endsWith("\n") ? 1 : 0), SOP_LINES, `the SOP stays ${SOP_LINES} lines (in-line edit)`);
});
