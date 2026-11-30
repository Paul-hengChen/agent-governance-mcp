// Coded by @qa-engineer
// Tests (T-E474-01) for docs/tickets/E474.md S1–S3 (specs/e472-question-relay.md, Copy / Strings
// sop.output.question, e474.check-waiting, sop.watch.question; Build contract "S2 — what `check` reads and prints").
// WHY: in the conductor's real run the integrator's questions to the human came back *Declined* and the integrator
// stopped with nothing dispatched; the human then relayed each question by hand, the very relaying the conductor
// exists to remove. So: an integrator under a conductor also writes every question for the human to the conductor's
// mailbox as `type: question` and restates an unanswered one in plain text (S1); `conductor.mjs check` turns each
// such message from the open integrator into one line naming the window and the question (S2); and the conductor
// SOP tells the human which window waits, never answering the question itself (S3) — the human answers in that
// window, so the conductor never becomes a second decision-maker.
// S1 and S3 read the COMPOSED prompts (what an adopter's session receives; composition fills `<agc install>` with
// the serving install root) plus the raw SOP files. S2 runs the CLI core (`runConductorCli(["check"], …)`) with the
// e466 stand-in deps against a temp repository. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { makeEnv, makeDeps, cli, dump, readState, cleanup, loadConductor, OUT } from "./fixtures/e466/harness.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const count = (hay, needle) => hay.split(needle).length - 1;
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

const TMP_DIRS = [];
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
  cleanup();
});
function mkWs(prefix) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

// ---------------------------------------------------------------------------
// FROZEN Copy / Strings of specs/e472-question-relay.md, verbatim.
// ---------------------------------------------------------------------------

// sop.output.anchor — content/skill-integrator.md Output bullet (kept; the insert follows it after one space).
const OUTPUT_ANCHOR = "- Everything else follows Constitution §1 brevity.";
// sop.output.question
const OUTPUT_QUESTION =
  "**A question for the human under a conductor** (*Under a conductor*, Stage 3): send every question you put to the human in this session to the conductor's mailbox as well, as one `type: question` holding the question text — `node <agc install>/scripts/mailbox-watch.mjs <mailbox>/to-lane.md --send --from integrator --type question --re \"question\" --body \"<the question>\"` — so the conductor can tell the human that this window is waiting for an answer; when a question gets no answer (its question prompt declined or dismissed), restate it in plain text in this window before you stop.";
// sop.watch.anchor — end of content/skill-conductor.md Loop step 2 (kept).
const WATCH_ANCHOR = "then re-arm from the printed baseline.";
// sop.watch.question
const WATCH_QUESTION =
  "A `type: question` message (the integrator asking the human): run `conductor.mjs check`; for each `integrator waiting for an answer — window <id>, to-lane#<n>: <question>` line it prints, notify the human that window `<id>` is waiting for an answer, with the question — once per message, though `check` prints it again while that integrator stays open — and never answer the question yourself: the human answers it in that window.";
// e474.check-waiting
const waiting = (id, seq, question) => `integrator waiting for an answer — window ${id}, to-lane#${seq}: ${question}`;

// FROZEN line counts: both inserts are in place on one existing line.
const INTEGRATOR_SOP_LINES = 269;
const CONDUCTOR_SOP_LINES = 41;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { INSTALL_ROOT, fillInstallRoot } = await import(path.join(ROOT, "dist", "prompts", "install-root.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

/** The composed text of a registered role prompt, built the way the registered prompt builds it. */
function composed(name, skillFile) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  assert.ok(entry, `the ${name} prompt is registered`);
  assert.equal(entry.skillFile, skillFile);
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, mkWs(`e474-${name}-`)).messages[0].content.text;
}
const rawSop = (file) => fs.readFileSync(path.join(ROOT, "content", file), "utf-8");
const stripOrigin = (s) => s.replace(/<!-- origin:start -->.*?<!-- origin:end -->/g, "");

// ---------------------------------------------------------------------------
// S1 — the composed integrator prompt
// ---------------------------------------------------------------------------

