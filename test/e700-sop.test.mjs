import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { PROMPT_REGISTRY } = await imp("dist/tools/registry.js");
const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { INSTALL_ROOT } = await imp("dist/prompts/install-root.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");

const RULES_FILE = `${INSTALL_ROOT}/docs/unattended-mode.md`;
const FEATURE = "e700-probe";
const SEP = "\n\n---\n\n";
const MODE_OFF = {};
const MODE_ON = { unattendedAfterMinutes: 30, prAutoMerge: true };

const made = [];
after(() => {
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

async function workspace(config, { design = false } = {}) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e700-"));
  made.push(ws);
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ schema_version: 2, ...config }));
  if (design) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(path.join(ws, "design", `${FEATURE}.md`), "# Design\n\n## Mode\n\nfigma\n");
  }
  return ws;
}

async function composed(name, config = MODE_OFF, options) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  assert.ok(entry, `the ${name} prompt is registered`);
  const text = buildPromptForRole(entry.skillFile, entry.description, await workspace(config, options)).messages[0].content.text;
  const at = text.indexOf(SEP);
  assert.ok(at > 0, "the prompt holds the constitution and the SOP");
  return { constitution: text.slice(0, at), sop: text.slice(at + SEP.length) };
}

function onlyLine(text, start) {
  const found = text.split("\n").filter((l) => l.trimStart().startsWith(start));
  assert.equal(found.length, 1, `exactly one line starts with: ${start}`);
  return found[0];
}

function section(sop, name) {
  const lines = sop.split("\n");
  const at = lines.findIndex((l) => l === `## ${name}` || l.startsWith(`## ${name} `));
  assert.ok(at >= 0, `the SOP has a ## ${name} section`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at + 1, end < 0 ? lines.length : end).join("\n");
}

function says(text, phrases) {
  for (const p of phrases) assert.ok(text.includes(p), `must say: ${p}`);
}

function between(text, start, end) {
  const a = text.indexOf(start);
  assert.ok(a >= 0, `must say: ${start}`);
  const b = text.indexOf(end, a);
  assert.ok(b > a, `must then say: ${end}`);
  return text.slice(a, b);
}

const STOPPED_LANE = "- **A stopped batch lane**";
const RELEASE_START = "Once the stopped ticket, or the ticket that took its place, is resolved,";
const EXCEPTION_START = "One exception, in unattended mode only:";

test("S1: under a conductor the integrator asks the human in plain text and never with a menu, whether or not unattendedAfterMinutes is set", async () => {
  for (const config of [MODE_OFF, MODE_ON]) {
    const output = section((await composed("integrator", config)).sop, "Output");
    const rule = output.slice(output.indexOf("**A question for the human under a conductor**")).split("\n")[0];
    says(rule, [
      "**A question for the human under a conductor** (*Under a conductor*, Stage 3): ask it as plain text in this window, never with a menu, because mail and timers only queue behind an open menu;",
      "send every question you put to the human in this session to the conductor's mailbox as well",
      "when a question gets no answer, restate it in plain text in this window before you stop.",
    ]);
    assert.ok(!/unattended/i.test(rule), "the rule holds in every repository, so it names no unattended mode");
    assert.ok(!rule.includes("question prompt"), "no menu is left that could be declined or dismissed");
  }
});

test("S10: once a stopped ticket is resolved, and not when it is given up, the integrator sets the tickets of other lanes that waited on it back to not started", async () => {
  for (const config of [MODE_OFF, MODE_ON]) {
    const rule = onlyLine((await composed("integrator", config)).sop, STOPPED_LANE);
    assert.ok(rule.includes(RELEASE_START), `must say: ${RELEASE_START}`);
    const release = rule.slice(rule.indexOf(RELEASE_START));
    says(release, [
      "set the tickets of other lanes at `stopped — waiting on <id>` back to `not started` on the integration branch",
      "a ticket that is given up is not resolved",
    ]);
    assert.ok(!/unattended/i.test(release), "releasing the waiting tickets is a rule for every repository");
  }
});

