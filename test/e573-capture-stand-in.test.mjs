import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GOLDEN_REL = path.join("test", "fixtures", "compose-golden");
const GOLDEN_DIR = path.join(ROOT, GOLDEN_REL);
const SCRIPT_REL = path.join("scripts", "capture-constitution-golden.mjs");
const STAND_IN = "<AGC_INSTALL_ROOT>";

const TMP_LINKED = fs.mkdtempSync(path.join(os.tmpdir(), "e573-capture-"));
const TMP = fs.realpathSync(TMP_LINKED);
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const COPY = path.join(TMP, "checkout-real");
const LINK = path.join(TMP, "checkout-link");
const OUT_DIR = path.join(COPY, GOLDEN_REL);

const FORBIDDEN_ROOTS = [...new Set([
  COPY,
  LINK,
  path.join(TMP_LINKED, "checkout-real"),
  path.join(TMP_LINKED, "checkout-link"),
])];

let run;
const committed = fs.readdirSync(GOLDEN_DIR).filter((f) => f.endsWith(".txt")).sort();

before(() => {
  fs.mkdirSync(COPY, { recursive: true });
  for (const d of ["dist", "content", "bin"]) {
    fs.cpSync(path.join(ROOT, d), path.join(COPY, d), { recursive: true });
  }
  fs.mkdirSync(path.join(COPY, "scripts"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, SCRIPT_REL), path.join(COPY, SCRIPT_REL));
  fs.copyFileSync(path.join(ROOT, "package.json"), path.join(COPY, "package.json"));
  fs.symlinkSync(fs.realpathSync(path.join(ROOT, "node_modules")), path.join(COPY, "node_modules"), "dir");
  fs.cpSync(GOLDEN_DIR, OUT_DIR, { recursive: true });
  fs.symlinkSync(COPY, LINK, "dir");
  assert.notEqual(fs.realpathSync(LINK), LINK, "sanity: the checkout is reached through a path whose realpath differs");

  run = spawnSync(process.execPath, [path.join(LINK, SCRIPT_REL)], {
    cwd: LINK,
    encoding: "utf8",
    env: Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== "AGC_DEFAULT_SKILL")),
  });
});

function readWritten(file) {
  return fs.readFileSync(path.join(OUT_DIR, file), "utf-8");
}

test("S2: a capture run through a symlinked checkout writes <AGC_INSTALL_ROOT> where the root was and no absolute path of the checkout", () => {
  assert.equal(run.status, 0, `capture script failed:\n${run.stderr}`);
  assert.ok(committed.length > 0, "sanity: committed goldens exist");
  let withStandIn = 0;
  for (const file of committed) {
    const text = readWritten(file);
    for (const r of FORBIDDEN_ROOTS) {
      assert.ok(!text.includes(r), `${file} holds the absolute checkout path ${r}`);
    }
    const want = fs.readFileSync(path.join(GOLDEN_DIR, file), "utf-8").split(STAND_IN).length - 1;
    const got = text.split(STAND_IN).length - 1;
    assert.equal(got, want, `${file}: expected ${want} <AGC_INSTALL_ROOT> stand-in(s) where the root was, found ${got}`);
    withStandIn += got > 0 ? 1 : 0;
  }
  assert.ok(withStandIn > 0, "sanity: at least one fixture carries the install root (the build-full-* goldens)");
});

test("S1: a capture on a scratch copy of the checkout leaves every committed golden byte-identical", () => {
  assert.equal(run.status, 0, `capture script failed:\n${run.stderr}`);
  const recaptured = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith(".txt")).sort();
  assert.deepEqual(recaptured, committed, "the capture writes exactly the committed golden set");
  const differing = committed.filter(
    (f) => !readWritten(f).length || readWritten(f) !== fs.readFileSync(path.join(GOLDEN_DIR, f), "utf-8"),
  );
  assert.deepEqual(differing, [], `recaptured goldens differ from the committed ones: ${differing.join(", ")}`);
});