test("S1 — The integrator also sends its question to the conductor: the Output rule sends every question for the human to the conductor's mailbox as type: question holding the question text, and restates an unanswered one in plain text before stopping", () => {
  // WHY: a question prompt can be declined or dismissed (the real run's two questions were), and then nothing told
  // the conductor that its integrator was waiting. A copy in the conductor's mailbox survives the prompt; a
  // plain-text restatement keeps the question visible in the integrator's own window.
  const raw = rawSop("skill-integrator.md");
  assert.equal(raw.split("\n").length - 1, INTEGRATOR_SOP_LINES, "the insert is in place on one line: the integrator SOP keeps its line count");
  assert.equal(count(raw, OUTPUT_ANCHOR + " " + OUTPUT_QUESTION + "\n"), 1, "the raw SOP's Output bullet carries sop.output.question verbatim, after the anchor and one space, ending the line");
  assert.ok(!raw.includes("scripts/conductor.mjs"), "the integrator SOP names no scripts/conductor.mjs");

  const served = fillInstallRoot(OUTPUT_QUESTION);
  assert.ok(served !== OUTPUT_QUESTION && !served.includes("<agc install>"), "the install-root fill applies to the inserted sentence");
  const text = composed("integrator", "skill-integrator.md");
  const lines = text.split("\n");
  const hits = lines.filter((l) => l.startsWith(OUTPUT_ANCHOR));
  assert.equal(hits.length, 1, "the composed prompt has exactly one Everything-else Output bullet");
  const line = hits[0];
  assert.equal(line, OUTPUT_ANCHOR + " " + served, "the composed Output bullet is the anchor, one space, then the question rule (install root filled)");
  assert.equal(count(text, served), 1, "the question rule is served exactly once");

  // Scenario mapping.
  assert.ok(line.includes("under a conductor** (*Under a conductor*, Stage 3)"), "applies under a conductor, pointing to the Under a conductor text");
  assert.ok(line.includes("send every question you put to the human in this session to the conductor's mailbox as well, as one `type: question` holding the question text"), "every question also goes to the conductor's mailbox as type: question holding the question text");
  assert.ok(line.includes("`node " + INSTALL_ROOT + "/scripts/mailbox-watch.mjs <mailbox>/to-lane.md --send --from integrator --type question"), "names this install's mailbox-watch send of type question to the conductor's to-lane.md");
  assert.ok(line.includes("when a question gets no answer (its question prompt declined or dismissed), restate it in plain text in this window before you stop."), "an unanswered question is restated in plain text in the integrator's window before it stops");

  // Served-text rules: the inserted text ships to every adopter.
  assert.ok(!BARE_TICKET_RE.test(OUTPUT_QUESTION), "the inserted text carries no bare ticket id");
  assert.ok(!BARE_TICKET_RE.test(stripOrigin(line)), "the served Output bullet carries no bare ticket id");
  assert.ok(!/\bTask\w*/.test(OUTPUT_QUESTION), "the inserted text carries no Task… word");
});

// ---------------------------------------------------------------------------
// S2 — conductor.mjs check names the waiting window
// ---------------------------------------------------------------------------

/** Appends one `type: question` block to the conductor's to-lane.md, in the `mailbox-watch.mjs --send` format. */
function sendQuestion(env, { body, seq = "auto", from = "integrator" }) {
  const text = fs.existsSync(env.toLane) ? fs.readFileSync(env.toLane, "utf8") : "";
  const n = (text.match(/^--- msg/gm) ?? []).length + 1;
  const seqLine = seq === null ? "" : `seq: ${seq === "auto" ? n : seq}\n`;
  const sep = text === "" ? "" : text.endsWith("\n\n") ? "" : text.endsWith("\n") ? "\n" : "\n\n";
  const block = `--- msg\n${seqLine}from: ${from}\ntype: question\nre: question\ntime: 2026-11-30T10:00:0${n}Z\nhop: —\n---\n${body}\n`;
  fs.mkdirSync(path.dirname(env.toLane), { recursive: true });
  fs.writeFileSync(env.toLane, text + sep + block);
}