test("S13: the manifest tier takes a fresh 代理 row in unattended mode for a mid-wave manifest change, dates the note by the row that approves the cut, and still needs a 人類 row in the manifest itself", async () => {
  for (const design of [false, true]) {
    const { constitution } = await composed("sr-engineer", MODE_OFF, { design });
    const tier = onlyLine(constitution, "- **Manifest tier**");
    says(tier, [
      "A manifest changed mid-wave needs a fresh `人類` row or, in unattended mode, a fresh `代理` row, merged into the lane, before the lane auto-approves against it.",
      "`<date>` = the `日期` of the Decisions row that approves the cut: the latest `人類` row or, in unattended mode (agc's `docs/unattended-mode.md`), a fresh `代理` row → DO",
    ]);
    const manifestItself = between(tier, "(2) the lane branch carries", "; (3)");
    assert.ok(manifestItself.includes("with a `人類` row in its `## Decisions` table"), "the manifest itself still needs a 人類 row");
    assert.ok(!manifestItself.includes("代理"), "an agent ruling never approves the manifest itself");

    const local = onlyLine(constitution, "- **Local knowledge files**");
    assert.ok(local.includes("In that mode the fresh row a mid-wave manifest change needs reaches the lane by `agc feature reseed`, not by a merge."), "the fresh row travels by reseed");
    for (const decider of ["人類", "代理", "整合者"]) assert.ok(!local.includes(decider), `the bullet on local knowledge files names no decider: ${decider}`);
  }
});

test("S18: in every repository a ruling may change the cut of a stopped batch ticket: the changed ticket file and manifest row reach the lane before the resume, and the manifest tier approves the new cut", async () => {
  for (const config of [MODE_OFF, MODE_ON]) {
    const resume = onlyLine((await composed("integrator", config)).sop, "**Resume after a ruling on a stopped batch ticket**");
    says(resume, [
      "In every repository the ruling may change the ticket's allowed paths, scenarios or verification: then the changed ticket file and the lane's manifest row reach the lane before the resume,",
      "by *Mid-wave base fix* or, with `\"knowledge\": \"local\"`, by a copy of the ticket file into the lane's worktree and `agc feature reseed` for the manifest,",
      "and the Constitution §3.1 manifest tier approves the new cut.",
      "a ruling that needs no lease override and no hop-cap continuation",
    ]);
    assert.ok(!resume.includes("no new cut approval"), "a ruling that changes the cut is no longer excluded");
    assert.ok(!/unattended/i.test(resume), "the paragraph does not depend on unattended mode");
  }
});

test("S23: the integrator SOP's section on unattended mode stands before Take-over, says when to read the rules file, and holds none of its rules", async () => {
  const { sop } = await composed("integrator");
  const body = section(sop, "Unattended mode");
  assert.ok(sop.indexOf("\n## Unattended mode\n") < sop.indexOf("\n## Take-over "), "the section stands before Take-over");
  assert.equal(
    body.trim(),
    `Under a conductor (*Under a conductor*, Stage 3) and only when \`.current/.config.json\` sets \`unattendedAfterMinutes\`: read \`${RULES_FILE}\` when your session starts, before *Take-over*, and follow its part *The integrator*. Where it differs from this SOP, it wins.`,
    "the section is the pointer to the file and nothing else, so no rule of the file has a second copy here",
  );
});

test("S24: 裁決者 is exactly 人類, 代理 or 整合者, and 代理 stands for unattended mode only", async () => {
  const rule = onlyLine((await composed("integrator")).sop, "In the manifest's Decisions table, `裁決者` records who decided");
  assert.ok(
    rule.includes("exactly `人類`, `代理` (an agent ruling or a simulated check, in unattended mode only) or `整合者` (`node "),
    "the three values, with 代理 limited to unattended mode",
  );
  assert.ok(rule.includes("rejects any other value"), "no fourth value passes");
});

