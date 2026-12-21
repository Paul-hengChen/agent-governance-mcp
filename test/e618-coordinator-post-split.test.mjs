// Coded by @qa-engineer
// Scenario tests for docs/tickets/E618.md S1–S6 (specs/e618-coordinator-post-split.md, T-E618-01).
// WHY: after the role splits (E601–E616) the coordinator must route design requests through pm, run research
// directly, keep the feature lease apart from the split gate it shares a name with (and drop the roll-up duty the
// integrator owns), ask for a ticket file per split row instead of a Figma link, end the turn on a design-source stop
// reply, write no state after direct work, and open its `docs/*` pull request the way the workspace's host allows.
// The coordinator acts on the text it is served, so every assertion reads the served `teamwork` prompt (the real
// composer, per host) and, for the `<agc install>` placeholder, the composed coordinator skill.
// S7 and S8 are command-verified (the ticket's grep command; the full suite): tests never read documents.
// Resident-test hygiene: no sha, line number or cap is pinned; the exact texts are the ticket's quoted changes.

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
const { composeSkill, hostCapabilitiesFor } = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));
const { INSTALL_ROOT } = await import(path.join(ROOT, "dist", "prompts", "install-root.js"));

const count = (hay, needle) => hay.split(needle).length - 1;
const readContent = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");

// ---- The ticket's quoted texts, verbatim (docs/tickets/E618.md Context changes 1–13 and 16).
const DESIGN_ROW = "| design, architecture, interface contract | `pm`, which decides whether the chain goes through `architect` (Constitution §4) |";
const DESIGN_ROW_OLD = "| design, architecture, interface contract | `architect` |";
const DIRECT_ROW = "| Q&A, status check, doc tweak, research, investigate, compare, feasibility | execute directly |";
const DESIGN_BULLET = "- Requires a design decision the build depends on (data model, API shape, migration, cross-module contract).";
const SPLIT_HEADER = "| order | feature id | scope | touches | ticket file | depends_on | notes / 注意事項 | status |";
const SPLIT_TABLE = [
  SPLIT_HEADER,
  "|---|---|---|---|---|---|---|---|",
  "| 0 | <shared-foundation> | <scope> | <paths> |  | none |  | pending |",
  "| 1 | <feature> | <scope> | <paths> |  | F0 |  | pending |",
].join("\n");
const HYDRATE = "(scope + ticket file + notes)";
const PREFILL = "coordinator pre-fills every column except `ticket file` + `notes / 注意事項` (human-owned)";
const FILL_BLANKS = "Fill blanks (each row's `ticket file` is the ticket file a `spec-workshop` session cut for it)";
const EQUAL_ORDER = "rows sharing an `order` integer are one parallel stage (equal `order` = parallel)";
const STEP_4B = "4b. **Design source and ticket file**: when *Design-source detection* ends in one of its replies that ask the human to start the `spec-workshop` prompt first, send only that reply and end the turn — no routing, no state write.";
const ROLE_GUIDE_LINE = "Role guide: after `tw_get_state`, call `tw_switch_role(\"<role>\")` (for `reviewer-visual`: `tw_switch_role(\"code-reviewer\")`) and follow the SOP it returns; where it has a core SOP section, that section wins over any role guide of your own.";
const INLINE_PAREN = "(initial session agent, the coordinator writing directly under a role, or a role continuing";
const OPT_OUT = "surface the `next_role` field's recommendation in chat and wait until the human tells you to continue or starts that role's prompt themselves.";
const LOOP_ITEM_0 = "0. When no fan-out wave is open, first mark the ticket that just reached PASS done in the backlog, committed as *Bookkeeping never lands on local `main`* below says; inside a wave the integrator writes the done-mark.";
const DOCS_PR = "`git switch -c docs/<date>-<slug>`, commit, push and, when the pull-request host is `github` (`prHost` in `.current/.config.json`, else the origin URL; `agc pr-host` prints it), run `gh pr create` and, unless `prAutoMerge` in the same file is `false`, `gh pr merge --auto --merge`; on any other host, when the key is `false`, or when auto-merge is unavailable, ask the human to open or merge the pull request. Wait for the merge, then `git switch <target>` (the branch the pull request merged into), `git -c pull.rebase=false pull --ff-only`, `git branch -d`.";
const NO_GATE = "   - **No gate triggered** → execute directly; when done, do not call `tw_update_state`.";
const HOOK = "(written per dispatch by the opt-in SubagentStop hook `<agc install>/bin/agent-governance-usage-hook.mjs`; wiring: `<agc install>/docs/install.md`)";
const CITE_PR = "A `docs/backlog.md` row that records review or QA evidence cites the merged pull request number, not a `qa_reports/` or `review_reports/` path.";
const CITE_INTEGRATOR = "The integrator's done-marks, written before that pull request exists, cite the lane's merge sha on `integ/<feature>` and the manifest path instead.";

