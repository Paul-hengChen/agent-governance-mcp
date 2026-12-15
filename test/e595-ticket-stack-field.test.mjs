// Coded by @qa-engineer
// Tests (T-E595-01, T-E595-02) for docs/tickets/E595.md S1-S5 and S7 (specs/e595-ticket-stack-field.md): an optional
// ticket field `stack:` chooses the stack pack per ticket.
// WHY: E594's `defaultStack` picks one stack for a whole workspace, but a repository holding a Python server and a
// SwiftUI client needs one stack per ticket (ruling R3: one ticket, one stack). The contract:
//   (1) the active ticket's `stack:` (the ticket file whose `id` matches, ignoring case, the ticket id at the start of
//       `active_feature`) decides the stack on BOTH render paths (buildPromptForRole and switchRole), and wins over
//       `defaultStack`;
//   (2) no ticket id, no stack field or no matching ticket file falls back to `defaultStack`;
//   (3) the ticket checker accepts a stack with a pack (built in or in the workspace's .current/) and reports, with a
//       problem line naming the value and exit 1, a stack with no pack or a value that is not a stack name;
//   (4) `agc feature start` copies the primary's `.current/stack-*.md` into a new lane exactly when it copies
//       `.current/.config.json`: only when the lane's `.current/` is git-ignored.
// Public interface only: dist/prompts/build.js buildPromptForRole, dist/tools/role.js switchRole, the handoff state
// (written through the FileHandoffStorage the server uses), the ticket file and pack file formats, the
// `.current/.config.json` key `defaultStack`, scripts/check-tickets.mjs and `agc feature start` (bin/agc-init.mjs).
// Every fixture (workspace, ticket files, packs, git repos) is built in os.tmpdir() at runtime; no document is read.
// S6 is a command scenario (node scripts/check-tickets.mjs templates/ticket.md) run by the judge, not here.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { switchRole } = await imp("dist/tools/role.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");

setActiveStorage(new FileHandoffStorage());

const CHECK_TICKETS = path.join(ROOT, "scripts", "check-tickets.mjs");
const AGC_INIT = path.join(ROOT, "bin", "agc-init.mjs");

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e595-stack-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;
const freshDir = (prefix) => {
  const d = path.join(TMP, `${prefix}-${seq++}`);
  fs.mkdirSync(d, { recursive: true });
  return d;
};
const writeFile = (abs, content) => {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};

// ---------------------------------------------------------------------------------------------------------------
// Fixture builders
// ---------------------------------------------------------------------------------------------------------------

// The slots of each role (E594 ticket change 1), so a pack can fill every one with marker text.
const STACK_SLOTS = {
  "sr-engineer": ["references", "geometry-read", "render-self-check", "build-check", "security-checks"],
  "qa-engineer": ["references", "test-runner"],
  "code-reviewer": ["references", "coverage", "suite-run"],
};
const ROLES = Object.keys(STACK_SLOTS);

/** Marker text for one slot of one role in the pack tagged `tag`; no tag's markers are a substring of another's. */
const marker = (tag, role, slot) => `E595MARK-${tag}-${role}-${slot}-END`;

/** A pack (E594 file format: `## <role>` sections, `### <slot>` values) filling every slot with marker text. */
function packText(tag) {
  const lines = [`# E595 fixture pack ${tag}`, ""];
  for (const role of ROLES) {
    lines.push(`## ${role}`, "");
    for (const slot of STACK_SLOTS[role]) lines.push(`### ${slot}`, "", marker(tag, role, slot), "");
  }
  return lines.join("\n");
}

/** Ticket file text (docs/ticket-format.md field block + one scenario). `stack` undefined = no stack line. */
function ticketText({ id = "E900", stack } = {}) {
  const fields = [
    `id: ${id}`,
    "title: Demo ticket for the stack field",
    "priority: P2",
    "depends on: []",
    "allowed paths: [src/demo.ts]",
    "needs device or person: no",
    "status: not started",
    "source:",
  ];
  if (stack !== undefined) fields.push(`stack: ${stack}`.trimEnd());
  return [
    "---", ...fields, "---", "",
    "## Scenarios", "",
    "### S1 — A demo scenario", "",
    "- Given a start",
    "- When it happens",
    "- Then a result",
    "- Verification: automated test", "",
  ].join("\n");
}

