// Coded by @qa-engineer
// Tests (T-E622-03) for docs/tickets/E622.md S5, S6 and S9 (specs/e622-spec-workshop-design-export.md, change 13):
// `agc feature start` checks, at the base commit, that every open ticket naming a design file has that file on
// the base, and refuses, creating nothing, when one is missing.
// WHY: a lane is a worktree of the base; a design file that is only in the primary checkout (or nowhere) is
// invisible to the lane, so its roles would build a design surface from nothing. The check reads the base commit,
// not the working tree, covers every open ticket (a lane may hold several), skips `design: ignored`, done tickets
// and `"knowledge": "local"` (where design files are never committed), and never stops a lane on a ticket file it
// cannot parse (R94). When it passes it prints nothing, so start's output is unchanged.
// Every scratch repo lives under os.tmpdir() with a local git identity and is removed in the `after` hook. Every
// title starts with its scenario id.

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
      // best effort
    }
  }
});

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8" });
const branchExists = (repo, branch) =>
  spawnSync("git", ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`], { cwd: repo }).status === 0;
const worktreeCount = (repo) => git(repo, ["worktree", "list", "--porcelain"]).split("\n").filter((l) => l.startsWith("worktree ")).length;

// A valid ticket file (passes the ticket checker's field and scenario rules) with the given status and design.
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
// A ticket file whose field block cannot be parsed: the YAML flow sequence never closes.
const UNPARSEABLE = "---\nid: E701\ntitle: [unclosed\nstatus: not started\n---\n\n## Scenarios\n";

/**
 * A primary repo on local `main` whose base commit holds docs/tickets/E700.md and the given extra files.
 * `uncommitted` files are written to the working tree after the commit; `config` is written to
 * .current/.config.json (untracked, as `agc init` leaves it).
 */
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
  // An empty node_modules keeps start's no-node_modules warning off stderr (the e205 / e291 precedent); git does
  // not list an empty directory.
  fs.mkdirSync(path.join(repo, "node_modules"));
  for (const [rel, body] of Object.entries(uncommitted)) write(rel, body);
  if (config) write(".current/.config.json", JSON.stringify(config, null, 2) + "\n");
  return repo;
}

// The slug names another ticket (e702): the check covers every open ticket, not only the lane's own.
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
// Any line the design-file check could print.
const CHECK_LINE = /design\/demo\.md|not on the base|could not be parsed|design file was not checked/;

// ---------------------------------------------------------------------------------------------------------------
// S5
// ---------------------------------------------------------------------------------------------------------------

test("S5: agc feature start exits 1, names the open ticket and its design file on the first line, and creates nothing when the design file is not in the base commit", async (t) => {
  // WHY: an uncommitted design file in the primary checkout is not in the worktree git creates from the base, so
  // the check must read the base commit; any refusal must come before the branch and worktree exist.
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

// ---------------------------------------------------------------------------------------------------------------
// S6
// ---------------------------------------------------------------------------------------------------------------

test("S6: agc feature start creates the lane with unchanged output when the design file is on the base, the ticket is done, the ticket says design: ignored, or knowledge is local", async (t) => {
  // WHY: the check must not stop a lane that has nothing to check, and a passing check prints nothing, so start's
  // existing output contract (empty stderr, `lane: <id>` last) holds.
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

// ---------------------------------------------------------------------------------------------------------------
// S9
// ---------------------------------------------------------------------------------------------------------------

test("S9: agc feature start creates the lane and prints exactly one warning naming a ticket file it cannot parse at the base", () => {
  // WHY (R94): one malformed ticket file must not block every lane of the repository; the warning tells the human
  // which design file went unchecked.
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
