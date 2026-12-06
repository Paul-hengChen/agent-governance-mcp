// Coded by @qa-engineer
// Tests (T-E507-01) for docs/tickets/E507.md S1-S7 (spec: specs/e507-iterm-timeout.md).
// WHY: a hung iTerm must not block `conductor.mjs check`; a timed-out probe reads unknown, never gone,
// while every other probe outcome (false, true, a non-timeout error, the launcher path) behaves as before.
// Driven through the CLI entry over the e466 / e443b stand-ins (no iTerm2); the harnesses are not edited.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  ROOT, loadConductor, makeEnv, makeDeps, cleanup, cli, dump, readState, OUT,
} from "./fixtures/e466/harness.mjs";
import * as LH from "./fixtures/e443b/harness.mjs";

const made = [];
after(() => {
  cleanup();
  LH.cleanup();
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

// Copy / Strings (docs/tickets/E507.md, verbatim).
const unknownLine = (n, id) =>
  `integrator window unknown — wave ${n}, window ${id}; the window check timed out, checking again at the next watch`;
const SOP_SENTENCE =
  "An integrator window unknown line is not a gone integrator: keep watching; the next watch expiry runs check again.";

/** The error Node's execFileSync throws when its `timeout` fires (code ETIMEDOUT). */
const timeoutError = () => Object.assign(new Error("spawnSync osascript ETIMEDOUT"), { code: "ETIMEDOUT" });

/** Opens wave `wave` through `open`, with the driver handing out window id `windowId`; returns the shared driver. */
async function openWave(C, env, { wave, windowId }) {
  const h = makeDeps();
  h.driver.nextId = Number(windowId);
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", String(wave)], h), 0, dump(h));
  const id = h.driver.opens.at(-1).id;
  assert.equal(id, windowId, "sanity: the integrator got the requested window id");
  assert.equal(readState(env).step, "integrator-open", "sanity: state at integrator-open");
  return h.driver;
}

/** Appends one integrator `type: question` block to the conductor mailbox's to-lane.md. */
function sendQuestion(env, seq, body) {
  const block = `--- msg\nseq: ${seq}\nfrom: integrator\ntype: question\nre: merge order\ntime: 2026-11-28T10:00:00Z\nhop: —\n---\n${body}\n`;
  fs.mkdirSync(path.dirname(env.toLane), { recursive: true });
  fs.appendFileSync(env.toLane, block);
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — the osascript runner carries a 30-second timeout
// ---------------------------------------------------------------------------------------------------------------

test("S1: the lane launcher exports the window-call timeout OSASCRIPT_TIMEOUT_MS = 30000 and the default osascript runner of createItermDriver passes it as the timeout option", async () => {
  // WHY: a single shared constant bounds every iTerm call (open, contents, write, exists, close) of both the
  // launcher and the conductor; the ruling fixes it at 30 s, not configurable.
  const L = await LH.loadLaunch();
  assert.equal(L.OSASCRIPT_TIMEOUT_MS, 30000, "exported window-call timeout is 30000 ms");

  // The default runner is runOsascript (createItermDriver's default parameter), and its execFileSync("osascript", …)
  // call carries `timeout: OSASCRIPT_TIMEOUT_MS` — read from the source, as the ticket allows.
  const src = fs.readFileSync(path.join(ROOT, "tools", "lane-launch.ts"), "utf8");
  assert.match(src, /export function createItermDriver\(\s*run: OsascriptRunner = runOsascript\s*\)/, "createItermDriver's default runner is runOsascript");
  const start = src.indexOf("export const runOsascript");
  assert.ok(start >= 0, "runOsascript is defined in tools/lane-launch.ts");
  const end = src.indexOf(";\n", src.indexOf('execFileSync("osascript"', start));
  assert.ok(end > start, "runOsascript calls execFileSync(\"osascript\", …)");
  const runner = src.slice(start, end);
  assert.match(runner, /execFileSync\("osascript",[\s\S]*\{[^}]*\btimeout:\s*OSASCRIPT_TIMEOUT_MS\b[^}]*\}\s*\)/, `the osascript call passes timeout: OSASCRIPT_TIMEOUT_MS\n${runner}`);
  assert.match(src, /export const OSASCRIPT_TIMEOUT_MS\s*=\s*30_?000\s*;/, "the constant is declared in the source with value 30000");
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — a timed-out probe reads unknown
// ---------------------------------------------------------------------------------------------------------------

test("S2: check with an exists probe that throws ETIMEDOUT prints the integrator window unknown line, exits 0, prints no integrator gone and leaves step integrator-open", async () => {
  // WHY: a timeout says nothing about the window; reporting it gone would make the conductor tell the human the
  // integrator is gone while it is still working. Unknown + exit 0 + no saved step lets the next watch retry.
  const C = await loadConductor();
  const env = makeEnv();
  const driver = await openWave(C, env, { wave: 2, windowId: "42" });
  const stateBefore = fs.readFileSync(env.statePath, "utf8");
  let probes = 0;
  driver.exists = async () => {
    probes++;
    throw timeoutError();
  };

  const h = makeDeps({ driver });
  const code = await cli(C, env, ["check"], h);
  assert.equal(code, 0, dump(h));
  assert.ok(probes >= 1, "the window probe ran");
  assert.ok(h.out.includes(unknownLine(2, "42")), dump(h));
  assert.equal(unknownLine(2, "42"), "integrator window unknown — wave 2, window 42; the window check timed out, checking again at the next watch", "sanity: check.unknown verbatim");
  assert.ok(![...h.out, ...h.err].some((l) => l.startsWith("integrator gone")), dump(h));
  assert.equal(readState(env).step, "integrator-open", "recorded step unchanged");
  assert.equal(fs.readFileSync(env.statePath, "utf8"), stateBefore, "no step saved: the state file is byte-identical");
  assert.equal(driver.opens.length, 1, "no window opened");
  assert.equal(h.calls.prState.length + h.calls.handoffCheck.length + h.calls.closeFinished.length, 0, "check runs no other seam");
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — a definite false still reads gone (characterization)
// ---------------------------------------------------------------------------------------------------------------

test("S3: check with an exists probe that returns false and no wave-done report prints integrator gone and saves step integrator-gone", async () => {
  // WHY: the timeout branch must catch only ETIMEDOUT; a window iTerm definitely reports missing is still gone.
  const C = await loadConductor();
  const env = makeEnv();
  const driver = await openWave(C, env, { wave: 2, windowId: "42" });
  driver.exists = async () => false;

  const h = makeDeps({ driver });
  const code = await cli(C, env, ["check"], h);
  assert.equal(code, 1, dump(h));
  assert.ok(h.err.includes(OUT.gone(2, env.manifestKey, "42")), dump(h));
  assert.ok(!h.out.some((l) => l.startsWith("integrator window unknown")), dump(h));
  assert.equal(readState(env).step, "integrator-gone");
  assert.equal(driver.opens.length, 1, "no new window");
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — a live window reads as today (characterization)
// ---------------------------------------------------------------------------------------------------------------

test("S4: check with an exists probe that returns true prints exactly the integrator alive line and the waiting-question lines", async () => {
  // WHY: the live path feeds the conductor's question relay; its output must not change byte for byte.
  const C = await loadConductor();
  const env = makeEnv();
  const driver = await openWave(C, env, { wave: 2, windowId: "42" });
  driver.exists = async () => true;

  // Without a question: exactly the alive line.
  const h = makeDeps({ driver });
  assert.equal(await cli(C, env, ["check"], h), 0, dump(h));
  assert.deepEqual(h.out, [OUT.ok(2, "42")]);
  assert.deepEqual(h.err, []);

  // With one integrator question: the alive line, then the waiting line.
  sendQuestion(env, 1, "Merge t2 before t3?");
  const hq = makeDeps({ driver });
  assert.equal(await cli(C, env, ["check"], hq), 0, dump(hq));
  assert.deepEqual(hq.out, [
    OUT.ok(2, "42"),
    "integrator waiting for an answer — window 42, to-lane#1: Merge t2 before t3?",
  ]);
  assert.deepEqual(hq.err, []);
  assert.equal(readState(env).step, "integrator-open", "a live check saves no step");
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — the launcher keeps a timed-out lane running (characterization)
// ---------------------------------------------------------------------------------------------------------------

test("S5: a launcher poll whose exists probe throws ETIMEDOUT keeps the lane running and prints no window gone line", async () => {
  // WHY: a slow iTerm must never mark a live lane window-gone (the next run would open a second session in the
  // same worktree). The launcher already reads a failed probe as a window still there; the shared timeout adds a
  // new way to fail, which must take the same path.
  const L = await LH.loadLaunch();
  const env = LH.makeEnv({ lanes: [{ lane: "t1", tickets: ["T1"], wave: 1, deps: [] }] });
  let probes = 0;
  let statusWhileTimingOut;
  const h = LH.makeDeps(env, {
    onPoll: (n) => {
      if (n === 1) {
        h.driver.exists = async () => {
          probes++;
          throw timeoutError();
        };
      }
      if (n === 4) {
        statusWhileTimingOut = LH.laneStatus(env, "t1");
        delete h.driver.exists; // back to the prototype probe
        LH.laneReport(env, "t1");
      }
    },
  });
  const r = await LH.runCore(L, env, h.deps);
  assert.equal(r.stopped, false, h.out.join("\n"));
  assert.equal(r.code, 0, h.out.join("\n"));
  assert.ok(probes >= 1, "the launcher probed the window while it timed out");
  assert.equal(statusWhileTimingOut, "running", "the lane stayed running while the probe timed out");
  assert.ok(!h.out.some((l) => l.startsWith("window gone t1")), h.out.join("\n"));
  assert.ok(h.out.includes("finished t1 — lane report"), h.out.join("\n"));
  assert.equal(LH.laneStatus(env, "t1"), "finished");
});

// ---------------------------------------------------------------------------------------------------------------
// S6 — the conductor SOP says to keep watching
// ---------------------------------------------------------------------------------------------------------------

test("S6: the served conductor SOP's The integrator gone paragraph ends with the keep-watching sentence", async () => {
  // WHY: the conductor session acts on `check`'s lines; without this sentence an unknown line could be read as a
  // gone integrator and escalated to the human. Only that paragraph's ending is asserted — no other section
  // (in particular not *Limits*) is frozen.
  const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e507-prompt-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  const text = buildPromptForRole("skill-conductor.md", "conductor", ws).messages[0].content.text;

  const lines = text.split("\n");
  const at = lines.findIndex((l) => l.trim() === "## The integrator gone");
  assert.ok(at >= 0, "the served SOP has a ## The integrator gone section");
  let i = at + 1;
  while (i < lines.length && lines[i].trim() === "") i++;
  const para = [];
  while (i < lines.length && lines[i].trim() !== "" && !lines[i].startsWith("#")) para.push(lines[i++]);
  const paragraph = para.join("\n").trimEnd();
  assert.ok(paragraph.startsWith("`conductor.mjs check` prints `integrator gone`"), `sanity: the paragraph found\n${paragraph}`);
  assert.ok(paragraph.endsWith(` ${SOP_SENTENCE}`), `The integrator gone paragraph ends with the keep-watching sentence\n${paragraph}`);
  assert.equal(paragraph.split(SOP_SENTENCE).length - 1, 1, "the sentence appears once in the paragraph");
});

// ---------------------------------------------------------------------------------------------------------------
// S7 — a non-timeout probe error behaves as today (characterization)
// ---------------------------------------------------------------------------------------------------------------

test("S7: check with an exists probe that throws a non-timeout error lets the error propagate, prints no integrator window unknown line and leaves the state file unchanged", async () => {
  // WHY: only ETIMEDOUT means "the probe could not answer in time"; any other failure (permission, a missing
  // osascript, a code-less error) must surface as it does today instead of being swallowed as unknown.
  const C = await loadConductor();
  for (const [label, makeError] of [
    ["EACCES", () => Object.assign(new Error("spawnSync osascript EACCES"), { code: "EACCES" })],
    ["no code", () => new Error("osascript failed")],
  ]) {
    const env = makeEnv();
    const driver = await openWave(C, env, { wave: 2, windowId: "42" });
    const stateBefore = fs.readFileSync(env.statePath, "utf8");
    const thrown = makeError();
    driver.exists = async () => {
      throw thrown;
    };

    const h = makeDeps({ driver });
    await assert.rejects(cli(C, env, ["check"], h), (e) => e === thrown, `${label}: the probe's own error propagates out of check\n${dump(h)}`);
    assert.ok(![...h.out, ...h.err].some((l) => l.startsWith("integrator window unknown")), `${label}: no unknown line\n${dump(h)}`);
    assert.equal(readState(env).step, "integrator-open", `${label}: recorded step unchanged`);
    assert.equal(fs.readFileSync(env.statePath, "utf8"), stateBefore, `${label}: no step saved`);
  }
});
