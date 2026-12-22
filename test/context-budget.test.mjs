// Coded by @qa-engineer
// Tests for spec: specs/context-budget-reduction.md (lean always-on bundle, enforcement kept).
// WHY: the lean bundle drops chain-only fragments for LITE contexts only. Pinned here: lite loses
// ONLY chain rules, chain roles keep everything, and the hook and measure script import the one
// shared manifest instead of re-deriving a fragment list. Constitution assembly is additive
// (composeConstitution), so the old stripper-internals tests are gone.
// Spec-to-test map: specs/e260i-comment-rationale.md (test/context-budget.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

const approxTokens = (t) => Math.ceil(t.length / 4);

const { stripRationale, stripOriginTags, buildPromptForRole, composeConstitution } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
// d6-host-capability-compose-axis (T-D6-04): content/skill-coordinator.md is
// retired — reads of it below go through the real composer (taskTool:true
// reproduces the monolith byte-for-byte; AC5) instead of a raw fs.readFileSync
// against a file that no longer exists on disk.
const { composeSkill, hostCapabilitiesFor } = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));
function readSkillFile(f) {
  return composeSkill(f, hostCapabilitiesFor("claude-code"), (g) => fs.readFileSync(path.join(ROOT, "content", g), "utf-8"));
}
// Three skill files (architect, pm, sr-engineer) take their step-1 line (E612 removed design-auditor, E613 researcher)
// from content/partial-step1-preflight.md through a {{PARTIAL:...}} token that the real pipeline
// expands. A raw fs.readFileSync would see the bare token, so tests use the same expander.
const { expandPartials } = await import(path.join(ROOT, "dist", "prompts", "partials-manifest.js"));
function loadPartial(f) {
  return fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
}
function expandSkill(rawBody) {
  return expandPartials(rawBody, loadPartial);
}

// compose-not-strip (ticket A9, T-CNSO-07): CONSTITUTION was `fs.readFileSync(content/
// constitution.md)`; it is now the composed-all bundle, which Option R (architecture
// DR-1) guarantees is byte-identical to the retired monolith — composeConstitution's
// own equivalence is independently pinned in test/compose-equivalence.test.mjs (T-CNSO-08)
// against a pre-refactor golden fixture, so every downstream assertion in this file that
// slices/searches CONSTITUTION is unaffected by the migration.
const CONSTITUTION = composeConstitution({ chain: true, design: true });

// The hook's lite composition (chain fragments excluded, design fragments kept — the
// hook never stripped design; see architecture Hook Parity Contract) with the blank-run
// collapse the old stripChainOnly performed. Reused by the reduction/enforcement (AC2/AC3) lean-bundle tests
// below, which previously called the now-deleted stripChainOnly(CONSTITUTION) directly.
const LEAN_CONSTITUTION = composeConstitution({ chain: false, design: true }).replace(/\n{3,}/g, "\n\n");

// Markers that prove a section is present/absent in a rendered bundle.
const CHAIN_MARKERS = ["3.1 Server-enforced chain", "4. Routing Chain"];
const UNIVERSAL_MARKERS = ["NO YAPPING", "Strict typing", "Anti-Loop Circuit Breaker", "Access Denied", "Cognitive Discipline"];

// governance-text-load (F-B, v3.31.0): rule/gate/SOP markers that MUST survive stripRationale.
// These are the operative clauses the agent acts on — only "Reason:/Rationale:" prose is fenced.
// Losslessness rule (spec AC9): no fence may swallow a rule heading, gate name, MUST clause, or numbered SOP step.
const PM_RULE_MARKERS = [
  // SOP step numbers
  "1. `tw_get_state`",
  "3. **Resource Audit Gate**",
  "5. **Ambiguity Gate**",
  "8. `tw_update_state",
  // Gate headings
  "Copy / Strings",
  "Visual Tokens",
  "Scope Decision Gate",
  "Geometric-Density Split Gate",
  // e110-pm-parallel-lane-template (T-E110-03, AC1/AC2/AC3): the Parallel-Lane Cut
  // gate row's operative clauses must survive stripRationale — the audit step and
  // the serial-escape guardrail are imperative rules, not rationale prose.
  "Parallel-Lane Cut",
  "Per-AC `proof:` audit",
  "serial — shared layer",
  // MUST clause
  "MUST contain these H2",
];
const SR_RULE_MARKERS = [
  // SOP step numbers
  "2. **Clarification Gate**",
  "3. **Task-Size Check**",
  "3a. **Design-Aware Pre-Flight**",
  // E603 re-baseline: the security checklist (step 6) and the 3a craft items (Scoped Render Self-Check,
  // Whole-surface self-converge loop, Flag, don't assume) moved to this repository's role guide; the core
  // gained the step 1a claim and the step 5 role guide checks line.
  "1a. **Claim**",
  "5. **Role guide checks**",
  // Reply-round headings
  "Code-Review Round Reply",
  "4c. **Return routes**", // E433: the QA Round Reply section is gone; the return routes replace it
];

// --- Partial-substitution byte-identity ---
// WHY: for the 5 partial-adopting roles the composed skill portion must equal the old hand-written
// step-1 line. The direct expandPartials test is the primary assertion; the per-role
// buildPromptForRole and switchRole tests prove both render paths wire it in, since a miss would
// leak a raw {{PARTIAL:...}} token or drop the line.
// Spec: specs/a12-partials-limits-registry-architecture.md.
const STEP1_LINE = "1. `tw_get_state` → `tw_detect_drift`.";
// E612 re-pin (docs/tickets/E612.md change 1): skill-design-auditor.md is deleted.
// E613 re-pin (docs/tickets/E613.md change 1): skill-researcher.md is deleted, three partial-adopting roles remain.
const PARTIAL_ADOPTING_SKILLS = [
  "skill-architect.md",
  "skill-pm.md",
  "skill-sr-engineer.md",
];

test("AC2: expandPartials(step1-preflight token) equals the exact pre-refactor step-1 line (byte-identical)", () => {
  // WHY: this is the whole byte-identity contract distilled to one call — the loaded
  // partial file, minus its one conventional trailing newline (architecture decision DR-3), must equal the
  // literal bytes every one of the 5 skills used to hand-author on their own step-1 line.
  const actual = expandPartials("{{PARTIAL:step1-preflight}}", loadPartial);
  assert.equal(actual, STEP1_LINE, "expandPartials must reproduce the exact pre-refactor step-1 line, byte-for-byte");
});

test("AC2: unknown partial token fails loud (DR-6) instead of silently passing through", () => {
  const actual = expandPartials("{{PARTIAL:no-such-token}}", loadPartial);
  assert.equal(actual, "[ERROR: unknown partial token 'no-such-token']", "unknown token must substitute the visible fail-loud marker");
});

test("AC2: text with zero {{PARTIAL:...}} matches passes through expandPartials unchanged", () => {
  const text = "no partial tokens in this constitution fragment";
  assert.equal(expandPartials(text, loadPartial), text, "no-token text must be returned unchanged");
});

for (const skillFile of PARTIAL_ADOPTING_SKILLS) {
  test(`AC2: buildPromptForRole(${skillFile}) composed output carries the expanded step-1 line, no leaked token`, async () => {
    const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twa12-"));
    setActiveStorage(new FileHandoffStorage());
    const s = new FileHandoffStorage();
    await s.writeState(ws, "a12-fixture-feat", "In_Progress", [], []);
    const text = buildPromptForRole(skillFile, "a12-check", ws, false).messages[0].content.text;
    fs.rmSync(ws, { recursive: true, force: true });
    assert.ok(text.includes(STEP1_LINE), `${skillFile} composed dispatch must contain the expanded step-1 line verbatim`);
    assert.ok(!text.includes("{{PARTIAL:"), `${skillFile} composed dispatch must not leak a raw {{PARTIAL:...}} token`);
  });
}

