// Coded by @qa-engineer
// Tests (T-E573-01) for docs/tickets/E573.md S1-S2 (specs/e573-capture-stand-in.md): the compose golden capture
// script writes the install-root stand-in itself.
// WHY: buildPromptForRole fills `<agc install>` with the serving checkout's absolute root, so a raw capture writes
// a machine-local path into the four build-full-*.txt goldens, where the committed goldens (and
// test/compose-equivalence.test.mjs's comparison) hold the fixed stand-in `<AGC_INSTALL_ROOT>`. The contract: the
// script replaces every spelling of the checkout root (the path it was reached by AND its realpath) before it
// writes any fixture, so a capture in any checkout changes no golden unless content changed.
// Fixture: the script always writes into its own checkout's test/fixtures/compose-golden/, so it is run on a
// scratch copy under os.tmpdir() reached through a symlink this test creates itself (a Linux CI temp dir is not a
// symlink; Node resolves the main script's real path, so the realpath form is the one that reaches the text).
// The committed goldens are never written. Cleanup uses fs.rmSync only (Constitution §6).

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

// The scratch base as os.tmpdir() spells it (on macOS a symlink into /private) and as its realpath.
const TMP_LINKED = fs.mkdtempSync(path.join(os.tmpdir(), "e573-capture-"));
const TMP = fs.realpathSync(TMP_LINKED);
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const COPY = path.join(TMP, "checkout-real"); // the scratch checkout (a realpath)
const LINK = path.join(TMP, "checkout-link"); // our own symlink to it: the path the script is reached by
const OUT_DIR = path.join(COPY, GOLDEN_REL);

// Every absolute spelling of the scratch checkout that must never land in a fixture.
const FORBIDDEN_ROOTS = [...new Set([
  COPY,
  LINK,
  path.join(TMP_LINKED, "checkout-real"),
  path.join(TMP_LINKED, "checkout-link"),
])];

let run; // spawnSync result of the one capture run both scenarios read
const committed = fs.readdirSync(GOLDEN_DIR).filter((f) => f.endsWith(".txt")).sort();

before(() => {
  // What the script reads: dist/ (its imports), content/ (fragments), bin/agent-governance-context.mjs (hook
  // captures), package.json (module type), node_modules (dist's dependencies), and the golden dir (its
  // completeness guard lists the .txt files there). The committed goldens are copied in so the guard holds and
  // so S1 can compare the recapture with them; the copy is the only thing the script writes.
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

// ---------------------------------------------------------------------------------------------------------------
// S2 — the realpath form of the root is replaced too
// ---------------------------------------------------------------------------------------------------------------

test("S2: a capture run through a symlinked checkout writes <AGC_INSTALL_ROOT> where the root was and no absolute path of the checkout", () => {
  // WHY: the root reaches the composed text in its realpath form (Node resolves the main script's real path), so
  // replacing only the path the script was reached by leaves the realpath in the golden; both must go, and the
  // stand-in must sit where the root was (the chain-mode Manifest-tier line of the build-full-* goldens).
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

// ---------------------------------------------------------------------------------------------------------------
// S1 — a capture changes no golden (scratch-copy mirror of the ticket's command verification)
// ---------------------------------------------------------------------------------------------------------------

test("S1: a capture on a scratch copy of the checkout leaves every committed golden byte-identical", () => {
  // WHY: the ticket's own verification is `npm run build && node scripts/capture-constitution-golden.mjs &&
  // git diff --exit-code -- test/fixtures/compose-golden/`, which mutates tracked files and so cannot run inside
  // the suite. The same capture run S2 reads compares here against the committed goldens instead: a capture whose
  // content is unchanged must reproduce every golden byte for byte, in whatever checkout it runs.
  assert.equal(run.status, 0, `capture script failed:\n${run.stderr}`);
  const recaptured = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith(".txt")).sort();
  assert.deepEqual(recaptured, committed, "the capture writes exactly the committed golden set");
  const differing = committed.filter(
    (f) => !readWritten(f).length || readWritten(f) !== fs.readFileSync(path.join(GOLDEN_DIR, f), "utf-8"),
  );
  assert.deepEqual(differing, [], `recaptured goldens differ from the committed ones: ${differing.join(", ")}`);
});
