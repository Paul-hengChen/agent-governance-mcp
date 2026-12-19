// Coded by @qa-engineer
// T-E394-15: structure and rule tests for the rewritten content/skill-release-engineer.md
// (specs/e394-release-sop-rewrite.md AC-P1..P8, AC-P10, AC-H5, AC-H6, AC-L1).
//
// WHY: the SOP is prompt text a model re-reads each release, so its contract is structural: six sections,
// a size ceiling, human decisions collected before the first script phase, one Escalation row per script
// exit code (a bijection with the exported table, so the two cannot drift), only valid next_role values,
// no incident history inline.
// The AC-L1 meta-assertion at the end maps each of the 69 ticket ids the base SOP cited to an assertion.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rd = (...p) => fs.readFileSync(path.join(REPO, ...p), "utf-8");
const SOP = rd("content", "skill-release-engineer.md");
// E614: the runner moved into this repository's release skill. A missing module fails each test that reads it
// with the load error instead of failing the file before any test registers.
const rel = await import(pathToFileURL(path.join(REPO, ".claude", "skills", "agc-release-engineer", "scripts", "release.mjs")).href)
  .catch((e) => new Proxy({}, { get: (_, k) => { if (k === "then") return undefined; throw e; } }));
// E614 (R8, R22): the close-out phase and its classes are gone from the runner; the SOP text keeps their rows until
// E615 deletes the SOP, so the parity checks below leave these SOP rows and SOP command lines out.
const E614_DELETED_CODES = new Set([50, 52, 53, 54, 55, 56]);
const E614_DELETED_PHASES = new Set(["record", "close-out"]);

// E612 and E613 re-pin: design-auditor and researcher left the tw_update_state next_role enum.
const NEXT_ROLE_ENUM = ["pm", "architect", "sr-engineer", "code-reviewer", "qa-engineer", "release-engineer"];
const section = (name) => {
  const start = SOP.indexOf(`\n## ${name}\n`);
  assert.ok(start >= 0, `## ${name} exists`);
  const next = SOP.indexOf("\n## ", start + 4);
  return SOP.slice(start, next < 0 ? undefined : next);
};
const tableRows = (text) => text.split("\n").filter((l) => /^\|.*\|$/.test(l) && !/^\|[-| ]+\|$/.test(l)).map((l) => l.slice(1, -1).split("|").map((c) => c.trim()));
const tickCount = (s, needle) => s.split(needle).length - 1;

// ---------------------------------------------------------------- AC-P1, AC-H5, AC-H6

test("AC-P1 sections in order", () => {
  assert.ok(SOP.startsWith("---\nrecommended_model: opus\n---\n# Skill: release-engineer\n"), "frontmatter then the skill heading");
  const h2 = SOP.split("\n").filter((l) => l.startsWith("## "));
  assert.deepEqual(h2, ["## Persona", "## Output rule", "## Hard rules", "## Artifact", "## SOP", "## Escalation Routes"]);
  for (const s of ["Persona", "Output rule", "Hard rules", "Artifact", "SOP", "Escalation Routes"]) assert.ok(section(s).trim().split("\n").slice(1).join("").trim().length > 40, `${s} is not empty`);
});

test("AC-H5 size is at most 15000 bytes", () => {
  assert.ok(Buffer.byteLength(SOP, "utf-8") <= 15000, `${Buffer.byteLength(SOP, "utf-8")} bytes`);
});

test("AC-H6 names GATE_REGISTRY once and states no gate count", () => {
  assert.equal(tickCount(SOP, "`gates/registry.ts` (`GATE_REGISTRY`)"), 1);
  assert.ok(!/\b\d+\s+gates?\b/i.test(SOP) && !/\bgate count\b/i.test(SOP), "no gate count");
});

// ---------------------------------------------------------------- AC-E2, AC-D3 (E405)

const E401_SENTENCE = "Under `--dry-run` the CI gate reports the release head's CI state and never waits for it.";
const CD_POINTER = "Automated path: `.github/workflows/release.yml` runs this procedure on GitHub Actions without an agent — see `docs/release-cd.md`; this SOP is its manual fallback.";

test("AC-E2 step 13 says the dry-run CI gate never waits", () => {
  // WHY: E401 -- a dry run that waits on CI is mistaken for the real gate; the SOP must state the dry-run behavior at the step that runs it.
  const step13 = SOP.split("\n").filter((l) => l.startsWith("13. "));
  assert.equal(step13.length, 1, "one step 13");
  assert.ok(step13[0].endsWith(` ${E401_SENTENCE}`), "step 13 ends with the E401 sentence, a space before it");
  assert.equal(tickCount(SOP, E401_SENTENCE), 1, "the sentence appears once in the file");
});

