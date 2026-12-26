import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { fillInstallRoot } = await import(path.join(ROOT, "dist", "prompts", "install-root.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

const TMP_DIRS = [];
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

const QUESTION_START = "- Everything else follows Constitution §1 brevity.";
const QUESTION_BULLET =
  QUESTION_START +
  " **A question for the human under a conductor** (*Under a conductor*, Stage 3): ask it as plain text in this window, never with a menu, because mail and timers only queue behind an open menu; send every question you put to the human in this session to the conductor's mailbox as well, as one `type: question` holding the question text — `node <agc install>/scripts/mailbox-watch.mjs <mailbox>/to-lane.md --send --from integrator --type question --re \"question\" --body \"<the question>\"` — so the conductor can tell the human that this window is waiting for an answer; when a question gets no answer, restate it in plain text in this window before you stop.";
const STOP_START = "- **A stop that waits for the human under a conductor**";
const STOP_BULLET =
  STOP_START +
  " (*Under a conductor*, Stage 3): when you stop and wait for the human with no question to put, send that stop to the conductor's mailbox with the same command, once for each stop, as a `type: question` with the subject `question` whose body says what stopped and what you wait for; without that mail the conductor cannot tell the human that this window waits.";

function rawText() {
  const raw = fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf-8");
  return raw.replace(/<!-- origin:start -->.*?<!-- origin:end -->/g, "");
}

function servedText() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e725-integrator-"));
  TMP_DIRS.push(ws);
  fs.mkdirSync(path.join(ws, ".current"));
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

function splitAtOutput(label, text) {
  const lines = text.split("\n");
  const at = lines.indexOf("## Output");
  assert.ok(at >= 0, `${label}: the text has a part Output`);
  assert.equal(lines.lastIndexOf("## Output"), at, `${label}: the text has only one part Output`);
  const next = lines.findIndex((l, i) => i > at && /^(#{1,2} |---$)/.test(l));
  const end = next < 0 ? lines.length : next;
  return { rules: lines.slice(0, end), output: lines.slice(at + 1, end) };
}

test("S1: the integrator's Output tells it to mail the conductor every stop where it waits for the human, and its rule for a question is unchanged", () => {
  const forms = [
    { label: "content/skill-integrator.md", text: rawText(), question: QUESTION_BULLET, stop: STOP_BULLET },
    { label: "the served integrator prompt", text: servedText(), question: fillInstallRoot(QUESTION_BULLET), stop: fillInstallRoot(STOP_BULLET) },
  ];

  for (const { label, text, question, stop } of forms) {
    const { rules, output } = splitAtOutput(label, text);

    assert.deepEqual(
      output.filter((l) => l.startsWith(QUESTION_START)),
      [question],
      `${label}: the bullet about a question for the human is the same as before, with nothing added to its line`,
    );

    assert.equal(
      rules.filter((l) => l.startsWith(STOP_START)).length,
      1,
      `${label}: exactly one bullet covers a stop with no question; without it a human who is away never learns that the window waits`,
    );
    assert.equal(
      output[output.indexOf(question) + 1],
      stop,
      `${label}: right after the question bullet, whose command it reuses, the stop bullet sends each stop once to the conductor's mailbox as a type: question with the subject question, its body saying what stopped and what is waited for`,
    );

    const rulesText = rules.join("\n");
    assert.ok(!rulesText.includes("scripts/conductor.mjs"), `${label}: the integrator is never pointed at the conductor's own script`);
    assert.doesNotMatch(rulesText, BARE_TICKET_RE, `${label}: the rule text names no ticket id, which means nothing in another workspace`);
  }
});
