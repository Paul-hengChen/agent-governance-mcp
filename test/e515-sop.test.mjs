// Coded by @qa-engineer
// Tests (T-E515-05) for docs/tickets/E515.md S8 (specs/e515-conductor-refresh.md, design decision 6; Copy / Strings
// out.handover, err.handover-failed, out.reminder, err.prev-not-closed, sop.last-wave).
// WHY: the script's hand-over only works if the conductor session acts on its lines: a conductor that kept
// watching after `opened conductor …` would run beside its successor (two conductors over one mailbox); one that
// ignored `conductor not opened …` would leave the run without a conductor and the human without a word. The
// served SOP is what the agent receives, so it must say: stop on hand-over, tell the human on failure, a conductor
// starting at `wave-closed` runs `wave-done`, pass the close / reminder lines on, and the last conductor keeps its
// window with the done notice. The old "the only session that stays open across the waves" claim must go.
// The text ships to every adopter, so no bare ticket id and no path that exists only in this repository.
// Anchored on headings and line prefixes only (never line numbers or the file's end), so a line inserted after the
// title or a section appended at the end leaves these checks as they are. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;
const PLACEHOLDER = "<agc install>";
const served = (s) => s.split(PLACEHOLDER).join(ROOT);
const DESCRIPTION =
  "Conductor — open a fresh integrator session for each wave of an approved fan-out manifest, check its wave-done report, close it. Human-started; writes no handoff state.";

// Copy / Strings (docs/tickets/E515.md), as the SOP quotes them.
const HANDOVER_LINE = "opened conductor — window <id>; this conductor stops now";
const FAILED_PREFIX = "conductor not opened — ";
const REMINDER_PREFIX = "close the earlier conductor's window by hand";
const NOT_CLOSED_PREFIX = "not closed conductor — ";
const LAST_WAVE = "notify the human that every wave of the manifest is done, and stop";