/**
 * A temp workspace (no git: the handoff lives at .current/_primary/handoff.md, the primary-lane path).
 * `packs`: stack name -> tag, written as .current/stack-<name>.md. `tickets`: file name -> ticketText options, written
 * into the default ticket directory docs/tickets/. `defaultStack`: written to .current/.config.json when defined.
 * `activeFeature`: written as the handoff's active_feature when defined.
 */
async function workspace({ packs = {}, tickets = {}, defaultStack, activeFeature } = {}) {
  const ws = freshDir("ws");
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  if (defaultStack !== undefined) {
    writeFile(path.join(ws, ".current", ".config.json"), JSON.stringify({ schema_version: 2, defaultStack }));
  }
  for (const [name, tag] of Object.entries(packs)) writeFile(path.join(ws, ".current", `stack-${name}.md`), packText(tag));
  for (const [file, opts] of Object.entries(tickets)) writeFile(path.join(ws, "docs", "tickets", file), ticketText(opts));
  if (activeFeature !== undefined) {
    await new FileHandoffStorage().writeState(ws, activeFeature, "In_Progress", [], ["e595 fixture"]);
  }
  return ws;
}

/** The sr/qa/code-reviewer SOP as buildPromptForRole serves it (whole prompt text: markers appear only in the SOP). */
const viaBuild = (role, ws) => buildPromptForRole(`skill-${role}.md`, `e595 ${role}`, ws, false).messages[0].content.text;

/** The SOP switchRole serves. */
function viaSwitch(role, ws) {
  const res = JSON.parse(switchRole(role, ws));
  assert.equal(res.error, undefined, `switchRole(${role}) served without error`);
  return res.sop;
}

const PATHS = { buildPromptForRole: viaBuild, switchRole: viaSwitch };

/** Every slot marker of `tag` for `role` is in `text`. */
function assertHasPack(text, tag, role, where) {
  for (const slot of STACK_SLOTS[role]) {
    assert.ok(text.includes(marker(tag, role, slot)), `${where}: holds pack ${tag}'s ${role}/${slot} marker`);
  }
}