test("S25: in unattended mode only, a lane whose only open scenarios need a person is merged with its ticket's status unchanged, with one exception, and the ticket becomes done once every such scenario has passed", async () => {
  const rule = onlyLine((await composed("integrator")).sop, STOPPED_LANE);
  assert.ok(rule.includes("(any `stopped — …` ticket status, `awaiting manual verification` included) is not merged and keeps its worktree"), "without the mode such a lane is still not merged");
  const exception = between(rule, EXCEPTION_START, RELEASE_START);
  says(exception, [
    "a lane whose only open scenarios need a person is merged with its ticket's status unchanged",
    "unless a ticket that depends on it needs something only the human can supply",
    "the ticket becomes `done` once every such scenario has passed since the ticket was last worked on",
    `(*Checks after the merge* in \`${RULES_FILE}\`)`,
  ]);
});

test("S26: in unattended mode the manifest stays open while a ticket waits for the human, a 留給人類 row has no answer, or a 代理 ruling is neither ratified nor overturned", async () => {
  const step = onlyLine((await composed("integrator")).sop, "- **Close the manifest**");
  assert.ok(
    step.includes(
      `In unattended mode the manifest also stays open while a ticket waits for the human, a \`留給人類\` row has no answer, or a \`代理\` ruling is neither ratified nor overturned (*Closing* in \`${RULES_FILE}\`).`,
    ),
    "the step names the three conditions and the section Closing of the rules file",
  );
  assert.ok(step.includes("only when no later `波次` in it remains to open"), "the condition for every repository stays");
});

test("S27: the conductor SOP says to read the rules file when conductor.mjs state prints that unattendedAfterMinutes is set, and its sentence on where it reads names the exception", async () => {
  const { sop } = await composed("conductor");
  says(section(sop, "Unattended mode"), [
    `When \`conductor.mjs state\` prints \`unattendedAfterMinutes: <minutes>\`, read \`${RULES_FILE}\` before you go on, and follow its part *The conductor*.`,
    "Where it differs from this SOP, it wins.",
  ]);

  const purpose = section(sop, "Purpose");
  const reads = purpose.slice(purpose.indexOf("**Where it reads**")).split("\n")[0];
  says(reads, [
    "any other is read from `origin/<target>` after a fetch, never from the working tree",
    `Exceptions: the config keys \`artifacts\`, \`knowledge\` and, for \`open\`, \`cutApprovalAutoTier\` come from the primary checkout; the hand-over check and the close-finished run of \`wave-done\` use the manifest in this checkout; and in unattended mode \`list\`, \`cap\`, \`answer\` and \`take-answers\`, and for the config \`state\` and \`open\`, read the primary checkout (*Where the commands read* in \`${RULES_FILE}\`).`,
  ]);
});

test("S30: the integrator starts a lane itself after the human clears its approval cell, and a run that ended with no wave can open goes on by conductor.mjs open with the wave that state prints", async () => {
  for (const config of [MODE_OFF, MODE_ON]) {
    const integrator = (await composed("integrator", config)).sop;
    const cleared = onlyLine(integrator, "- **A lane held by its `approval` cell**");
    says(cleared, [
      "when the human says in your session that they need not see the cut of a lane that has not started, clear its `approval` cell, commit the manifest (*Your own commits*, Stage 6) and re-run the lane launcher yourself once no run is active",
      "the conductor does not open an earlier `波次` again for a lane without `相依`",
    ]);
    assert.ok(!/unattended/i.test(cleared), "the rule holds without unattended mode");

    const resume = section((await composed("conductor", config)).sop, "Resume");
    const goesOn = onlyLine(resume, "A run that ended with `no wave can open` goes on");
    says(goesOn, [
      "once the human says that what a lane waits for is settled: run `conductor.mjs open --manifest <manifest> --wave <n>`, `<n>` the wave `state` prints",
      "watch the mailbox again (*Loop* step 2)",
      "reports wave-done for wave `<n>` again",
    ]);
    assert.ok(!/unattended/i.test(goesOn), "the rule holds without unattended mode");
  }
});
