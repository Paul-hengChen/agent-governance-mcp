import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC = path.join(ROOT, "bin", "agc-init.mjs");
const SCRIPT = path.join(ROOT, "scripts", "conductor.mjs");

const USAGE_LINE = "  conductor        run the conductor's script with the arguments that follow, passed on unchanged";
const loadError = (why) =>
  `agc conductor: cannot load dist/tools/conductor.js from the agc install (${why}) — run \`npm run build\`\n`;

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));

function run(cwd, args) {
  const r = spawnSync(process.execPath, args, { cwd, encoding: "utf-8", env: ENV, timeout: 60000 });
  return { code: r.status, out: r.stdout, err: r.stderr };
}
const agc = (cwd, args) => run(cwd, [AGC, ...args]);
const script = (cwd, args) => run(cwd, [SCRIPT, ...args]);
const dump = (r) => `exit ${r.code}\nstdout:\n${r.out}\nstderr:\n${r.err}`;

function repo() {
  const dir = mkTmp("e724-repo-");
  const r = spawnSync("git", ["init", "-q"], { cwd: dir, encoding: "utf-8", env: ENV });
  assert.equal(r.status, 0, r.stderr);
  return dir;
}

function install() {
  const dir = mkTmp("e724-install-");
  for (const rel of ["bin", "dist", "package.json"]) {
    fs.cpSync(path.join(ROOT, rel), path.join(dir, rel), { recursive: true });
  }
  fs.symlinkSync(fs.realpathSync(path.join(ROOT, "node_modules")), path.join(dir, "node_modules"), "dir");
  return { agc: path.join(dir, "bin", "agc-init.mjs"), conductor: path.join(dir, "dist", "tools", "conductor.js") };
}

test("S1: agc conductor prints what the conductor's script prints for the same arguments and exits with its code", () => {
  const dir = repo();
  const sub = path.join(dir, "sub dir");
  fs.mkdirSync(sub);

  const state = agc(dir, ["conductor", "state"]);
  assert.deepEqual(state, script(dir, ["state"]), "state: same stdout, stderr and exit code as the script");
  assert.equal(state.code, 0, dump(state));
  assert.ok(state.out.includes(path.join(dir, ".git")), `state answers for the repository it was called in\n${dump(state)}`);

  const missing = [
    [dir, "missing.md"],
    [sub, "missing.md"],
    [sub, "no 'such' \"record\" $(x) `y` * é.md"],
    [sub, `${"x".repeat(5000)}.md`],
  ];
  for (const [cwd, record] of missing) {
    const what = `precheck --record ${record.slice(0, 60)}`;
    const r = agc(cwd, ["conductor", "precheck", "--record", record]);
    assert.deepEqual(r, script(cwd, ["precheck", "--record", record]), `${what}: same output and exit code as the script`);
    assert.equal(r.code, 2, `${what}\n${dump(r)}`);
    assert.ok(r.err.includes(`cannot read ${record}: `), `${what}: the argument arrives unchanged\n${dump(r)}`);
    assert.ok(r.err.includes(path.join(cwd, record)), `${what}: the record is looked for in the calling folder\n${dump(r)}`);
  }

  const withEmpty = script(dir, ["state", ""]);
  assert.notDeepEqual(withEmpty, script(dir, ["state"]), "the script answers `state \"\"` and `state` differently, so a dropped argument shows");
  assert.deepEqual(agc(dir, ["conductor", "state", ""]), withEmpty, "an empty argument is not dropped");
});

test("S2: agc conductor reads no argument itself, so the script's own usage answers an empty or unknown command line", () => {
  const dir = repo();
  for (const args of [[], ["--help"]]) {
    const what = `agc conductor ${args.join(" ")}`.trim();
    const r = agc(dir, ["conductor", ...args]);
    assert.equal(r.code, 2, `${what}\n${dump(r)}`);
    assert.equal(r.out, "", `${what}: nothing on stdout\n${dump(r)}`);
    assert.match(r.err, /^usage: node scripts\/conductor\.mjs [^\n]+\n$/, `${what}: the script's usage line and nothing else\n${dump(r)}`);
    assert.equal(r.err, script(dir, args).err, `${what}: the line the script prints`);
  }
});

test("S3: the usage of agc has one conductor entry, and an unknown subcommand still exits 2", () => {
  const dir = mkTmp("e724-usage-");
  for (const [args, code] of [[[], 1], [["no-such-subcommand"], 2]]) {
    const what = `agc ${args.join(" ")}`.trim();
    const r = agc(dir, args);
    assert.equal(r.code, code, `${what}\n${dump(r)}`);
    const lines = r.err.split("\n");
    assert.deepEqual(lines.filter((l) => /^ {2}conductor\b/.test(l)), [USAGE_LINE], `${what}: one conductor entry\n${dump(r)}`);
    const eject = lines.findIndex((l) => l.startsWith("  eject "));
    assert.ok(eject >= 0, `${what}: the eject entry is there\n${dump(r)}`);
    const at = lines.indexOf(USAGE_LINE);
    assert.ok(at > eject, `${what}: the conductor entry comes after the eject entry\n${dump(r)}`);
    assert.doesNotMatch(lines[at + 1], /^ {3,}/, `${what}: the conductor entry does not split another entry\n${dump(r)}`);
  }
});

test("S6: agc conductor prints one line and exits 1 when the conductor's code cannot be loaded", () => {
  const dir = repo();
  const copy = install();
  const state = () => run(dir, [copy.agc, "conductor", "state"]);

  const intact = state();
  assert.equal(intact.code, 0, `the copied install works before its conductor code is broken\n${dump(intact)}`);

  fs.writeFileSync(copy.conductor, 'throw new Error("broken build\\nsecond line");\n');
  assert.deepEqual(state(), { code: 1, out: "", err: loadError("broken build") }, "code that throws while it loads");

  fs.rmSync(copy.conductor);
  const absent = state();
  assert.equal(absent.code, 1, `no conductor code\n${dump(absent)}`);
  assert.equal(absent.out, "", dump(absent));
  assert.match(absent.err, /^agc conductor: cannot load dist\/tools\/conductor\.js from the agc install \([^\n]+\) — run `npm run build`\n$/);
});
