// Coded by @qa-engineer: pin for specs/e262-sop-text-fixes.md AC-E340-1 (T-E340-02).
// WHY: no tool edits an unchecked task's description or depends_on, and void + add changes the task id
// that evidence files are named after. const-05 therefore carries one narrow in-place exception.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const C05 = fs.readFileSync(path.join(ROOT, "content/const-05-core-standards.md"), "utf-8");

const CLAUSE =
  "Do NOT hand-edit the task-list file from a role, except: the role amending the cut (pm, or the coordinator for it) may edit an unchecked, non-voided task's description and `depends_on` in place, disclosed in `pending_notes` — never ids, checkboxes or voided rows; anything else is `tw_void_task` + `tw_add_task`. `tw_sync`";

test("AC-E340-1: const-05 carries the narrow exception exactly once", () => {
  assert.equal(C05.split(CLAUSE).length - 1, 1);
});
