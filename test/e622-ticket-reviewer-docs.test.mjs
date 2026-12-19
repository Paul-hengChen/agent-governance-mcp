// Coded by @qa-engineer
// Tests (T-E622-02) for docs/tickets/E622.md S3 and the served-SOP part of S10
// (specs/e622-spec-workshop-design-export.md).
// WHY: ticket-reviewer is the independent check on a spec-workshop run; with a design source it must read the design
// file and check it against the source (or the exported images), and it reviews round after round until `close`
// (R100-R103), as spec-workshop's step 5 must say too.
// S4 (docs/config.md) and the docs/agent-map.md part of S10 have no test here: the ticket format's *Tests never read
// documents* rule (scripts/check-doc-reads.mjs, test/e538-no-doc-reads.test.mjs) forbids a test reading either file,
// so the ticket is stopped on them (docs/tickets/E622.md `## Open question`).
// Served text is read as an agent receives it: the SOP through tw_switch_role, the prompt through
// buildPromptForRole, the install root stood in for `<agc install>` (the E469 convention). The sentences are the
// ticket's quoted text (changes 11, 16), verbatim. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { TOOL_REGISTRY } = await imp("dist/tools/registry.js");
const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e622-tr-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
const standIn = (text) => INSTALL_ROOTS.reduce((t, r) => t.split(r).join("<agc install>"), text);

const SW_DESCRIPTION =
  "Spec workshop — turn specs, design sources, issue-tracker items or an idea into dated rulings, ticket files and a wave table, in rounds with the human. Human-started; writes no handoff state.";
const TR_DESCRIPTION =
  "Ticket reviewer — challenge a spec-workshop run's ticket files and discussion record until each challenge is closed, before the human approves. Never approves; writes no file and no handoff state.";

async function servedSop() {
  const sw = TOOL_REGISTRY.find((t) => t.name === "tw_switch_role");
  assert.ok(sw, "tw_switch_role registered");
  const r = JSON.parse((await sw.run({ workspace_path: mkWs(), role: "ticket-reviewer" })).content[0].text);
  assert.equal(r.error, undefined, `tw_switch_role("ticket-reviewer") served without error: ${r.error}`);
  return standIn(r.sop);
}
function composedPrompt() {
  setActiveStorage(new FileHandoffStorage());
  return standIn(buildPromptForRole("skill-ticket-reviewer.md", TR_DESCRIPTION, mkWs()).messages[0].content.text);
}
function composedSpecWorkshop() {
  setActiveStorage(new FileHandoffStorage());
  return standIn(buildPromptForRole("skill-spec-workshop.md", SW_DESCRIPTION, mkWs()).messages[0].content.text);
}
function between(text, start, end, label) {
  const i = text.indexOf(start);
  assert.ok(i !== -1, `${label}: start anchor missing: ${start.slice(0, 80)}`);
  const j = text.indexOf(end, i + start.length);
  assert.ok(j !== -1, `${label}: end anchor missing: ${end.slice(0, 80)}`);
  return text.slice(i, j);
}

// ---------------------------------------------------------------------------------------------------------------
// Change 11 and 16, ticket-reviewer
// ---------------------------------------------------------------------------------------------------------------

