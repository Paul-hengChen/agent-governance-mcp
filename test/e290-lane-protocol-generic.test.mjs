// Coded by @qa-engineer
// Tests (T-E290-02) for specs/e290-lane-protocol-generic.md AC-E290-5, 7, 8, 9.
// WHY: docs/lane-protocol.md is read by every adopter's lanes (E289 points render at the agc install), so it must
// hold only rules true in any repo; this repo's own facts live in docs/lane-protocol-addendum.md, selected by the
// `laneProtocolAddendum` config key. These tests pin that this repo's config names the addendum, this repo's render
// uses the two-layer pointer, and neither file's prose leaks into the dispatch prompt (the prompt points at the
// files, never copies). E526 (R11): the leak tests write their own generic file (temporary install root) and
// addendum (temporary primary) instead of reading the real documents.
// Resident-test hygiene: no fixed sha, no real specs/fanout-*.md; the render uses the frozen e177a fixture.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import { parseManifest, renderPrompt } from "../dist/tools/fanout-manifest.js";
import { loadConfig, getConfigError } from "../dist/tools/config.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AC-E290-5: this repo's config names the addendum, parses clean, schema_version stays 2", () => {
  assert.equal(loadConfig(ROOT).laneProtocolAddendum, "docs/lane-protocol-addendum.md");
  assert.equal(getConfigError(ROOT), null);
  const raw = JSON.parse(read(".current/.config.json"));
  assert.equal(raw.schema_version, 2);
  assert.ok(fs.existsSync(path.join(ROOT, "docs/lane-protocol-addendum.md")), "key target exists (D6)");
});

const TWO_LAYER =
  "先完整讀 docs/lane-protocol.md（agc 通用規則，包括信箱與回報格式）和 docs/lane-protocol-addendum.md（本 repo 的補充規則），再讀 R1 + R2。";
const UNSET_POINTER = "先完整讀 docs/lane-protocol.md（共同規則，包括信箱與回報格式），";

// E526: the render's primary is a temporary copy of this repo's .current/.config.json and the addendum file the
// config names (render only checks that the addendum exists), so the scan in scripts/check-doc-reads.mjs never
// sees a render rooted at the checkout; install root is still this checkout.
function renderHere() {
  const primary = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e290-here-")));
  try {
    fs.mkdirSync(path.join(primary, ".current"));
    fs.copyFileSync(path.join(ROOT, ".current", ".config.json"), path.join(primary, ".current", ".config.json"));
    fs.mkdirSync(path.join(primary, "docs"));
    fs.copyFileSync(path.join(ROOT, "docs", "lane-protocol-addendum.md"), path.join(primary, "docs", "lane-protocol-addendum.md"));
    return renderHereAt(primary);
  } finally {
    fs.rmSync(primary, { recursive: true, force: true });
  }
}
function renderHereAt(primary) {
  const m = parseManifest(read("test/fixtures/e177a/fanout-wave7.md"));
  const r = renderPrompt(m, "e177a", {
    summary: "S", reading: ["R1", "R2"], mailboxRoot: "/m", primary, installRoot: ROOT,
  });
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  return r.prompt;
}

// E469 stand-in convention: render names <agc install>/docs/lane-protocol.md by absolute path (S4); the prompt is
// compared with the install root (this checkout, either spelling) replaced by one fixed stand-in.
const AGC_INSTALL_STAND_IN = "<AGC_INSTALL_ROOT>";
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
const standInInstall = (text) => INSTALL_ROOTS.reduce((t, r) => t.split(r).join(AGC_INSTALL_STAND_IN), text);

test("AC-E290-7: this repo's render carries the two-layer pointer, not the key-unset one", () => {
  const prompt = standInInstall(renderHere());
  const twoLayer = TWO_LAYER.replace("先完整讀 docs/lane-protocol.md", `先完整讀 ${AGC_INSTALL_STAND_IN}/docs/lane-protocol.md`);
  assert.ok(prompt.split("\n").includes(twoLayer), "two-layer pointer line present, generic rules by absolute install path");
  assert.ok(!prompt.includes(UNSET_POINTER), "key-unset pointer absent (relative form)");
  assert.ok(!prompt.includes(UNSET_POINTER.replace("docs/lane-protocol.md", `${AGC_INSTALL_STAND_IN}/docs/lane-protocol.md`)), "key-unset pointer absent (absolute form)");
});