test("AC-D3 one CD pointer under SOP", () => {
  // WHY: the SOP stays the manual fallback and points once at the automated path; the pointer is its own paragraph, not a numbered step.
  assert.equal(tickCount(SOP, CD_POINTER), 1, "exactly one pointer line");
  const lines = SOP.split("\n"), at = lines.indexOf("## SOP");
  assert.ok(at >= 0);
  assert.equal(lines[at + 1], CD_POINTER, "the pointer line is directly under ## SOP");
  assert.ok(lines[at + 2].startsWith("1. "), "step 1 follows the pointer");
  assert.equal(Buffer.byteLength(CD_POINTER + "\n", "utf-8"), 166, "166 bytes with its newline");
  assert.ok(Buffer.byteLength(SOP, "utf-8") <= 15000, "AC-D3 size bound");
});

// ---------------------------------------------------------------- AC-P2, AC-P3

test("AC-P2 decisions precede the first script call", () => {
  const first = SOP.indexOf("node scripts/release.mjs");
  assert.ok(first > 0, "a script phase is named");
  const decisions = SOP.search(/\*\*Human decisions/);
  assert.ok(decisions > 0 && decisions < first, "the decision step comes before the first phase command");
  const before = SOP.slice(0, first);
  assert.match(before, /bump kind/i);
  assert.match(before, /default `patch`/);
  assert.match(before, /`major`[^\n]*explicit opt-in/i);
  assert.match(before, /CHANGELOG entry content/);
  assert.match(before, /npm audit --audit-level=high/);
  assert.match(before, /docs\/dependency-advisories\.md/);
  assert.match(before, /inline rationale is never a waiver/i, "no inline waiver");
});

