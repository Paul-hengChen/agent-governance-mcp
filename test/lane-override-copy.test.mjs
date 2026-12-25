import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { composeConstitution } from "../dist/prompts/build.js";
import { SKILL_SEGMENTS } from "../dist/prompts/skill-manifest.js";
import { loadExemptions } from "../dist/tools/exemptions.js";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");
const FRAGMENT = "const-03-core-surgical.md";
const OVERRIDE = "- **House rule**: every change names its owner.\n";
const EXEMPTIONS =
  JSON.stringify({
    schema_version: 1,
    exemptions: [{ path: "src/old.ts", reason: "vendor code", expires_when: "the vendor ships 2.0" }],
  }) + "\n";

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8" });
const writeFile = (abs, content) => {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};

function makeRepo({ tracked = {}, exclude = [], state = {} } = {}) {
  const repo = mkTmp("lane-override-primary-");
  git(repo, ["init", "-q", "-b", "main"]);
  git(repo, ["config", "user.email", "qa@example.com"]);
  git(repo, ["config", "user.name", "QA Sentinel"]);
  git(repo, ["config", "commit.gpgsign", "false"]);
  writeFile(path.join(repo, "README.md"), "x\n");
  for (const [rel, body] of Object.entries(tracked)) writeFile(path.join(repo, rel), body);
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-qm", "init"]);
  if (exclude.length > 0) {
    fs.appendFileSync(path.join(repo, ".git", "info", "exclude"), exclude.join("\n") + "\n");
  }
  for (const [name, body] of Object.entries(state)) writeFile(path.join(repo, ".current", name), body);
  return repo;
}

function start(repo) {
  const lane = path.join(mkTmp("lane-override-lane-"), "lane");
  const res = spawnSync(process.execPath, [AGC_INIT, "feature", "start", "e9-x", "--path", lane], {
    cwd: repo,
    encoding: "utf-8",
  });
  return { res, lane, inLane: (name) => path.join(lane, ".current", name) };
}

const laneStatus = (lane) => git(lane, ["status", "--porcelain"]);

test("S1: with local artifacts a new lane reads the primary checkout's override files and exemptions", () => {
  const repo = makeRepo({
    exclude: ["/.current/"],
    state: { [FRAGMENT]: OVERRIDE, "skill-integrator.md": "# Our integrator\n", "exemptions.json": EXEMPTIONS },
  });
  const { res, lane, inLane } = start(repo);
  assert.equal(res.status, 0, res.stderr);
  assert.equal(fs.readFileSync(inLane(FRAGMENT), "utf-8"), OVERRIDE);
  assert.equal(fs.readFileSync(inLane("skill-integrator.md"), "utf-8"), "# Our integrator\n");
  assert.equal(fs.readFileSync(inLane("exemptions.json"), "utf-8"), EXEMPTIONS);
  assert.ok(composeConstitution({ chain: true, design: false }, lane).includes(OVERRIDE), "the lane is served the override");
  assert.equal(loadExemptions(lane)?.count, 1, "the lane lists the exemption");
  assert.equal(laneStatus(lane), "", "ignored copies must not dirty the lane");
});

test("S2: one line names the copied files and says that they are a snapshot", () => {
  const repo = makeRepo({ exclude: ["/.current/"], state: { [FRAGMENT]: OVERRIDE, "exemptions.json": EXEMPTIONS } });
  const { res } = start(repo);
  const lines = res.stdout.split("\n").filter((l) => l.includes(`.current/${FRAGMENT}`));
  assert.equal(lines.length, 1, res.stdout);
  assert.match(lines[0], /\.current\/exemptions\.json/);
  assert.match(lines[0], /snapshot/);
});

test("S3: an SOP that the server puts together from parts is copied too, although content/ has no file of its name", () => {
  const composed = Object.keys(SKILL_SEGMENTS);
  assert.ok(composed.length > 0, "the server composes at least one SOP from parts");
  const repo = makeRepo({
    exclude: ["/.current/"],
    state: Object.fromEntries(composed.map((name) => [name, `# Our ${name}\n`])),
  });
  const { res, inLane } = start(repo);
  assert.equal(res.status, 0, res.stderr);
  for (const name of composed) assert.equal(fs.readFileSync(inLane(name), "utf-8"), `# Our ${name}\n`);
});

