import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
const { composeConstitution } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { applyTextTransforms } = await import(path.join(ROOT, "dist", "prompts", "text-transforms.js"));
const dispatch = (t) => applyTextTransforms(t, { fullDetail: false });
const O = "<!-- origin:start -->";
const E = "<!-- origin:end -->";
const fenced = (span) => `${O}${span}${E}`;

const WRAP = [
  [1, "const-02-design-mvp.md", "**Visual Widgets exception", " (v3.14.0)", ["v3.14.0"]],
  [2, "const-13-design-chain-s4.md", "`## Mode` is ≠ `no-design` (the", " v3.16.0", ["v3.16.0"]],
  [3, "const-15-core-tail.md", "isolation/set-aside tool", "; E25", ["E25"]],
  [4, "coord-02-host-dispatch.md", "rather than rejected on read", " (E300)", ["E300"]],
  [5, "coord-03-core-fallback.md", "the mismatch signal", " (E99)", ["E99"]],
  [6, "coord-03-core-fallback.md", "**Feature lease**", " (E1)", ["(E1)"]],
  [7, "coord-03-core-fallback.md", "**Lane findings are numbered at finish time**", " (E179)", ["E179"]],
  [8, "coord-03-core-fallback.md", "**Bookkeeping never lands on local `main`**", " (E297)", ["E297"]],
  [10, "coord-05-core-visual-drift.md", "*Sequential-context assumption + reconcile*", " (R10)", ["R10"]],
  [18, "skill-integrator.md", "## Governance state", " (D11)", ["D11"]],
  [19, "skill-integrator.md", "accepts", " (E177a)", ["E177a"]],
  [20, "skill-integrator.md", "as the Monitor command", " (E177b)", ["E177b"]],
  [21, "skill-integrator.md", "--mailbox-root <lanes-root>/_mailbox --base <sha>`", " (E177a)", ["E177a"]],
  [22, "skill-integrator.md", "for handoff state transitions that arrive without mail", " (E178b)", ["E178b"]],
  [23, "skill-integrator.md", "the addendum names its trigger", ", E298", ["E298"]],
  [24, "skill-integrator.md", "**CI fallback and flake rule", " (E298)", ["E298"]],
  [25, "skill-integrator.md", "**Verifier dispatch", " (E192, D10)", ["E192", "D10"]],
  [26, "skill-integrator.md", "The five verifier constraints", " (E192)", ["E192"]],
  [27, "skill-integrator.md", "run `node <agc install>/scripts/merge-invariants.mjs`", " (E126)", ["E126"]],
  [28, "skill-integrator.md", "no `tw_update_state` on the integration branch", " (the E222 precedent)", ["E222"]],
  [29, "skill-integrator.md", "the single writer", " (E124)", ["E124"]],
  [30, "skill-integrator.md", "It allocates ticket ids", " (E124)", ["E124"]],
  [31, "skill-integrator.md", "moves `.current/<lane>/` to history", " (E125)", ["E125"]],
  [33, "skill-pm.md", "- **Visual Widgets**", " (v3.14.0)", ["v3.14.0"]],
  [37, "skill-reviewer-visual.md", "### Step A.0 — Baseline Source-of-Truth", " (v3.39.0)", ["v3.39.0"]],
  [38, "skill-reviewer-visual.md", "### Actual-Capture Output Convention", " (E30)", ["E30"]],
];

for (const [site, file, anchor, span, labels] of WRAP) {
  test(`AC-E438-1/2 site ${site}: ${file} label ${JSON.stringify(span.trim())} is origin-fenced in source and absent from the dispatch bundle`, () => {
    const source = src(file);
    const lines = source.split("\n").filter((l) => l.includes(anchor));
    assert.ok(lines.length >= 1, `anchor present: ${anchor}`);
    assert.ok(lines.some((l) => l.includes(fenced(span))), `source line with anchor must carry ${fenced(span)}`);
    const bundleLines = dispatch(source).split("\n").filter((l) => l.includes(anchor));
    assert.ok(bundleLines.length >= 1, `anchor survives into the dispatch bundle: ${anchor}`);
    for (const l of bundleLines) {
      for (const lab of labels) assert.ok(!l.includes(lab), `dispatch line still carries "${lab}": ${l.slice(0, 120)}`);
    }
  });
}

