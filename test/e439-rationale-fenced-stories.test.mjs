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
const fullDetail = (t) => applyTextTransforms(t, { fullDetail: true });
const RS = "<!-- rationale:start -->";
const RE = "<!-- rationale:end -->";
const squash = (t) => t.replace(/\s+/g, " ");

const SITES = [
  [2, "skill-pm.md",
    'This section closes the gap where a column-scroller widget was never enumerated → primitive `<input type="date">` shipped → no role had grounds to reject.',
    "**Cross-reference to Constitution §1**: when a widget is listed here, sr-engineer substituting an HTML primitive constitutes scope violation, not MVP compliance. If `design/<feature>.md` exists and contains a `## Visual Widgets` section"],
  [11, "skill-reviewer-visual.md",
    "(this once cost a full pixelmatch forensics round to clear a false alarm)",
    "Actuals written next to committed baselines dirty git status on every run, making a real visual regression indistinguishable from routine overwrite at a glance."],
];

for (const [site, file, story, rule] of SITES) {
  test(`AC-E439-1 site ${site}: ${file} story is fenced in source, absent from the dispatch bundle, and the rule left outside stands alone`, () => {
    const source = src(file);
    const fences = [...source.matchAll(/<!-- rationale:start -->([\s\S]*?)<!-- rationale:end -->/g)].map((m) => m[1]);
    assert.ok(fences.some((f) => squash(f).includes(squash(story))), `story is inside a rationale fence: ${story.slice(0, 60)}`);
    const d = squash(dispatch(source));
    const probe = story.replace(/^[(\s]+|[).\s]+$/g, "").slice(0, 50);
    assert.ok(!d.includes(squash(probe)), `story leaks into the dispatch bundle: ${probe}`);
    assert.ok(d.includes(squash(rule)), `rule left outside the fence must be present verbatim: ${rule.slice(0, 80)}`);
  });

  test(`AC-E439-2 site ${site}: ${file} full-detail bundle still carries the story between the markers`, () => {
    const fd = fullDetail(src(file));
    assert.ok(fd.includes(RS) && fd.includes(RE), "markers survive in the full-detail bundle");
    const spans = [...fd.matchAll(/<!-- rationale:start -->([\s\S]*?)<!-- rationale:end -->/g)].map((m) => squash(m[1]));
    assert.ok(spans.some((s) => s.includes(squash(story))), `story kept inside the fence in full-detail: ${story.slice(0, 60)}`);
  });
}

test("AC-E439-1/2 sites 9, 10 [E603 re-pin]: the stories and rules left skill-sr-engineer.md and stay fenced in the sr role guide body", () => {
  const core = src("skill-sr-engineer.md");
  const guide = fs.readFileSync(path.join(ROOT, "test", "fixtures", "e603", "role-guide-body.txt"), "utf-8");
  const fences = [...guide.matchAll(/<!-- rationale:start -->([\s\S]*?)<!-- rationale:end -->/g)].map((m) => squash(m[1]));
  for (const [story, rule] of [
    ["(a prior rollout invented boxed-chips + copy)", "**Inventing a layout/row style is a scope violation, not a default**."],
    ["(a prior rollout shipped grey `#333` primary buttons while accent `#3C5AAA` sat unused)", "A declared focus/selected/accent token that renders nowhere is a **build-gate failure** — fix before handoff."],
  ]) {
    assert.ok(!core.includes(story) && !squash(core).includes(squash(rule)), `left the sr core: ${story.slice(0, 50)}`);
    assert.ok(fences.some((f) => f.includes(squash(story))), `story inside a rationale fence in the sr role guide: ${story.slice(0, 50)}`);
    assert.ok(squash(dispatch(guide)).includes(squash(rule)), `rule stands outside the fence: ${rule.slice(0, 50)}`);
  }
});

test("AC-E439-1 site 1 (R1 = b): the const-11 §3.2 preamble is deleted — absent from source, both bundles, and the heading is followed directly by the first bullet", () => {
  const source = src("const-11-design-chain-32.md");
  for (const gone of ["Hard governance rules that emerged from a visual false-PASS retrospective", "The decisive failure was a", "proved insufficient, so these are also server-enforced", "report-schema\nvalidation"]) {
    assert.ok(!source.includes(gone), `source no longer carries: ${gone.slice(0, 50)}`);
  }
  assert.ok(!source.includes(RS), "§3.x stays rationale-free: no fence added in const-11");
  assert.match(source, /### 3\.2 Visual Verdict Authority & Separation of Duties<!-- origin:start --> \(v3\.26\.0\)<!-- origin:end -->\n\n- \*\*Visual verdict is reviewer-visual-owned\.\*\*/, "heading then first bullet");
  for (const opts of [{ chain: true, design: true }, { chain: false, design: true }]) {
    const c = composeConstitution(opts);
    assert.ok(!c.includes("false-PASS retrospective"), `constitution (${JSON.stringify(opts)}) carries no preamble`);
    if (opts.chain) assert.ok(dispatch(c).includes("### 3.2 Visual Verdict Authority & Separation of Duties\n\n- **Visual verdict is reviewer-visual-owned.**"), "dispatch: heading directly followed by its rule bullets");
  }
  assert.ok(fs.readFileSync(path.join(ROOT, "content", "constitution-rationale.md"), "utf-8").includes("false-PASS"), "story kept in constitution-rationale.md");
});