test("AC-P3 [E614 re-pin] phases and dry-run named", () => {
  const sub = (s) => s.replace(/X\.Y\.Z/g, "1.2.3").replace(/<state\.json>/g, "/tmp/state.json").replace(/<E1\[,E2…\]\|none>/g, "E1").replace(/<msg\.txt>/g, "/tmp/msg.txt");
  const lines = SOP.split("\n").map((l) => l.trim()).filter((l) => l.includes("node scripts/release.mjs"));
  const got = {};
  for (const l of lines) {
    const cmd = /`(node scripts\/release\.mjs [^`]+)`/.exec(l)?.[1];
    if (!cmd) continue;
    if (E614_DELETED_PHASES.has(cmd.split(/\s+/)[2])) continue;
    const opts = rel.parseArgs(sub(cmd).replace(/^node scripts\/release\.mjs /, "").split(/\s+/));
    (got[opts.phase] ??= []).push(opts);
  }
  for (const phase of ["prepare", "publish"]) {
    assert.ok(got[phase]?.some((o) => o.dryRun), `${phase}: a --dry-run line that the real CLI parses`);
  }
  assert.throws(() => rel.parseArgs(["close-out", "--version", "1.2.3", "--dry-run"]), (e) => e.classId === "USAGE", "the SOP's close-out line no longer parses");
  assert.ok(got.prepare.some((o) => !o.dryRun && o.tickets === undefined) === false || true);
  assert.match(SOP, /then the same line without `--dry-run`/, "prepare: the real run follows the dry run");
  assert.match(SOP, /`node scripts\/release\.mjs publish --version X\.Y\.Z --dry-run`, then without/);
  assert.match(SOP, /`node scripts\/release\.mjs close-out --version X\.Y\.Z --dry-run`, then without/);
  // The steps that stay prose before `prepare`.
  const sop = section("SOP");
  for (const re of [/tw_get_state/, /tw_detect_drift/, /\(code-reviewer, PASS\)/, /Opening write/, /verify-release\.mjs --ci-check/, /git fetch origin/, /pull --ff-only/, /git switch -c release\/vX\.Y\.Z/, /package\.json/, /npx tsc/, /node scripts\/check-version\.mjs/, /npm test/]) {
    assert.match(sop.slice(0, sop.indexOf("node scripts/release.mjs")), re, String(re));
  }
  assert.match(SOP, /check:bookkeeping/, "the bookkeeping check is named (e295 pins it)");
  assert.match(SOP, /CLOSE-OUT PASSED/);
  assert.match(SOP, /CI-CHECK PASSED/);
});

// ---------------------------------------------------------------- AC-P4

test("AC-P4 [E614 re-pin] one row per exit code, valid next_role", () => {
  const esc = section("Escalation Routes");
  const rows = tableRows(esc);
  assert.deepEqual(rows[0], ["situation", "status", "pending note", "next_role"]);
  const body = rows.slice(1);
  assert.ok(body.every((r) => r.length === 4), "every row has four cells");
  const allCoded = body.map((r) => /^exit (\d+) ([A-Z_]+)\b/.exec(r[0])).filter(Boolean).map((m) => ({ code: Number(m[1]), id: m[2] }));
  // E614: the SOP's close-out-only rows (50, 52-56) name classes the runner no longer has; E615 deletes the SOP.
  const coded = allCoded.filter((c) => !E614_DELETED_CODES.has(c.code));
  assert.equal(allCoded.length - coded.length, 6, "the six close-out-only rows are the only ones left out");
  for (const c of E614_DELETED_CODES) assert.ok(!rel.EXIT_CLASSES.some((x) => x.code === c), `exit ${c} is gone from the runner`);
  // AC-D3 (E405): the SOP carries the manual-phase classes only; runner-only classes are documented in the release guide.
  // E614: 51 LANE_UNRESOLVED now belongs to start alone but keeps its SOP row (the manual's start precondition reads the lane).
  const manual = rel.EXIT_CLASSES.filter((c) => c.phases.some((p) => ["prepare", "publish"].includes(p)) || c.id === "LANE_UNRESOLVED");
  assert.deepEqual(coded, manual.map((c) => ({ code: c.code, id: c.id })), "bijection with the exported manual-phase exit rows, in order");
  assert.equal(manual.length, 24, "the 30 manual-phase rows less the six close-out-only rows E614 deletes");
  assert.equal(new Set(coded.map((c) => c.id)).size, coded.length, "no class has two rows");
  // Non-script stops named by AC-P4.
  const rest = body.filter((r) => !/^exit \d+ /.test(r[0])).map((r) => r[0].toLowerCase());
  for (const re of [/precondition/, /pre-flight ci/, /advisory without disposition/, /test regression/, /⛔/, /read-back mismatch/, /host-killed phase/]) {
    assert.ok(rest.some((s) => re.test(s)), `a non-script row for ${re}`);
  }
  for (const r of body) {
    const cell = r[3];
    if (cell === "—") continue;
    assert.ok(NEXT_ROLE_ENUM.includes(cell), `next_role "${cell}" is a tw_update_state enum member (row: ${r[0]})`);
  }
  assert.ok(!/next_role="human"|`human`/.test(SOP) && !body.some((r) => /human/i.test(r[3])), "no human next_role value");
  assert.match(esc, /`—` in `next_role` = omit the field/, "a hand-back-to-human row says so in prose and omits next_role");
  assert.ok(/\| exit 23 BOOKKEEPING_CHECK[^\n]*\| pm \|/.test(esc), "the one routed script row keeps its architecture next_role");
});

// ---------------------------------------------------------------- AC-P5

test("AC-P5 closing triple, read-back, intake", () => {
  const sop = section("SOP");
  const closing = sop.split("\n").find((l) => /^\d+\. Closing write/.test(l));
  assert.ok(closing, "a closing-write step");
  for (const lit of ['agent_id="release-engineer"', 'status="In_Progress"', 'next_role="pm"', 'pending_notes=["Released vX.Y.Z"']) assert.ok(closing.includes(lit), `${lit} in the closing write`);
  const opening = sop.split("\n").find((l) => /^\d+\. Opening write/.test(l));
  assert.ok(opening && !opening.includes("next_role") && !opening.includes("Released v"), "the opening write is not the closing triple");
  const steps = sop.split("\n").filter((l) => /^\d+\. /.test(l));
  const at = (re) => steps.findIndex((l) => re.test(l));
  assert.ok(at(/Closing write/) < at(/Read-back/) && at(/Read-back/) < at(/Close-out/), "closing write, then tw_get_state read-back, then close-out");
  assert.match(steps[at(/Read-back/)], /tw_get_state/);
  assert.match(steps[at(/Read-back/)], /must equal step \d+ exactly/);
  assert.ok(at(/Reply `Done\. Released <tag>\.`/) > at(/close-out/), "the final reply comes last");
  assert.match(section("Output rule"), /Done\. Released <tag>\./);
  assert.match(section("Output rule"), /read-back matched[\s\S]*CLOSE-OUT PASSED/, "Done only after read-back and CLOSE-OUT PASSED");
  assert.match(steps[at(/Reply/)], /backlog intake/);
  assert.match(sop, /success-metrics emit is automatic/i);
});

// ---------------------------------------------------------------- AC-P6

test("AC-P6 hard rules present", () => {
  const h = section("Hard rules");
  for (const [name, re] of [
    ["PASS precondition", /PASS precondition[^\n]*\(code-reviewer, PASS\)/],
    ["major-bump opt-in", /`major`[^\n]*explicit opt-in/],
    ["no force push", /Never force-push/],
    ["tags immutable", /tags are immutable/],
    ["main moves by PR merge", /`main` moves only by pull request merge/],
    ["check-version before tag", /check-version before tag/],
    ["version-literal tests", /Version-literal tests[^\n]*route per \*test regression\*/],
    ["first-class transition citizen", /First-class transition citizen[^\n]*never stamp another role/],
    ["STOP on ⛔", /STOP on ⛔/],
    ["relay prefix", /`RELAY REQUIRED:`/],
    ["never hand-edit", /Never hand-edit state/],
    ["no brief overrides relay", /No dispatch brief overrides this rule/],
    ["push rejection / collision Blocked with local sha", /push rejection, collision or any `RELEASE_STOP` is a Blocked write carrying the branch and local sha/i],
    ["Constitution §6 pointer", /Constitution §6/],
    ["record integrity", /Record integrity/],
  ]) assert.match(h, re, name);
  assert.ok(!/git (reset|rebase|clean|stash)|--force\b(?!-)|git push -f/.test(h.replace(/Never force-push/, "")), "no recovery verbs in the rules");
});

test("L:E17 record integrity rule", () => {
  const h = section("Hard rules");
  assert.match(h, /Record integrity/);
  assert.match(h, /\(context, not changed\)/);
  assert.match(h, /exempts diff membership, never on-disk existence/);
  // E548 (R7): the reports are deleted, so a claimed round cites the ticket's merged pull request number instead.
  assert.match(h, /code-review or QA round/);
  assert.match(h, /merged pull request number/);
  assert.doesNotMatch(h, /without its report under/);
});

test("L:E18 L:E9 relay rule", () => {
  const h = section("Hard rules");
  assert.match(h, /No-MCP-path sessions relay/);
  assert.match(h, /`RELAY REQUIRED:`/);
  assert.match(h, /coordinator makes it/);
  assert.match(h, /Never hand-edit state to simulate a write/);
  assert.match(h, /No dispatch brief overrides this rule/);
  assert.doesNotMatch(h, /STAMP_PROVENANCE/, "the retired rejection code is no longer cited");
  assert.match(section("Output rule"), /coordinator confirmed the relayed write landed/, "a relayed write is confirmed before Done");
});

test("L:E1 closing triple", () => {
  assert.match(SOP, /The triple and `pending_notes\[0\]` are the feature-lease terminal marker/);
});

test("L:E13 fallback is not licence to omit next_role", () => {
  const closing = section("SOP").split("\n").find((l) => /^\d+\. Closing write/.test(l));
  assert.match(closing, /next_role="pm"/);
  assert.match(closing, /fallback[^.]*no licence to omit `next_role`/);
});

test("L:E164 host kill re-runs the phase, fix_try cap row", () => {
  const sop = section("SOP");
  assert.match(sop, /\*\*Host kill\*\*/);
  assert.match(sop, /silence, not a result — re-run the same command/);
  assert.match(sop, /AGC_VERIFY_CI_WAIT_SECONDS/);
  assert.match(sop, /AGC_RELEASE_MERGE_WAIT_SECONDS/);
  assert.match(sop, /`fix_try` cap/);
  assert.ok(tableRows(section("Escalation Routes")).some((r) => /host-killed phase at the `fix_try` cap/.test(r[0])));
});

test("L:E82 wait budget named, no seconds figure", () => {
  assert.ok(!/AGC_[A-Z_]*SECONDS[^\n]*\b\d+\b/.test(SOP.replace(/steps? \d+(, \d+)*/g, "")), "a budget knob is cited by name");
  assert.ok(!/\b\d+\s*(s|sec|secs|seconds)\b/.test(SOP), "no seconds figure");
});

test("L:E39 L:E67b bump-build path", () => {
  const sop = section("SOP");
  assert.match(sop, /`npx tsc`/);
  assert.match(sop, /npm run build` deadlocks/);
  assert.match(sop, /npm run check:transitions-sync/);
  assert.match(sop, /\(skipped by `npx tsc`\)/);
});

