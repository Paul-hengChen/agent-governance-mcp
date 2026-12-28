import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join("scripts", "check-dist.mjs");
const TIMEOUT = 60_000;
const ENV = { ...process.env, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_NOSYSTEM: "1" };

const FAILED =
  "check:dist — FAILED: run npm run build and commit dist/; remove a built file whose source is gone";
const COULD_NOT_RUN = "check:dist: could not run: ";
const OK_8 = "check:dist — OK (8 file(s))\n";

const built = (stem) => [".js", ".js.map", ".d.ts", ".d.ts.map"].map((end) => `dist/${stem}${end}`);

const TRACKED = ["a.ts", "tools/b.ts", ...built("a"), ...built("tools/b")];

function mkTemp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e733-check-dist-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function git(root, ...args) {
  return execFileSync("git", args, { cwd: root, env: ENV, encoding: "utf8", timeout: TIMEOUT });
}

function write(root, rel, content) {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), content);
}

function commit(root) {
  git(root, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", "state");
}

function mkRepo(t) {
  const root = mkTemp(t);
  fs.mkdirSync(path.join(root, "scripts"));
  fs.copyFileSync(path.join(ROOT, SCRIPT), path.join(root, SCRIPT));
  for (const rel of TRACKED) write(root, rel, `content of ${rel}\n`);
  git(root, "init", "-q");
  git(root, "add", "-A");
  commit(root);
  return root;
}

function run(root, cwd = root, env = ENV) {
  return spawnSync(process.execPath, [path.join(root, SCRIPT)], {
    cwd,
    env,
    encoding: "utf8",
    timeout: TIMEOUT,
  });
}

function assertPasses(result, label) {
  assert.deepEqual(
    { status: result.status, stdout: result.stdout, stderr: result.stderr },
    { status: 0, stdout: OK_8, stderr: "" },
    label,
  );
}

function assertCouldNotRun(result, reason, label) {
  assert.deepEqual({ status: result.status, stdout: result.stdout }, { status: 2, stdout: "" }, `${label}; stderr: ${result.stderr}`);
  assert.ok(result.stderr.startsWith(COULD_NOT_RUN), `${label}: start of standard error: ${result.stderr}`);
  assert.ok(result.stderr.slice(COULD_NOT_RUN.length).includes(reason), `${label}: the reason: ${result.stderr}`);
  assert.ok(!result.stderr.includes(FAILED), `${label}: no line that tells to build: ${result.stderr}`);
}

function assertFaults(result, faults, label) {
  assert.equal(result.status, 1, `${label}: exit code; stderr: ${result.stderr}`);
  const lines = result.stderr.trimEnd().split("\n");
  assert.equal(lines.at(-1), FAILED, `${label}: last line of standard error`);
  assert.deepEqual(lines.slice(0, -1).sort(), [...faults].sort(), `${label}: one line for each fault`);
  assert.doesNotMatch(result.stdout, /OK/, `${label}: no OK line`);
}

test("S2 check:dist runs scripts/check-dist.mjs and pretest is unchanged", () => {
  const { scripts } = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(scripts["check:dist"], "node scripts/check-dist.mjs");
  assert.equal(scripts.pretest, "npm run build && npm run check:agent-map && npm run check:no-comments");
});

test("S3 a repository whose built output is the tracked one passes, from any working directory", (t) => {
  const root = mkRepo(t);
  assertPasses(run(root), "run in the repository");
  assertPasses(run(root, mkTemp(t)), "run from a directory outside the repository");
  assert.equal(git(root, "status", "--porcelain", "--untracked-files=all"), "", "the check writes nothing");
});

test("S4 a built file that differs, is gone or is not tracked fails the check", (t) => {
  const states = [
    {
      label: "other content on disk",
      change: (root) => write(root, "dist/a.js", "an older build of a\n"),
      faults: ["dist/a.js: differs from the file git tracks"],
    },
    {
      label: "other content on disk, staged and not committed",
      change: (root) => {
        write(root, "dist/a.js", "an older build of a\n");
        git(root, "add", "dist/a.js");
      },
      faults: ["dist/a.js: differs from the file git tracks"],
    },
    {
      label: "not on disk",
      change: (root) => fs.rmSync(path.join(root, "dist/a.js")),
      faults: ["dist/a.js: tracked and not on disk"],
    },
    {
      label: "on disk and not tracked",
      change: (root) => write(root, "dist/c.js", "built from c\n"),
      faults: ["dist/c.js: on disk, not tracked and not ignored"],
    },
    {
      label: "renamed with its source, staged and not committed",
      change: (root) => {
        git(root, "mv", "a.ts", "c.ts");
        for (const rel of built("a")) git(root, "mv", rel, rel.replace("dist/a.", "dist/c."));
      },
      faults: [
        ...built("a").map((rel) => `${rel}: tracked and not on disk`),
        ...built("c").map((rel) => `${rel}: differs from the file git tracks`),
      ],
    },
  ];
  for (const { label, change, faults } of states) {
    const root = mkRepo(t);
    change(root);
    assertFaults(run(root), faults, label);
  }
});

test("S5 a tracked built file without a tracked source fails the check", (t) => {
  const untrackedSource = mkRepo(t);
  git(untrackedSource, "rm", "-q", "--cached", "tools/b.ts");
  commit(untrackedSource);
  assert.ok(fs.existsSync(path.join(untrackedSource, "tools/b.ts")), "the source is still on disk");
  assertFaults(
    run(untrackedSource),
    built("tools/b").map((rel) => `${rel}: has no source file that git tracks`),
    "tools/b.ts is no longer tracked",
  );

  const otherEnding = mkRepo(t);
  write(otherEnding, "dist/notes.txt", "notes\n");
  git(otherEnding, "add", "dist/notes.txt");
  commit(otherEnding);
  assertFaults(
    run(otherEnding),
    ["dist/notes.txt: has no source file that git tracks"],
    "dist/notes.txt is tracked",
  );
});

test("S9 a file under dist/ that git ignores is not a fault", (t) => {
  const root = mkRepo(t);
  write(root, ".gitignore", "dist/local.log\n");
  git(root, "add", ".gitignore");
  commit(root);
  write(root, "dist/local.log", "log\n");
  assertPasses(run(root), "dist/local.log is ignored");
});

test("S10 each untracked file in a new folder under dist/ is named, also when git is set to hide untracked files", (t) => {
  const root = mkRepo(t);
  git(root, "config", "status.showUntrackedFiles", "no");
  write(root, "dist/new/d.js", "built from d\n");
  write(root, "dist/new/d.js.map", "map of d\n");
  assertFaults(
    run(root),
    ["dist/new/d.js", "dist/new/d.js.map"].map((rel) => `${rel}: on disk, not tracked and not ignored`),
    "a new folder of built files",
  );
});

test("S11 a change outside dist/ is not a fault", (t) => {
  const root = mkRepo(t);
  write(root, "a.ts", "an edit of a that is not committed\n");
  write(root, "tools/new.ts", "not tracked\n");
  fs.rmSync(path.join(root, "tools/b.ts"));
  assertPasses(run(root), "changes in the sources alone");
});

test("S12 check:dist exits 2 and gives the reason when git cannot be run or refuses", (t) => {
  const noRepository = mkTemp(t);
  fs.mkdirSync(path.join(noRepository, "scripts"));
  fs.copyFileSync(path.join(ROOT, SCRIPT), path.join(noRepository, SCRIPT));
  assertCouldNotRun(
    run(noRepository, noRepository, { ...ENV, LC_ALL: "C" }),
    "not a git repository",
    "the folder is in no git repository",
  );

  const root = mkRepo(t);
  assertCouldNotRun(run(root, root, { ...ENV, PATH: mkTemp(t) }), "ENOENT", "no git command can be found");
});