test("AC2/DR-4: tools/role.ts switchRole (the second render path) also expands the step-1 partial for all 3 roles", async () => {
  // WHY: switchRole does NOT flow through buildPromptForRole (the wiring decision, architecture DR-4) — a
  // separate wiring site that, if missed, would leak the raw token specifically on the
  // tw_switch_role tool path while buildPromptForRole looked fine. Exercise both to close
  // the full wiring contract (DR-4).
  const { switchRole } = await import(path.join(ROOT, "dist", "tools", "role.js"));
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twa12-role-"));
  try {
    const roleFor = {
      "skill-architect.md": "architect",
      "skill-pm.md": "pm",
      "skill-sr-engineer.md": "sr-engineer",
    };
    for (const [skillFile, role] of Object.entries(roleFor)) {
      const response = JSON.parse(switchRole(role, ws));
      assert.ok(response.sop.includes(STEP1_LINE), `switchRole("${role}") sop must contain the expanded step-1 line verbatim`);
      assert.ok(!response.sop.includes("{{PARTIAL:"), `switchRole("${role}") sop must not leak a raw {{PARTIAL:...}} token`);
    }
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("DR-5 guard (T-A12-09): no literal {{PARTIAL:...}} token may appear in any const-*.md, skill-coordinator.md, or skill-coordinator-lite.md source file", () => {
  // WHY: the SessionStart hook renders only the coordinator skills, and neither they nor the
  // const-*.md fragments go through expandPartials. A {{PARTIAL:...}} token in any of them would
  // reach the agent unexpanded; this source grep catches it earlier than a composed-output test.
  const CONTENT_DIR = path.join(ROOT, "content");
  const files = fs.readdirSync(CONTENT_DIR).filter((f) => /^const-\d\d-/.test(f));
  // d6-host-capability-compose-axis (T-D6-04): content/skill-coordinator.md is
  // retired — its source is now the coord-NN-*.md fragment set (composeSkill
  // concatenates them; neither the fragments nor the composed result flow
  // through expandPartials at the fragment-file level), so scan those instead
  // of a monolith file that no longer exists on disk.
  files.push(...fs.readdirSync(CONTENT_DIR).filter((f) => /^coord-\d\d-/.test(f)), "skill-coordinator-lite.md");
  for (const f of files) {
    const body = fs.readFileSync(path.join(CONTENT_DIR, f), "utf-8");
    assert.ok(!/\{\{PARTIAL:/.test(body), `${f} must not contain a literal {{PARTIAL:...}} token (DR-5: rendered outside expandPartials)`);
  }
});

// --- reduction (AC2) -------------------------------------------------------

test("AC2: lean always-on bundle is below the raw baseline and within target (<= 6241 ~tok)", () => {
  // Cap rule: each raise is a re-measure (qa-owned unless noted sr-owned), and the cap is the
  // exact measured size (zero headroom).
  // Bump history: specs/e260i-comment-rationale.md (test/context-budget.test.mjs).
  const liteSkill = fs.readFileSync(path.join(ROOT, "content", "skill-coordinator-lite.md"), "utf-8");
  const SEP = "\n\n---\n\n";
  const raw = approxTokens(CONSTITUTION + SEP + liteSkill);
  const lean = approxTokens(LEAN_CONSTITUTION + SEP + liteSkill);
  assert.ok(lean < raw, `lean (${lean}) must be < raw (${raw})`);
  // E336 re-baseline: portable pull command form (`git -c pull.rebase=false pull --ff-only`), +6 ~tok; was 5717, zero headroom.
  // E340 re-baseline: const-05 line 17 narrow in-place task-list edit exception, +8 ~tok; was 5723, zero headroom.
  // E437-E440 re-baseline (ruling 2 = a, 2026-11-18): the lean measure composes the lite constitution RAW (no origin strip), so the new origin-fence markers in const-02 / const-15 and the E437 site 11 inline <agc install> definition outweigh the deletions, +30 ~tok (measured 5761); was 5731, zero headroom.
    // E433 re-baseline: test-first chain wording in const-01/05/06/08/12, +268 ~tok (measured 6029); was 5761, zero headroom.
  // E434 re-baseline: visual_round / visual_split Limits rows and the visual_fail: token leave const-01/05, -60 ~tok (measured 5969); was 6029, zero headroom.
  // E453 re-baseline: the review_round, sr_return and hop Limits rows in const-01 state the cap value and scope the server enforces, the const-05 builder ≠ judge bullet names only the code-review verdict and an independent judge, and the const-15 hop-cap bullet counts per feature, +34 ~tok (measured 6003); was 5969, zero headroom.

  // E449 re-baseline: C-E449, the const-15 verify-before-asserting bullet, +71 ~tok (measured 6074); was 6003, zero headroom.
  // E491 re-baseline: const.pull, the const-15 base-list pull names the fan-out's target branch (no coord-* change), +8 ~tok (measured 6082); was 6074, zero headroom.
  // E492 re-baseline: const.grant, the const-15 integrator grant names the three `az repos pr` commands (no coord-* change), +29 ~tok (measured 6111); was 6082, zero headroom.
  // E516 re-baseline: const.sw-namespace, const-15 section 6 names spec-workshop in the docs/* namespace (no coord-* change), +16 ~tok (measured 6127); was 6111, zero headroom.
  // E514 re-baseline: const6.computed-path-rm, the const-15 section 6 Computed-path rm bullet (no coord-* change), +95 ~tok (measured 6222); was 6127, zero headroom.
  // E574 re-baseline: const15.trial, the const-15 section 6 Sanctioned git operations bullet ends with a sentence naming `agc trial` for trying and discarding an edit (no coord-* change), +31 ~tok (measured 6253); was 6222, zero headroom.
  // E604 re-baseline: const.document-priority and const04.self-converge, the const-15 Document Priority line ranks the core SOP above the role guide (+36 chars) and the design-only const-04 Self-converge relaxation drops its skill-sr-engineer pointer (-40 chars; no coord-* change), -1 ~tok (measured 6252); was 6253, zero headroom.
  // E612 re-baseline: the const-01 `pass_budget` Limits row is deleted (no coord-* change), -25 ~tok (measured 6227 on a scratch copy with the ticket's changes 5 and 6 applied); was 6252, zero headroom.
  // E615 re-baseline (human ruling (a), docs/tickets/E615.md ## Decisions made during the work): change 7 — const-15 section 6 Sanctioned git operations opens with the R17 scope sentence (no coord-* change on this measure), +30 ~tok (measured 6257 on a scratch copy with the ticket's changes 7 and 8 applied); was 6227, zero headroom.
  // E610 re-baseline: the lite constitution's const-01 Terse example, const-02 design-file baseline and assets, const-04 judge, const-05 tool list and labels, const-15 path, namespace and §7 design-file sentences, plus the skill-coordinator-lite visual example (change 10), +228 ~tok (measured 6485 on a scratch copy with the ticket's changes 1–10 and 12 applied); was 6257, zero headroom.
  // E619 re-baseline: skill-coordinator-lite step 3 two-source-file threshold, repo-neutral config-option example, the Hard-rules bullet "Ticket cuts go to `/teamwork`.", the Subagent Reply Watermark Validation section deleted and a `## Watermark` section in its place (no constitution change), -208 ~tok (measured 6277 on a scratch copy with the ticket's changes 1–5 applied); was 6485, zero headroom.
  assert.ok(lean <= 6241, `lean always-on (${lean} ~tok) must meet the <= 6241 target (E643 re-baseline: the const-15 section 6 Comment discipline bullet says code carries no comments, -36 ~tok, measured 6241 on a scratch copy with the ticket's S1 and S2 texts applied; was 6277, zero headroom)`);
});

// --- enforcement preserved (AC3) ------------------------------------------

test("AC3: lite (stripped) constitution OMITS chain-only sections", () => {
  for (const m of CHAIN_MARKERS) {
    assert.ok(!LEAN_CONSTITUTION.includes(m), `lite constitution must NOT contain chain-only marker: ${m}`);
  }
  assert.ok(!LEAN_CONSTITUTION.includes("chain-only:start"), "fence markers themselves must be removed");
});

test("AC3: lite (stripped) constitution RETAINS all universal rules", () => {
  for (const m of UNIVERSAL_MARKERS) {
    assert.ok(LEAN_CONSTITUTION.includes(m), `lite constitution must still contain universal rule: ${m}`);
  }
});

test("AC3/AC4: full (chain-role) constitution RETAINS chain-only sections verbatim", () => {
  // Chain roles receive the raw constitution — the rules that drive the
  // server-enforced transitions must reach them unchanged.
  for (const m of [...CHAIN_MARKERS, ...UNIVERSAL_MARKERS]) {
    assert.ok(CONSTITUTION.includes(m), `full constitution must contain: ${m}`);
  }
});

// compose-not-strip (ticket A9): the "exactly one balanced chain-only fence"
// test that lived here is REMOVED (T-CNSO-07) — it asserted on the marker-pairing
// mechanics of a strip pipeline that no longer exists. Composition now selects
// fragments by tag, never parses markers (the unbalanced-fence failure (AC11)
// class is gone structurally, not guarded against). See T-manifest-not-duplicated
// below and test/compose-equivalence.test.mjs for the replacement equivalence
// contract.

// --- SessionStart hook integration (AC3) ----------------------------------

// Isolation: runHook() gives every call its own throwaway managed workspace (a temp dir with a
// `.current/` marker). Running the hook against the real repo wrote a cross-process dedup marker
// into its `.current/`, which made a later test process (teamwork-lite AC3b) see a fresh marker
// and lose the constitution. No assertion is loosened; the hook finds content/ by its own path.
function runHook(env) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "agc-hook-test-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    const out = execFileSync("node", [path.join(ROOT, "bin", "agent-governance-context.mjs")], {
      env: { ...process.env, CLAUDE_PROJECT_DIR: ws, ...env },
      encoding: "utf-8",
    });
    return JSON.parse(out).hookSpecificOutput.additionalContext;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

test("AC3: SessionStart hook LITE output strips chain sections, keeps universal", () => {
  const ctx = runHook({ AGC_DEFAULT_SKILL: "lite" });
  for (const m of CHAIN_MARKERS) assert.ok(!ctx.includes(m), `lite hook must omit: ${m}`);
  for (const m of UNIVERSAL_MARKERS) assert.ok(ctx.includes(m), `lite hook must keep: ${m}`);
});

test("AC3: SessionStart hook FULL output retains chain sections", () => {
  const ctx = runHook({ AGC_DEFAULT_SKILL: "full" });
  for (const m of [...CHAIN_MARKERS, ...UNIVERSAL_MARKERS]) {
    assert.ok(ctx.includes(m), `full hook must contain: ${m}`);
  }
});

// --- omitConstitution size delta (prompt-state dedup) ---
// WHY: the dedup needs a concrete saving, not just "some". This isolates the size delta that
// buildPromptForRole's omitConstitution param produces: a second fetch in a dual-injection session
// pays only the sentinel instead of a second constitution copy. End-to-end proof is in
// test/prompt-state-footer.test.mjs; spec: specs/c6-c11-prompt-state-injection.md.
test("AC-9: omitConstitution=true bundle is measurably smaller than the full bundle by a concrete floor", async () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twac9-"));
  setActiveStorage(new FileHandoffStorage());
  const s = new FileHandoffStorage();
  await s.writeState(ws, "ac9-fixture-feat", "In_Progress", [], []);
  const full = buildPromptForRole("skill-coordinator-lite.md", "ac9", ws, false, "workspace_path arg", false).messages[0].content.text;
  const omitted = buildPromptForRole("skill-coordinator-lite.md", "ac9", ws, false, "workspace_path arg", true).messages[0].content.text;
  fs.rmSync(ws, { recursive: true, force: true });
  const fullTok = approxTokens(full);
  const omittedTok = approxTokens(omitted);
  // Measured: full 2575, omitted 1070, saved 1505 ~tok (coordinator-lite, non-design fixture: the
  // leanest arm, so a conservative saving). The 1200 floor sits ~300 below that, so routine edits
  // to the sentinel or the skill do not flap the test while a real reduction is still proven.
  assert.ok(omittedTok < fullTok, `omit=true bundle (${omittedTok} ~tok) must be smaller than omit=false (${fullTok} ~tok)`);
  assert.ok(
    fullTok - omittedTok >= 1200,
    `dual-injection saving (${fullTok - omittedTok} ~tok) must be >= 1200 ~tok (AC-9 concrete measurement)`,
  );
});

// --- measurement script (AC1) ---------------------------------------------

test("AC1: measure-context-cost script runs headlessly and exits 0", () => {
  // execFileSync throws on non-zero exit — reaching the assert means exit 0.
  const out = execFileSync("node", [path.join(ROOT, "scripts", "measure-context-cost.mjs")], {
    encoding: "utf-8",
  });
  assert.ok(out.length > 0, "script must produce output");
});

test("AC1: measure script prints the spec'd Copy/Strings labels + token table", () => {
  const out = execFileSync("node", [path.join(ROOT, "scripts", "measure-context-cost.mjs")], {
    encoding: "utf-8",
  });
  // Copy/Strings contract (spec Copy/Strings table): verbatim labels.
  assert.ok(out.includes("Always-on context budget"), "must print measure.report.title verbatim");
  assert.ok(
    out.includes("TOTAL always-on (constitution + default skill)"),
    "must print measure.report.total verbatim",
  );
  assert.match(out, /~tokens/, "must print a token column");
});

// --- shared manifest, not duplicated regex (DR-4) --------------------------

test("DR-4: hook and measure script import the shared constitution-manifest (no duplicated chain-only regex)", () => {
  // WHY: the old approach (DR-3, "keep 3 stripChainOnly regex copies in sync by inspection") is
  // replaced by the new approach (DR-4, "one exported CONSTITUTION_SEGMENTS + includeSegment,
  // imported by build.ts, the hook, and the measure script") — architecture
  // compose-not-strip-overlays-architecture.md. The parity contract is now
  // STRUCTURAL (one shared list) instead of TEXTUAL (matching regex literals).
  // This pins both halves: the import exists, AND the old duplicated regex is gone.
  const files = [
    ["build.ts", path.join(ROOT, "prompts", "build.ts")],
    ["hook", path.join(ROOT, "bin", "agent-governance-context.mjs")],
    ["measure script", path.join(ROOT, "scripts", "measure-context-cost.mjs")],
  ];
  const chainOnlyRegexLiteral = /<!-- chain-only:start -->\[\\s\\S\]\*\?<!-- chain-only:end -->/;
  for (const [name, file] of files) {
    const src = fs.readFileSync(file, "utf-8");
    assert.match(src, /constitution-manifest(\.js)?["']/, `${name} must import the shared constitution-manifest module`);
    assert.ok(
      !chainOnlyRegexLiteral.test(src),
      `${name} must not hold its own duplicated chain-only-span regex (DR-4: structural import replaces textual regex-parity)`,
    );
  }
});

// --- stripOriginTags coverage ---
// Unit contract (idempotent, no-marker passthrough, span removal), a mixed-content site (a paren
// shared by a provenance tag and normative text) at string level and through buildPromptForRole,
// and composition order against stripRationale. Spec: specs/governance-tag-strip.md.

test("T-GTS-07/AC3: stripOriginTags is idempotent, no-marker passthrough, and removes fenced spans", () => {
  // WHY: same unit contract as the three sibling strippers (spec AC3) — a
  // safety-default no-op on unfenced text, idempotent on already-stripped text, and a
  // real content shrink on fenced text with zero orphan markers left behind.
  const noop = "no markers here";
  assert.equal(stripOriginTags(noop), noop, "text without markers is unchanged (safety default)");
  assert.equal(stripOriginTags(""), "", "empty string passthrough");
  const stripped = stripOriginTags(CONSTITUTION);
  assert.ok(stripped.length < CONSTITUTION.length, "stripped constitution must be shorter than raw");
  assert.equal(stripOriginTags(stripped), stripped, "stripOriginTags must be idempotent");
  assert.ok(!stripped.includes("origin:start"), "origin:start markers must be removed");
  assert.ok(!stripped.includes("origin:end"), "origin:end markers must be removed");
  // Span-removal at a known site: the §3.1 heading version stamp is fenced in source
  // and must be gone post-strip, while the un-fenced heading text survives.
  assert.ok(
    CONSTITUTION.includes("3.1 Server-enforced chain<!-- origin:start --> (v3.2.0)<!-- origin:end -->"),
    "fixture assumption: raw source carries this fenced site (test would be vacuous otherwise)",
  );
  assert.ok(!stripped.includes("(v3.2.0)"), "the fenced version stamp must be removed by the span-removal");
  assert.ok(stripped.includes("3.1 Server-enforced chain"), "the un-fenced heading text must survive");
});

test("T-GTS-07/AC2: mixed-content site keeps its normative half after stripOriginTags (string-level)", () => {
  // WHY: the disqualifying-finding contract (AC2), pinned directly against a known
  // mixed-content site (skill-pm.md's Visual Structural Assertions gate) — the fence
  // wraps ONLY the "v3.26.0;" provenance substring, sharing a parenthetical with the
  // real MUST-clause qualifier "MANDATORY when …". Deleting the whole paren (the
  // rejected blind-regex approach) would silently drop that qualifier; fencing must not.
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  assert.ok(
    SKILL_PM.includes("**Visual Structural Assertions** (<!-- origin:start -->v3.26.0; <!-- origin:end -->MANDATORY when"),
    "fixture assumption: raw skill-pm.md carries this mixed-content fenced site",
  );
  const stripped = stripOriginTags(SKILL_PM);
  assert.ok(
    stripped.includes("**Visual Structural Assertions** (MANDATORY when `design/<feature>.md` mode ≠ no-design)"),
    "the normative MUST-clause qualifier must survive verbatim after the provenance substring is stripped",
  );
  assert.ok(!stripped.includes("v3.26.0"), "the provenance version stamp must be gone");
});

test("T-GTS-07/AC1/AC2: mixed-content site survives end-to-end through buildPromptForRole (design arm)", async () => {
  // WHY: the same mixed-content contract as above, but exercised through the real
  // dispatch pipeline (not just the bare stripper) — the constitution's §4 visual-checks
  // sentence shares a parenthetical between the " v3.16.0" provenance stamp and the
  // legitimate "the self-arming signal" text. On a design-armed chain-role dispatch the whole
  // sentence loads (§4 visual block is design-only-gated, not origin-gated), so the
  // built prompt must carry the parenthetical's text and lose only the tag.
  // E434 re-pin: the "`visual_round` (v3.14.0, §3.1)" site left const-13 with the visual counter; same contract, next mixed site.
  const text = await buildOnFixture({ mode: "figma" });
  assert.ok(
    text.includes("`## Mode` is ≠ `no-design` (the\nself-arming signal), and a visual rejection counts in `review_round` (§3.1)."),
    "the surviving cross-reference clause must be present verbatim in the built prompt",
  );
  assert.ok(!text.includes("(the v3.16.0"), "the provenance-tagged form must not leak into the built prompt");
  assert.ok(!text.includes("origin:start"), "no origin fence marker may leak into the built prompt");
});

test("T-GTS-07/AC4: stripOriginTags composes order-independently with stripRationale", () => {
  // WHY: the order-independence contract (AC4), narrowed post-compose-not-strip (T-CNSO-07)
  // to the two text-transform strippers that still exist — stripChainOnly/stripDesignOnly
  // are DELETED; chain/design selection is now a fragment-file-inclusion decision made
  // BEFORE either stripper runs, not a regex race the strippers could interact with. Origin
  // fences never straddle a rationale boundary (they may nest inside one), so applying the
  // two remaining strippers in either order on the fully-composed constitution must agree.
  const order1 = stripRationale(stripOriginTags(CONSTITUTION));
  const order2 = stripOriginTags(stripRationale(CONSTITUTION));
  assert.equal(order1, order2, "stripRationale and stripOriginTags must compose order-independently");
  for (const marker of ["rationale:start", "rationale:end", "origin:start", "origin:end"]) {
    assert.ok(!order1.includes(marker), `fully-stripped constitution must contain ZERO orphan markers: ${marker}`);
  }
});

// --- governance-text-load AC9: stripRationale losslessness -------------------
// WHY: stripRationale fences must only wrap "Reason:/Rationale:" prose — never a
// rule heading, gate name, MUST clause, or numbered SOP step. These tests pin the
// invariant that every operative clause the agent acts on survives the strip. A
// regression (fence accidentally wrapping a rule) would silently drop governance
// enforcement for every chain-role dispatch (losslessness, spec AC9, v3.31.0).

test("AC9: stripRationale is idempotent and leaves text without fences unchanged", () => {
  const noop = "no fences here";
  assert.equal(stripRationale(noop), noop, "text without markers is unchanged");
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  const stripped = stripRationale(SKILL_PM);
  assert.equal(stripRationale(stripped), stripped, "stripRationale must be idempotent");
});

test("AC9: stripRationale removes rationale blocks from skill-pm.md", () => {
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  const stripped = stripRationale(SKILL_PM);
  assert.ok(stripped.length < SKILL_PM.length, "stripped skill-pm must be shorter than raw");
  assert.ok(!stripped.includes("<!-- rationale:start -->"), "rationale:start markers must be removed");
  assert.ok(!stripped.includes("<!-- rationale:end -->"), "rationale:end markers must be removed");
});

test("AC9: every operative rule/gate/SOP marker survives stripRationale in skill-pm.md", () => {
  // WHY: these are the rule headings and gate names the pm role acts on; none may sit inside a
  // rationale fence, or stripping would drop a gate from every pm dispatch. The step-1 line is
  // the bare {{PARTIAL:...}} token on disk, so expandSkill() applies the expansion a dispatch runs.
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  const stripped = stripRationale(expandSkill(SKILL_PM));
  for (const m of PM_RULE_MARKERS) {
    assert.ok(stripped.includes(m), `skill-pm stripped must still contain rule marker: ${JSON.stringify(m)}`);
  }
});

// The Ambiguity Gate STOP payload moved from a numbered sub-step into a Gate Summary table cell.
// It must stay byte-exact, including the em-dash (U+2014) rather than a hyphen, because an
// escalation handler reads the Blocked-state payload verbatim and nothing else pins this literal
// against the skill text. Spec: specs/skill-pm-consolidation.md.
test("AC8 (skill-pm-consolidation): Ambiguity Gate STOP payload is byte-exact (em-dash, not hyphen)", () => {
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  assert.ok(
    SKILL_PM.includes("PM blocked: ambiguous — <detail>"),
    "skill-pm.md must contain the Ambiguity Gate STOP payload byte-exact, including U+2014 em-dash",
  );
});

test("AC9: every operative rule/gate/SOP marker survives stripRationale in skill-sr-engineer.md", () => {
  // WHY: the stripped sr-engineer dispatch must keep the full operative SOP once rationale-only
  // prose is removed. This skill also takes its step-1 line from a partial, so expandSkill() makes
  // the test measure the composed text (no marker below names that line; consistency only).
  const SKILL_SR = fs.readFileSync(path.join(ROOT, "content", "skill-sr-engineer.md"), "utf-8");
  const expanded = expandSkill(SKILL_SR);
  const stripped = stripRationale(expanded);
  // E603 re-baseline: the core's only rationale fences sat in the 3a craft items that moved to the role guide, so
  // stripping leaves the core unchanged; the markers below must still all survive.
  assert.equal(stripped, expanded, "skill-sr core carries no rationale fence (E603: the fenced craft moved to the role guide)");
  for (const m of SR_RULE_MARKERS) {
    assert.ok(stripped.includes(m), `skill-sr stripped must still contain rule marker: ${JSON.stringify(m)}`);
  }
});

test("AC1/AC2: skill-pm stripped token count meets ≤ 5010 cap", () => {
  // WHY: the stripped pm skill must stay within its reduction budget, bounding each pm dispatch.
  // Cap rule: a qa-owned re-measure sets the cap to the exact measured size (zero headroom). The
  // body is measured as production composes it: stripRationale(stripOriginTags(expandSkill(body))).
  // Bump history: specs/e260i-comment-rationale.md (test/context-budget.test.mjs).
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  // Strip frontmatter (--- block) before token-counting the body, matching buildPromptForRole.
  const body = SKILL_PM.startsWith("---")
    ? SKILL_PM.slice(SKILL_PM.indexOf("---", 3) + 3).trimStart()
    : SKILL_PM;
  const stripped = stripRationale(stripOriginTags(expandSkill(body)));
  const toks = approxTokens(stripped);
  // E350 re-baseline: PM Manifest-Tier row `node <agc install>/scripts/fanout.mjs` call form plus the inline `<agc install>` definition, +26 ~tok; was 4823, zero headroom.
  // E437-E440 re-baseline (ruling 2 = a, 2026-11-18): E437 site 5, E438 sites 33/34/44 and E439 site 2 trims, -58 ~tok (measured 4791); was 4849, zero headroom.
  // E433 re-baseline: skill-pm test-first chain routing, +207 ~tok (measured 4998); was 4791, zero headroom.
  // E434 re-baseline: skill-pm names reviewer-visual in place of qa-visual, +1 ~tok (measured 4999); was 4998, zero headroom.
  // E435 re-baseline (T-E435-40): T-E435-36 drops the chain_path marker from the step-8 write and its marker sentence plus the bugfix-mode marker clause, -57 ~tok (measured 4942); was 4999, zero headroom.
  // E426 re-baseline: C-PM1 + C-PM2 on the Acceptance Criteria line (ticket-file citation, appended scenarios at the cut), +254 ~tok (measured 5196); was 4942, zero headroom.
  // E499 re-baseline: pm.rebaseline, appended to the Spec Schema **Cut** bullet (add the re-baseline scenario before check --cut), +69 ~tok (measured 5265); was 5196, zero headroom.
  // E543 re-baseline: pm.cut-path-root, the Cut bullet names the extensionless tracked root file case, +24 ~tok (measured 5289); was 5265, zero headroom.
  // E562 re-baseline: pm.map-read, appended to SOP step 2 (read the matching section of a supplied architecture map index), +41 ~tok (measured 5330); was 5289, zero headroom.
  // E607 re-baseline (R7): the pm core cut to process — Persona, Problem Statement / User Stories / Out of Scope bullets and the example spec move to the role guide; the change 9 process fixes, the Resource Audit **Design sources** insert and the ## Escalation Routes table are added; +8 ~tok (measured 5338 on test/fixtures/e607/expected-core.md, the ticket's expected file); was 5330, zero headroom.
  // E608 re-baseline (R8): the Cut-Approval row loses the `design-link` rule passage and the cut table header its sixth cell `design-link`, -197 ~tok (measured 5141 on a scratch copy of content/skill-pm.md with the ticket's two edits applied, byte-equal to test/fixtures/e607/expected-core.md); was 5338, zero headroom.
  // E611 re-baseline: change 3 — the Visual Structural Assertions bullet names the design file, step 2 names the ticket's `design` field and gains the no-design-value sentence and its STOP, step 8 gains the `design` field sentence, Bugfix mode drops design-auditor, +95 ~tok (measured 5236 on a scratch copy of content/skill-pm.md with the ticket's change 3 text applied); was 5141, zero headroom.
  // E612 re-baseline: change 6 — the Gate Summary row **Source-Credibility Gate** is deleted, -133 ~tok (measured 5103 on a scratch copy of content/skill-pm.md with the row deleted, byte-equal to test/fixtures/e607/expected-core.md); was 5236, zero headroom.
  // E615 re-baseline: change 8 — the **Release-bookkeeping ownership rule** paragraph is deleted, -93 ~tok (measured 5010 on a scratch copy of content/skill-pm.md with change 8 applied, byte-equal to test/fixtures/e607/expected-core.md); was 5103, zero headroom.
  assert.ok(toks <= 5010, `skill-pm stripped body (${toks} ~tok) must be ≤ 5010 (AC9, E615 re-baseline, zero headroom)`);
});

test("AC21 (spec-workshop): skill-spec-workshop stripped token count meets ≤ 3339 cap", () => {
  // WHY: the spec-workshop prompt is prompt-only and human-started, but its SOP body still loads in full
  // on every invocation; a cap stops it growing unnoticed. Same measurement as the pm cap: the body is
  // measured as production composes it, stripRationale(stripOriginTags(expandSkill(body))), frontmatter
  // stripped, zero headroom (E336/E365 convention).
  const SKILL_SW = fs.readFileSync(path.join(ROOT, "content", "skill-spec-workshop.md"), "utf-8");
  const body = SKILL_SW.startsWith("---")
    ? SKILL_SW.slice(SKILL_SW.indexOf("---", 3) + 3).trimStart()
    : SKILL_SW;
  const stripped = stripRationale(stripOriginTags(expandSkill(body)));
  const toks = approxTokens(stripped);
  // E423 baseline: new SOP, measured 1092 ~tok, zero headroom.
  // E445 re-baseline: spec-workshop questioning rules in steps 2–5, +323 ~tok (measured 1415); was 1092, zero headroom.
  // E428 re-baseline: C-SW1 + C-SW2, the tracker-mirror input and ticket-file rules, +248 ~tok (measured 1663); was 1415, zero headroom.
  // E480 re-baseline: sourced facts (step 4), whole-output test impact (step 2, short form), downstream checkers (step 5), +283 ~tok (measured 1946); was 1663, zero headroom.
  // E481 re-baseline: ticket-reviewer dispatch, findings, close rule and review record line (step 5), +176 ~tok (measured 2122); was 1946, zero headroom.
  // E497 re-baseline: raw-text test-impact sentence in step 2 (sop.sw), +50 ~tok (measured 2172); was 2122, zero headroom.
  // E516 re-baseline: sop.sw-outputs-last, the last Outputs bullet names the commit, docs/* branch, pull-request and auto-merge steps, +180 ~tok (measured 2352); was 2172, zero headroom.
  // E562 re-baseline: sw.map-read (step 2) and sw.cite-every-reply (step 3), the map-index read rule and the every-reply sourcing rule, +77 ~tok (measured 2429); was 2352, zero headroom.
  // E611 re-baseline: sw.design-bullet, the Design file Outputs bullet after Ticket files (change 6), +97 ~tok (measured 2526 on a scratch copy with the ticket's change 6 text applied); was 2429, zero headroom.
  // E622 re-baseline: the step 1 hand-off bullet, the step 2 stale-documents sentence, the step 5 design done condition, fetch fallback, design-tool conflict and dispatch list, the short form, the exported-design-files and running-lane Outputs bullets, and the commit bullet's design/knowledge/prAutoMerge text, less the shorter no-round-limit sentence (changes 1, 2, 4-10, 16), +813 ~tok (measured 3339 on a scratch copy with the ticket's text applied); was 2526, zero headroom.
  assert.ok(toks <= 3339, `skill-spec-workshop stripped body (${toks} ~tok) must be ≤ 3339 (AC21, E622 re-baseline, zero headroom)`);
});

test("AC1/AC2: skill-sr-engineer stripped token count meets ≤ 3409 cap", () => {
  // WHY: the same budget for the sr-engineer dispatch, with the same composition and zero-headroom
  // cap rule as the pm cap test above. History: specs/e260i-comment-rationale.md
  // (test/context-budget.test.mjs).
  const SKILL_SR = fs.readFileSync(path.join(ROOT, "content", "skill-sr-engineer.md"), "utf-8");
  const body = SKILL_SR.startsWith("---")
    ? SKILL_SR.slice(SKILL_SR.indexOf("---", 3) + 3).trimStart()
    : SKILL_SR;
  const stripped = stripRationale(stripOriginTags(expandSkill(body)));
  const toks = approxTokens(stripped);
  // E437-E440 re-baseline (ruling 2 = a, 2026-11-18): E438 sites 39-41 and E439 sites 9/10 trims, -36 ~tok (measured 2816); was 2852, zero headroom.
  // E419 re-baseline: crash-checkpoint line is an ordinary write, -11 ~tok (measured 2805); was 2816, zero headroom.
  // E433 re-baseline: skill-sr-engineer builds to qa tests, return routes + Escalation rows replace the QA Round Reply, +530 ~tok (measured 3335); was 2805, zero headroom.
  // E434 re-baseline: the visual split request leaves skill-sr-engineer and the whole-surface loop runs qa-engineer's checks, -50 ~tok (measured 3285); was 3335, zero headroom.
  // E453 re-baseline: step 4c says SQLite/HTTP mode counts no returns and that a pm In_Progress write resets the sr_return count, and step 3b routes an infeasible repro to the scenario-cannot-be-built row, +23 ~tok (measured 3308); was 3285, zero headroom.
  // E426 re-baseline: C-SR1 in step 4c (a case no scenario covers routes back to qa-engineer), +101 ~tok (measured 3409); was 3308, zero headroom.
  assert.ok(toks <= 3409, `skill-sr stripped body (${toks} ~tok) must be ≤ 3409 (AC2, E426 re-baseline, zero headroom)`);
});

// --- Constitution rationale fencing (second-round strip) ---
// WHY: the constitution is injected on every role-bundle dispatch, so it is the highest-leverage
// strip. Only two spans are pure illustration (the HTML-primitive example list in section 1 and the
// external-artifact example list in section 7); the rest of sections 1 and 7 is rule-dense and
// sections 3.1 and 3.2 are a hard exclusion zone. Pinned: byte-untouched 3.x, the measured token
// floor, and lossless stripping. Spec: specs/governance-text-load-architecture.md.

// Markers that MUST survive stripRationale on the constitution (operative rules; AC9).
const CONST_RULE_MARKERS = [
  "## 1.",                          // §1 heading
  "## 7.",                          // §7 heading
  "3.1 Server-enforced chain",      // §3.1 gate (exclusion zone)
  "3.2 Visual Verdict Authority",   // §3.2 gate (exclusion zone)
  "MVP strict",                     // §1 rule clause
  "Self-converge relaxation",       // §1 L19 rule (NOT fenced — references §3.x)
  "External-reference policy",      // §7 rule clause
  "skill-pm §Resource Audit Gate",  // §7 operative routing cross-ref (KEEP per DR-8)
];
// The two example-list interiors that ARE fenced — must be ABSENT after the strip but
// PRESENT in raw / fullDetail mode (the fence wraps illustration, not rules).
const CONST_FENCED_INTERIORS = ["column-scroller picker", "see XYZ"];

test("AC7: §3.1–§3.2 exclusion zone is byte-identical after stripRationale", () => {
  // WHY: §3.x carries the server-enforced chain + visual-verdict gates. Fencing ANY
  // byte inside it (a MUST, a gate name, a §-reference) would silently weaken
  // enforcement. The two fence spans live in §1/§7 only — the §3.x range must be
  // untouched. Slice from the §3.1 anchor to the §4 anchor and byte-compare pre/post.
  const a31 = CONSTITUTION.indexOf("3.1 Server-enforced chain");
  const a4 = CONSTITUTION.indexOf("4. Routing Chain");
  assert.ok(a31 > -1 && a4 > a31, "§3.1 and §4 anchors must be present and ordered");
  const rawSlice = CONSTITUTION.slice(a31, a4);
  const stripped = stripRationale(CONSTITUTION);
  const s31 = stripped.indexOf("3.1 Server-enforced chain");
  const s4 = stripped.indexOf("4. Routing Chain");
  const strippedSlice = stripped.slice(s31, s4);
  assert.equal(strippedSlice, rawSlice, "§3.1–§3.2 byte range must be untouched by stripRationale");
  // Belt-and-braces: zero rationale markers may appear inside the exclusion zone.
  assert.equal(
    (rawSlice.match(/rationale:(start|end)/g) || []).length,
    0,
    "no rationale fence marker may appear inside the §3.x exclusion zone",
  );
});

test("AC7: exactly two balanced rationale fences, both outside §3.x", () => {
  const starts = (CONSTITUTION.match(/<!-- rationale:start -->/g) || []).length;
  const ends = (CONSTITUTION.match(/<!-- rationale:end -->/g) || []).length;
  assert.equal(starts, 2, "exactly two rationale:start markers (§1 L16 + §7 L143)");
  assert.equal(ends, 2, "exactly two rationale:end markers");
});

test("AC8/AC-P2-7: rationale-stripped (design-arm) constitution is at/below the measured floor (≤ 9589 ~tok)", () => {
  // WHY: the design arm keeps design-only fenced text, so this floor sits above the non-design one.
  // Each cap is the exact re-measured value (chars/4 estimator), zero headroom; bumps are
  // qa-owned unless noted sr-owned.
  // Bump history and saving margins: specs/e260i-comment-rationale.md, design-arm floor history.
  const raw = approxTokens(CONSTITUTION);
  const stripped = approxTokens(stripRationale(stripOriginTags(CONSTITUTION)));
  // The later bumps (down to the Comment-discipline rule) are in the same history section.
  // E336 re-baseline: portable pull command form (`git -c pull.rebase=false pull --ff-only`), +5 ~tok; was 10518, zero headroom.
  // E350 re-baseline: const-08 manifest-tier condition 3 `<agc install>/scripts/fanout.mjs`, +4 ~tok; was 10523, zero headroom.
  // E418 re-baseline: gate-retro prose trim of const-08 (and the const-08 bullets in this arm), -1065 ~tok; was 10598, zero headroom.
  // E437-E440 re-baseline (ruling 2 = a, 2026-11-18): const-10/08 path cites, const-02/13/15 origin fences, const-11 §3.2 preamble deleted (R1 = b), const-05 rewrite, -146 ~tok (measured 9387); was 9533, zero headroom.
  // E419 re-baseline: the Bookkeeping-Write and Stamp-Provenance bullets are deleted, -547 ~tok (measured 8840); was 9387, zero headroom.
  // E433 re-baseline: test-first chain wording in const-01/05/06/08/12 (+ the T-E433-13 const-05 sentences), +425 ~tok (measured 9265); was 8840, zero headroom.
  // E434 re-baseline: visual counter rows / bullets leave const-01/05/09/13, const-11 gains const11.measure and names reviewer-visual, -46 ~tok (measured 9219); was 9265, zero headroom.
  // E435 re-baseline (T-E435-40): const-06 judge sentence loses the marker conditional (T-E435-36), const-08 Non-Judge gate rename (T-E435-33), const-11 "on the test-first chain" dropped (T-E435-41), -32 ~tok (measured 9187); was 9219, zero headroom.
  // E453 re-baseline: the const-01 Limits rows (review_round cap 4, sr_return and hop scope), the const-05 builder ≠ judge bullet, and the sr_return sentences in const-06 / const-12 and the per-feature hop bullet in const-15, +49 ~tok (measured 9236); was 9187, zero headroom.

  // E449 re-baseline: C-E449, the const-15 verify-before-asserting bullet, +71 ~tok (measured 9407); was 9336, zero headroom.
  // E447 re-baseline: C-C08K, the const-08 local-knowledge-files sub-bullet (chain fragment, both arms), +134 ~tok (measured 9541); was 9407, zero headroom.
  // E491 re-baseline: const.pull, the const-15 base-list pull names the fan-out's target branch (no coord-* change), +7 ~tok (measured 9548); was 9541, zero headroom.
  // E492 re-baseline: const.grant, the const-15 integrator grant names the three `az repos pr` commands (no coord-* change), +29 ~tok (measured 9577); was 9548, zero headroom.
  // E516 re-baseline: const.sw-namespace, const-15 section 6 names spec-workshop in the docs/* namespace (no coord-* change), +17 ~tok (measured 9594); was 9577, zero headroom.
  // E514 re-baseline: const6.computed-path-rm, the const-15 section 6 Computed-path rm bullet (no coord-* change), +95 ~tok (measured 9689); was 9594, zero headroom.
  // E499 re-baseline: const.cut, the const-08 Manifest tier condition (3) names a re-baseline report (no coord-* change), +8 ~tok (measured 9697); was 9689, zero headroom.
  // E574 re-baseline: const15.trial, the const-15 section 6 Sanctioned git operations bullet ends with a sentence naming `agc trial` for trying and discarding an edit (no coord-* change), +30 ~tok (measured 9727); was 9697, zero headroom.
  // E592 re-baseline: const08.cut-bullet, the const-08 Scope decision gate bullet folds into the Cut-Approval Gate bullet and the Lease-Override / Amend-Resume bullets name no separate code (no coord-* change), -36 ~tok (measured 9691); was 9727, zero headroom.
  // E604 re-baseline: const.document-priority and const04.self-converge, the const-15 Document Priority line ranks the core SOP above the role guide (+36 chars) and the const-04 Self-converge relaxation drops its skill-sr-engineer pointer (-40 chars; no coord-* change), -1 ~tok (measured 9690); was 9691, zero headroom.
  // E612 re-baseline: change 5 — the const-01 `pass_budget` row and the const-07 Baseline manifest gate bullet are deleted, const-07 names spec-workshop, const-12 drops design-auditor from the chain and const-13 says spec-workshop writes the design file (no coord-* change), -277 ~tok (measured 9413 on a scratch copy with the ticket's changes 5 and 6 applied); was 9690, zero headroom.
  // E613 re-baseline: change 5 — the const-12 chain line drops "researcher (optional) → " (no coord-* change on this measure), -6 ~tok (measured 9407 on a scratch copy with the ticket's change 5 applied); was 9413, zero headroom.
  // E615 re-baseline (human ruling (a), docs/tickets/E615.md ## Decisions made during the work): change 7 — const-15 section 6 Sanctioned git operations opens with the R17 scope sentence (no coord-* change on this measure), +31 ~tok (measured 9438 on a scratch copy with the ticket's changes 7 and 8 applied); was 9407, zero headroom.
  // E610 re-baseline: changes 1a, 2, 3, 4, 5, 6, 7 (const-11), 8a and 12 in const-01/02/04/05/08/11/15 (no coord-* change on this measure), +186 ~tok (measured 9624 on a scratch copy with the ticket's changes 1–10 and 12 applied); was 9438, zero headroom.
  assert.ok(stripped <= 9589, `stripped constitution (${stripped} ~tok) must be ≤ 9589 (AC8 design-arm floor, E643 re-baseline: the const-15 section 6 Comment discipline bullet, -35 ~tok, measured 9589; was 9624, zero headroom)`);
  assert.ok(
    raw - stripped >= 240,
    `constitution rationale+origin-tag saving (${raw - stripped} ~tok) must be ≥ 240 (AC8 measured min, c14-dispatch-pins re-baseline)`,
  );
});

test("AC8/AC-P2-7: teamwork coordinator bundle (design-arm, both strips) is at/below the floor (≤ 20017 ~tok)", () => {
  // WHY: constitution injected on every dispatch; the full coordinator bundle is the worst case.
  // Composed like buildPromptForRole: stripped constitution + SEP + stripped skill body.
  // The coordinator is a chain role, so on a design feature it must keep the full §3.2.
  // Caps are exact re-measured values (chars/4), zero headroom unless the history says so:
  // specs/e260i-comment-rationale.md, teamwork coordinator bundle cap history.
  const skillCoord = readSkillFile("skill-coordinator.md");
  const body = skillCoord.startsWith("---")
    ? skillCoord.slice(skillCoord.indexOf("---", 3) + 3).trimStart()
    : skillCoord;
  const SEP = "\n\n---\n\n";
  const bundle = approxTokens(stripRationale(stripOriginTags(CONSTITUTION)) + SEP + stripRationale(stripOriginTags(body)));
  // Later bumps (the Test-file placement line through the Comment-discipline rule) are in the same
  // history: specs/e260i-comment-rationale.md, teamwork coordinator bundle cap history.
  // coord-*.md fragments land in this bundle only; the constitution-only floors are untouched.
  // A rationale fence on a normative sentence would delete it from this bundle; keep it unfenced.
  // E336 re-baseline: portable pull command form at const-15 + coord-03 (2 sites), +10 ~tok; was 21623, zero headroom.
  // E350 re-baseline: const-08 cond 3 + coord-03 writer action + coord-03 roll-up `<agc install>` path tokens (3 sites), +11 ~tok; was 21633, zero headroom.
  // E418 re-baseline: const-08, coord-03, coord-04 and coord-06 prose trim, -2490 ~tok; was 21715, zero headroom.
  // E437-E440 re-baseline (ruling 2 = a, 2026-11-18): constitution trims above plus coord-02/03/05 path, label and E440 rewrites, -213 ~tok (measured 19012); was 19225, zero headroom.
  // E419 re-baseline: the two const-08 bullets are deleted, -547 ~tok (measured 18465); was 19012, zero headroom.
  // E423 re-baseline: coord-01 gains the local prototype-export match bullet and the no-ticket-file hint paragraph, +149 ~tok (measured 18614); was 18465, zero headroom.
  // E433 re-baseline: constitution test-first wording plus coord-01/03/07 chain edits, +541 ~tok (measured 19155); was 18614, zero headroom.
  // E434 re-baseline: the design-arm constitution change above plus the coordinator's reviewer-visual dispatch wording, -47 ~tok (measured 19108); was 19155, zero headroom.
  // E435 re-baseline (T-E435-40): the design-arm constitution change above (-32) plus coord-03 qa_round / "review/qa" wording (T-E435-32, T-E435-41) and the coord-07 mini-chain marker clause (T-E435-36), -45 ~tok (measured 19063); was 19108, zero headroom.
  // E453 re-baseline: the design-arm constitution change above (+49) plus the coord-01 routing rows naming how sr-engineer, code-reviewer and qa-engineer are reached, the coord-03 "awaiting an independent judge" note and the coord-05 reviewer-visual dispatch and void-policy sentences (+109), +158 ~tok (measured 19221); was 19063, zero headroom.

  // E449 re-baseline: C-E449, the const-15 verify-before-asserting bullet (no coord-* change), +71 ~tok (measured 19520); was 19449, zero headroom.
  // E426 re-baseline: C-CO7a, the coord-07 (ii) mini-chain ticket-file sentence (no constitution change), +39 ~tok (measured 19559); was 19520, zero headroom.
  // E428 re-baseline: C-CO1, the coord-01 tracker-number-with-ticket-file paragraph (no constitution change), +140 ~tok (measured 19699); was 19559, zero headroom.
  // E447 re-baseline: C-C08K in the constitution above (+134) plus C-CO3K, the knowledge-local sentence appended to the coord-03 bookkeeping line (+72), +206 ~tok (measured 19905); was 19699, zero headroom.
  // E443b re-baseline: the coord-03 usage-limit sentence at the head of the Crash-Resume Protocol (a usage limit is not tool unavailability: no fallback, no model switch, one re-dispatch, then checkpoint and stop; no constitution change), +100 ~tok (measured 20005); was 19905, zero headroom.
  // E491 re-baseline: const.pull, the const-15 base-list pull names the fan-out's target branch (no coord-* change), +8 ~tok (measured 20013); was 20005, zero headroom.
  // E492 re-baseline: const.grant, the const-15 integrator grant names the three `az repos pr` commands (no coord-* change), +29 ~tok (measured 20042); was 20013, zero headroom.
  // E516 re-baseline: const.sw-namespace, const-15 section 6 names spec-workshop in the docs/* namespace (no coord-* change), +16 ~tok (measured 20058); was 20042, zero headroom.
  // E514 re-baseline: const6.computed-path-rm, the const-15 section 6 Computed-path rm bullet (no coord-* change), +95 ~tok (measured 20153); was 20058, zero headroom.
  // E499 re-baseline: const.cut, the const-08 Manifest tier condition (3) names a re-baseline report (no coord-* change), +8 ~tok (measured 20161); was 20153, zero headroom.
  // E517 re-baseline: coord.lease-batch-stop, the coord-03 Feature-Scope Gate names the batch-stop exception (no constitution change), +16 ~tok (measured 20177); was 20161, zero headroom.
  // E543 re-baseline: coord.lease-release-close, the coord-03 Feature-Scope Gate names the release closing write (no constitution change), +46 ~tok (measured 20223); was 20177, zero headroom.
  // E547 re-baseline: e547.coord03-17, the coord-03 Worktree bootstrap obligation drops the finish-harvests clause (no constitution change), -25 ~tok (measured 20198); was 20223, zero headroom.
  // E549 re-baseline: coord03.cite-pr, the coord-03 Evidence-Citation Convention becomes one sentence citing the merged pull request number and its rationale line is deleted (no constitution change), -95 ~tok (measured 20103); was 20198, zero headroom.
  // E574 re-baseline: const15.trial, the const-15 section 6 Sanctioned git operations bullet ends with a sentence naming `agc trial` for trying and discarding an edit (no coord-* change; constitution side only), +31 ~tok (measured 20134); was 20103, zero headroom.
  // E593 re-baseline: the coord-02 Dispatch Brief Template gains the `Red-test manifest:` line and the qa-engineer-only sentence after the fence (no constitution change), +79 ~tok (measured 20213); was 20134, zero headroom.
  // E592 re-baseline: const08.cut-bullet, the const-08 Scope decision gate bullet folds into the Cut-Approval Gate bullet and the Lease-Override / Amend-Resume bullets name no separate code (no coord-* change; constitution side only), -36 ~tok (measured 20177); was 20213, zero headroom.
  // E604 re-baseline: brief.role-guide, the coord-02 Dispatch Brief Template gains the invariant `Role guide:` line (+46 ~tok), plus the design-arm constitution change above (-1 ~tok), +45 ~tok (measured 20222); was 20177, zero headroom.
  // E611 re-baseline: coord.row18 and coord.detection, the coord-01 routing row and the merged Design-source detection paragraph route a design source by the ticket's `design` field (change 5; no constitution change), +13 ~tok (measured 20235 on a scratch copy with the ticket's change 5 text applied); was 20222, zero headroom.
  // E612 re-baseline: the design-arm constitution change above (-277) plus the coord-01 multi-feature `pass_budget` clause and the coord-03 Source-credibility gate row deleted (change 6), -406 ~tok (measured 19829 on a scratch copy with the ticket's changes 5 and 6 applied); was 20235, zero headroom.
  // E613 re-baseline: the design-arm constitution change above (-6) plus the coord-01 research routing row deleted (change 5), -22 ~tok (measured 19807 on a scratch copy with the ticket's change 5 applied); was 19829, zero headroom.
  // E615 re-baseline: the design-arm constitution change above (+31, const-15 change 7) plus the coord-03 lease, PASS-row, intake-trigger and intake-loop wording without releases (change 8), -82 ~tok (measured 19725 on a scratch copy with the ticket's changes 7 and 8 applied); was 19807, zero headroom.
  // E610 re-baseline: the design-arm constitution change above (+186) plus the coord-01 Feature-Scope Gate skip, coord-03 External-refs row, coord-05 `source node` ids and coord-07 step 4 (changes 7, 8b, 9), +276 ~tok (measured 20001 on a scratch copy with the ticket's changes 1–10 and 12 applied); was 19725, zero headroom.
  // E618 re-baseline: coord-01 design/research routing rows, design-decision bullet and ticket-file Split Table, coord-02 reviewer-visual Role guide line, coord-03 Feature lease label, roll-up obligation deleted, inline attestation, Opt-out, intake item 0, host-aware `docs/*` pull request and integrator done-mark sentence, coord-06 usage-hook path, coord-07 step 4b and step 5 (changes 1–13 and 16; no constitution change), +51 ~tok (measured 20052 on a scratch copy with the ticket's changes 1–13 and 16 applied); was 20001, zero headroom.
  // E630 re-measure (S10): coord-06 Token Budget Brake names the opt-in SubagentStop hook instead of PostToolUse (R33, one word, +1 char; no constitution change), +0 ~tok (measured 20052 on a scratch copy with the ticket's S6 change applied); cap unchanged at 20052, zero headroom.
  assert.ok(bundle <= 20017, `teamwork stripped bundle (${bundle} ~tok) must be ≤ 20017 (AC8 design-arm floor, E643 re-baseline: the design-arm constitution change, no coord-* change, -35 ~tok, measured 20017; was 20052, zero headroom)`);
});

test("AC9: every operative rule/gate/heading survives stripRationale on the constitution", () => {
  // WHY: AC9 losslessness — stripping rationale must NOT drop any normative rule. Every
  // §-heading, server-enforced gate, and rule clause must remain in the stripped output;
  // only the two illustrative example-list interiors may disappear.
  const stripped = stripRationale(CONSTITUTION);
  for (const m of CONST_RULE_MARKERS) {
    assert.ok(stripped.includes(m), `stripped constitution must retain rule marker: ${JSON.stringify(m)}`);
  }
  for (const m of CONST_FENCED_INTERIORS) {
    assert.ok(!stripped.includes(m), `stripped constitution must drop fenced illustration: ${JSON.stringify(m)}`);
  }
});

test("AC9/AC-P2-3: fullDetail retains both example lists verbatim (design-arm-aware round-trip)", async () => {
  // WHY: fullDetail only opts out of stripRationale, not of the design-only exclusion. The §1
  // "column-scroller picker" example sits in a design-only fence, so it is absent on a non-design
  // fullDetail dispatch and kept on the design arm. The §7 "see XYZ" example is in no such fence
  // and survives on both arms.
  for (const m of CONST_FENCED_INTERIORS) {
    assert.ok(CONSTITUTION.includes(m), `raw constitution must retain example-list interior: ${JSON.stringify(m)}`);
  }
  // §7 "see XYZ" is design-arm-independent: present on any fullDetail dispatch.
  const ndFull = await buildOnFixture({ mode: null, skillFile: "skill-coordinator.md", fullDetail: true });
  assert.ok(ndFull.includes("see XYZ"), "fullDetail (non-design) must retain §7 rationale example: \"see XYZ\"");
  // §1 "column-scroller picker" is design-conditional post-P2: ABSENT on non-design even with
  // fullDetail (design-only strip runs regardless of fullDetail), PRESENT on the design arm.
  assert.ok(
    !ndFull.includes("column-scroller picker"),
    "fullDetail NON-design dispatch must NOT retain §1 design-only example (stripDesignOnly fires regardless of fullDetail)",
  );
  const dFull = await buildOnFixture({ mode: "figma", skillFile: "skill-coordinator.md", fullDetail: true });
  for (const m of CONST_FENCED_INTERIORS) {
    assert.ok(dFull.includes(m), `fullDetail DESIGN-arm bundle must retain example-list interior: ${JSON.stringify(m)}`);
  }
});

// compose-not-strip (ticket A9, T-CNSO-07): the "AC9/DR-9: stripChainOnly ∘
// stripRationale compose order" test that lived here is REMOVED — stripChainOnly
// is deleted; chain-fragment selection now happens at composeConstitution() time,
// before either remaining stripper runs, so there is no order to test between it
// and stripRationale. The equivalent order-independence contract for the two
// SURVIVING strippers is pinned above (T-GTS-07/AC4).

// ============================================================================
// constitution-conditional-load: on a non-design feature the visual governance (§3.2, minus the
// reconcile rule, and the §3.1 visual bullets) is left out; a design-armed feature loads it whole.
// The arm signal is the one the server PASS gates use (hasDesignModeRequiringVisual).
// Spec: specs/constitution-conditional-load.md.
// Rationale: specs/e260i-comment-rationale.md (test/context-budget.test.mjs).
// ============================================================================

const SEP = "\n\n---\n\n";

// Sentinels that uniquely identify each GATABLE span (must be ABSENT on the
// non-design arm, PRESENT on the design arm). One per fenced span.
// governance-tag-strip (T-GTS-04): "Visual evidence gate" and "`visual_round` sub-loop"
// lost their "(vX.Y.Z)" suffix — stripOriginTags now removes it unconditionally, before
// this array's sentinels are ever checked. Both literals are updated to the post-fence
// form (version-tag substring dropped); the other five entries never carried a version
// tag in the pinned sentinel and are unaffected.
const DESIGN_ONLY_SENTINELS = [
  "Visual evidence gate",                 // §3.1 fence 1, bullet 1 (was "Visual evidence gate (v3.16.0)")
  "Visual report schema gate",            // §3.1 fence 1, bullet 2
  "Visual rejections are review rounds",  // §3.1 fence 2, bullet 1 (E434: was "`visual_round` sub-loop")
  "there is no separate visual counter, cap or split threshold", // §3.1 fence 2, bullet 1 (E434: the "Split escalation (`visual_split`)" bullet is gone)
  "3.2 Visual Verdict Authority",         // §3.2 header (fence 3)
  "**Visual verdict is reviewer-visual-owned.**", // §3.2 body — const11.head (E434: was "Visual verdict is qa-visual-owned")
  "No global-frame metric",               // §3.2 body — the reviewer-visual-owned PASS-metric rule
];

// Anti-sweep CONTRACT sentinels: NON-visual rules that physically sit inside or
// adjacent to the gated spans and MUST survive on BOTH arms (HC4). These are the
// cross-role contracts the gate must never sweep away.
// governance-tag-strip (T-GTS-04): the reconcile-rule sentinel (R10) lost its "(R10)" suffix — the bare
// finding code is now inside an origin fence (`reconcile<!-- origin:start --> (R10)<!--
// origin:end -->.**`), stripped unconditionally before this sentinel is checked.
const ANTI_SWEEP_SENTINELS = [
  "also record a scope decision",                     // §3.1 scope decision, folded into the Cut-Approval Gate bullet (E592), sits BETWEEN two gated visual bullets
  "Sequential-context assumption + reconcile",        // §3.2 R10 (tw_sync/reconcile), ends §3.2 — carved OUT of the fence (was "... (R10)")
  "4. Routing Chain",                                 // §4 routing diagram
];

// ── Phase 2 (constitution-conditional-load P2) ──────────────────────────────
// Phase 2 extends stripDesignOnly to TWO more spans: §4 visual prose (Span A,
// reflow + 1 fence) and §1 L16/L17/L19 (Span B, 2 fences). These sentinels drive
// the AC-P2-1…6 assertions below.

// §4 Span A — VISUAL sentences (S3, S4, S5) + the design-auditor paragraph.
// ABSENT on non-design, PRESENT on design. Byte-exact verbatim openers from §4.
const P2_S4_VISUAL_SENTINELS = [
  "Visual checks arm only when the workspace has a",              // S3 opener (E434: was "A third counter", the visual_round description)
  "(the\nself-arming signal",                                    // S3 self-arming-signal clause (2nd clause, post-semicolon); E438: the v3.16.0 tag is origin-fenced, so it no longer ships
  "VISUAL_BASELINES_REQUIRED",                                   // S4 — the v3.16.0 baselines code
  "VISUAL_ASSERTIONS_REQUIRED",                                  // S5 — assertions code
  "VISUAL_REPORT_INCOMPLETE",                                    // S5 — report-incomplete code
  // E612 re-pin (docs/tickets/E612.md change 5): the P-AUDITOR paragraph says spec-workshop writes the design file.
  "spec-workshop writes `design/<name>.md` in the design format", // P-AUDITOR paragraph opener
  "Work with no design file skips the design chain",             // P-AUDITOR closing sentence
];

// §1 Span B: the three feature-inert bullets, absent on non-design, present on design.
// Full-bullet anchors, not bare bold tags: the bold-only forms also occur in skill bodies that
// cite the constitution, so a sentinel could survive there and fail the §1 strip check falsely.
// E438 origin-fenced the "(v3.14.0)" tag on the Visual Widgets exception bullet too, so all three bullets
// now ship without a version tag.
const P2_S1_DESIGN_SENTINELS = [
  "**Visual Widgets exception**: when a widget is listed in the spec",                 // L16, fence #1 (E438: was "... (v3.14.0)**: ...")
  "**Design-baseline scope**: For design-backed work, the design file and its exported baseline images", // L17, fence #1 (was "... (v3.27.0)**: ..."; E610 change 6: was "the canonical design")
  "**Self-converge relaxation**: inside sr-engineer",                                  // L19, fence #2 (was "... (v3.31.0)**: ...")
];

// Anti-sweep §1 universal bullets (L15 MVP-strict, L18 Surgical) — PRESENT on BOTH
// arms; they sit OUTSIDE both Span-B fences (L15 before #1, L18 between #1 and #2).
const P2_S1_ANTISWEEP_SENTINELS = ["**MVP strict**", "**Surgical changes**"];

// Anti-sweep §4 non-visual rule sentences — PRESENT byte-for-byte on BOTH arms.
// DIAGRAM, S1 (review_round), S2 (qa_round loop), S6 (Each role finishes…).
const P2_S4_ANTISWEEP_SENTINELS = [
  "pm → architect (if complex)",                                 // DIAGRAM (E612: design-auditor leaves the chain; E613: researcher too)
  "Each code-reviewer rejection (`(code-reviewer, FAIL)`) counts once in `review_round`", // S1 review_round mechanics (E433: test-first chain wording)
  "Each sr-engineer return to qa-engineer counts toward the `sr_return` cap",             // S2 sr_return mechanics (E433: replaces the qa_round loop)
  "Each role finishes with `tw_update_state`",                   // S6 universal handoff convention
];

// Build a chain-role dispatch on a fresh temp workspace with the given design
// setup. `mode` of `null` => no design file at all; otherwise writes a design
// file with that `## Mode`. Returns the emitted constitution+skill+state text.
async function buildOnFixture({ mode, skillFile = "skill-sr-engineer.md", noState = false, fullDetail = false } = {}) {
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twccl-"));
  const feature = "ccl-fixture-feat";
  if (!noState) {
    const s = new FileHandoffStorage();
    await s.writeState(ws, feature, "In_Progress", [], []);
  }
  if (mode !== null && mode !== undefined) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(path.join(ws, "design", `${feature}.md`), `# Design\n\n## Mode\n\n${mode}\n`);
  }
  const text = buildPromptForRole(skillFile, "ccl", ws, fullDetail).messages[0].content.text;
  fs.rmSync(ws, { recursive: true, force: true });
  return text;
}

// --- non-design strips the gatable visual span (AC1) ----------------------

// Removed in the move to composition: the stripDesignOnly unit and idempotence test. Design
// fragments are now chosen by file list in composeConstitution(), so the end-to-end test below
// and test/compose-equivalence.test.mjs carry the contract.

test("AC1: chain-role build on a NON-design workspace OMITS the §3.2 body + the §3.1 visual bullets", async () => {
  // WHY: end-to-end. A real buildPromptForRole dispatch for a chain role (sr-engineer)
  // on a workspace whose design arm reports non-design (no design file) must emit a
  // constitution with the gatable spans gone — a sentinel from EACH gated span absent.
  const text = await buildOnFixture({ mode: null });
  for (const s of DESIGN_ONLY_SENTINELS) {
    assert.ok(!text.includes(s), `non-design dispatch must OMIT gated sentinel: ${JSON.stringify(s)}`);
  }
  assert.ok(!text.includes("design-only:start"), "non-design dispatch must not leak fence markers");
  // Universal rules untouched.
  for (const m of UNIVERSAL_MARKERS) {
    assert.ok(text.includes(m), `non-design dispatch must keep universal rule: ${m}`);
  }
});

// --- design-armed loads the full visual governance (AC2) ------------------

test("AC2: chain-role build on a DESIGN-armed workspace LOADS the full §3.2 + visual §3.1", async () => {
  // WHY: the inverse contract. With design/<feature>.md `## Mode` = figma (≠ no-design),
  // the arm probe reports required=true → stripDesignOnly is NOT applied → every gated
  // span is present. Explicitly assert the §3.2 reviewer-visual-owned / No-global-frame-metric
  // sentinels load on the armed arm (the false-PASS contract that binds the coordinator).
  const text = await buildOnFixture({ mode: "figma" });
  for (const s of DESIGN_ONLY_SENTINELS) {
    assert.ok(text.includes(s), `design-armed dispatch must LOAD gated sentinel: ${JSON.stringify(s)}`);
  }
  assert.ok(text.includes("No global-frame metric"), "design arm must load §3.2 No-global-frame-metric rule");
  // E434 re-pin: the §3.2 opener is const11.head (the verdict moved from qa-visual to reviewer-visual).
  assert.ok(text.includes("**Visual verdict is reviewer-visual-owned.**"), "design arm must load §3.2 reviewer-visual-owned verdict rule (const11.head)");
});

test("AC2/AC4: the gated spans on the DESIGN arm are byte-equal to the constitution source", async () => {
  // WHY: the gate is a pure DELETE — on the design arm nothing is reworded. The §3.2
  // body span (from the §3.2 header through "No global-frame metric") must appear in the
  // design-armed dispatch byte-identical to the same span in content/constitution.md.
  const text = await buildOnFixture({ mode: "figma" });
  // Extract the §3.2 span from source: from "### 3.2" through the end of the
  // No-global-frame paragraph (the last sentence of that bullet).
  const srcStart = CONSTITUTION.indexOf("### 3.2 Visual Verdict Authority");
  const srcEndAnchor = CONSTITUTION.indexOf("explicit structural assertions and canonical-state parity");
  assert.ok(srcStart > -1 && srcEndAnchor > srcStart, "§3.2 source span anchors must resolve");
  // governance-tag-strip (T-GTS-05): srcSpan is sliced raw out of CONSTITUTION, so it still
  // carries the "### 3.2 Visual Verdict Authority…<!-- origin:start --> (v3.26.0)<!-- origin:end
  // -->" fence markup on its header line. `text` came through buildPromptForRole, which runs
  // stripOriginTags unconditionally BEFORE the design-arm strip, so the fence is already gone
  // from `text`. Route srcSpan through the same stripper before the containment check, or this
  // assertion compares fenced source against unfenced output and always fails.
  const srcSpan = stripOriginTags(CONSTITUTION.slice(srcStart, CONSTITUTION.indexOf("\n", srcEndAnchor)));
  assert.ok(text.includes(srcSpan), "design-arm §3.2 span must be byte-identical to constitution source (post stripOriginTags)");
});

// --- safe default — no state / no design file => strip (AC3) ---------------

test("AC3: NO handoff state => behaves as non-design (strips)", async () => {
  // WHY: the budget win is provably safe when no design exists. With no handoff state at
  // all, active_feature is unknown → arm probe false → strip. Universal rules survive.
  const text = await buildOnFixture({ noState: true, mode: null });
  for (const s of DESIGN_ONLY_SENTINELS) {
    assert.ok(!text.includes(s), `no-state dispatch must strip gated sentinel: ${JSON.stringify(s)}`);
  }
  assert.ok(text.includes("NO YAPPING"), "no-state dispatch must still carry universal rules");
});

test("AC3: state present but NO design file, AND `## Mode` = no-design, both => strip", async () => {
  // WHY: two distinct non-design routes must both yield the strip — (a) state present but
  // no design/<feature>.md on disk, (b) design file present with `## Mode` = no-design.
  // Both are the inert case where the server visual gates self-disarm.
  const noFile = await buildOnFixture({ mode: null });          // state present, no design file
  const noDesignMode = await buildOnFixture({ mode: "no-design" }); // design file, mode=no-design
  for (const s of DESIGN_ONLY_SENTINELS) {
    assert.ok(!noFile.includes(s), `no-design-file dispatch must strip: ${JSON.stringify(s)}`);
    assert.ok(!noDesignMode.includes(s), `mode=no-design dispatch must strip: ${JSON.stringify(s)}`);
  }
});

// --- surviving rules are byte-identical to source (AC4) --------------------

test("AC4: §3.2 R10 (carve-out) survives byte-equal on BOTH arms — the gate never rewords it", async () => {
  // WHY: the reconcile rule ends §3.2 but is non-visual (drift check and sync after fan-out), so it
  // sits outside the design-only fence and must match source byte for byte on both arms.
  // The source anchor includes the inline origin fence around the finding code, because the raw
  // constitution still carries it.
  const srcStart = CONSTITUTION.indexOf("- **Sequential-context assumption + reconcile<!-- origin:start --> (R10)<!-- origin:end -->.**");
  const srcEnd = CONSTITUTION.indexOf("## 4. Routing Chain");
  assert.ok(srcStart > -1 && srcEnd > srcStart, "R10 source span anchors must resolve");
  // governance-tag-strip (T-GTS-05): the sliced span still carries the fence markup (raw
  // source); route it through stripOriginTags before comparing against nonDesign/design,
  // both of which went through buildPromptForRole and are already origin-stripped.
  const r10 = stripOriginTags(CONSTITUTION.slice(srcStart, srcEnd).trimEnd());
  const nonDesign = await buildOnFixture({ mode: null });
  const design = await buildOnFixture({ mode: "figma" });
  assert.ok(nonDesign.includes(r10), "R10 must survive byte-equal on the NON-design arm (post stripOriginTags)");
  assert.ok(design.includes(r10), "R10 must survive byte-equal on the DESIGN arm (post stripOriginTags)");
});

test("AC4: every surviving (non-gated) rule on the non-design arm is byte-identical to source", async () => {
  // WHY: the gate only DELETES fenced spans (HC2). So the non-design constitution must be
  // EXACTLY stripDesignOnly(stripRationale(source)) — no surviving rule reworded. We pin
  // this by reconstructing the expected arm output from the source and the two strippers,
  // then asserting the emitted constitution prefix matches it byte-for-byte.
  // E469: the served text names the serving install root where the source says `<agc install>`; both sides
  // are compared through the one fixed stand-in so the pin stays machine-independent.
  const STAND_IN = "<AGC_INSTALL_ROOT>";
  let text = await buildOnFixture({ mode: null });
  for (const r of [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length)) text = text.split(r).join(STAND_IN);
  // compose-not-strip (ticket A9, T-CNSO-07): stripDesignOnly is deleted — the
  // non-design arm's expected constitution is now reconstructed by composing
  // WITHOUT the design axis (design:false excludes both `design` and `chain-design`
  // fragments, the exact set the old stripDesignOnly regex removed — see architecture
  // Composition Contract) instead of stripping the design-armed composed text.
  const expectedConstitution = stripRationale(stripOriginTags(composeConstitution({ chain: true, design: false }))).split("<agc install>").join(STAND_IN);
  assert.ok(
    text.startsWith(expectedConstitution),
    "non-design dispatch constitution must be byte-identical to stripRationale∘stripOriginTags∘composeConstitution({chain:true,design:false})",
  );
});

// --- composition across all three axes (AC5 / HC5) -------------------------

// Removed in the move to composition: the six strip-order permutation test and the orphan-marker
// test. Fragment selection now happens once, in composeConstitution(), before the two remaining
// strippers run, and markers are never parsed, so neither failure can occur. Order independence
// of those two strippers is pinned earlier in this file; the byte-identity contract is in
// test/compose-equivalence.test.mjs.

// --- anti-sweep — non-visual contracts survive BOTH arms (AC6) -------------

test("AC6: non-visual contracts (scope-decision, R10, §4 diagram) survive on BOTH arms", async () => {
  // WHY: the CONTRACT-PROTECTION assertion. §3.1 scope-decision gate sits BETWEEN two gated
  // visual bullets; §3.2 R10 ends the section just past the fence; the §4 routing diagram is
  // adjacent. A too-greedy fence would sweep them. They MUST survive on the non-design arm
  // (where everything around them is stripped) AND the design arm (HC4). This is the load-
  // bearing safety check — it proves conditional-load never weakened a cross-role contract.
  const nonDesign = await buildOnFixture({ mode: null });
  const design = await buildOnFixture({ mode: "figma" });
  for (const s of ANTI_SWEEP_SENTINELS) {
    assert.ok(nonDesign.includes(s), `anti-sweep contract must SURVIVE the non-design strip: ${JSON.stringify(s)}`);
    assert.ok(design.includes(s), `anti-sweep contract must be present on the design arm: ${JSON.stringify(s)}`);
  }
});

// --- lite interaction (AC7) ------------------------------------------------

test("AC7: lite + non-design strips §3.2 once (no reintroduction), consistent with chain-only", async () => {
  // WHY: lite mode already strips chain-only (which WRAPS §3.1+§4, and §3.2 sits inside it),
  // so §3.2 is gone in lite regardless of the design axis. The design-only axis must not
  // REINTRODUCE it on lite, and the lite + non-design dispatch must be self-consistent: the
  // gated visual sentinels stay absent and no fence marker leaks. (The design-only fences are
  // nested inside chain-only, so on lite they are removed by the chain-only strip first.)
  const liteNonDesign = await buildOnFixture({ mode: null, skillFile: "skill-coordinator-lite.md" });
  for (const s of DESIGN_ONLY_SENTINELS) {
    assert.ok(!liteNonDesign.includes(s), `lite+non-design must NOT contain gated visual sentinel: ${JSON.stringify(s)}`);
  }
  for (const m of ["design-only:start", "design-only:end", "chain-only:start"]) {
    assert.ok(!liteNonDesign.includes(m), `lite+non-design must leak no marker: ${m}`);
  }
  // §3.2 absent because chain-only already removed it — consistency with the existing lite axis.
  assert.ok(!liteNonDesign.includes("3.2 Visual Verdict Authority"), "lite already strips §3.2 (inside chain-only)");
});

// --- rebaseline + pin the new non-design figure (AC8) ----------------------

test("AC8/AC-P2-7: non-design (design-only + rationale stripped) constitution is at/below the floor (≤ 7899 ~tok)", () => {
  // WHY: the budget win that justified the feature, regression-guarded. Both sides are measured
  // like production (origin tags, then rationale, stripped); the non-design side composes without
  // the design fragments. The cap is the exact measured size (zero headroom) and the design-only
  // saving must stay at least 1657 ~tok (measured, re-baselined like the cap), since core and chain edits land on both arms.
  // Rationale: specs/e260i-comment-rationale.md (test/context-budget.test.mjs).
  const ratStripped = approxTokens(stripRationale(stripOriginTags(CONSTITUTION)));         // design-arm path: 9727 (E574 re-baseline, zero headroom)
  const nonDesign = approxTokens(stripRationale(stripOriginTags(composeConstitution({ chain: true, design: false })))); // non-design path: 7815 (E574 re-baseline, zero headroom)
  // Floor bumps from e43 (test-file ask at dispatch) through E258 (comment-discipline bullet)
  // continue the same cap history, pointed to above.
  // E336 re-baseline: portable pull command form (const-15 site), +6 ~tok; was 8420, zero headroom.
  // E350 re-baseline: const-08 cond 3 `<agc install>/scripts/fanout.mjs`, +3 ~tok; was 8426, zero headroom.
  // E340 re-baseline: const-05 line 17 narrow in-place task-list edit exception, +17 ~tok; was 8501, zero headroom.
  // E418 re-baseline: const-08 prose trim, -985 ~tok; was 8518, zero headroom.
  // E437-E440 re-baseline (ruling 2 = a, 2026-11-18): core / chain edits land on both arms, -49 ~tok (measured 7484); was 7533, zero headroom.
  // E419 re-baseline: the two const-08 bullets are deleted, -547 ~tok (measured 6937); was 7484, zero headroom.
  // E433 re-baseline: test-first chain wording on the core and chain fragments, +426 ~tok (measured 7363); was 6937, zero headroom.
  // E434 re-baseline: the Limits rows and the visual_fail: token leave core const-01/05 on both arms, -62 ~tok (measured 7301); was 7363, zero headroom.
  // E435 re-baseline (T-E435-40): const-06 (T-E435-36) and const-08 (T-E435-33) land on both arms; const-11 is design-only, -26 ~tok (measured 7275); was 7301, zero headroom.
  // E453 re-baseline: every constitution edit of this change (const-01 Limits rows, const-05, const-06, const-12, const-15) lands on both arms, so the design-only saving stays 1912, +49 ~tok (measured 7324); was 7275, zero headroom.

  // E449 re-baseline: C-E449, the const-15 verify-before-asserting bullet, lands on both arms (saving stays 1912), +71 ~tok (measured 7495); was 7424, zero headroom.
  // E447 re-baseline: C-C08K, the const-08 local-knowledge-files sub-bullet, lands on both arms (saving stays 1912), +134 ~tok (measured 7629); was 7495, zero headroom.
  // E491 re-baseline: const.pull, the const-15 base-list pull names the fan-out's target branch (no coord-* change), +7 ~tok (measured 7636); was 7629, zero headroom.
  // E492 re-baseline: const.grant, the const-15 integrator grant names the three `az repos pr` commands (no coord-* change), lands on both arms (saving stays 1912), +29 ~tok (measured 7665); was 7636, zero headroom.
  // E516 re-baseline: const.sw-namespace, const-15 section 6 names spec-workshop in the docs/* namespace (no coord-* change), lands on both arms (saving stays 1912), +17 ~tok (measured 7682); was 7665, zero headroom.
  // E514 re-baseline: const6.computed-path-rm, the const-15 section 6 Computed-path rm bullet (no coord-* change), lands on both arms (saving stays 1912), +95 ~tok (measured 7777); was 7682, zero headroom.
  // E499 re-baseline: const.cut, the const-08 Manifest tier condition (3) names a re-baseline report (no coord-* change), lands on both arms (saving stays 1912), +8 ~tok (measured 7785); was 7777, zero headroom.
  // E574 re-baseline: const15.trial, the const-15 section 6 Sanctioned git operations bullet ends with a sentence naming `agc trial` for trying and discarding an edit (no coord-* change), lands on both arms (saving stays 1912), +30 ~tok (measured 7815); was 7785, zero headroom.
  // E592 re-baseline: const08.cut-bullet, the const-08 Scope decision gate bullet folds into the Cut-Approval Gate bullet and the Lease-Override / Amend-Resume bullets name no separate code (no coord-* change), lands on both arms (saving stays 1912), -36 ~tok (measured 7779); was 7815, zero headroom.
  // E604 re-baseline: const.document-priority, the const-15 Document Priority line ranks the core SOP above the role guide, lands on both arms, while const04.self-converge shortens only the design-only const-04 (no coord-* change), so the design-only saving drops to 1902, +9 ~tok (measured 7788); was 7779, zero headroom.
  // E612 re-baseline: the const-01 `pass_budget` row and the const-12 chain line land on both arms, the const-07 Baseline manifest gate bullet, the const-07 writer clause and the const-13 design-file paragraph are design-only, so the design-only saving drops to 1657, -32 ~tok (measured 7756 on a scratch copy with the ticket's changes 5 and 6 applied); was 7788, zero headroom.
  // E613 re-baseline: the const-12 chain line drops "researcher (optional) → " on both arms (saving stays 1657), -6 ~tok (measured 7750 on a scratch copy with the ticket's change 5 applied); was 7756, zero headroom.
  // E615 re-baseline (human ruling (a), docs/tickets/E615.md ## Decisions made during the work): change 7 — the const-15 section 6 R17 scope sentence lands on both arms (saving stays 1657), +31 ~tok (measured 7781 on a scratch copy with the ticket's changes 7 and 8 applied); was 7750, zero headroom.
  // E610 re-baseline: changes 2, 3, 4, 5, 8a and 12 in const-01/05/08/15 land on the non-design arm, +154 ~tok (measured 7935 on a scratch copy with the ticket's changes 1–10 and 12 applied); was 7781, zero headroom.
  assert.ok(nonDesign <= 7899, `non-design constitution (${nonDesign} ~tok) must be ≤ 7899 (AC8 non-design floor, E643 re-baseline: the const-15 section 6 Comment discipline bullet lands on both arms, saving unchanged, -36 ~tok, measured 7899; was 7935, zero headroom)`);
  assert.ok(
    ratStripped - nonDesign >= 1657,
    `design-only strip saving (${ratStripped - nonDesign} ~tok) must be ≥ 1657 (E612 re-baseline: the design-only const-07 Baseline manifest gate bullet is deleted and the const-07 / const-13 design-file text is reworded, -245 ~tok, measured 1657, was 1902; E604 re-baseline: the both-arms const-15 Document Priority line grows and the design-only const-04 Self-converge line shrinks, -10 ~tok, measured 1902, was 1912; E435 re-baseline: the design-only const-11 loses "on the test-first chain" (T-E435-41), -6 ~tok, measured 1912, was 1918; E434 re-baseline: core loses 62 ~tok, the design arm 46, measured 1918, was 1902; E433 re-baseline: the test-first wording adds +425 ~tok design arm vs +426 non-design (rounding), measured 1902, was 1903; E393 re-baseline: builder ≠ judge moved from the design-only §3.2 fragment into core §3; E437-E440 re-baseline, ruling R2 = a, 2026-11-18: const-11 §3.2 preamble and const-02/13 labels shrink the design-only fragments, floor was 1999, measured 1903)`,
  );
});

test("AC8/AC-P2-7: chain-role non-design bundle is ~1784 ~tok lighter than the design-armed bundle", () => {
  // WHY: end-to-end budget confirmation at the BUNDLE level (constitution + skill body), the
  // thing actually injected per dispatch. The non-design sr-engineer bundle must be materially
  // lighter than the design-armed one by the design-only span size — proving the saving lands
  // in the real dispatch, not just the isolated stripper. REBASELINED for Phase 2: the saving
  // grows from Phase-1's 1187 to 1830 ~tok (the two added spans). MEASURED on this working tree.
  const skillSr = fs.readFileSync(path.join(ROOT, "content", "skill-sr-engineer.md"), "utf-8");
  const body = skillSr.startsWith("---")
    ? skillSr.slice(skillSr.indexOf("---", 3) + 3).trimStart()
    : skillSr;
  const skillBody = stripRationale(body);
  // compose-not-strip (ticket A9, T-CNSO-07): non-design bundle re-pointed from
  // stripDesignOnly(stripRationale(CONSTITUTION)) (deleted) to
  // stripRationale(composeConstitution({chain:true,design:false})) — same design
  // axis exclusion, expressed as fragment selection instead of a regex strip.
  const designBundle = approxTokens(stripRationale(CONSTITUTION) + SEP + skillBody);
  const nonDesignBundle = approxTokens(stripRationale(composeConstitution({ chain: true, design: false })) + SEP + skillBody);
  // E612 re-baseline (docs/tickets/E612.md Test impact, Caps): deleting the design-only const-07 Baseline manifest gate
  // bullet and rewording const-07 / const-13 shrink the design-only spans, so the floor is re-set to the measured delta
  // (design 11603 − non-design 9819 = 1784 on a scratch copy with the ticket's changes 5 and 6 applied); was 1830.
  assert.ok(
    designBundle - nonDesignBundle >= 1784,
    `non-design bundle must be ≥ 1784 ~tok lighter (design ${designBundle} − non-design ${nonDesignBundle})`,
  );
});

test("AC8/HC3: build.ts arm probe uses the SAME helper as the server PASS gates", () => {
  // WHY: the gate and the constitution text agree only if they key off the same arm signal.
  // build.ts and the tw_update_state gate handler both import hasDesignModeRequiringVisual; a
  // source grep pins the shared import against a future divergent re-implementation.
  // The gate body lives in tools/handoff-orchestrator.ts, not index.ts.
  const buildSrc = fs.readFileSync(path.join(ROOT, "prompts", "build.ts"), "utf-8");
  const orchestratorSrc = fs.readFileSync(path.join(ROOT, "tools", "handoff-orchestrator.ts"), "utf-8");
  // gate-registry refactor (A10, A2): hasDesignModeRequiringVisual moved from
  // tools/evidence-file.ts to gates/visual.ts; both call sites now import it from
  // the gates/visual module (still the SAME single helper — identity preserved).
  assert.match(buildSrc, /import\s*\{\s*hasDesignModeRequiringVisual\s*\}\s*from\s*["']\.\.\/gates\/visual\.js["']/,
    "build.ts must import hasDesignModeRequiringVisual from gates/visual");
  assert.match(buildSrc, /hasDesignModeRequiringVisual\(workspacePath,\s*state\.active_feature\)\.required/,
    "build.ts arm probe must read .required off the shared helper");
  assert.match(orchestratorSrc, /import[\s\S]*hasDesignModeRequiringVisual[\s\S]*from\s*["']\.\.\/gates\/visual\.js["']/,
    "tools/handoff-orchestrator.ts must import the same helper the server PASS gates call");
});

// ============================================================================
// constitution-conditional-load phase 2: extend the design-only axis to two more feature-inert
// spans, the §4 visual prose and three §1 bullets (one rationale fence nested inside a
// design-only fence). No new mechanism, no server-gate change, no reworded rule; the §4 reflow
// only reorders. Spec: specs/constitution-conditional-load.md (Phase 2 section).
// Rationale: specs/e260i-comment-rationale.md (test/context-budget.test.mjs).
// ============================================================================

test("AC-P2-1: §4 visual block (S3/S4/S5 + design-auditor) is ABSENT on the non-design arm", async () => {
  // WHY: Span A is FEATURE-INERT on non-design (no visual_round can tick, no design-auditor
  // fires). On a non-design dispatch the §4 visual sentences and the whole P-AUDITOR paragraph
  // must be stripped — none of the visual codes or the auditor prose may leak.
  const text = await buildOnFixture({ mode: null });
  for (const s of P2_S4_VISUAL_SENTINELS) {
    assert.ok(!text.includes(s), `non-design §4 must OMIT visual sentinel: ${JSON.stringify(s)}`);
  }
  assert.ok(!text.includes("design-only:start"), "non-design dispatch must not leak fence markers");
});

test("AC-P2-2: §4 visual block (S3/S4/S5 + design-auditor) is PRESENT on the design arm", async () => {
  // WHY: the inverse contract. On a design-armed feature (`## Mode` = figma) the full §4 visual
  // governance must load — the visual_round description, all three VISUAL_* codes, and the
  // design-auditor paragraph — unchanged.
  const text = await buildOnFixture({ mode: "figma" });
  for (const s of P2_S4_VISUAL_SENTINELS) {
    assert.ok(text.includes(s), `design arm §4 must LOAD visual sentinel: ${JSON.stringify(s)}`);
  }
});

test("AC-P2-3: §1 L16/L17 + L19 are ABSENT on non-design, PRESENT on design; L15/L18 retained on both", async () => {
  // WHY: Span B gates the three FEATURE-INERT §1 bullets (Visual-Widgets exception, Design-baseline
  // scope, Self-converge relaxation) behind TWO design-only fences, while the universal bullets
  // L15 (MVP strict) and L18 (Surgical changes) sit OUTSIDE both fences (anti-sweep). On non-design
  // the three inert bullets strip and the two universals survive; on design all five are present.
  const nonDesign = await buildOnFixture({ mode: null });
  const design = await buildOnFixture({ mode: "figma" });
  for (const s of P2_S1_DESIGN_SENTINELS) {
    assert.ok(!nonDesign.includes(s), `non-design §1 must OMIT inert bullet: ${JSON.stringify(s)}`);
    assert.ok(design.includes(s), `design arm §1 must LOAD inert bullet: ${JSON.stringify(s)}`);
  }
  for (const s of P2_S1_ANTISWEEP_SENTINELS) {
    assert.ok(nonDesign.includes(s), `non-design §1 must RETAIN universal bullet (anti-sweep): ${JSON.stringify(s)}`);
    assert.ok(design.includes(s), `design arm §1 must retain universal bullet: ${JSON.stringify(s)}`);
  }
});

// Removed in the move to composition: the nested-rationale permutation sweep over the three
// strippers. Fragment selection is file inclusion before stripRationale runs, and the nested
// rationale span is stripped like any other. The universal-bullet byte-intact contract is
// covered by the anchoring tests below and the stripRationale unit tests above.

test("AC-P2-5: §4 reflow is REORDER-ONLY — every §4 rule sentence is byte-present (no reword)", async () => {
  // WHY: HC2 (tightened) — the §4 reflow may ONLY reorder sentences / split paragraphs / insert
  // fence-marker lines; every sentence's text stays BYTE-IDENTICAL. We pin this by asserting the
  // verbatim text of every §4 rule sentence (DIAGRAM, S1, S2, S3, S4, S5, P-AUDITOR, S6) is
  // present byte-for-byte in the post-reflow source constitution. If any sentence were reworded
  // to win a fence, its verbatim anchor would vanish and this fails. (Set-presence of every
  // sentence ⇒ the reflow dropped/reworded none; the diff is position-only.)
  const S4_SENTENCE_ANCHORS = [
    // DIAGRAM (non-visual)
    "pm → architect (if complex) → qa-engineer → sr-engineer → code-reviewer", // E433: test-first main chain; E612: design-auditor leaves it; E613: researcher leaves it (content edits, not the reflow)
    // S1 (non-visual) — review_round
    "Each code-reviewer rejection (`(code-reviewer, FAIL)`) counts once in `review_round`", // E433: was the sr ↔ code-reviewer loop sentence
    // S2 (non-visual) — sr_return
    "Each sr-engineer return to qa-engineer counts toward the `sr_return` cap", // E433: was the qa_round loop sentence
    // S6 (non-visual) — universal handoff convention. c9-protocol-fields
    // (T-C9-11 qa-owned re-baseline): the sentence was legitimately REWORDED
    // (not just reordered) by const-12-chain-r10-s4.md's T-C9-12 edit — the
    // routing signal moved from a `pending_notes` token to the first-class
    // `next_role` field. This anchor is updated to the new verbatim sentence;
    // the REORDER-ONLY contract this test enforces applies to the reflow
    // that split §4 across fragments, not to a later feature's content edit.
    "Each role finishes with `tw_update_state` whose first-class `next_role` field names the successor role",
    // S3 (visual) — visual_round description + self-arming signal
    // governance-tag-strip (T-GTS-04): the raw anchor shifted — "v3.14.0" is now wrapped
    // in an inline origin fence inside the same parenthetical as the "§3.1" cross-ref
    // (`(<!-- origin:start -->v3.14.0, <!-- origin:end -->§3.1)`), so the old fence-free
    // literal no longer occurs in CONSTITUTION.
    // E434 re-pin: S3 was reworded by the E434 content edit (no visual counter), not by the reflow.
    "Visual checks arm only when the workspace has a\n`design/<active_feature>.md` whose `## Mode` is ≠ `no-design` (the<!-- origin:start --> v3.16.0<!-- origin:end -->\nself-arming signal), and a visual rejection counts in `review_round` (§3.1).",
    // S4 (visual) — VISUAL_BASELINES_REQUIRED
    "is blocked at PASS with `VISUAL_BASELINES_REQUIRED` rather than",
    // S5 (visual) — VISUAL_ASSERTIONS_REQUIRED / VISUAL_REPORT_INCOMPLETE
    "rejects PASS with `VISUAL_ASSERTIONS_REQUIRED`",
    // P-AUDITOR (visual/design-only); E612 re-pin: reworded by the E612 content edit (spec-workshop writes the design file)
    "spec-workshop writes `design/<name>.md` in the design format with the",
  ];
  for (const s of S4_SENTENCE_ANCHORS) {
    assert.ok(CONSTITUTION.includes(s), `§4 reflow must keep sentence byte-identical (reorder-only): ${JSON.stringify(s.slice(0, 60))}`);
  }
  // Belt-and-braces: the design-arm dispatch (full §4 loaded) carries the reflowed visual block
  // byte-equal — extract the post-reflow §4 visual paragraph from source and assert containment.
  const design = await buildOnFixture({ mode: "figma" });
  const visStart = CONSTITUTION.indexOf("Visual checks arm only when");
  const visEnd = CONSTITUTION.indexOf("skips the design chain\nentirely.") + "skips the design chain\nentirely.".length;
  assert.ok(visStart > -1 && visEnd > visStart, "§4 visual block anchors must resolve in source");
  // governance-tag-strip (T-GTS-04/05): the raw slice still carries the S3 origin fence
  // around "v3.14.0" (see anchor above); `design` came through buildPromptForRole, which
  // strips origin tags unconditionally, so route visBlockSrc through the same stripper
  // before the containment check — same class as the R10 / §3.2 byte-equal fixes above.
  const visBlockSrc = stripOriginTags(CONSTITUTION.slice(visStart, visEnd));
  assert.ok(design.includes(visBlockSrc), "design-arm §4 visual block must be byte-identical to post-reflow source (no reword, post stripOriginTags)");
});

test("AC-P2-6: non-visual §4 (DIAGRAM/S1/S2/S6) + §1 (L15/L18) survive byte-for-byte on BOTH arms", async () => {
  // WHY: anti-sweep contract for Phase 2. The §4 routing diagram, the review_round (S1) and
  // qa_round (S2) loop mechanics, and the universal "Each role finishes…" handoff convention (S6)
  // are CONTRACT — they sit OUTSIDE the Span-A fence and MUST survive on BOTH arms. Same for the
  // §1 universal bullets L15/L18 (outside Span-B fences). A too-greedy fence or a mis-placed reflow
  // would sweep them; this is the load-bearing safety check that conditional-load never weakened a
  // cross-role routing contract.
  const nonDesign = await buildOnFixture({ mode: null });
  const design = await buildOnFixture({ mode: "figma" });
  for (const s of [...P2_S4_ANTISWEEP_SENTINELS, ...P2_S1_ANTISWEEP_SENTINELS]) {
    assert.ok(nonDesign.includes(s), `anti-sweep contract must SURVIVE the non-design strip: ${JSON.stringify(s)}`);
    assert.ok(design.includes(s), `anti-sweep contract must be present on the design arm: ${JSON.stringify(s)}`);
  }
});
