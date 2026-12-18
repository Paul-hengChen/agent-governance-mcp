// Coded by @qa-engineer
// Tests (T-E422-03) for specs/e422-ticket-file-format.md AC8: templates/ticket.md is the starting point for a
// new ticket, so it must itself pass the checker and carry every required field, or it teaches an invalid ticket.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { TICKET_FIELDS, FORBIDDEN_FIELD_NAMES, TICKET_STATUSES } from "../dist/tools/ticket-file.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e422-doc-"));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

function runChecker(text, name) {
  const file = path.join(TMP, name);
  fs.writeFileSync(file, text);
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "check-tickets.mjs"), file], { encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}

test("AC8 templates/ticket.md, written to a temp file, passes the checker with exit 0", () => {
  const tpl = fs.readFileSync(path.join(ROOT, "templates", "ticket.md"), "utf8");
  // E611 change 2: the template carries an empty `design:` line after `source:` and its comment entry.
  assert.ok(tpl.includes("\nsource:\ndesign:\n"), "an empty design: line follows source:");
  assert.ok(tpl.includes("\n- design: leave empty unless the work has a design source; then design/<name>.md, or ignored when the human ruled the source ignorable.\n"), "the comment's design entry");
  const r = runChecker(tpl, "template.md");
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /\(1 scenarios\)/);
});

test("AC8 the template carries every required field name and ends with an empty Added during build section", () => {
  const tpl = fs.readFileSync(path.join(ROOT, "templates", "ticket.md"), "utf8");
  for (const f of TICKET_FIELDS.filter((x) => x.required)) {
    assert.ok(tpl.startsWith(`---\n${f.name}:`) || tpl.includes(`\n${f.name}:`), f.name);
  }
  assert.match(tpl, /\n## Added during build\n*$/);
});

test("AC8 the parser exports three status forms", () => {
  assert.equal(TICKET_STATUSES.length, 3);
});

test("AC8 and AC3 the parser forbids at least seven field names, including the governance names", () => {
  assert.ok(FORBIDDEN_FIELD_NAMES.length >= 7);
  for (const required of ["next_role", "agent_id", "handoff", "lane", "round", "evidence", "dispatch"]) {
    assert.ok(FORBIDDEN_FIELD_NAMES.includes(required), required);
  }
});