const TR = {
  readOnly:
    "Read only the source, the design source, the discussion record, the ticket files, the design file each ticket's `design` field names, and the code; never the conversation that produced them.",
  freshSession: "When started as a prompt in a session that already discussed or wrote these tickets, stop and ask the human for a fresh session.",
  mapEnd:
    "When the prompt or the `tw_switch_role` result carries an architecture map index, read the section that matches the question before you state how the project works.",
  opening: "Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check seven things:",
  checks: [
    "1. Every current-state fact in the record matches its cited source; open each `file:line` and re-run each command.",
    "2. Every ruling lands in a scenario or in the design file, every scenario traces to a source or a ruling, and every `## Visual Baselines` row of the design file traces to a ruling; every `baseline path` and every Asset manifest file the design file lists exists. Spot-check the design file's Copy / Strings, Visual Tokens and baseline rows against the design source; when you cannot reach the design source, compare them with the exported baseline images instead.",
    "3. Redo the test-impact check of the spec-workshop SOP (its step 2): for each ticket that changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and compare the result with the ticket's allowed paths. For each file a ticket changes, also find the tests that read its raw text and match part of it (a regex, a substring or one line), and compare those whose matched part the ticket changes with the allowed paths.",
    "4. Among the tickets of one wave: overlapping allowed paths and missing dependencies.",
    "5. The ticket checker passes: `node <agc install>/scripts/check-tickets.mjs <ticket files>`; when a wave table exists, the wave-table checker passes too: `node <agc install>/scripts/fanout.mjs waves <manifest> <wave-table file>`, on the manifest or trial manifest the workshop named in its dispatch; when it named none, ask for it, and never write one yourself.",
    "6. No item of any class Constitution §6 *Information hygiene* lists: an employer-internal URL or work-item link, a third-party client or project codename, a design-tool file key, a credential, or an absolute local path or username.",
    "7. Every claim the record or a ticket makes about what an artifact contains, who reads it, or what a process can or cannot do holds for a real instance: open an existing file of that kind, or the code that enforces the rule, and confirm the claim against it, not only against the rule text it cites. A claim a scenario or a ruling depends on that the instance contradicts, or that no instance or enforcing code can confirm, is a blocking challenge.",
  ],
  rounds: "There is no round limit: review round after round until you reply `close`.",
  roundsLine:
    "A challenge to a human ruling goes to the human, never to a debate with the workshop; once the human keeps the ruling, do not raise it again without new evidence. There is no round limit: review round after round until you reply `close`.",
};

test("S3: tw_switch_role and the ticket-reviewer prompt both hold the design read list then the fresh-session sentence, and exactly seven checks with checks 2, 5 and 6 reworded and 1, 3, 4 and 7 unchanged", async () => {
  // WHY: a reviewer that never reads the design file cannot catch a baseline row no ruling backs, a missing exported
  // image, or a design-tool file key left in a ticket; both serve paths must carry the same text.
  const served = await servedSop();
  const prompt = composedPrompt();
  for (const [where, text] of [["tw_switch_role", served], ["composed prompt", prompt]]) {
    assert.ok(text.includes(`${TR.readOnly} ${TR.freshSession} ${TR.mapEnd}`), `${where}: the read list, the fresh-session sentence, the map sentence ending the line`);
    const checks = between(text, TR.opening, "## Blocking and closing", `${where} checks`);
    const numbered = checks.split("\n").filter((l) => /^\d+\. /.test(l));
    assert.deepEqual(numbered, TR.checks, `${where}: exactly the seven checks, in order`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S10 (the two served SOPs; the agent-map part waits on the ruling)
// ---------------------------------------------------------------------------------------------------------------

// Change 16, the spec-workshop step 5 sentence.
const SW_NO_LIMIT = "Ask for approval only after it replies `close`; there is no round limit.";

test("S10: the served ticket-reviewer and spec-workshop SOPs hold no two-round limit; the reviewer SOP says there is no round limit and spec-workshop step 5 asks for approval only after close", async () => {
  // WHY: R100-R103 removed the cap; a reviewer or a workshop told "at most two rounds" would hand open blocking
  // challenges to the human instead of reviewing on.
  const served = await servedSop();
  const prompt = composedPrompt();
  for (const [where, text] of [["tw_switch_role", served], ["composed prompt", prompt]]) {
    const sop = between(text, "# Skill: ticket-reviewer", "## Governance state", `${where} SOP`);
    assert.ok(!sop.includes("at most two rounds"), `${where}: no 'at most two rounds'`);
    assert.ok(!sop.includes("second round"), `${where}: no 'second round'`);
    assert.ok(sop.includes(`${TR.roundsLine}\n`), `${where}: the first sentence kept, then the no-limit sentence`);
  }
  const sw = composedSpecWorkshop();
  const swSop = between(sw, "# Skill: spec-workshop", "## Governance state", "spec-workshop SOP");
  assert.ok(!swSop.includes("at most two rounds"), "spec-workshop: no 'at most two rounds'");
  assert.ok(!swSop.includes("second round"), "spec-workshop: no 'second round'");
  assert.ok(between(sw, "5. **Done condition**", "6. **End without filing**", "spec-workshop step 5").includes(SW_NO_LIMIT), "spec-workshop step 5: approval only after close, no round limit");
  assert.equal(swSop.split(SW_NO_LIMIT).length - 1, 1, "spec-workshop: the sentence is served once");
});
