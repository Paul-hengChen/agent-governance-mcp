import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { parseTicketFile } from "../dist/tools/ticket-file.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECKER = path.join(ROOT, "scripts", "check-scenario-tests.mjs");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e696-check-"));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const P = "check-scenario-tests:";
const UNCHECKED = "stopped — awaiting manual verification";
const FILE = "test/a.test.mjs";
const RESULTS = `<?xml version="1.0" encoding="utf-8"?>\n<testsuites>\n\t<testcase name="passing case" time="0.000100" classname="${FILE}"/>\n</testsuites>\n`;

const scenario = (id, verification) => [
  `### ${id} — scenario ${id}`, "", "- Given a starting point", "- When something happens", "- Then a result shows",
  ...(verification ? [`- Verification: ${verification}`] : []), "",
];
const ticket = (id, status, title, ...extra) => [
  "---", `id: ${id}`, `title: fixture ticket ${id}`, "priority: P2", "depends on: []", "allowed paths: [src/fixture.ts]",
  "needs device or person: yes", `status: ${status}`, "---", "", "## Scenarios", "",
  ...scenario("S1", `test ${FILE} — ${title}`), ...scenario("S2", "device-or-person: look at the result"), ...extra,
].join("\n");
const problemsOf = (text) => parseTicketFile(text).problems;

function check(tickets) {
  const cwd = fs.mkdtempSync(path.join(TMP, "case-"));
  fs.mkdirSync(path.join(cwd, "tickets"));
  for (const [name, text] of Object.entries(tickets)) fs.writeFileSync(path.join(cwd, "tickets", name), text);
  fs.writeFileSync(path.join(cwd, "results.xml"), RESULTS);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, [CHECKER, "--results", "results.xml", "--tickets", "tickets"], { cwd, encoding: "utf8", env });
  return { code: r.status, lines: r.stdout.split("\n").filter(Boolean), raw: r.stdout + r.stderr };
}

test("E696 S4: a named test of an unchecked ticket that is not in the results is reported as not found", () => {
  const unchecked = ticket("T1", UNCHECKED, "missing case");
  const done = ticket("T2", "done", "passing case");
  assert.deepEqual([...problemsOf(unchecked), ...problemsOf(done)], [], "fixture: both tickets are valid");
  const r = check({ "t1.md": unchecked, "t2.md": done });
  assert.equal(r.code, 1, r.raw);
  assert.deepEqual(r.lines, [
    `${P} T1 S1: test not found: ${FILE} — missing case (if it was renamed, update this ticket's Verification line in the same change)`,
    `${P} 1 problem(s) in 2 named test(s) from 2 done ticket(s)`,
  ], r.raw);
});

test("E696 S5: a named test of a ticket stopped for another reason is not checked", () => {
  const others = {
    "t1.md": ticket("T1", "stopped — waiting on T9", "missing case"),
    "t2.md": ticket("T2", "stopped — which of the two formats is wanted", "missing case"),
    "t3.md": ticket("T3", `${UNCHECKED} of the vendor firmware`, "missing case"),
  };
  const done = ticket("T4", "done", "passing case");
  assert.deepEqual([...Object.values(others), done].flatMap(problemsOf), [], "fixture: every ticket is valid");
  const r = check({ ...others, "t4.md": done });
  assert.equal(r.code, 0, r.raw);
  assert.deepEqual(r.lines, [`${P} ok — 1 named test(s) in 1 done ticket(s) passed`], r.raw);
});

test("E696 S9: an unchecked ticket with format problems is reported and fails the check", () => {
  const malformed = ticket("T1", UNCHECKED, "passing case", ...scenario("S3", null));
  assert.equal(parseTicketFile(malformed).fields.status, UNCHECKED, "fixture: the status is readable");
  assert.ok(problemsOf(malformed).length > 0, "fixture: the ticket has a format problem");
  const r = check({ "t1.md": malformed });
  assert.equal(r.code, 1, r.raw);
  assert.ok(r.lines.includes(`${P} ${path.join("tickets", "t1.md")}: ${UNCHECKED} ticket has format problems; run check-tickets on it`), r.raw);
});