test("S2 — The conductor script names the waiting window: with integrator window 42 open and one type: question message in the conductor's mailbox, check prints that window 42 is waiting for an answer, with the question text", async () => {
  // WHY: the conductor session must learn which window waits and what it asks without reading the mailbox by hand;
  // a question from an earlier integrator must never be attributed to the open one, and check stays read-only
  // so a repeated check neither consumes nor rewrites anything.
  const C = await loadConductor();
  const env = makeEnv();

  // Open wave 1 with the scripted driver handing out window id 42 → state: integrator-open, windowId "42".
  const h0 = makeDeps();
  h0.driver.nextId = 42;
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], h0), 0, dump(h0));
  const st = readState(env);
  assert.deepEqual([String(st.windowId), st.step], ["42", "integrator-open"], "conductor state: integrator window 42 open");
  const driver = h0.driver;

  // Control: no question from this window → output byte-identical to the alive line alone.
  const hc = makeDeps({ driver });
  assert.equal(await cli(C, env, ["check"], hc), 0, dump(hc));
  assert.deepEqual(hc.out, [OUT.ok(1, "42")], "no question from the open window: only the alive line");

  // The open integrator sends one question (the conductor mailbox's first message: seq 1).
  sendQuestion(env, { body: "Approve the manifest as shown?" });
  const stateBefore = fs.readFileSync(env.statePath, "utf8");
  const toLaneBefore = fs.readFileSync(env.toLane, "utf8");
  const toIntegratorBefore = fs.existsSync(env.toIntegrator) ? fs.readFileSync(env.toIntegrator, "utf8") : null;

  const h = makeDeps({ driver });
  assert.equal(await cli(C, env, ["check"], h), 0, dump(h));
  assert.deepEqual(h.out, [OUT.ok(1, "42"), waiting("42", "1", "Approve the manifest as shown?")], `the alive line, then one waiting line naming window 42 and the question\n${dump(h)}`);
  assert.equal(h.out[1], "integrator waiting for an answer — window 42, to-lane#1: Approve the manifest as shown?", "the spec's S2 example line, byte for byte");
  assert.deepEqual(h.err, [], "nothing on stderr");
  assert.equal(driver.opens.length, 1, "check opens no window");
  assert.equal(h.calls.prState.length + h.calls.handoffCheck.length + h.calls.closeFinished.length, 0, "check runs no fact seam and no launcher");

  // Read-only: no state write, no mailbox write.
  assert.equal(fs.readFileSync(env.statePath, "utf8"), stateBefore, "the state file is untouched");
  assert.equal(fs.readFileSync(env.toLane, "utf8"), toLaneBefore, "to-lane.md is untouched");
  assert.equal(fs.existsSync(env.toIntegrator) ? fs.readFileSync(env.toIntegrator, "utf8") : null, toIntegratorBefore, "to-integrator.md is untouched (the conductor never answers)");

  // A repeated check prints it again while the window stays open.
  const h2 = makeDeps({ driver });
  assert.equal(await cli(C, env, ["check"], h2), 0, dump(h2));
  assert.deepEqual(h2.out, h.out, "a repeated check prints the same waiting line again");

  // A multi-line question with no seq header: whitespace runs collapse to one space; seq falls back to the 1-based index.
  sendQuestion(env, { body: "Which lane first?\n\n  t1   or\tt2?", seq: null });
  const h3 = makeDeps({ driver });
  assert.equal(await cli(C, env, ["check"], h3), 0, dump(h3));
  assert.deepEqual(h3.out, [OUT.ok(1, "42"), waiting("42", "1", "Approve the manifest as shown?"), waiting("42", "2", "Which lane first? t1 or t2?")], `questions in file order; collapsed body; index fallback for a missing seq\n${dump(h3)}`);

  // A question an earlier integrator window left before this one opened sits below the report floor: never counted.
  const envF = makeEnv();
  sendQuestion(envF, { body: "An earlier window's question?" });
  const hf0 = makeDeps();
  hf0.driver.nextId = 42;
  assert.equal(await cli(C, envF, ["open", "--manifest", envF.manifest, "--wave", "1"], hf0), 0, dump(hf0));
  const hf = makeDeps({ driver: hf0.driver });
  assert.equal(await cli(C, envF, ["check"], hf), 0, dump(hf));
  assert.deepEqual(hf.out, [OUT.ok(1, "42")], `a question from before this window opened prints no waiting line\n${dump(hf)}`);

  // Once the window is gone no waiting line is printed (the gone branch is unchanged).
  driver.win("42").exists = false;
  const hg = makeDeps({ driver });
  await cli(C, env, ["check"], hg);
  assert.ok(![...hg.out, ...hg.err].some((l) => l.startsWith("integrator waiting for an answer")), `no waiting line when the window is gone\n${dump(hg)}`);
});

// ---------------------------------------------------------------------------
// S3 — the composed conductor prompt
// ---------------------------------------------------------------------------

test("S3 — The conductor SOP notifies the human: on a waiting-for-answer line the conductor notifies the human with the window id and the question, and does not answer the question itself", () => {
  // WHY: the conductor relays, it does not decide; the human answers in the integrator's window. Notifying once
  // per message keeps a repeated check from re-paging the human.
  const raw = rawSop("skill-conductor.md");
  assert.equal(raw.split("\n").length - 1, CONDUCTOR_SOP_LINES, "the insert is in place on one line: the conductor SOP keeps its line count");
  const rawLines = raw.split("\n").filter((l) => l.includes(WATCH_ANCHOR));
  assert.equal(rawLines.length, 1, "Loop step 2 holds the anchor once");
  assert.ok(rawLines[0].endsWith(WATCH_ANCHOR + " " + WATCH_QUESTION), "the raw Loop step 2 line ends with the anchor, one space, then sop.watch.question verbatim");

  const served = fillInstallRoot(WATCH_QUESTION);
  const text = composed("conductor", "skill-conductor.md");
  const lines = text.split("\n").filter((l) => l.includes(WATCH_ANCHOR));
  assert.equal(lines.length, 1, "the composed prompt holds Loop step 2's anchor once");
  const line = lines[0];
  assert.ok(line.endsWith(WATCH_ANCHOR + " " + served), "the composed Loop step 2 ends with the question rule, in place after the anchor");
  assert.equal(count(text, served), 1, "the question rule is served exactly once");

  // Scenario mapping: the waiting line is the e474.check-waiting line with its fields as placeholders.
  assert.ok(line.includes("for each `" + waiting("<id>", "<n>", "<question>") + "` line it prints"), "acts on each waiting-for-answer line check prints");
  assert.ok(line.includes("notify the human that window `<id>` is waiting for an answer, with the question"), "notifies the human with the window id and the question");
  assert.ok(line.includes("never answer the question yourself: the human answers it in that window."), "never answers the question itself");
  assert.ok(line.includes("once per message"), "notifies once per message");

  // Served-text rules.
  assert.ok(!BARE_TICKET_RE.test(WATCH_QUESTION), "the inserted text carries no bare ticket id");
  assert.ok(!BARE_TICKET_RE.test(stripOrigin(line)), "the served Loop step 2 line carries no bare ticket id");
  assert.ok(!/\bTask\w*/.test(WATCH_QUESTION), "the inserted text carries no Task… word");
});