const longLines = (text) => text.split("\n").map((l) => l.trim()).filter((l) => l.length > 20);

// E526: the two lane-protocol files the leak tests write themselves. Short lines (20 chars or fewer) are included
// on purpose, for AC-E290-9's whole-line check.
const FAKE_GENERIC = [
  "# Fake generic rules",
  "",
  "## 1. Fake start",
  "A fake generic rule line that the prompt must never copy.",
  "- fake short rule",
  "Another fake generic rule: report through the lane mailbox.",
  "",
].join("\n");
const FAKE_ADDENDUM = [
  "# Fake addendum",
  "",
  "## §7 fake",
  "A fake repo-only rule line that the prompt must never copy.",
  "- fake repo rule",
  "Another fake repo-only rule: run the repo build before commit.",
  "",
].join("\n");
const ADDENDUM_REL = "docs/fake-addendum.md";

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e290-fake-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;
const freshDir = (label) => {
  const d = path.join(TMP, `${label}-${seq++}`);
  fs.mkdirSync(d, { recursive: true });
  return d;
};

/**
 * Render the frozen e177a fixture against a temporary install root holding FAKE_GENERIC, with a temporary primary
 * whose config sets laneProtocolAddendum to FAKE_ADDENDUM (keySet) or that has no config (key unset).
 */
function renderFake(keySet) {
  const install = freshDir("install");
  fs.mkdirSync(path.join(install, "docs"));
  fs.writeFileSync(path.join(install, "docs", "lane-protocol.md"), FAKE_GENERIC);
  const primary = freshDir("primary");
  if (keySet) {
    fs.mkdirSync(path.join(primary, ".current"));
    fs.writeFileSync(path.join(primary, ".current", ".config.json"), JSON.stringify({ schema_version: 2, laneProtocolAddendum: ADDENDUM_REL }));
    fs.mkdirSync(path.join(primary, "docs"));
    fs.writeFileSync(path.join(primary, ADDENDUM_REL), FAKE_ADDENDUM);
  }
  const m = parseManifest(read("test/fixtures/e177a/fanout-wave7.md"));
  const r = renderPrompt(m, "e177a", {
    summary: "S", reading: ["R1", "R2"], mailboxRoot: "/m", primary, installRoot: install,
  });
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.ok(r.prompt.includes(path.join(install, "docs", "lane-protocol.md")), "the prompt names docs/lane-protocol.md by path");
  if (keySet) assert.ok(r.prompt.includes(ADDENDUM_REL), "the key-set prompt names the addendum by path");
  return r.prompt;
}
/** The lane-protocol files each render points at: key unset → the generic file only; key set → both. */
const CASES = [
  ["key unset", false, [["generic", FAKE_GENERIC]]],
  ["key set", true, [["generic", FAKE_GENERIC], ["addendum", FAKE_ADDENDUM]]],
];

test("AC-E290-8: no long line of the generic or addendum file the test writes is copied into the prompt", () => {
  for (const [label, keySet, files] of CASES) {
    const prompt = renderFake(keySet);
    for (const [name, text] of files) {
      assert.ok(longLines(text).length >= 2, `${name} fixture holds lines over 20 chars`);
      for (const l of longLines(text)) assert.ok(!prompt.includes(l), `${label}: ${name} line leaked into prompt: ${l}`);
    }
  }
});

test("AC-E290-9: no non-blank trimmed line of the generic or addendum file the test writes equals a trimmed prompt line", () => {
  for (const [label, keySet, files] of CASES) {
    const lines = new Set(renderFake(keySet).split("\n").map((l) => l.trim()).filter((l) => l !== ""));
    for (const [name, text] of files) {
      for (const l of text.split("\n").map((x) => x.trim()).filter((x) => x !== "")) {
        assert.ok(!lines.has(l), `${label}: ${name} line equals a prompt line: ${l}`);
      }
    }
  }
});
