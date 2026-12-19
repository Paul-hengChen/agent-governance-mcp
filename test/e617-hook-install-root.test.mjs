// Coded by @qa-engineer
// Tests (T-E617-01) for docs/tickets/E617.md S1 and S3 (specs/e617-hook-install-root.md). S2 lives in
// test/compose-equivalence.test.mjs (the two hook tests); S4 and S5 are command-verified.
// WHY S1: both prompt render paths fill `<agc install>` with the serving install, but the SessionStart hook
// injected the raw fragments, so a full-mode agent received `node <agc install>/scripts/fanout.mjs check --cut …`,
// a command it cannot run. The contract: no `<agc install>` reaches the agent through the hook, in the
// constitution or in the coordinator text, and the Manifest-tier condition (3) names the install's own absolute
// scripts/fanout.mjs.
// WHY S3: Constitution §1 gives a model tier in the watermark only when a parent dispatch pinned the model; the
// adapter templates told every agent to carry one. Each template's one `- Watermark:` line must point back to the
// §1 table instead.
// Fixtures: a temp workspace made managed by a `.current/` directory; removed with fs.rmSync (Constitution §6).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Every spelling the install root can take in served text (the path it was reached by and its realpath).
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])];
const PLACEHOLDER = "<agc install>";

function runHookFull() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e617-hook-"));
  try {
    fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
    const env = { ...process.env, CLAUDE_PROJECT_DIR: ws, AGC_SERVER_ROOT: ROOT, AGC_DEFAULT_SKILL: "full" };
    delete env.TEAMWORK_SERVER_ROOT;
    delete env.SDD_SERVER_ROOT;
    const out = execFileSync(process.execPath, [path.join(ROOT, "bin", "agent-governance-context.mjs")], {
      env,
      encoding: "utf-8",
    });
    return JSON.parse(out).hookSpecificOutput.additionalContext;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

test("E617 S1: the full-mode hook injects no <agc install> and names this checkout's absolute scripts/fanout.mjs in Manifest-tier condition (3)", () => {
  const ctx = runHookFull();
  assert.equal(typeof ctx, "string");
  const parts = ctx.split("\n---\n");
  assert.ok(parts.length >= 4, "unexpected hook body shape (expected >= 4 \\n---\\n-delimited parts)");
  const constitution = parts[1];
  const rest = parts.slice(2).join("\n---\n");
  assert.ok(constitution.includes("**Manifest tier**"), "sanity: the full-mode constitution carries the Manifest-tier rule");

  // Constitution and coordinator text alike: no raw placeholder anywhere in additionalContext.
  assert.ok(!constitution.includes(PLACEHOLDER), "the hook's constitution holds a raw <agc install>");
  assert.ok(!rest.includes(PLACEHOLDER), "the hook's coordinator text holds a raw <agc install>");
  assert.ok(!ctx.includes(PLACEHOLDER), "additionalContext holds a raw <agc install>");

  // The coordinator's placeholders were filled, not dropped: its text names the install root.
  assert.ok(
    INSTALL_ROOTS.some((r) => rest.includes(r)),
    `the coordinator text names the install root (${INSTALL_ROOTS.join(" or ")}) where <agc install> stood`,
  );

  // Condition (3) names this checkout's scripts/fanout.mjs by its absolute path.
  const cond3 = INSTALL_ROOTS.map((r) => `(3) \`node ${path.join(r, "scripts", "fanout.mjs")} check --cut `);
  assert.ok(path.isAbsolute(ROOT), "sanity: the checkout root is absolute");
  assert.ok(
    cond3.some((c) => constitution.includes(c)),
    `Manifest-tier condition (3) must read one of:\n${cond3.join("\n")}`,
  );
});

// The `- Watermark:` line change 3 of docs/tickets/E617.md gives for each template (verbatim).
const CLAUDE_LINE =
  "- Watermark: required on every reply, in the format of Constitution §1's watermark table: `— @<role> (<tier>)` only when a parent dispatch pinned your model, otherwise `— @<role>` with no tier.";
const CODEX_ANTIGRAVITY_LINE =
  "- Watermark: required. End every chat response with a role watermark in the format of Constitution §1's watermark table: `— @<role> (<tier>)` only when a parent dispatch pinned your model, otherwise `— @<role>` with no tier.";
const TEMPLATES = [
  ["claude.md", CLAUDE_LINE],
  ["codex.md", CODEX_ANTIGRAVITY_LINE],
  ["antigravity.md", CODEX_ANTIGRAVITY_LINE],
];

test("E617 S3: each adapter template has exactly one - Watermark: line, the one change 3 gives, and no (<model-tier>) or (<model>)", () => {
  for (const [file, want] of TEMPLATES) {
    const text = fs.readFileSync(path.join(ROOT, "templates", "agent-adapters", file), "utf-8");
    const lines = text.split(/\r?\n/).filter((l) => l.startsWith("- Watermark:"));
    assert.equal(lines.length, 1, `${file}: expected exactly one "- Watermark:" line, found ${lines.length}`);
    assert.equal(lines[0], want, `${file}: the "- Watermark:" line must be the change-3 line`);
    assert.ok(!text.includes("(<model-tier>)"), `${file} still holds (<model-tier>)`);
    assert.ok(!text.includes("(<model>)"), `${file} still holds (<model>)`);
  }
});
