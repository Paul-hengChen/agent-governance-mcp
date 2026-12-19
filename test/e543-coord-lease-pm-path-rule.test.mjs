// Coded by @qa-engineer
// E543 (docs/tickets/E543.md, specs/e543-coord-lease-pm-path-rule.md): two served-SOP sentences.
// S1/S2: the coordinator SOP's Feature-Scope Gate paragraph names the release-engineer closing write as a lease
// release. The server frees the feature lease on that write (last_agent=release-engineer, status=In_Progress, and
// next_role=pm or a first pending_notes entry starting `Released v`); a coordinator reading a paragraph that names
// only PASS and the batch stop waits out the 30-min TTL on a lease that is already free.
// S3: the PM SOP's Cut bullet states the extensionless tracked-root-file case of the `touches` path rule, so a PM's
// cut tokenizes the way the fan-out check does.
//
// Resident-test hygiene: later lanes edit coord-03, skill-pm, the goldens and the caps. Nothing here pins a line
// number, a cap value or a whole-golden hash; every assertion reads the prompt the server composes.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

const count = (hay, needle) => hay.split(needle).length - 1;

// ---------------------------------------------------------------------------
// Copy / Strings, byte for byte from specs/e543-coord-lease-pm-path-rule.md
// ---------------------------------------------------------------------------

// coord.lease-release-close
const COORD_CLAUSE =
  "; a release-engineer closing write also frees the lease (`last_agent=release-engineer`, `status=In_Progress`, and `next_role=pm` or a first `pending_notes` entry starting `Released v`)";
// The batch-stop exception (E517), unchanged; the dash is U+2014 followed by one space.
const BATCH_STOP = "except a batch stop (`blocking_reason` starting `stopped — `)";
// pm.cut-path-root
const PM_CLAUSE = "; a span with neither is also a path when the repository tracks a root file of exactly that name";
// The existing path rule the Cut bullet keeps.
const PM_RULE = "a span is a path when it contains `/` or ends in an extension";

// A repository path token (anything with a `/` between word characters, or a file name with a known extension)
// and a ticket id. content/** ships to every adopter, so the added words may name neither.
const REPO_PATH = /[\w.-]+\/[\w.-]+|\b[\w-]+\.(?:md|mjs|js|ts|json|txt|ya?ml)\b/;
const TICKET_ID = /\bE\d+[a-z]?\b/;

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

/** A prompt's text as the server serves it, against an empty workspace. */
function served(name) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  assert.ok(entry, `the ${name} prompt is registered`);
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), `e543-${name}-`));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

/** The lease paragraph: the one line holding both the label and the lease error code. E618 re-pin
 * (docs/tickets/E618.md change 3): the label is `**Feature lease**`. */
function leaseParagraphs(text) {
  return text.split("\n").filter((l) => l.includes("**Feature lease**") && l.includes("`FEATURE_LEASE_HELD`"));
}

// ---------------------------------------------------------------------------
// S1
// ---------------------------------------------------------------------------

// E615 re-pin (docs/tickets/E615.md change 4, coord-03:11): agc no longer governs releases; the server no longer frees
// the lease on a release-engineer closing write, so the served paragraph drops coord.lease-release-close and the
// batch-stop exception closes the parenthesis. The titles keep their E543 wording.
test("E543 S1 — The served coordinator names the release closing write: the teamwork prompt's Feature-Scope Gate paragraph holds coord.lease-release-close and keeps PASS, the batch stop, FEATURE_LEASE_HELD, 30-min TTL and separate git worktree", () => {
  // WHY: the coordinator acts on the SOP it is served; a paragraph naming a lease release the server no longer makes
  // would send the coordinator past a held lease.
  const para = leaseParagraphs(served("teamwork"));
  assert.equal(para.length, 1, "one Feature-Scope Gate lease paragraph is served");
  const p = para[0];
  assert.ok(!p.includes(COORD_CLAUSE), "the paragraph no longer holds coord.lease-release-close (E615)");
  assert.ok(!p.includes("release-engineer"), "the paragraph names no release-engineer (E615)");
  assert.ok(p.includes(BATCH_STOP + ") and fresh"), "the batch-stop exception closes the parenthesis (E615)");
  assert.ok(p.includes("`status != PASS`"), "the paragraph still names the PASS release");
  assert.ok(p.includes(BATCH_STOP), "the paragraph still names the batch-stop exception");
  for (const kept of ["`FEATURE_LEASE_HELD`", "30-min TTL", "separate git worktree"]) {
    assert.ok(p.includes(kept), `the paragraph still holds ${kept}`);
  }
});

// ---------------------------------------------------------------------------
// S2
// ---------------------------------------------------------------------------

test("E543 S2 — The paragraph appears once: coord.lease-release-close occurs exactly once in the served teamwork prompt, inside the Feature-Scope Gate paragraph", () => {
  // WHY (E615 re-pin): the clause is gone from the whole served coordinator, not moved elsewhere.
  const text = served("teamwork");
  assert.equal(count(text, COORD_CLAUSE), 0, "the served teamwork prompt no longer holds coord.lease-release-close (E615)");
  assert.equal(count(text, "a release-engineer closing write"), 0, "no other copy of the release closing write (E615)");
  const para = leaseParagraphs(text);
  assert.equal(para.length, 1, "one Feature-Scope Gate lease paragraph is served");
});

// ---------------------------------------------------------------------------
// S3
// ---------------------------------------------------------------------------

test("E543 S3 — The PM SOP states the extensionless root file case: the pm prompt's Cut bullet keeps the `/`-or-extension rule and adds pm.cut-path-root, which names no repository path and no ticket id", () => {
  // WHY: the fan-out check also treats a span naming a tracked root file (no `/`, no extension) as a path; a PM
  // reading only the old rule writes `touches` cells the check tokenizes differently.
  assert.ok(!REPO_PATH.test(PM_CLAUSE), "fixture: pm.cut-path-root holds no repository path");
  assert.ok(!TICKET_ID.test(PM_CLAUSE), "fixture: pm.cut-path-root holds no ticket id");

  const cut = served("pm").split("\n").filter((l) => l.startsWith("- **Cut** —"));
  assert.equal(cut.length, 1, "one Cut bullet is served in the pm prompt");
  const c = cut[0];
  assert.ok(c.includes(PM_RULE), "the Cut bullet still says a span is a path when it contains `/` or ends in an extension");
  assert.ok(c.includes(PM_CLAUSE), "the Cut bullet holds pm.cut-path-root byte for byte");
  assert.ok(c.includes(`(${PM_RULE}${PM_CLAUSE})`), "pm.cut-path-root follows the rule inside the same parenthesis");
});
