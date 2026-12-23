import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

const git = (cwd, args, env = process.env) =>
  execFileSync("git", args, { cwd, encoding: "utf-8", env, stdio: ["ignore", "pipe", "pipe"] }).trim();
const writeFile = (abs, content) => {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};
const writeAll = (root, files) => {
  for (const [rel, body] of Object.entries(files)) writeFile(path.join(root, rel), body);
};

function repo(tracked, untracked = {}) {
  const root = mkTmp("e541-repo-");
  git(root, ["-c", "init.defaultBranch=main", "init", "-q"]);
  git(root, ["config", "user.email", "a@b.c"]);
  git(root, ["config", "user.name", "t"]);
  git(root, ["config", "commit.gpgsign", "false"]);
  writeAll(root, tracked);
  git(root, ["add", "-A"]);
  git(root, ["commit", "-qm", "base"]);
  writeAll(root, untracked);
  return root;
}

function noGitEntryAbove(dir) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, ".git"))) return false;
    if (path.dirname(d) === d) return true;
  }
}

function fanout(args, { cwd = ROOT, env = process.env } = {}) {
  const r = spawnSync(process.execPath, [FANOUT, ...args], { cwd, encoding: "utf-8", env });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, lines: r.stdout.split("\n") };
}
const show = (r) => `\n--- stdout ---\n${r.stdout}--- stderr ---\n${r.stderr}`;
const firstErr = (r) => r.stderr.split("\n")[0];

function gitShim() {
  const shimDir = mkTmp("e541-shim-");
  const log = path.join(shimDir, "git-calls.log");
  const realGit = execFileSync("git", ["--exec-path"], { encoding: "utf-8" }).trim();
  writeFile(path.join(shimDir, "git"), `#!/bin/sh\necho "$@" >> '${log}'\nexec '${path.join(realGit, "git")}' "$@"\n`);
  fs.chmodSync(path.join(shimDir, "git"), 0o755);
  const env = { ...process.env, PATH: `${shimDir}${path.delimiter}${process.env.PATH}` };
  const probe = spawnSync("git", ["--version"], { encoding: "utf-8", env });
  assert.equal(probe.status, 0, probe.stderr);
  assert.match(fs.readFileSync(log, "utf-8"), /--version/, "fixture sanity: the shim logs git calls");
  fs.rmSync(log);
  return { env, calls: () => (fs.existsSync(log) ? fs.readFileSync(log, "utf-8") : "") };
}

const BT = "`";
const q = (s) => BT + s + BT;
const HEADER = ["lane", "票", "branch", "worktree", "擁有", "禁止", "範圍切線", "相依", "波次"];
const rowOf = (cells) => `| ${cells.join(" | ")} |`;

function manifest(lanes) {
  return [
    "# Fan-out: e541 extensionless root path fixture (in-test)",
    "base: abc1234    integration branch: integ/e541-fixture",
    "mailbox: ../lanes/_mailbox",
    "",
    "## Lanes",
    rowOf(HEADER),
    `|${"---|".repeat(HEADER.length)}`,
    ...lanes.map((l) =>
      rowOf([l.lane, l.tickets, `feat/${l.lane}-fixture`, `../lanes/${l.lane}`, l.owned, l.forbidden ?? q("src/zz-forbidden.ts"), "做：x　不做：y", "無", String(l.wave ?? 1)]),
    ),
    "",
    "## Dispatch pins",
    `- ${lanes.map((l) => l.lane).join("、")}：無 pin。`,
    "",
    "## Decisions",
    "| 日期 | 裁決者 | 內容 | 出處 |",
    "|---|---|---|---|",
    "| 2026-12-07 | 人類 | 核准本清單 | 整合者 session |",
    "",
  ].join("\n");
}

const ticket = (id, allowed) =>
  [
    "---",
    `id: ${id}`,
    `title: Fixture ticket ${id}`,
    "priority: P2",
    "depends on: []",
    `allowed paths: [${allowed}]`,
    "needs device or person: no",
    "status: not started",
    "source:",
    "---",
    "",
    "## Scenarios",
    "",
    `### S1 — ${id} works`,
    "",
    "- Given the fixture",
    `- When ${id} runs`,
    `- Then ${id} works`,
    "- Verification: automated test",
    "",
  ].join("\n");

const spec = (touches) =>
  [
    "# la spec",
    "",
    "## Cut",
    "",
    "| id | desc | depends_on | est. files | touches |",
    "|---|---|---|---|---|",
    `| T-TL-01 | x | none | 1 | ${touches} |`,
    "",
  ].join("\n");

const MANIFEST_REL = "specs/fanout-e541.md";
const SPEC_REL = "specs/la-spec.md";