// ---- Composition helpers.
const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

const BUILD_SEP = "\n\n---\n\n";
/** The coordinator guide (the role SOP part) of the `teamwork` prompt as served to `host`. */
function servedGuide(host) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "teamwork");
  assert.ok(entry, "the teamwork prompt is registered");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e618-teamwork-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ host }));
  setActiveStorage(new FileHandoffStorage());
  const text = buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  const i = text.indexOf(BUILD_SEP);
  assert.ok(i >= 0, "the served prompt separates the constitution from the coordinator guide");
  return text.slice(i + BUILD_SEP.length);
}

/** The text from `heading` (a line) up to the next `## ` heading outside a code fence. */
function section(text, heading) {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => l === heading || l.startsWith(`${heading}<`) || l.startsWith(`${heading} `));
  assert.ok(at >= 0, `the guide holds the ${JSON.stringify(heading)} heading`);
  const rest = lines.slice(at + 1);
  let fenced = false;
  const end = rest.findIndex((l) => {
    if (l.startsWith("```")) fenced = !fenced;
    return !fenced && l.startsWith("## ");
  });
  return [lines[at], ...(end < 0 ? rest : rest.slice(0, end))].join("\n");
}

/** The one line of `text` holding `marker`. */
function lineWith(text, marker, label) {
  const hits = text.split("\n").filter((l) => l.includes(marker));
  assert.equal(hits.length, 1, `${label}: exactly one line holds ${JSON.stringify(marker)} — found ${hits.length}`);
  return hits[0];
}

// The host axis: coord-01/03/07 are core, served to every host; coord-02/06 only to claude-code.
const HOSTS = [["claude-code", "claude-code"], ["cursor", "a host without subagents (cursor)"]];

test("S1 — Design and research requests route as ruled", () => {
  for (const [host, label] of HOSTS) {
    assert.equal(hostCapabilitiesFor(host).taskTool, host === "claude-code", `${label}: fixture host profile`);
    const guide = servedGuide(host);
    const routing = section(guide, "## Routing Table");
    const rows = routing.split("\n").filter((l) => l.startsWith("| "));
    assert.equal(rows.filter((r) => r === DESIGN_ROW).length, 1, `${label}: the design row names pm and Constitution §4 (change 1)`);
    assert.ok(!routing.includes(DESIGN_ROW_OLD), `${label}: the design row no longer routes straight to architect`);
    const design = rows.filter((r) => r.startsWith("| design, architecture, interface contract |"));
    assert.equal(design.length, 1, `${label}: one design, architecture, interface contract row`);
    assert.equal(rows.filter((r) => r === DIRECT_ROW).length, 1, `${label}: the execute-directly row lists research, investigate, compare and feasibility (change 2)`);
    assert.equal(rows.filter((r) => r.includes("execute directly")).length, 1, `${label}: one execute-directly row`);
    assert.deepEqual(rows.filter((r) => r.includes("researcher")), [], `${label}: no routing row names researcher`);
    const scope = section(guide, "## Complexity Scope Gate");
    assert.equal(count(scope, DESIGN_BULLET), 1, `${label}: the design-decision bullet reads "the build depends on" (change 1)`);
    assert.ok(!scope.includes("- Requires a design decision (data model"), `${label}: the old design-decision bullet is gone`);
  }
});

