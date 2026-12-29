import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { parseTicketFile } from "../dist/tools/ticket-file.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECKER = path.join(ROOT, "scripts", "check-tickets.mjs");
const SUMMARY = path.join(ROOT, "scripts", "batch-summary.mjs");
const TICKET = "docs/tickets/T1.md";

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e734-checker-"));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

let made = 0;
function repo(files, ticketText) {
  const dir = path.join(TMP, `r${made++}`);
  for (const [rel, text] of [...files.map((f) => [f, "# Stand-in\n"]), [TICKET, ticketText]]) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}

function run(script, cwd) {
  const r = spawnSync(process.execPath, [script, TICKET], { cwd, encoding: "utf8", timeout: 60000 });
  assert.equal(r.error, undefined, `${path.basename(script)} ran`);
  assert.equal(r.stderr, "", `${path.basename(script)} prints nothing on standard error`);
  return { code: r.status, lines: r.stdout.trimEnd().split("\n") };
}

const AUTOMATED = "- Verification: automated test";
const NAMED = "- Verification: test test/x.test.mjs — a title";
const THEN = "- Then a line";

function scenario(id, lines, title = "a title") {
  return [`### ${id} — ${title}`, "", ...lines, ""].join("\n");
}

function ticket({ status = "not started", allowed, device = "no", scenarios, added = [] }) {
  return [
    "---",
    "id: T1",
    "title: 'A stand-in ticket'",
    "priority: P2",
    "depends on: []",
    ...(allowed === undefined ? [] : [`allowed paths: [${allowed.map((p) => `'${p}'`).join(", ")}]`]),
    `needs device or person: ${device}`,
    `status: ${status}`,
    "source:",
    "design:",
    "---",
    "",
    "## Scenarios",
    "",
    ...scenarios,
    "## Added during build",
    "",
    ...added,
  ].join("\n");
}

const REPORTED_FILES = ["README.md", "docs/guide.md", "docs/templates/a.md", ".claude/skills/x/SKILL.md", "content/a.md"];
const REPORTED_ALLOWED = ["docs/new.md", "docs/guide.md"];

const A1_LINES = ["- Given `docs/guide.md`", "- When it is read", THEN];
const A4 = scenario("A4", ["- Given `docs/new.md`", "- When it is read", THEN, AUTOMATED]);
const A1 = scenario("A1", [...A1_LINES, AUTOMATED]);

const REPORTED = [
  A1,
  scenario("A2", ["- Given a repository", "- When the lines docs/guide.md:3-9 are read", THEN, NAMED]),
  scenario("A3", ["- Given a repository", "- And `README.md`", "- When a tool has run", "  and the file is read", THEN, AUTOMATED]),
  A4,
  scenario("A5", [
    "- Given `docs/new.md`, `content/a.md` and `docs/absent.md`",
    "- When `docs/guide.md` is read",
    "- And `docs/guide.md` and `README.md` are read",
    THEN,
    AUTOMATED,
  ]),
  scenario("A6", ["- Given `docs/templates/a.md`", "", "```", THEN, "```", "", "- When it is read", THEN, AUTOMATED]),
  scenario("A8", ["- Given a repository", "- When the rules in `.claude/skills/x/SKILL.md` are read by a tool", THEN, AUTOMATED]),
  scenario("A9", ["- Given the text of docs/guide.md.", "- When it is read", THEN, AUTOMATED]),
  scenario("A10", ["- Given `docs/guide.md`", "- When it is read", "- When a tool runs", THEN, AUTOMATED]),
];
const REPORTED_ADDED = [
  scenario("A7", [...A1_LINES, AUTOMATED, "- Added: the test author, 2026-12-28, a case that turned up"]),
];

const DOCUMENTS = {
  A1: "docs/guide.md",
  A2: "docs/guide.md",
  A3: "README.md",
  A4: "docs/new.md",
  A5: "docs/new.md, docs/guide.md, README.md",
  A6: "docs/templates/a.md",
  A7: "docs/guide.md",
  A8: ".claude/skills/x/SKILL.md",
  A9: "docs/guide.md",
  A10: "docs/guide.md",
};

function reportedTicket(status) {
  return ticket({ status, allowed: REPORTED_ALLOWED, scenarios: REPORTED, added: REPORTED_ADDED });
}

const problem = (text) => `check-tickets: ${TICKET}: ${text}`;
const documentRead = (id) =>
  problem(`scenario ${id} is verified by a test but reads ${DOCUMENTS[id]}; a test never reads a document, verify it by a command`);

test("S1: the checker reports each of the ten test scenarios that have a document read, once and with its documents, counts 10 problems and exits 1", () => {
  const r = run(CHECKER, repo(REPORTED_FILES, reportedTicket()));
  assert.deepEqual(r.lines.slice(0, -1).sort(), Object.keys(DOCUMENTS).map(documentRead).sort());
  assert.equal(r.lines.at(-1), "check-tickets: 1 file(s), 10 scenario(s), 10 problem(s)");
  assert.equal(r.code, 1);
});