/** No marker of `tag` (any role, any slot) is in `text`. */
function assertLacksPack(text, tag, where) {
  assert.ok(!text.includes(`E595MARK-${tag}-`), `${where}: holds no marker text of pack ${tag}`);
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — The ticket's stack is used
// ---------------------------------------------------------------------------------------------------------------

test("S1: with no defaultStack, the active ticket's stack: fixture puts the fixture pack's marker text in the sr-engineer, qa-engineer and code-reviewer SOPs on both paths", async () => {
  // WHY: the ticket's own `stack:` is the per-ticket choice R3 asks for; with no defaultStack the only way the
  // fixture pack's text can reach the SOPs is through the active ticket (E900, matched from e900-demo ignoring case).
  const ws = await workspace({
    packs: { fixture: "fx" },
    tickets: { "E900.md": { id: "E900", stack: "fixture" } },
    activeFeature: "e900-demo",
  });
  for (const [pathName, serve] of Object.entries(PATHS)) {
    for (const role of ROLES) assertHasPack(serve(role, ws), "fx", role, `S1 ${pathName}(${role})`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — The ticket's stack wins over defaultStack
// ---------------------------------------------------------------------------------------------------------------

test("S2: with defaultStack fixture-a and the active ticket's stack: fixture-b, the sr-engineer SOP holds the fixture-b marker text and not the fixture-a text on both paths", async () => {
  // WHY: the workspace default is the fallback; a ticket that names a stack always decides it.
  const ws = await workspace({
    packs: { "fixture-a": "A", "fixture-b": "B" },
    tickets: { "E900.md": { id: "E900", stack: "fixture-b" } },
    defaultStack: "fixture-a",
    activeFeature: "e900-demo",
  });
  for (const [pathName, serve] of Object.entries(PATHS)) {
    const sop = serve("sr-engineer", ws);
    assertHasPack(sop, "B", "sr-engineer", `S2 ${pathName}`);
    assertLacksPack(sop, "A", `S2 ${pathName}`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — No ticket stack falls back to defaultStack
// ---------------------------------------------------------------------------------------------------------------

test("S3: with defaultStack fixture-a, an active_feature with no ticket id, an active ticket with no stack: field, and no ticket file with that id each give the sr-engineer SOP the fixture-a marker text on both paths", async () => {
  // WHY: only the ACTIVE ticket's stack may decide. Each case keeps a ticket file naming fixture-b in the ticket
  // directory, so a lookup that took any ticket (not the one matching active_feature's id) would show fixture-b.
  const packs = { "fixture-a": "A", "fixture-b": "B" };
  const cases = {
    "no ticket id in active_feature": {
      tickets: { "E900.md": { id: "E900", stack: "fixture-b" } },
      activeFeature: "demo-feature",
    },
    "active ticket has no stack field": {
      tickets: { "E900.md": { id: "E900" }, "E901.md": { id: "E901", stack: "fixture-b" } },
      activeFeature: "e900-demo",
    },
    "no ticket file has the id": {
      tickets: { "E900.md": { id: "E900", stack: "fixture-b" } },
      activeFeature: "e902-demo",
    },
  };
  for (const [caseName, opts] of Object.entries(cases)) {
    const ws = await workspace({ packs, defaultStack: "fixture-a", ...opts });
    for (const [pathName, serve] of Object.entries(PATHS)) {
      const sop = serve("sr-engineer", ws);
      assertHasPack(sop, "A", "sr-engineer", `S3 [${caseName}] ${pathName}`);
      assertLacksPack(sop, "B", `S3 [${caseName}] ${pathName}`);
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------
// Checker helpers (S4, S5)
// ---------------------------------------------------------------------------------------------------------------

/** Run scripts/check-tickets.mjs from `cwd` (the workspace the checker resolves packs from) on `args`. */
function check(args, cwd) {
  const r = spawnSync(process.execPath, [CHECK_TICKETS, ...args], { cwd, encoding: "utf8" });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

// Copy / Strings (specs/e595-ticket-stack-field.md), verbatim.
const STACK_NAME_PROBLEM = (value) =>
  `stack ${JSON.stringify(value)} is not a stack name (lower-case letters, digits and -, first a letter or digit)`;
const STACK_NO_PACK_PROBLEM = (value) =>
  `stack ${JSON.stringify(value)} has no pack (no .current/stack-${value}.md in the workspace, no content/stack-${value}.md in the agc install)`;

// ---------------------------------------------------------------------------------------------------------------
// S4 — The checker accepts a stack that has a pack
// ---------------------------------------------------------------------------------------------------------------

test("S4: a ticket with stack: default (built-in pack) and one with stack: fixture (workspace .current/stack-fixture.md) are both reported ok and the checker exits 0", () => {
  // WHY: a stack is valid when a pack exists in either place the composer reads: the agc install's content/ or the
  // workspace's .current/.
  const ws = freshDir("chk");
  writeFile(path.join(ws, ".current", "stack-fixture.md"), packText("fx"));
  writeFile(path.join(ws, "tickets", "a-default.md"), ticketText({ id: "E900", stack: "default" }));
  writeFile(path.join(ws, "tickets", "b-fixture.md"), ticketText({ id: "E901", stack: "fixture" }));
  const a = path.join("tickets", "a-default.md");
  const b = path.join("tickets", "b-fixture.md");
  const r = check([a, b], ws);
  assert.equal(r.code, 0, r.out + r.err);
  const lines = r.out.trim().split("\n");
  assert.ok(lines.includes(`check-tickets: ok ${a} (1 scenarios)`), r.out);
  assert.ok(lines.includes(`check-tickets: ok ${b} (1 scenarios)`), r.out);
  assert.equal(lines[lines.length - 1], "check-tickets: 2 file(s), 2 scenario(s), 0 problem(s)", r.out);
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — The checker reports a stack with no pack or a bad name
// ---------------------------------------------------------------------------------------------------------------

test("S5: stack: appel (no pack anywhere) and stack: a/../../x (not a stack name) each get a problem line naming the value and the checker exits 1", () => {
  // WHY: a typo (appel for apple) must be caught before a lane starts, and a path-shaped value must be refused by
  // the name rule, never looked up as a path. The workspace plants .current/stack-a/ and a pack-shaped x.md at the
  // root, so a lookup of `.current/stack-a/../../x.md` would find a file: the bad name must still be the one problem
  // reported for that ticket, never a no-pack line.
  const ws = freshDir("chk");
  fs.mkdirSync(path.join(ws, ".current", "stack-a"), { recursive: true });
  writeFile(path.join(ws, "x.md"), packText("rootx"));
  writeFile(path.join(ws, "tickets", "a-appel.md"), ticketText({ id: "E900", stack: "appel" }));
  writeFile(path.join(ws, "tickets", "b-badname.md"), ticketText({ id: "E901", stack: "a/../../x" }));
  const a = path.join("tickets", "a-appel.md");
  const b = path.join("tickets", "b-badname.md");
  const r = check([a, b], ws);
  assert.equal(r.code, 1, r.out + r.err);
  const lines = r.out.trim().split("\n");
  assert.ok(lines.includes(`check-tickets: ${a}: ${STACK_NO_PACK_PROBLEM("appel")}`), r.out);
  assert.ok(lines.includes(`check-tickets: ${b}: ${STACK_NAME_PROBLEM("a/../../x")}`), r.out);
  assert.equal(lines.filter((l) => l.startsWith(`check-tickets: ${b}: `)).length, 1, `one problem for the bad name\n${r.out}`);
  assert.ok(!lines.some((l) => l.startsWith("check-tickets: ok ")), r.out);
  assert.equal(lines[lines.length - 1], "check-tickets: 2 file(s), 2 scenario(s), 2 problem(s)", r.out);
});

// ---------------------------------------------------------------------------------------------------------------
// S7 — A new lane gets the workspace packs (pattern: test/e429-lane-config-copy.test.mjs)
// ---------------------------------------------------------------------------------------------------------------

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8" });
const copiedLine = (name) =>
  `agc feature start — copied .current/${name} from the primary checkout (a snapshot; later changes there do not reach this lane)`;
const exists = (p) => {
  try {
    fs.lstatSync(p);
    return true;
  } catch {
    return false;
  }
};

/** Primary repo on main; `exclude` lines go to .git/info/exclude; `stackFiles` written under .current/ after commit. */
function makeRepo({ exclude = [], stackFiles = {} } = {}) {
  const r = freshDir("primary");
  git(r, ["init", "-q", "-b", "main"]);
  git(r, ["config", "user.email", "qa@example.com"]);
  git(r, ["config", "user.name", "QA Sentinel"]);
  git(r, ["config", "commit.gpgsign", "false"]);
  writeFile(path.join(r, "README.md"), "x\n");
  git(r, ["add", "-A"]);
  git(r, ["commit", "-qm", "init"]);
  if (exclude.length > 0) fs.appendFileSync(path.join(r, ".git", "info", "exclude"), exclude.join("\n") + "\n");
  for (const [name, body] of Object.entries(stackFiles)) writeFile(path.join(r, ".current", name), body);
  return r;
}

function start(repo) {
  const lane = path.join(freshDir("lane"), "lane");
  const res = spawnSync(process.execPath, [AGC_INIT, "feature", "start", "e9-x", "--path", lane], {
    cwd: repo,
    encoding: "utf-8",
  });
  return { res, lane };
}

test("S7: with the primary's .current/ git-ignored, agc feature start copies .current/stack-fixture.md into the lane byte for byte; with it not ignored, no stack file is copied", () => {
  // WHY: local artifacts hide .current/ from git, so a lane would compose its SOPs with the built-in pack instead
  // of the primary's workspace pack. The copy follows the .config.json rule: only an ignored path is copied (an
  // untracked, not-ignored copy would dirty the lane and block `agc feature finish`).
  const body = packText("fx") + "\nbytes: é\t\n";

  // Ignored: copied, same bytes, one copy line, lane stays clean.
  const ignored = makeRepo({ exclude: ["/.current/"], stackFiles: { "stack-fixture.md": body } });
  const one = start(ignored);
  assert.equal(one.res.status, 0, one.res.stderr);
  const laneFile = path.join(one.lane, ".current", "stack-fixture.md");
  assert.ok(exists(laneFile), `lane holds .current/stack-fixture.md\n${one.res.stdout}`);
  assert.ok(fs.readFileSync(laneFile).equals(fs.readFileSync(path.join(ignored, ".current", "stack-fixture.md"))), "same bytes as the primary's");
  assert.ok(one.res.stdout.split("\n").includes(copiedLine("stack-fixture.md")), one.res.stdout);
  assert.equal(git(one.lane, ["status", "--porcelain"]), "", "an ignored copy must not dirty the lane");

  // Not ignored: nothing copied, no copy line, lane stays clean.
  const plain = makeRepo({ stackFiles: { "stack-fixture.md": body } });
  const two = start(plain);
  assert.equal(two.res.status, 0, two.res.stderr);
  assert.equal(exists(path.join(two.lane, ".current", "stack-fixture.md")), false, "no stack file copied into a lane whose .current/ is not ignored");
  assert.ok(!two.res.stdout.includes("copied .current/stack-"), two.res.stdout);
  assert.equal(git(two.lane, ["status", "--porcelain"]), "");
});