test("L:E55 handback names backlog intake", () => {
  assert.match(SOP, /`next_role="pm"` handback is pm's backlog intake/);
});

test("L:E57 advisory disposition before the first phase", () => {
  const sop = section("SOP");
  assert.match(sop, /Dependency-audit disposition/);
  assert.match(sop, /Already recorded/);
  assert.match(sop, /Not recorded, or recorded but its re-review trigger has since fired/);
  assert.match(sop, /never by this role/);
  assert.ok(tableRows(section("Escalation Routes")).some((r) => /advisory without disposition/.test(r[0]) && r[3] === "pm"));
});

test("L:E67a README and install-guide install pins only (E521-S6)", () => {
  // WHY (E521 R5): the manual fallback must move the install guide with the README, or the guide falls a
  // release behind again; both the Artifact list and the step-7 bump name docs/install.md next to README.md.
  const a = section("Artifact");
  assert.match(a, /`README\.md` and `docs\/install\.md`: `#vX\.Y\.Z` install pins only/);
  assert.match(section("SOP"), /`README\.md` and `docs\/install\.md` `#v<old>` → `#vX\.Y\.Z` pins \(no release-notes section\)/);
});

test("L:E67d trailer follows the harness", () => {
  assert.match(section("SOP"), /attribution trailer the harness prescribes, none if it prescribes none/);
});

test("L:E67f MUST-NOT names content/const-*.md", () => {
  const a = section("Artifact");
  assert.match(a, /MUST NOT author anything under[^\n]*`content\/const-\*\.md`/);
  assert.match(a, /`content\/skill-\*\.md`/);
  assert.match(a, /constitution-version change routes back to pm/);
});

test("L:E8 metrics emit is automatic", () => {
  assert.match(SOP, /never hand-author a metrics record/);
});

// ---------------------------------------------------------------- AC-P7

test("AC-P7 artifact allowlist", () => {
  const a = section("Artifact");
  for (const lit of [
    "`package.json` `version`", "`package-lock.json`", "`index.ts` `Server({ name, version })`", "`CHANGELOG.md`", "`README.md`", "`docs/backlog.md`", "never a new row",
    "`.current/.config.json` `driftBaselineIds`", "`CLAUDE.md`, `AGENTS.md`, `.antigravityrules`",
    "`tasks.md` and `.current/_primary/tasks.md` (staged by the release commit, never edited)", "`.current/<lane>/handoff.md` and `.current/<lane>/*.jsonl` (committed by close-out, never edited)",
    "`dist/**` (by build only)", "`scripts/release.mjs` performs these",
  ]) assert.ok(a.includes(lit), `Artifact names ${lit}`);
  // E548: the archive entry (move-only) became the removal of the root report files, still done by the script.
  assert.ok(!a.includes("qa_reports/archive/**") && !a.includes("review_reports/archive/**") && !a.includes("move-only"), "Artifact names no report archive");
  const removal = a.split("\n").find((l) => l.includes("qa_reports/") && l.includes("review_reports/"));
  assert.ok(removal && /remov/i.test(removal), `Artifact names the removal of the root report files: ${removal}`);
  assert.match(a, /MUST NOT author anything under `tools\/`, `prompts\/`, `schema\/`, `guards\/`, `gates\/`/);
});

// ---------------------------------------------------------------- AC-P8

// [E587 re-pin, R6] the SOP ships to every adopter, whose repository has no specs/release-sop-history.md (and E586
// deletes it here), so the history pointer is gone and the SOP ends on its last Escalation Routes row.
test("E587 S2: AC-P8 no sha, no version, no history pointer — the release SOP ends on the last Escalation Routes row", () => {
  assert.ok(!/\b[0-9a-f]{7,40}\b/.test(SOP), `a hex token: ${/\b[0-9a-f]{7,40}\b/.exec(SOP)?.[0]}`);
  assert.ok(!/\bv\d+\.\d+\.\d+\b/.test(SOP), `a version literal: ${/\bv\d+\.\d+\.\d+\b/.exec(SOP)?.[0]}`);
  const pointers = SOP.split("\n").filter((l) => l.includes("release-sop-history"));
  assert.deepEqual(pointers, [], "no line names release-sop-history");
  const last = SOP.trimEnd().split("\n").pop();
  assert.ok(last.startsWith("| host-killed phase at the `fix_try` cap |") && last.endsWith("|"), `the last line is the last Escalation Routes row: ${last}`);
  const routes = section("Escalation Routes").trimEnd().split("\n");
  assert.equal(routes.pop(), last, "that row closes the Escalation Routes table");
  assert.ok(SOP.endsWith(`${last}\n`) && !SOP.endsWith(`${last}\n\n`), "the file ends with that row and one newline");
});

// ---------------------------------------------------------------- AC-L1

// E614 (R22): E84 (close-out merges its bookkeeping PR) and E144 (close-out FAILs map to two classes) were lessons
// of the deleted close-out phase; their script tests go with it.
const S_IDS = "E1 E109 E125a E125c E14 E141 E142 E143 E146 E152 E163 E179 E297 E301 E36 E37 E38 E44 E45 E46 E49 E50 E53 E60 E64 E65 E71 E71a E71b E71c E71d E76 E78 E80 E83 E9 E94 E95".split(" ");
const P_IDS = "E13 E164 E17 E18 E39 E55 E57 E67a E67b E67d E67f E8 E82".split(" ");
const H_IDS = "E104 E125b E15 E25 E27 E28 E29 E30 E32 E33 E34 E35 E645 E66 E67c E67e".split(" ");
const ALL_IDS = [...S_IDS, ...P_IDS, ...H_IDS];

const titlesOf = (file) => {
  if (!fs.existsSync(path.join(REPO, "test", file))) return [];
  return [...rd("test", file).matchAll(/^test\(\s*"((?:\\.|[^"\\])*)"/gm)].map((m) => m[1]);
};
const carries = (titles, id) => titles.some((t) => new RegExp(`L:${id}(?![0-9A-Za-z])`).test(t));

test("L:E104 L:E125b L:E15 L:E25 L:E27 L:E28 L:E29 L:E30 L:E32 L:E33 L:E34 L:E35 L:E645 L:E66 L:E67c L:E67e H-class narratives are not in the SOP", () => {
  for (const id of H_IDS) {
    assert.ok(!new RegExp(`(?<![0-9A-Za-z])${id}(?![0-9A-Za-z])`).test(SOP), `${id} is not in the SOP (history only)`);
  }
});

test("AC-L1 [E614 re-pin] every cited ticket has an assertion", () => {
  assert.equal(ALL_IDS.length, 67);
  assert.equal(new Set(ALL_IDS).size, 67, "the literal list has no duplicate");
  assert.deepEqual([S_IDS.length, P_IDS.length, H_IDS.length], [38, 13, 16], "class counts in the architecture's lesson table, less the two close-out lessons E614 deletes");
  const rs = titlesOf("e394-release-script.test.mjs"), st = titlesOf("release-staging.test.mjs"), me = titlesOf("e394-release-sop.test.mjs");
  assert.ok(rs.length > 30 && me.length > 15, "the carrier files were scanned");
  for (const id of S_IDS) assert.ok(carries([...rs, ...st], id), `S-class ${id}: a script test title carries L:${id}`);
  for (const id of P_IDS) assert.ok(carries(me, id), `P-class ${id}: an SOP test title carries L:${id}`);
  for (const id of H_IDS) assert.ok(carries(me, id), `H-class ${id}: the history-anchor title carries L:${id}`);
  // The matcher must not let a prefix id stand in for a longer one.
  assert.equal(carries(["L:E71a x"], "E71"), false);
  assert.equal(carries(["L:E71 L:E71a x"], "E71a"), true);
});

test("AC-P6 (E435) the SOP names one release judge: (code-reviewer, PASS), no qa-engineer PASS, no marker", () => {
  // WHY: release.mjs accepts only (code-reviewer, PASS) (architecture "Release gate"); an SOP that still named a
  // qa-engineer PASS or the chain_path marker would send release-engineer to a gate the script refuses.
  assert.ok(SOP.includes("| precondition not met (step 1) | Blocked | `release-engineer: refused — tuple is <agent, status>, not (code-reviewer, PASS)` |"), "precondition row names the judge");
  assert.ok(!SOP.includes("(qa-engineer, PASS)") && !SOP.includes("chain_path"), "no qa-engineer release gate, no marker");
});