test("AC-E438-1/2 site 41 [E603 re-pin]: skill-sr-engineer carries no 'the step 7a format' and no 'C15' label", () => {
  const s = src("skill-sr-engineer.md");
  assert.ok(!s.includes("the step 7a format"), "the step 7a reference left the sr SOP");
  assert.ok(!s.includes("C15"), "no C15 label anywhere in the source");
  assert.ok(s.includes("per line, the format qa-engineer uses)"), "3b names the format qa-engineer uses");
});

test("AC-E438-3: each new reference name matches a heading that exists in the dispatch bundle (design arm)", () => {
  const constitution = dispatch(composeConstitution({ chain: true, design: true }));
  assert.match(constitution, /\*\*Visual Widgets exception\*\*:/, "Constitution §1 Visual Widgets exception heading");
  assert.match(constitution, /\*\*Design-sourced assets\*\*/, "Constitution §1 Design-sourced assets heading");
  const files = fs.readdirSync(path.join(ROOT, "content")).filter((f) => f.endsWith(".md"));
  for (const f of files) assert.ok(!src(f).includes("*Scoped Render Self-Check*"), `${f} cites no removed sr step`);
  const srGuide = fs.readFileSync(path.join(ROOT, "test", "fixtures", "e603", "role-guide-body.txt"), "utf-8");
  assert.match(dispatch(srGuide), /\*\*Scoped Render Self-Check\*\*/, "sr role guide Scoped Render Self-Check heading survives (its label is fenced)");
});

test("AC-E438-1/2 (E435): lines E435 rewrites keep their origin fences and carry no bare label in the dispatch bundle", () => {
  const LABEL = /\bE\d+[a-z]?\b|\bv\d+\.\d+\.\d+\b/;
  const SITES = [
    ["const-08-chain-31-mid.md", "Completed-Tasks Gate", " (v3.100.0, E40)"],
    ["skill-pm.md", "**Bugfix mode**", " (v3.73.0, E2)"],
    ["coord-03-core-fallback.md", "**Hop counter scope**", " (v3.67.0, D2)"],
    ["skill-pm.md", "8. `tw_update_state(active_feature=<name>", null],
    ["const-06-chain-31-head.md", "`tw_complete_task` require the chain's judge", null],
    ["const-11-design-chain-32.md", "server-restricted to", null],
    ["coord-07-core-sop.md", "**(ii) mini-chain**", null],
    ["skill-architect.md", "7. Otherwise: `tw_update_state(", null],
  ];
  for (const [f, anchor, span] of SITES) {
    const s = src(f);
    const line = s.split("\n").find((l) => l.includes(anchor));
    assert.ok(line, `${f}: anchor line present: ${anchor}`);
    if (span) assert.ok(line.includes(fenced(span)), `${f}: anchor line keeps ${fenced(span)}`);
    const out = dispatch(s).split("\n").find((l) => l.includes(anchor));
    const m = out && out.match(LABEL);
    assert.ok(out && !m, `${f}: dispatch line "${anchor}" carries bare label "${m && m[0]}"`);
  }
});

test("AC-E438-1: the dispatch bundles of the files whose every label was a site carry no bare ticket/version label", () => {
  const LABEL = /\bE\d+[a-z]?\b|\bv\d+\.\d+\.\d+\b/;
  for (const f of ["skill-integrator.md", "skill-reviewer-visual.md", "coord-03-core-fallback.md"]) {
    for (const line of dispatch(src(f)).split("\n")) {
      const m = line.match(LABEL);
      assert.ok(!m, `${f}: bare label "${m && m[0]}" in dispatch bundle line: ${line.slice(0, 140)}`);
    }
  }
});
