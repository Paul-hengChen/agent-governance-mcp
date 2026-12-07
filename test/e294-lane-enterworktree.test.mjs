// Coded by @qa-engineer
// Tests for specs/e285-integrator-session-handoff.md, E294 half (AC-E294-5 structural half). WHY: section 1 of
// docs/lane-protocol.md is descriptive prose only: the dispatch prompt template (`PROMPT_TEMPLATE_3B`) owns the
// imperative EnterWorktree sentence, and test/e177a-manifest.test.mjs AC7 forbids any lane-protocol line from
// being copied into the rendered prompt. E526 (R11): these tests no longer read the real document; each writes its
// own docs/lane-protocol.md under a temporary install root (the RenderOptions.installRoot seam), renders the frozen
// e177a fixture against it, and checks that the rendered prompt points at the file without copying its lines.
// AC-E294-4 (only section 1 changed vs the dispatch base) is a review-time diff.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { parseManifest, renderPrompt } = await import(path.join(ROOT, "dist", "tools", "fanout-manifest.js"));

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e294-fake-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;

/** Render the frozen e177a fixture (key unset) against an install root whose docs/lane-protocol.md is `protocol`. */
function renderWith(protocol) {
  const install = path.join(TMP, `install-${seq++}`);
  fs.mkdirSync(path.join(install, "docs"), { recursive: true });
  fs.writeFileSync(path.join(install, "docs", "lane-protocol.md"), protocol);
  const m = parseManifest(fs.readFileSync(path.join(ROOT, "test", "fixtures", "e177a", "fanout-wave7.md"), "utf-8"));
  const r = renderPrompt(m, "e177a", { summary: "S", reading: ["R1", "R2"], mailboxRoot: "/m", primary: "/p", installRoot: install });
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.ok(r.prompt.includes(path.join(install, "docs", "lane-protocol.md")), "the prompt names docs/lane-protocol.md by path");
  return r.prompt;
}

// A fake section 1 of EnterWorktree prose; every non-heading line is over 20 chars.
const FAKE_SEC1 = [
  "# Fake lane protocol",
  "",
  "## 1. 開工",
  "",
  "After `feature start` creates the worktree, the lane calls `EnterWorktree` to move its session there.",
  "When `EnterWorktree` is unavailable, each Bash command keeps its own `cd <worktree> &&` prefix instead.",
  "The lane confirms its position with `pwd` and `git branch --show-current` before the first edit.",
  "",
  "## 2. 檔案邊界",
  "",
].join("\n");

test("AC-E294-5: no line (trimmed, over 20 chars) of the docs/lane-protocol.md the test writes appears in the rendered prompt", () => {
  const prompt = renderWith(FAKE_SEC1);
  const long = FAKE_SEC1.split("\n").map((l) => l.trim()).filter((l) => l.length > 20);
  assert.ok(long.filter((l) => l.includes("EnterWorktree")).length >= 2, "the fixture holds EnterWorktree prose lines over 20 chars");
  for (const line of long) {
    assert.ok(!prompt.includes(line), `lane-protocol line is copied into the prompt: ${line}`);
  }
});

const FRAGMENTS = ["把這個 session 切進去", "每個 Bash 指令照舊自帶"];

test("AC-E294-5: the template-clause fragments, written as whole lines of the test's section 1, never form a whole prompt line", () => {
  const protocol = ["# Fake lane protocol", "", "## 1. 開工", "", ...FRAGMENTS, "", "## 2. 檔案邊界", ""].join("\n");
  const lines = new Set(renderWith(protocol).split("\n").map((l) => l.trim()));
  for (const frag of FRAGMENTS) {
    assert.ok(!lines.has(frag), `fragment must not be a whole prompt line: ${frag}`);
  }
});
