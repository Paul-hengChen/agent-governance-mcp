// Coded by @qa-engineer
// Test (T-E550-02) for docs/tickets/E550.md S3 (specs/e550-relaunch-after-sendback.md, Copy / Strings e550.sop and
// e550.lp): the rules say what the lane and the integrator do after a send-back to a batch lane's final report.
// WHY: the launcher can only give the lane a new session if the integrator knows to run it; the integrator acts on
// its SOP (content/skill-integrator.md, served text), and the lane on the lane protocol. Both must say that a
// send-back after a batch lane's final report restarts the lane's session through `--relaunch <lane>`, and that
// the integrator need not ask a human to wake the lane; a `close` restarts nothing.
// Tests never read documents (ticket format): `docs/lane-protocol.md`'s bullet is held here as a frozen literal
// (the e443b `lpS3` / e425 `C-LP2` pattern) and only its statements are checked; S4's command (code-reviewer) checks
// the document itself. The SOP is a `content/` file and is read.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Copy / Strings (spec, verbatim).
// E577 re-pin (docs/tickets/E577.md S6, specs/e574-e577-queue.md Copy / Strings e577.sop-relaunch): the paragraph's
// last sentence no longer says to run --relaunch again once another launcher run exits; it is queued for that run.
const SOP =
  "**Send-back after a batch lane's final report**: the lane's session has ended and the launcher records the lane `finished`, so nothing reads that send-back until the lane gets a new session — you give it one, and need not ask the human to wake the lane. Send the send-back as `type: reply` with `re:` naming that report (`to-integrator#<n>`), then run `node <agc install>/scripts/lane-launch.mjs <manifest> --relaunch <lane>` as a background process: it closes the lane's old window, starts a new session in the same worktree with the base it recorded for the lane, the prompt pointing at your reply, and polls the lane until it reports again. A `type: close` on that report restarts nothing. While another launcher run for the same manifest is active, `--relaunch` is queued for that run, which handles it on its next poll with the same checks and prints any refusal in its own output; a run for another manifest refuses it as busy.";
const LP =
  "- **收工後的退回**：批次 lane 送出最後一份回報、啟動器把它記成結束之後，session 已經結束，沒有人在看 `to-lane.md`。整合者對那份回報的退回（`type: reply`，`re:` 指向那份回報）會讓這條 lane 重新拿到 session：整合者帶 `--relaunch <lane>` 重跑啟動器，啟動器先關掉舊視窗，在同一個 worktree、用記錄的 base 開新的 session，prompt 指向那則 reply；整合者不必請人類叫醒 lane。新 session 讀那則 reply、照它修正並 commit，再送一份收工回報（§6），然後結束 session，不等 `close`。整合者對那份回報回 `close` 不會重開 lane。";
const PASS_LINE = "Pass → `type: close` on the report; otherwise `type: reply` naming what is missing.";

const count = (hay, needle) => hay.split(needle).length - 1;

test("S3: the rules say a send-back after a batch lane's final report restarts its session and no human wakes it — the integrator SOP 5a paragraph and the lane-protocol bullet", async () => {
  // --- the integrator SOP (served text) ---
  const raw = fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf8");
  assert.equal(count(raw, SOP), 1, "the 5a send-back paragraph occurs exactly once in content/skill-integrator.md");
  const lines = raw.split("\n");
  const at = lines.indexOf(SOP);
  assert.ok(at >= 0, "the paragraph is a line of its own");
  const fiveA = lines.findIndex((l) => l.startsWith("### 5a. "));
  const next = lines.findIndex((l, i) => i > fiveA && l.startsWith("### "));
  assert.ok(fiveA >= 0 && at > fiveA && (next < 0 || at < next), "the paragraph sits inside ### 5a.");
  assert.equal(lines[at - 1], "", "a blank line before the paragraph");
  assert.equal(lines[at + 1], "", "a blank line after the paragraph");
  assert.ok(lines[at - 2].startsWith(PASS_LINE), "directly after the 5a Pass line");
  const { stripOriginTags } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  assert.equal(count(stripOriginTags(raw), SOP), 1, "the paragraph is served verbatim");
  assert.ok(!/\bE\d{2,4}[a-z]?\b/.test(SOP), "no bare ticket id in served text");
  for (const w of [
    "--relaunch <lane>",
    "need not ask the human to wake the lane",
    "`type: reply`",
    "A `type: close` on that report restarts nothing",
    "same worktree",
    "While another launcher run for the same manifest is active, `--relaunch` is queued for that run", // E577 S6
  ]) {
    assert.ok(SOP.includes(w), `the SOP paragraph states: ${w}`);
  }
  assert.ok(!SOP.includes("run it again once that run exits"), "E577 S6: the paragraph no longer says to wait for the other run");

  // --- the lane-protocol bullet (frozen literal; S4's command checks the document) ---
  assert.ok(LP.startsWith("- **收工後的退回**"), "a bullet of its own");
  for (const w of ["`type: reply`", "重新拿到 session", "--relaunch <lane>", "同一個 worktree、用記錄的 base", "prompt 指向那則 reply", "整合者不必請人類叫醒 lane", "不會重開 lane"]) {
    assert.ok(LP.includes(w), `the lane-protocol bullet states: ${w}`);
  }
});