const cut = (cwd, env = process.env) => fanout(["check", "--cut", MANIFEST_REL, "la", SPEC_REL], { cwd, env });
const NOT_PATH_TOKEN =
  "is not a repo path token (a path with a / or a file extension, or the name of a file tracked at the repository root; no :line, #anchor, spaces, backslashes or non-ASCII) — write the file path alone, or move prose to desc";
const cutSummary = (r) => r.lines.find((l) => l.startsWith("fanout check --cut: "));

test("S1 — waves reports OWNED_OUTSIDE_ALLOWED for an owned tracked root Dockerfile outside the allowed paths", () => {
  const text = manifest([{ lane: "ld", tickets: "TD", owned: `${q("Dockerfile")}、${q("src/d.ts")}` }]);
  const table = "## Wave table\n\n| wave | ticket | depends on |\n|---|---|---|\n| 1 | TD | — |\n";
  const run = (allowed) => {
    const prim = repo({
      Dockerfile: "FROM scratch\n",
      "src/d.ts": "d\n",
      "docs/tickets/td.md": ticket("TD", allowed),
      [MANIFEST_REL]: text,
      "specs/wave-table.md": table,
    });
    return fanout(["waves", path.join(prim, MANIFEST_REL), path.join(prim, "specs/wave-table.md"), "--primary", prim]);
  };
  const outside = run("src/d.ts");
  assert.equal(outside.status, 1, `allowed paths lack Dockerfile: exit 1${show(outside)}`);
  assert.deepEqual(
    outside.lines.filter((l) => l.startsWith("FAIL  ")),
    ["FAIL  OWNED_OUTSIDE_ALLOWED: lane ld: 擁有 token Dockerfile is not inside the allowed paths of TD"],
    `one FAIL line naming Dockerfile${show(outside)}`,
  );
  const inside = run("src/d.ts, Dockerfile");
  assert.equal(inside.status, 0, `Dockerfile in the allowed paths: exit 0${show(inside)}`);
  assert.ok(!inside.stdout.includes("FAIL  "), `no FAIL line${show(inside)}`);
});

test("S2 — check --cut accepts a cut touching an owned tracked root Dockerfile and counts it in bounds", () => {
  const text = manifest([{ lane: "la", tickets: "TL", owned: `${q("Dockerfile")}、${q("src/a.ts")}` }]);
  const root = repo({
    Dockerfile: "FROM scratch\n",
    "src/a.ts": "a\n",
    [MANIFEST_REL]: text,
    [SPEC_REL]: spec(`${q("Dockerfile")}、${q("src/a.ts")}`),
  });
  const r = cut(root);
  assert.ok(!r.stderr.includes("CUT_TOUCHES_MALFORMED_PATH"), `Dockerfile is not refused as malformed${show(r)}`);
  assert.equal(r.status, 0, `exit 0${show(r)}`);
  assert.deepEqual(r.lines.filter((l) => l.startsWith("OUT  ")), [], `no OUT line${show(r)}`);
  assert.equal(cutSummary(r), "fanout check --cut: la — 1 ticket(s), 2 token(s), 0 out of bounds", show(r));
});

function laneRepo(manifestText, changed) {
  const root = repo({ Dockerfile: "FROM scratch\n", "src/a.ts": "a\n", "README.md": "r\n" });
  git(root, ["checkout", "-qb", "feat/la-fixture"]);
  writeAll(root, changed);
  git(root, ["add", "-A"]);
  git(root, ["commit", "-qm", "lane work"]);
  const m = path.join(mkTmp("e541-manifest-"), "fanout-e541.md");
  fs.writeFileSync(m, manifestText);
  return { root, m };
}

test("S3 — check does not report an owned tracked root Dockerfile changed on the lane branch as out of bounds", () => {
  const text = manifest([{ lane: "la", tickets: "TL", owned: `${q("Dockerfile")}、${q("src/a.ts")}` }]);
  const { root, m } = laneRepo(text, { Dockerfile: "FROM alpine\n", "src/a.ts": "a2\n" });
  const r = fanout(["check", m, "la", "--base", "main", "--repo", root]);
  assert.equal(r.status, 0, `exit 0${show(r)}`);
  assert.ok(!r.lines.some((l) => l.startsWith("OUT  ")), `no OUT line (Dockerfile in bounds)${show(r)}`);
  assert.ok(r.lines.includes("fanout check: la — 2 file(s) changed, 0 out of bounds"), show(r));
});