test("S2 — The lease paragraph has its own label and no roll-up duty", () => {
  const guide = servedGuide("claude-code");
  const para = lineWith(guide, "the server holds a derived per-workspace feature lease", "lease paragraph");
  assert.ok(para.includes("`FEATURE_LEASE_HELD`"), "the lease paragraph names FEATURE_LEASE_HELD");
  assert.ok(para.startsWith("**Feature lease**"), `the lease paragraph opens **Feature lease** (change 3) — got ${JSON.stringify(para.slice(0, 40))}`);
  assert.ok(para.includes("except a batch stop (`blocking_reason` starting `stopped — `)"), "the batch-stop exception stays");
  assert.ok(para.includes("30-min TTL"), "the 30-min TTL stays");
  assert.ok(para.includes("**Anchoring rule**"), "the Anchoring rule stays");
  assert.ok(para.endsWith("never inferred from or reconciled across per-lane `.current/<lane>/handoff.md` files."),
    "the paragraph ends with the Anchoring rule's last sentence (change 4)");
  assert.ok(!para.includes("Feature-close roll-up"), "the roll-up obligation is deleted from the paragraph");
  assert.ok(!guide.includes("feature-rollup.mjs"), "the guide no longer tells anyone to run feature-rollup.mjs");
  assert.ok(!guide.includes("Feature-close roll-up"), "no Feature-close roll-up label remains in the guide");
  const row = lineWith(guide, "| **Feature-lease gate**", "Feature-lease gate row");
  assert.ok(row.includes("(see *Feature lease* above)"), "the row points at *Feature lease* (change 3)");
  assert.ok(!row.includes("(see Feature-Scope Gate above)"), "the row no longer points at the Feature-Scope Gate");
  const bold = guide.split("\n").filter((l) => l.includes("**Feature-Scope Gate**"));
  assert.equal(bold.length, 1, `**Feature-Scope Gate** occurs on one line only — found ${bold.length}`);
  assert.ok(bold[0].startsWith("4. **Feature-Scope Gate**"), "that line is SOP step 4");
  assert.equal(count(guide, "**Feature-Scope Gate**"), 1, "and only once on it");
});

test("S3 — The split table names a ticket file", () => {
  const sec = section(servedGuide("claude-code"), "## Feature-Scope Gate");
  const headers = sec.split("\n").filter((l) => l.startsWith("| order |"));
  assert.deepEqual(headers, [SPLIT_HEADER], "the Split Table header is exactly the 8-column header of change 5");
  assert.equal(count(sec, SPLIT_TABLE), 1, "the Split Table is the four lines of change 5");
  for (const gone of ["figma link", "key visual widgets", "frame-scoped", "Figma"]) {
    assert.ok(!sec.includes(gone), `the Feature-Scope Gate section holds no ${JSON.stringify(gone)}`);
  }
  assert.equal(count(sec, HYDRATE), 1, "the hydrate sentence names the ticket file");
  assert.ok(lineWith(sec, HYDRATE, "hydrate").includes("**hydrate** it (scope + ticket file + notes) as the feature input"), "the hydrate sentence keeps its place");
  assert.equal(count(sec, PREFILL), 1, "the pre-fill sentence leaves `ticket file` and notes to the human");
  assert.equal(count(sec, FILL_BLANKS), 1, "How to proceed names the ticket file a spec-workshop session cut");
  assert.equal(count(sec, EQUAL_ORDER), 1, "the equal-`order` sentence is unchanged");
});

test("S4 — SOP steps for stop replies and direct work", () => {
  const sop = section(servedGuide("claude-code"), "## SOP");
  const lines = sop.split("\n");
  const s4 = lines.findIndex((l) => l.startsWith("4. **Feature-Scope Gate**"));
  assert.ok(s4 > 0, "SOP step 4 is present");
  assert.equal(lines[s4 + 1], STEP_4B, "step 4b of change 6 directly follows step 4");
  assert.ok(lines[s4 + 2]?.startsWith("4a. **Cheapest-Compliant-Path Intake**"), "step 4a directly follows step 4b");
  assert.equal(lines.filter((l) => l.startsWith("4b. ")).length, 1, "one step 4b");
  assert.ok(STEP_4B.includes("send only that reply and end the turn"), "fixture: 4b sends only the stop reply and ends the turn");
  const noGate = lines.filter((l) => l.includes("**No gate triggered**"));
  assert.deepEqual(noGate, [NO_GATE], "the step 5 no-gate bullet says not to call tw_update_state (change 12)");
  assert.ok(!sop.includes("(if step 3 was run)"), "the step 5 bullet no longer says \"(if step 3 was run)\"");
});

