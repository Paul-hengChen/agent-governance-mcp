import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const made = [];
after(() => {
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

async function servedConductor() {
  const { buildPromptForRole } = await imp("dist/prompts/build.js");
  const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e695-sop-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return buildPromptForRole("skill-conductor.md", "e695 test", ws).messages[0].content.text;
}

function section(text, name) {
  const lines = text.split("\n");
  const at = lines.indexOf(`## ${name}`);
  assert.ok(at >= 0, `the conductor SOP has a ## ${name} section`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at + 1, end < 0 ? lines.length : end);
}

const LAST_WAVE =
  "5. **Last wave**: when `wave-done` prints `all waves done`, notify the human that every wave of the manifest is done, and stop. When it prints `no wave can open — <manifest>; waiting: <lane> (<why>)…` instead, the manifest is not done: tell the human which lanes wait and why, as that line names them, do not report the manifest as done, and stop. Never start another manifest: a new manifest always needs the human.";
const HAND_OVER_WHEN = "When another wave can open — a later one, or an earlier one whose held lane can start now — it then hands over:";
const NO_HAND_OVER =
  "- No hand-over follows when no other wave opens: the conductor that prints `all waves done` or `no wave can open` keeps its window open with that notice.";

test("S10: the conductor SOP's last-wave step says that on the no wave can open line the conductor tells the human which lanes wait and why and does not report the manifest as done, and its hand-over texts agree with that", async () => {
  const text = await servedConductor();
  const loop = section(text, "Loop");
  assert.deepEqual(loop.filter((l) => l.includes("**Last wave**")), [LAST_WAVE], "Loop has one last-wave step, and it covers a run that still waits");
  assert.equal(loop.filter((l) => l.includes(HAND_OVER_WHEN)).length, 1, "step 3 hands over for an earlier wave whose held lane can start now too");
  assert.ok(!text.includes("When a later wave follows, it then hands over:"), "the forward-only wording is gone");
  assert.ok(section(text, "Hand-over").includes(NO_HAND_OVER), "no hand-over follows a run that still waits");
  assert.ok(!text.includes("No hand-over follows the last wave:"), "the last-wave-only wording is gone");
});