test("S4 — PROMPT_REGISTRY, an untracked LICENSE and a tracked directory scripts stay prose in owned cells and cuts", async (t) => {
  const owned = `${q("PROMPT_REGISTRY")}、${q("LICENSE")}、${q("scripts")}、${q("src/a.ts")}`;
  const text = manifest([{ lane: "la", tickets: "TL", owned }]);
  const files = { Dockerfile: "FROM scratch\n", "src/a.ts": "a\n", "scripts/run.sh": "echo\n", [MANIFEST_REL]: text };
  const untracked = { LICENSE: "MIT\n" };

  await t.test("fixture sanity: LICENSE is on disk but not tracked; scripts is a tracked directory", () => {
    const root = repo(files, untracked);
    assert.ok(fs.existsSync(path.join(root, "LICENSE")));
    assert.equal(git(root, ["ls-files", "LICENSE"]), "");
    assert.equal(git(root, ["ls-files", "scripts"]), "scripts/run.sh");
  });

  await t.test("validate accepts the manifest (no error)", () => {
    const root = repo(files, untracked);
    const r = fanout(["validate", path.join(root, MANIFEST_REL)]);
    assert.equal(r.status, 0, show(r));
  });

  await t.test("check counts only src/a.ts as owned", () => {
    const { root, m } = laneRepo(text, { "src/a.ts": "a2\n" });
    writeAll(root, untracked);
    const r = fanout(["check", m, "la", "--base", "main", "--repo", root]);
    assert.equal(r.status, 0, show(r));
    assert.ok(r.lines.includes("owned (from 擁有): src/a.ts"), `owned line lists only src/a.ts${show(r)}`);
  });

  await t.test("a cut touching any of the three is refused with CUT_TOUCHES_MALFORMED_PATH", () => {
    for (const span of ["PROMPT_REGISTRY", "LICENSE", "scripts"]) {
      const root = repo({ ...files, [SPEC_REL]: spec(`${q("src/a.ts")}、${q(span)}`) }, untracked);
      const r = cut(root);
      assert.equal(r.status, 2, `${span}: exit 2${show(r)}`);
      assert.ok(firstErr(r).startsWith("fanout: error: CUT_TOUCHES_MALFORMED_PATH:"), `${span}: ${firstErr(r)}`);
    }
  });
});

test("S6 — a forbidden cell listing a tracked root Dockerfile puts it in the lane's forbidden set", () => {
  const text = manifest([{ lane: "la", tickets: "TL", owned: q("src/a.ts"), forbidden: `${q("Dockerfile")}、${q("src/zz-forbidden.ts")}` }]);
  const { root, m } = laneRepo(text, { Dockerfile: "FROM alpine\n", "src/a.ts": "a2\n" });
  const r = fanout(["check", m, "la", "--base", "main", "--repo", root]);
  assert.equal(r.status, 1, `Dockerfile changed outside the owned set: exit 1${show(r)}`);
  assert.deepEqual(r.lines.filter((l) => l.startsWith("OUT  ")), ["OUT  Dockerfile  (禁止: Dockerfile)"], show(r));
});

test("S5 — `.`, `..` and a non-ASCII span stay CUT_TOUCHES_MALFORMED_PATH in and outside a git working tree", async (t) => {
  const text = manifest([{ lane: "la", tickets: "TL", owned: q("src/a.ts") }]);
  const spans = [".", "..", "Dockérfile", "tools／registry"];
  const check = (root, span, env) => {
    const r = cut(root, env);
    assert.equal(r.status, 2, `${span}: exit 2${show(r)}`);
    assert.ok(firstErr(r).startsWith("fanout: error: CUT_TOUCHES_MALFORMED_PATH:"), `${span}: ${firstErr(r)}`);
    return r;
  };

  await t.test("the refusal carries the Copy / Strings cut.malformed.notPathToken text", () => {
    const d = mkTmp("e541-copy-");
    writeAll(d, { [MANIFEST_REL]: text, [SPEC_REL]: spec(`${q("src/a.ts")}、${q("..")}`) });
    const r = check(d, "..");
    assert.ok(firstErr(r).endsWith(`touches span ".." ${NOT_PATH_TOKEN}`), `${firstErr(r)}`);
  });

  await t.test("not a git repository", () => {
    for (const span of spans) {
      const d = mkTmp("e541-nogit-");
      assert.ok(noGitEntryAbove(d), "fixture sanity: no .git entry above the temp dir");
      writeAll(d, { Dockerfile: "FROM scratch\n", "src/a.ts": "a\n", [MANIFEST_REL]: text, [SPEC_REL]: spec(`${q("src/a.ts")}、${q(span)}`) });
      check(d, span);
    }
  });

  await t.test("a git working tree tracking root Dockerfile (and no bare candidate span, so no git command)", () => {
    for (const span of spans) {
      const root = repo({ Dockerfile: "FROM scratch\n", "src/a.ts": "a\n", [MANIFEST_REL]: text, [SPEC_REL]: spec(`${q("src/a.ts")}、${q(span)}`) });
      const shim = gitShim();
      check(root, span, shim.env);
      assert.equal(shim.calls(), "", `${span}: no git command`);
    }
  });
});
