// Coded by @qa-engineer
// E517 (docs/tickets/E517.md, specs/e517-coord-batch-stop-lease.md): the coordinator SOP's Feature-Scope Gate
// paragraph names the batch-stop exception to the Blocked feature lease. Since E509 a Blocked handoff whose
// blocking_reason starts with `stopped — ` holds no lease; a coordinator reading the old "`Blocked` counts as held"
// waits on a lease the server already freed. S1 and S3 are tested here; S2 is the existing byte comparison in
// test/skill-manifest.test.mjs (t-golden-byte-identity), whose golden this ticket re-captures.
//
// Resident-test hygiene: later lanes edit coord-03, the goldens and the caps. Nothing here pins a line number, a
// whole-golden hash or a cap value: the cap is read from test/context-budget.test.mjs and re-measured here. No
// test here reads repository history (test/render-structure.test.mjs T-E77-02 forbids it), so S3's "no other cap
// and no other golden changed" half is the judge's diff command, listed in qa_reports/tests_<feature>.md.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf-8");

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole, composeConstitution, stripRationale, stripOriginTags } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
const { composeSkill, hostCapabilitiesFor } = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));

const count = (hay, needle) => hay.split(needle).length - 1;

// ---------------------------------------------------------------------------
// Copy / Strings, byte for byte from docs/tickets/E517.md (the dash is U+2014 followed by one space)
// ---------------------------------------------------------------------------

// coord.lease-batch-stop. E543 re-baseline: the parenthesis now also carries coord.lease-release-close after the
// batch-stop exception (specs/e543-coord-lease-pm-path-rule.md, Copy / Strings coord.lease-paren).
const NEW_PAREN = "(`status != PASS`; `Blocked` counts as held, except a batch stop (`blocking_reason` starting `stopped — `); a release-engineer closing write also frees the lease (`last_agent=release-engineer`, `status=In_Progress`, and `next_role=pm` or a first `pending_notes` entry starting `Released v`))";
// The parenthesis it replaces.
const OLD_PAREN = "(`status != PASS`; `Blocked` counts as held)";
// What the ticket says must be gone: "held" closing the parenthesis with no exception.
const OLD_TAIL = "`Blocked` counts as held)";

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

/** The `teamwork` prompt text as the server serves it. */
function servedTeamwork() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "teamwork");
  assert.ok(entry, "the teamwork prompt is registered");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e517-s1-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

// ---------------------------------------------------------------------------
// S1
// ---------------------------------------------------------------------------

test("E517 S1: the served coordinator SOP names the batch-stop exception — the teamwork prompt's Feature-Scope Gate paragraph holds coord.lease-batch-stop exactly once and the old parenthesis nowhere", () => {
  // WHY: the coordinator acts on the SOP it is served. If the paragraph still says `Blocked` holds the lease with
  // no exception, a coordinator waits on a batch-stopped lane's lease the server already released (E509).
  assert.ok(NEW_PAREN.includes("stopped — `"), "fixture: the batch-stop prefix is `stopped`, space, U+2014, space");
  const served = servedTeamwork();
  assert.equal(count(served, NEW_PAREN), 1, "the served teamwork prompt holds coord.lease-batch-stop exactly once");
  assert.equal(count(served, OLD_PAREN), 0, "the served teamwork prompt no longer holds the old parenthesis");
  assert.equal(count(served, OLD_TAIL), 0, "no `Blocked` counts as held) without the exception remains");
  // The parenthesis sits in the Feature-Scope Gate paragraph, the one that names FEATURE_LEASE_HELD. The label alone
  // is not unique: coord-07's SOP step 4 also reads `**Feature-Scope Gate**`, so the lease paragraph is the line
  // holding both the label and the lease error code.
  const para = served.split("\n").filter((l) => l.includes("**Feature-Scope Gate**") && l.includes("`FEATURE_LEASE_HELD`"));
  assert.equal(para.length, 1, "one Feature-Scope Gate lease paragraph is served");
  assert.equal(count(para[0], NEW_PAREN), 1, "the Feature-Scope Gate paragraph holds coord.lease-batch-stop");
  assert.ok(para[0].includes("`FEATURE_LEASE_HELD`"), "the paragraph still names FEATURE_LEASE_HELD");
  // The composed coordinator skill (what the compose golden pins) carries it too.
  const skill = composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), (f) => read("content", f));
  assert.equal(count(skill, NEW_PAREN), 1, "the composed coordinator skill holds coord.lease-batch-stop exactly once");
  assert.equal(count(skill, OLD_TAIL), 0, "the composed coordinator skill drops the old parenthesis");
});

// ---------------------------------------------------------------------------
// S3
// ---------------------------------------------------------------------------

const BUDGET = path.join("test", "context-budget.test.mjs");
const TEAMWORK_TITLE = /^test\("AC8\/AC-P2-7: teamwork coordinator bundle/m;
const E517_HISTORY = /^\s*\/\/ E517 re-baseline: /;
const approxTokens = (t) => Math.ceil(t.length / 4);
const SEP = "\n\n---\n\n";
const stripFrontmatter = (s) => (s.startsWith("---") ? s.slice(s.indexOf("---", 3) + 3).trimStart() : s);

/** The teamwork bundle measured as test/context-budget.test.mjs measures it. */
function measureTeamwork() {
  const body = stripFrontmatter(composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), (f) => read("content", f)));
  return approxTokens(stripRationale(stripOriginTags(composeConstitution({ chain: true, design: true }))) + SEP + stripRationale(stripOriginTags(body)));
}

test("E517 S3: the coordinator bundle cap moves by the measured amount only — title cap = assertion cap = re-measured size, one E517 history line", () => {
  // WHY: a cap with headroom lets the next coordinator growth through unnoticed, and a cap below the measure fails
  // every run. The history line keeps the re-baseline auditable.
  const src = read(BUDGET);
  const m = TEAMWORK_TITLE.exec(src);
  assert.ok(m, "the teamwork bundle test is in test/context-budget.test.mjs");
  const next = src.indexOf("\ntest(", m.index + 1);
  const body = src.slice(m.index, next < 0 ? src.length : next);
  const asserted = [...body.matchAll(/assert\.ok\(bundle <= (\d+),/g)].map((x) => Number(x[1]));
  assert.equal(asserted.length, 1, "one `bundle <= N` cap assertion");
  const titleCap = /≤\s*(\d+)\s*~tok/.exec(body.split("\n")[0]);
  assert.ok(titleCap, "the test title names its cap as `≤ N ~tok`");
  assert.equal(Number(titleCap[1]), asserted[0], "the title and the assertion name the same cap");
  const history = body.split("\n").filter((l) => E517_HISTORY.test(l));
  assert.equal(history.length, 1, "exactly one history comment line names E517");
  assert.ok(!/\/(?:Users|home|private|tmp|var\/folders)\//.test(history[0]), "the history line holds no absolute home or temp path");
  const measured = measureTeamwork();
  assert.equal(asserted[0], measured, `the cap is the re-measured size (${measured} ~tok), zero headroom`);
});
