import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const dir of TMP_DIRS) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
    }
  }
});

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8" });
const branchExists = (repo, branch) =>
  spawnSync("git", ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`], { cwd: repo }).status === 0;
const worktreeCount = (repo) => git(repo, ["worktree", "list", "--porcelain"]).split("\n").filter((l) => l.startsWith("worktree ")).length;

function ticket(id, { status = "not started", design = "" } = {}) {
  return [
    "---",
    `id: ${id}`,
    "title: A demo ticket for the design-file check",
    "priority: P2",
    "depends on: []",
    "allowed paths: [src/demo.txt]",
    "needs device or person: no",
    `status: ${status}`,
    "source:",
    `design:${design ? ` ${design}` : ""}`,
    "---",
    "",
    "## Context",
    "",
    "A fixture.",
    "",
    "## Scenarios",
    "",
    "### S1 — The demo works",
    "",
    "- Given a fixture",
    "- When it runs",
    "- Then it works",
    "- Verification: automated test",
    "",
    "## Added during build",
    "",
  ].join("\n");
}

const DESIGN_REL = "design/demo.md";
const DESIGN_BODY = "# demo design\n";
const UNPARSEABLE = "---\nid: E701\ntitle: [unclosed\nstatus: not started\n---\n\n## Scenarios\n";

function makeRepo(prefix, { ticketOpts = {}, committed = {}, uncommitted = {}, config } = {}) {
  const repo = mkTmp(prefix);
  git(repo, ["init", "-q", "-b", "main"]);
  git(repo, ["config", "user.email", "qa@example.com"]);
  git(repo, ["config", "user.name", "QA Sentinel"]);
  git(repo, ["config", "commit.gpgsign", "false"]);
  const write = (rel, body) => {
    fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
    fs.writeFileSync(path.join(repo, rel), body);
  };
  write("README.md", "# scratch fixture\n");
  write("docs/tickets/E700.md", ticket("E700", { design: DESIGN_REL, ...ticketOpts }));
  for (const [rel, body] of Object.entries(committed)) write(rel, body);
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "-m", "init"]);
  fs.mkdirSync(path.join(repo, "node_modules"));
  for (const [rel, body] of Object.entries(uncommitted)) write(rel, body);
  if (config) write(".current/.config.json", JSON.stringify(config, null, 2) + "\n");
  return repo;
}

const SLUG = "e702-demo-lane";
const LANE = "e702";

function start(repo) {
  const lanePath = path.join(mkTmp("e622-lane-"), LANE);
  const r = spawnSync(process.execPath, [AGC_INIT, "feature", "start", SLUG, "--path", lanePath], { cwd: repo, encoding: "utf-8" });
  return { ...r, lanePath };
}
function cleanup(repo, lanePath) {
  spawnSync("git", ["worktree", "remove", "--force", lanePath], { cwd: repo });
}
const lastLine = (s) => s.trim().split("\n").pop();
const CHECK_LINE = /design\/demo\.md|not on the base|could not be parsed|design file was not checked/;

test("S5: agc feature start exits 1, names the open ticket and its design file on the first line, and creates nothing when the design file is not in the base commit", async (t) => {
  const variants = [
    ["absent", {}],
    ["present only as an uncommitted file in the primary checkout", { uncommitted: { [DESIGN_REL]: DESIGN_BODY } }],
  ];
  for (const [label, opts] of variants) {
    await t.test(`S5: design/demo.md ${label}`, () => {
      const repo = makeRepo("e622-s5-", opts);
      const before = worktreeCount(repo);
      const r = start(repo);
      try {
        assert.equal(r.status, 1, `exit 1; stdout=${r.stdout} stderr=${r.stderr}`);
        const first = r.stderr.split("\n")[0];
        assert.ok(first.includes("E700") && first.includes(DESIGN_REL), `the first stderr line names E700 and ${DESIGN_REL}: ${JSON.stringify(first)}`);
        assert.match(r.stderr, /— nothing created/, "the message ends '— nothing created'");
        assert.ok(!branchExists(repo, `feat/${SLUG}`), "no branch created");
        assert.ok(!fs.existsSync(r.lanePath), "no lane path created");
        assert.equal(worktreeCount(repo), before, "no worktree registered");
        assert.ok(!fs.existsSync(path.join(repo, ".current", LANE)), "no lane .current/ directory in the primary checkout");
        assert.ok(!r.stdout.includes(`lane: ${LANE}`), "no lane line printed");
      } finally {
        cleanup(repo, r.lanePath);
      }
    });
  }
});

test("S6: agc feature start creates the lane with unchanged output when the design file is on the base, the ticket is done, the ticket says design: ignored, or knowledge is local", async (t) => {
  const variants = [
    ["design/demo.md committed on the base", { committed: { [DESIGN_REL]: DESIGN_BODY } }, true],
    ["the ticket is status: done", { ticketOpts: { status: "done" } }, true],
    ["the ticket is design: ignored", { ticketOpts: { design: "ignored" } }, true],
    ["the file is missing and knowledge is local", { config: { artifacts: "local", knowledge: "local" } }, false],
  ];
  for (const [label, opts, emptyStderr] of variants) {
    await t.test(`S6: ${label}`, () => {
      const repo = makeRepo("e622-s6-", opts);
      const r = start(repo);
      try {
        assert.equal(r.status, 0, `exit 0; stdout=${r.stdout} stderr=${r.stderr}`);
        assert.ok(branchExists(repo, `feat/${SLUG}`), "the branch exists");
        assert.ok(fs.existsSync(r.lanePath), "the lane worktree exists");
        assert.equal(lastLine(r.stdout), `lane: ${LANE}`, "the last stdout line is the lane id");
        for (const l of `${r.stdout}\n${r.stderr}`.split("\n")) assert.ok(!CHECK_LINE.test(l), `no design-file check line: ${l}`);
        if (emptyStderr) assert.equal(r.stderr, "", "stderr is empty");
      } finally {
        cleanup(repo, r.lanePath);
      }
    });
  }
});

test("S9: agc feature start creates the lane and prints exactly one warning naming a ticket file it cannot parse at the base", () => {
  const repo = makeRepo("e622-s9-", { committed: { [DESIGN_REL]: DESIGN_BODY, "docs/tickets/E701.md": UNPARSEABLE } });
  const r = start(repo);
  try {
    assert.equal(r.status, 0, `exit 0; stdout=${r.stdout} stderr=${r.stderr}`);
    assert.ok(fs.existsSync(r.lanePath), "the lane worktree exists");
    assert.equal(lastLine(r.stdout), `lane: ${LANE}`, "the last stdout line is the lane id");
    const lines = r.stderr.split("\n").filter((l) => l !== "");
    assert.equal(lines.length, 1, `exactly one stderr line: ${JSON.stringify(r.stderr)}`);
    assert.ok(lines[0].startsWith("warning: docs/tickets/E701.md at "), `the warning names the path: ${lines[0]}`);
    assert.ok(lines[0].endsWith(" could not be parsed; its design file was not checked"), `the warning's wording: ${lines[0]}`);
  } finally {
    cleanup(repo, r.lanePath);
  }
});
