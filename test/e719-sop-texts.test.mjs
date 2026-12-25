import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import { PROMPT_REGISTRY } from "../dist/tools/registry.js";
import { switchRole } from "../dist/tools/role.js";
import { buildPromptForRole } from "../dist/prompts/build.js";
import { fillInstallRoot } from "../dist/prompts/install-root.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GOLDEN = path.join(ROOT, "test", "fixtures", "compose-golden", "skill-coordinator-monolith.txt");
const count = (text, needle) => text.split(needle).length - 1;

const INTEGRATOR_COMPACTION =
  "**After a compaction**: when this conversation has been compacted, read this SOP again from its file, from the stage you are in to the end, before your next step: `<agc install>/content/skill-integrator.md`, or `.current/skill-integrator.md` when the workspace has one. The copy that stays in the conversation may be cut short.";
const LAUNCH_OPTIONS =
  " A window that the conductor opens has no human at its start: it runs on the model and the effort that `launchOptions.integrator` in `.current/.config.json` names (agc's `docs/config.md`), else on Claude Code's own.";
const WATCHES =
  "While it runs it prints a lane in three cases only: its `status` has become `Blocked`; its state could be read and no longer can; or, with `--mailbox-root`, it has left the pm step while its PM cut never reached the mailbox — ask that lane for it. Every other step of a lane's chain is silent; when the watch expires it lists each lane's state and the minutes since its last state write. The mailbox watch holds back a `type: ack` that answers no `proposal` of yours: it lists such mail with the next mail of another type, or when it expires.";
const IDLE_STOP =
  "when both the last new mail and every lane's last state write (the minutes in the status watch's lines at expiry) are 2 hours old or more, do not re-arm";
const UNACKNOWLEDGED =
  "- A message unacknowledged for 20 minutes → tell the human which session needs waking. An ack may be held back (*Watch* above): read the lane's `to-integrator.md` before you count one as missing.";
const COORDINATOR_COMPACTION =
  "**After a compaction**: when this conversation has been compacted, read this SOP again from its files, from the section you are in to the end, before your next step: `<agc install>/content/coord-*.md` in the order of their numbers, on a host other than Claude Code without the three whose name holds `host`; a file of the same name in `.current/` replaces its part, and `.current/skill-coordinator.md` replaces them all. The copy that stays in the conversation may be cut short.";

const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e719-sop-"));
after(() => fs.rmSync(ws, { recursive: true, force: true }));
fs.mkdirSync(path.join(ws, ".current"));
fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ host: "claude-code" }));
setActiveStorage(new FileHandoffStorage());

function servedPrompt(name) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  assert.ok(entry, `the ${name} prompt is registered`);
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

function lineStarting(lines, prefix) {
  const hits = lines.filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `exactly one served line starts ${JSON.stringify(prefix)}`);
  return hits[0];
}

test("S9: the served integrator SOP says what the watches print, and to read the SOP again after a compaction", () => {
  const lines = servedPrompt("integrator").split("\n");
  const title = lines.indexOf("# Skill: integrator");
  assert.ok(title >= 0, "the served prompt holds the SOP's title");
  assert.equal(lines[title + 1], fillInstallRoot(INTEGRATOR_COMPACTION), "the line after the title is the compaction rule");
  assert.match(lines[title + 2], /^## Purpose/, "the Purpose section follows it");

  const invocation = lineStarting(lines, "Invocation: the `integrator` MCP prompt.");
  assert.ok(invocation.endsWith(`the latest model of that tier.${LAUNCH_OPTIONS}`), "the Invocation paragraph ends with the launchOptions sentence");

  const watch = lineStarting(lines, "- **Watch**: `mailbox-watch.mjs` for mail");
  assert.ok(watch.includes(`for handoff state transitions that arrive without mail. ${WATCHES} Watch the mailboxes of`), "the watch bullet holds the three cases and the held acks in place of the old sentence");
  assert.ok(!watch.includes("The `--mailbox-root` check flags a lane"), "the old sentence is gone");

  const idle = lineStarting(lines, "  - **Two-hour idle stop**:");
  assert.ok(idle.includes(IDLE_STOP), "the idle stop counts every lane's last state write");
  assert.ok(!idle.includes("last lane state change"), "the idle stop no longer counts printed transitions");

  assert.equal(lineStarting(lines, "- A message unacknowledged for 20 minutes"), UNACKNOWLEDGED);
});

test("S10: the coordinator SOP says to read it again after a compaction, before Default mode, in the teamwork prompt, through tw_switch_role and in the committed golden", () => {
  const role = JSON.parse(switchRole("coordinator", ws));
  assert.ok(!role.error, `unexpected error: ${role.error}`);
  const surfaces = [
    ["golden", fs.readFileSync(GOLDEN, "utf-8"), COORDINATOR_COMPACTION],
    ["teamwork prompt", servedPrompt("teamwork"), fillInstallRoot(COORDINATOR_COMPACTION)],
    ["tw_switch_role", role.sop, fillInstallRoot(COORDINATOR_COMPACTION)],
  ];
  for (const [what, text, paragraph] of surfaces) {
    assert.ok(text.includes(`# Skill: coordinator\n\n${paragraph}\n\nDefault mode.`), `${what}: the paragraph stands between the title and "Default mode."`);
    assert.equal(count(text, "**After a compaction**"), 1, `${what}: it occurs once`);
  }
});