const made = [];
after(() => {
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

/** The composed `conductor` prompt text as an MCP client receives it. */
async function composedConductor() {
  const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e515-sop-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return buildPromptForRole("skill-conductor.md", DESCRIPTION, ws).messages[0].content.text;
}

const rawSop = () => fs.readFileSync(path.join(ROOT, "content", "skill-conductor.md"), "utf8");

/** The lines of the `## <name>` section (heading excluded), up to the next `## ` heading. */
function h2Section(text, name) {
  const lines = text.split("\n");
  const at = lines.indexOf(`## ${name}`);
  if (at < 0) return undefined;
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at + 1, end < 0 ? lines.length : end);
}

const linesWith = (lines, ...needles) => lines.filter((l) => needles.every((n) => l.includes(n)));

test("S8: the served conductor SOP drops the stays-open claim, and a ## Hand-over section between ## Loop and ## The integrator gone says: stop the watch and end on opened conductor, tell the human then end on conductor not opened, run wave-done when starting at wave-closed, pass the reminder and not-closed lines on, and the last conductor keeps its window with the done notice; no bare ticket id or repo-only path", async () => {
  const raw = rawSop();
  const text = await composedConductor();

  // The stays-open claim is gone, in the file and in what is served.
  for (const [label, t] of [["SOP file", raw], ["served prompt", text]]) {
    assert.ok(!t.includes("the only session that stays open across the waves"), `${label}: no "the only session that stays open across the waves"`);
    assert.ok(!/stays open across the waves/.test(t), `${label}: no "stays open across the waves"`);
  }
  const purpose = h2Section(raw, "Purpose");
  assert.ok(purpose, "the SOP has a ## Purpose section");
  assert.match(purpose.join("\n"), /hands? over/, "Purpose: the conductor hands over to a fresh session");
  assert.match(purpose.join("\n"), /wave boundary/, "Purpose: at each wave boundary");

  // Placement: ## Hand-over after ## Loop and before ## The integrator gone.
  const heads = raw.split("\n").filter((l) => l.startsWith("## "));
  const iLoop = heads.indexOf("## Loop");
  const iHand = heads.indexOf("## Hand-over");
  const iGone = heads.indexOf("## The integrator gone");
  assert.ok(iHand >= 0, `the SOP has a ## Hand-over section\n${heads.join("\n")}`);
  assert.equal(heads.filter((h) => h === "## Hand-over").length, 1, "one ## Hand-over section");
  assert.ok(iLoop >= 0 && iGone >= 0 && iLoop < iHand && iHand < iGone, `## Loop < ## Hand-over < ## The integrator gone\n${heads.join("\n")}`);
  const hand = h2Section(raw, "Hand-over");
  const handText = hand.join("\n").trim();
  assert.ok(text.includes(served(handText)), "the composed prompt serves the Hand-over section (install path filled)");

  // On `opened conductor …`: stop the mailbox watch and end, running nothing else.
  const stop = linesWith(hand, "`" + HANDOVER_LINE + "`");
  assert.equal(stop.length, 1, `one Hand-over line quotes out.handover\n${handText}`);
  assert.match(stop[0], /mailbox watch/, "it names the mailbox watch");
  assert.match(stop[0], /\bends?\b/, "this session ends");
  assert.match(stop[0], /(nothing else|no further command|no other command)/, "and runs nothing else");

  // On `conductor not opened — …`: tell the human to open a conductor session, then stop the watch and end.
  const failed = linesWith(hand, "`" + FAILED_PREFIX);
  assert.equal(failed.length, 1, `one Hand-over line quotes err.handover-failed\n${handText}`);
  assert.match(failed[0], /human/, "it tells the human");
  assert.match(failed[0], /open a conductor session/, "to open a conductor session");
  assert.match(failed[0], /mailbox watch/, "then stops the mailbox watch");
  assert.match(failed[0], /\bends?\b/, "and ends");
  assert.ok(failed[0].indexOf("human") < failed[0].search(/\bends?\b/), "the human is told before the session ends");

  // A conductor that starts at step `wave-closed` runs `conductor.mjs wave-done`.
  assert.ok(linesWith(hand, "`wave-closed`", "`conductor.mjs wave-done`").length >= 1, `a Hand-over line: start at wave-closed → conductor.mjs wave-done\n${handText}`);

  // The reminder and the not-closed lines are passed on to the human.
  const pass = linesWith(hand, "`" + REMINDER_PREFIX, "`" + NOT_CLOSED_PREFIX);
  assert.equal(pass.length, 1, `one Hand-over line quotes both out.reminder and err.prev-not-closed\n${handText}`);
  assert.match(pass[0], /human/, "passed on to the human");

  // The last conductor: the done notice stays in the SOP, and its window stays open.
  assert.ok(raw.includes(LAST_WAVE), "the SOP still says notify the human that every wave of the manifest is done, and stop");
  assert.ok(text.includes(LAST_WAVE), "served too");
  const last = linesWith(hand, "`all waves done`");
  assert.ok(last.length >= 1, `a Hand-over line names the conductor that prints all waves done\n${handText}`);
  assert.ok(last.some((l) => /(keeps its window open|window stays open|stays open)/.test(l)), "the last conductor's window stays open");

  // Loop step 3's every-fact-met bullet names the hand-over; Resume names the conductor-window fields.
  const loop = h2Section(raw, "Loop");
  const met = loop.filter((l) => l.startsWith("   - Every fact met"));
  assert.equal(met.length, 1, "one every-fact-met sub-bullet in Loop step 3");
  assert.ok(met[0].includes("`" + HANDOVER_LINE + "`"), "the every-fact-met bullet quotes the hand-over line");
  assert.ok(met[0].includes("`wave-closed`"), "and names the run at wave-closed that opens the next integrator");
  const resume = h2Section(raw, "Resume");
  assert.ok(resume && /conductor[- ]window/.test(resume.join("\n")), "Resume: the state also records the conductor-window fields");

  // Adopter safety: no bare ticket id, no URL, no path that exists only in this repository.
  for (const [label, t] of [["Hand-over", handText], ["Purpose", purpose.join("\n")], ["every-fact-met bullet", met[0]], ["Resume", resume.join("\n")]]) {
    assert.ok(!BARE_TICKET_RE.test(t), `${label}: no bare ticket id`);
    assert.ok(!/https?:\/\//.test(t), `${label}: no URL`);
    assert.ok(!/(docs\/tickets|docs\/discussions|specs\/|test\/|qa_reports\/|tools\/conductor\.ts)/.test(t), `${label}: no repo-only path`);
  }
  assert.ok(!BARE_TICKET_RE.test(raw), "the whole SOP: no bare ticket id");
});