test("S2: the checker reports none of the fifteen scenarios without a document read by a test, and exits 0", () => {
  const files = ["docs/guide.md", "docs/guide.mdx", "docs/guide.md.bak", "content/a.md", "templates/b.md", "test/fixtures/c.md"];
  const scenarios = [
    scenario("B1", ["- Given `docs/guide.md`", "- And it is read", "- When a tool runs", THEN, AUTOMATED]),
    scenario("B2", ["- Given `docs/guide.md`", "- When a tool runs", "- Then its text is read", "- And it is read again", AUTOMATED]),
    scenario("B3", ["- Given `docs/guide.md`", "- When a tool runs", THEN, "- When it is read", THEN, AUTOMATED]),
    scenario("B4", ["- Given a tool", "- When its output is read", "- Then it names `docs/guide.md`", AUTOMATED]),
    scenario("B5", ["- Given `docs/guide.md`", "- When it is ready, is read-only and has share read access", THEN, AUTOMATED]),
    scenario("B6", ["- Given a tool", "", "~~~", "`docs/guide.md`", "~~~", "", "- When its output is read", THEN, AUTOMATED]),
    scenario("B7", ["- Given `docs/guide.md`", "", "```", "- When it is read", "```", "", "- When a tool runs", THEN, AUTOMATED]),
    scenario("B8", ["- Given a tool", "- When its output is read", THEN, AUTOMATED], "the text of `docs/guide.md`"),
    scenario("B9", ["- Given a repository", "- When `content/a.md`, `templates/b.md` and `test/fixtures/c.md` are read", THEN, AUTOMATED]),
    scenario("B10", ["- Given a repository", "- When `docs/*.md` are read", THEN, AUTOMATED]),
    scenario("B11", ["- Given a repository", "- When `docs/absent.md` is read", THEN, AUTOMATED]),
    scenario("B12", ["- Given a repository", "- When `docs/guide.mdx` and `docs/guide.md.bak` are read", THEN, AUTOMATED]),
    scenario("B13", ["- Given a repository", "- When `<agc install>/docs/guide.md` is read", THEN, AUTOMATED]),
    scenario("B14", [...A1_LINES, "- Verification: command grep -q Guide docs/guide.md"]),
    scenario("B15", [...A1_LINES, "- Verification: device-or-person"]),
  ];
  const text = ticket({ allowed: ["docs/**", "docs/*.md", "content/a.md"], device: "yes", scenarios });
  const r = run(CHECKER, repo(files, text));
  assert.deepEqual(r.lines, [
    `check-tickets: ok ${TICKET} (15 scenarios)`,
    "check-tickets: 1 file(s), 15 scenario(s), 0 problem(s)",
  ]);
  assert.equal(r.code, 0);
});

test("S3: the document read stands beside the other problems of a draft without allowed paths, for the one complete scenario whose document exists", () => {
  const scenarios = [
    A1,
    A4,
    scenario("C1", A1_LINES),
    scenario("C2", ["- Given `docs/guide.md`", "- And it is read", THEN, AUTOMATED]),
    scenario("C3", ["- Given `docs/guide.md`", "- When it is read", AUTOMATED]),
    scenario("C4", ["- Given `docs/guide.md`", THEN, "- When it is read", AUTOMATED]),
  ];
  const r = run(CHECKER, repo(REPORTED_FILES, ticket({ scenarios })));
  assert.deepEqual(r.lines.slice(0, -1).sort(), [
    problem('missing field "allowed paths"'),
    problem("scenario C1 has no verification"),
    problem("scenario C2 has no When line"),
    problem("scenario C3 has no Then line"),
    documentRead("A1"),
  ].sort());
  assert.equal(r.lines.at(-1), "check-tickets: 1 file(s), 6 scenario(s), 5 problem(s)");
  assert.equal(r.code, 1);
});

test("S4: the checker reports no document read in a ticket that is done, stopped or at an unknown status", () => {
  for (const status of ["done", "stopped — waiting on T2"]) {
    const r = run(CHECKER, repo(REPORTED_FILES, reportedTicket(status)));
    assert.deepEqual(r.lines, [
      `check-tickets: ok ${TICKET} (10 scenarios)`,
      "check-tickets: 1 file(s), 10 scenario(s), 0 problem(s)",
    ], status);
    assert.equal(r.code, 0, status);
  }
  const unknown = run(CHECKER, repo(REPORTED_FILES, reportedTicket("in progress")));
  assert.deepEqual(unknown.lines, [
    problem('unknown status "in progress" (expected not started, done, or stopped — <reason>)'),
    "check-tickets: 1 file(s), 10 scenario(s), 1 problem(s)",
  ]);
  assert.equal(unknown.code, 1);
});

test("S5: the batch summary and parseTicketFile see no problem in a ticket whose test scenarios have a document read", () => {
  const text = reportedTicket();
  const r = run(SUMMARY, repo(REPORTED_FILES, text));
  assert.equal(r.code, 0);
  assert.ok(r.lines.includes("unreadable tickets (0):"), r.lines.join("\n"));
  assert.ok(!r.lines.some((l) => l.includes(TICKET)), `the summary names no file as unreadable:\n${r.lines.join("\n")}`);
  const parsed = parseTicketFile(text);
  assert.equal(parsed.scenarios.length, 10);
  assert.deepEqual(parsed.problems, []);
});