test("S4: a file that git tracks keeps the version of the lane's checkout", () => {
  const repo = makeRepo({ tracked: { [`.current/${FRAGMENT}`]: "committed\n" }, state: { [FRAGMENT]: "edited, not committed\n" } });
  const { res, lane, inLane } = start(repo);
  assert.equal(res.status, 0, res.stderr);
  assert.equal(fs.readFileSync(inLane(FRAGMENT), "utf-8"), "committed\n");
  assert.ok(!res.stdout.includes(`copied .current/${FRAGMENT}`), res.stdout);
  assert.equal(laneStatus(lane), "");
});

test("S4: a file that git neither tracks nor ignores is not copied", () => {
  const repo = makeRepo({ state: { [FRAGMENT]: OVERRIDE } });
  const { res, lane, inLane } = start(repo);
  assert.equal(res.status, 0, res.stderr);
  assert.ok(!fs.existsSync(inLane(FRAGMENT)), "it would show as untracked in the lane");
  assert.equal(laneStatus(lane), "");
});

test("S5: no other file of .current/ reaches the lane", () => {
  const repo = makeRepo({
    exclude: ["/.current/"],
    state: { "constitution.md": "read by nothing\n", "notes.md": "mine\n", "tasks.md": "- [ ] T-1\n", "usage.jsonl": "{}\n", "_primary/handoff.md": "x\n" },
  });
  const { res, inLane } = start(repo);
  assert.equal(res.status, 0, res.stderr);
  for (const name of ["constitution.md", "notes.md", "tasks.md", "usage.jsonl", "_primary/handoff.md"]) {
    assert.ok(!fs.existsSync(inLane(name)), `${name} must stay in the primary checkout`);
  }
});

test("S6: a file that cannot be copied is named in a warning, and the lane is still created", () => {
  const repo = makeRepo({ exclude: ["/.current/"], state: { [`${FRAGMENT}/not-a-file`]: "x\n", "exemptions.json": EXEMPTIONS } });
  const { res, lane, inLane } = start(repo);
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stderr, new RegExp(`warning: could not copy \\.current/${FRAGMENT.replace(/\./g, "\\.")} into the lane.*reads the text agc ships`));
  assert.ok(fs.existsSync(path.join(lane, "README.md")), "the lane exists");
  assert.equal(fs.readFileSync(inLane("exemptions.json"), "utf-8"), EXEMPTIONS, "the other files are still copied");
});

test("S8: a state folder that can be searched but not listed still gives the lane its override files and exemptions", (t) => {
  if (typeof process.getuid === "function" && process.getuid() === 0) {
    t.skip("runs as root, which can list a folder of any mode, so the case cannot be set up");
    return;
  }
  const repo = makeRepo({ exclude: ["/.current/"], state: { [FRAGMENT]: OVERRIDE, "exemptions.json": EXEMPTIONS } });
  const stateDir = path.join(repo, ".current");
  fs.chmodSync(stateDir, 0o311);
  t.after(() => fs.chmodSync(stateDir, 0o755));
  assert.throws(() => fs.readdirSync(stateDir), { code: "EACCES" }, "the folder cannot be listed");
  assert.ok(composeConstitution({ chain: true, design: false }, repo).includes(OVERRIDE), "the primary checkout is served the override");
  assert.equal(loadExemptions(repo)?.count, 1, "the primary checkout lists the exemption");

  const { res, lane, inLane } = start(repo);
  assert.equal(res.status, 0, res.stderr);
  assert.ok(fs.existsSync(inLane(FRAGMENT)), `the lane has no .current/${FRAGMENT}; stdout: ${res.stdout} stderr: ${res.stderr}`);
  assert.equal(fs.readFileSync(inLane(FRAGMENT), "utf-8"), OVERRIDE);
  assert.ok(composeConstitution({ chain: true, design: false }, lane).includes(OVERRIDE), "the lane is served the override");
  assert.equal(loadExemptions(lane)?.count, 1, "the lane lists the exemption");
});

test("S9: a .current that is a plain file does not stop the start of a lane", () => {
  const repo = makeRepo({ exclude: ["/.current"] });
  writeFile(path.join(repo, ".current"), "not a folder\n");
  const { res, lane } = start(repo);
  assert.equal(res.status, 0, res.stderr);
  assert.equal(fs.readFileSync(path.join(lane, "README.md"), "utf-8"), "x\n", "the lane is checked out");
  assert.equal(git(lane, ["rev-parse", "--is-inside-work-tree"]).trim(), "true", "the lane is a worktree");
});
