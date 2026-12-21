// Coded by @qa-engineer
// Scenario tests for specs/e430-mailbox-and-verify-rule.md AC6 (T-E449-01).
// WHY: §7 gains one rule — a claim about how a tool or process behaves is backed by what was read or
// run. Its wording ships to adopters, so no repo path, ticket id or numeric limit.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const C_E449 = "- **Verify before asserting**: A claim about how a tool, command, script or process behaves — or a command written into a plan or done definition — is backed by the file you read or the command you ran. Otherwise label it unverified; never infer it from a role name or a nearby rule.";

// e453's served-text REPO_ONLY pattern and the spec's bare-ticket-id pattern.
const REPO_ONLY = /(?<![\w/.<>-])(?:specs|research|tools|gates|test|docs|scripts|prompts|schema|bin|dist|templates|lib)\/[\w.<>*-]*/;
const TICKET = /\bE\d{2,}[a-z]?\b/;

test("AC6: the C-E449 line in the constitution cites no repo-only path, no bare ticket id and no digit", () => {
  const ls = fs.readFileSync(path.join(ROOT, "content", "const-15-core-tail.md"), "utf-8").split("\n");
  const hits = ls.filter((l) => l.startsWith("- **Verify before asserting**"));
  assert.equal(hits.length, 1, "exactly one Verify before asserting line in the §7 fragment");
  const l = hits[0];
  assert.equal(l, C_E449, "the line is C-E449 verbatim");
  assert.doesNotMatch(l, REPO_ONLY, "no repo-only path");
  assert.doesNotMatch(l, TICKET, "no bare ticket id");
  assert.doesNotMatch(l, /\d/, "no digit (no restated numeric limit)");
});