test("S5 — The `docs/*` pull request follows the host and auto-merge setting", () => {
  const guide = servedGuide("claude-code");
  const para = lineWith(guide, "**Bookkeeping never lands on local `main`**", "Bookkeeping paragraph");
  assert.equal(count(para, DOCS_PR), 1, "the paragraph holds change 11's host-aware pull-request span verbatim");
  for (const needle of ["`prHost`", "`prAutoMerge`", "`agc pr-host`", "`git switch <target>`", "(agc's `docs/config.md`)"]) {
    assert.ok(para.includes(needle), `the paragraph names ${needle}`);
  }
  assert.ok(para.includes("unless `prAutoMerge` in the same file is `false`, `gh pr merge --auto --merge`"), "auto-merge only unless the key is false");
  assert.ok(para.includes("on any other host, when the key is `false`, or when auto-merge is unavailable, ask the human to open or merge the pull request"), "any other host asks the human");
  assert.ok(!para.includes("git switch main"), "the paragraph no longer holds `git switch main`");
  assert.ok(!para.includes("(`docs/config.md`)"), "the bare `docs/config.md` citation is gone");
  assert.equal(count(para, "git -c pull.rebase=false pull --ff-only"), 1, "exactly one portable pull in the paragraph");
  const branchLines = guide.split("\n").filter((l) => l.includes("docs/<date>-<slug>"));
  assert.deepEqual(branchLines, [para], "`docs/<date>-<slug>` stays on this one line only");
});

test("S6 — Smaller wording fixes", () => {
  const guide = servedGuide("claude-code");
  // Change 7: the Dispatch Brief Template's Role guide line.
  const roleLines = guide.split("\n").filter((l) => l.startsWith("Role guide:"));
  assert.deepEqual(roleLines, [ROLE_GUIDE_LINE], "the brief's Role guide line is the line of change 7");
  // Change 8: the inline attestation names no coordinator-lite.
  const inline = lineWith(guide, "**Dispatch attestation (`inline`)**", "inline attestation");
  assert.ok(inline.includes(INLINE_PAREN), "the attestation names the coordinator writing directly under a role");
  assert.ok(!inline.includes("coordinator-lite"), "the attestation names no coordinator-lite");
  // Change 9: Opt-out.
  const optOut = lineWith(guide, "**Opt-out**", "Opt-out");
  assert.ok(optOut.includes(OPT_OUT), "Opt-out waits until the human says continue or starts the role's prompt");
  assert.ok(!optOut.includes("issue `tw_switch_role`"), "Opt-out no longer waits for the human to issue tw_switch_role");
  // Change 10: the Backlog Intake Loop's first item.
  const loop = section(guide, "## Backlog Intake Loop");
  const items = loop.split("\n").filter((l) => /^\d+\. /.test(l));
  assert.equal(items[0], LOOP_ITEM_0, "the loop's first item is item 0 of change 10");
  assert.ok(items[1]?.startsWith("1. Read the workspace backlog in its own declared order"), "item 1 follows item 0");
  // Change 16: the Evidence-Citation Convention.
  const cite = section(guide, "## Evidence-Citation Convention");
  assert.equal(count(guide, CITE_PR), 1, "the kept pull-request sentence occurs once");
  assert.equal(count(guide, CITE_INTEGRATOR), 1, "the integrator done-mark sentence occurs once");
  assert.equal(count(cite, `${CITE_PR} ${CITE_INTEGRATOR}`), 1, "the kept sentence is followed by one space and change 16's sentence");
  // Change 13: the Token Budget Brake names the usage hook under the agc install; served, the placeholder is filled.
  const composed = composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), readContent);
  assert.equal(count(composed, HOOK), 1, "the composed guide names <agc install>/bin/agent-governance-usage-hook.mjs and <agc install>/docs/install.md");
  const brake = section(guide, "## Token Budget Brake");
  const served = HOOK.split("<agc install>").join(INSTALL_ROOT);
  assert.equal(count(brake, served), 1, "served, the hook and its wiring name the install path");
  assert.ok(!brake.includes("wiring: README"), "the Token Budget Brake no longer points at README for wiring");
  assert.ok(!brake.includes("README"), "the Token Budget Brake names no README");
  assert.equal(count(guide, "<agc install>"), 0, "served, every <agc install> is filled with the install path");
});
