import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const CONTENT = path.join(ROOT, "content");

const { applyTextTransforms } = await import(path.join(ROOT, "dist", "prompts", "text-transforms.js"));

const read = (f) => fs.readFileSync(path.join(CONTENT, f), "utf-8");
const CONST05 = read("const-05-core-standards.md");
const COORD02 = read("coord-02-host-dispatch.md");
const QA_SOP = read("skill-qa-engineer.md");

const PLACEMENT_LABEL = "Test-file placement";

const PRE_E43_BULLET =
  "- **Conditional test writing** (qa-engineer): Not every task needs new tests. If existing test files cover the scope, modify them. If NO relevant test file exists, qa-engineer MUST ask the user before creating any — do not assume.";

function conditionalBullet(text) {
  const line = text.split("\n").find((l) => l.includes("**Conditional test writing**"));
  assert.ok(line, "const-05 must still carry a *Conditional test writing* bullet");
  return line;
}

function branches(bullet) {
  const out = new Map();
  const re = /\(([a-z])\)\s([^;]*?)(?=;\s\([a-z]\)\s|\.\s[A-Z])/g;
  let m;
  while ((m = re.exec(bullet)) !== null) if (!out.has(m[1])) out.set(m[1], m[2]);
  return out;
}

test("t-e43-branches-partition-with-catch-all (round-1 F2): §2's branches are ordered and the LAST one is a true catch-all", () => {
  const b = branches(conditionalBullet(CONST05));
  const letters = [...b.keys()];
  assert.deepEqual(letters, ["a", "b", "c"], `expected exactly branches a,b,c — got ${letters.join(",")}`);

  const last = b.get(letters[letters.length - 1]);
  assert.match(last, /^otherwise\b/i, `the last branch must be a catch-all beginning "otherwise" — got: ${last.slice(0, 80)}`);
  assert.match(last, /no reachable human/i, "the catch-all must name the no-reachable-human case, not only Task dispatch");
});

test("t-e43-branch-a-reads-the-brief (fix (i)): branch (a) is the dispatcher-resolved path", () => {
  const a = branches(conditionalBullet(CONST05)).get("a");
  assert.match(a, /brief/i, "branch (a) must key on the dispatch brief");
  assert.match(a, /pre-authoriz/i, "branch (a) must accept a pre-authorization, not only a named file");
  assert.match(a, /no ask/i, "branch (a) must state that no ask is owed once the brief resolved it");
});

test("t-e43-branch-c-is-two-sided (round-1 F1): the catch-all permits BOTH creating and judging none needed", () => {
  const c = branches(conditionalBullet(CONST05)).get("c");
  assert.match(c, /create/i, "the catch-all must permit creating the file");
  assert.match(c, /no new test is warranted/i,
    "the catch-all must ALSO permit concluding no new test is warranted — the bullet's own first sentence says not every task needs tests, and T-E52-01's round required exactly that outcome");
  assert.match(c, /pending_notes/, "the catch-all must require disclosure in pending_notes");
  assert.match(c, /tests_<feature>\.md/, "the catch-all must require disclosure in the qa test report");
  assert.match(c, /never in `qa_review`/, "the disclosure must stay out of qa_review, the judge's field");
});

test("t-e43-no-silent-create-or-skip: both unaccountable outcomes are barred, not just one", () => {
  const bullet = conditionalBullet(CONST05);
  assert.match(bullet, /Never create, and never skip, silently\./,
    "once the catch-all permits a no-test outcome, the silent-SKIP direction needs the same bar as silent creation — barring only one trades one unaccountable outcome for another");
});

test("t-e43-retired-form-absent-everywhere: the unexecutable pre-E43 instruction survives in no content file", () => {
  const files = fs.readdirSync(CONTENT).filter((f) => /^(const-\d\d-|coord-\d\d-|skill-).*\.md$/.test(f));
  assert.ok(files.length > 20, "sanity: the content/ sweep must actually be finding fragments");
  const offenders = files.filter((f) => /MUST ask the user before creating/i.test(read(f)) || /ask the user whether tests are needed/i.test(read(f)));
  assert.deepEqual(offenders, [], `these files still carry the unexecutable ask: ${offenders.join(", ")}`);
});

test("t-e43-coord02-template-line (fix (i)): the Dispatch Brief Template carries the placement line", () => {
  const fence = COORD02.split("````")[1] ?? "";
  assert.ok(fence.includes("Assignment:"), "sanity: located the Dispatch Brief Template fence");
  assert.match(fence, new RegExp(`^${PLACEMENT_LABEL}:`, "m"),
    "the template must carry the placement line — this is where the ask actually gets resolved, at brief time, by the one actor a human can reach");
});

test("t-e43-coord02-rule-is-target-conditional: every 'included ONLY when' rule names a line that exists in the fence", () => {
  const fence = COORD02.split("````")[1] ?? "";
  const prose = COORD02.split("````").slice(2).join("````");

  const governed = [...prose.matchAll(/`([^`]+)` line is (?:likewise )?(?:target-conditional|included ONLY when)/g)].map((m) => m[1]);
  assert.ok(governed.length >= 2, `expected at least the cut_approved and ${PLACEMENT_LABEL} rules — found: ${governed.join(", ")}`);
  for (const label of governed) {
    assert.ok(fence.includes(label), `the prose states an inclusion rule for \`${label}\`, but no such line exists in the template fence`);
  }
  assert.ok(governed.includes(PLACEMENT_LABEL), `${PLACEMENT_LABEL} must be one of the target-conditional lines`);

  const ruleSentence = prose.split(/(?<=\.)\s/).find((s) => s.includes(PLACEMENT_LABEL));
  assert.ok(ruleSentence, "the placement inclusion rule must be stated in prose, not left implicit");
  assert.match(ruleSentence, /ONLY when/, "the placement line must be target-conditional, never unconditional");
  assert.match(ruleSentence, /qa-engineer/, "the condition must name the qa-engineer target");
});

test("t-e43-qa-sop-defers-to-const2: Phase 3a reads the brief first and defers to §2 without restating it", () => {
  const phase3a = QA_SOP.split("\n").find((l) => l.includes("**Test File Discovery**"));
  assert.ok(phase3a, "skill-qa-engineer must still carry Phase 3a Test File Discovery");
  assert.match(phase3a, new RegExp(`\`${PLACEMENT_LABEL}\``),
    "Phase 3a must tell qa to read the brief's placement line — the dispatcher's resolution is useless if the acting role is never pointed at it");
  assert.match(phase3a, /Constitution §2/, "Phase 3a must defer to §2 by reference");

  assert.doesNotMatch(phase3a, /\(a\).*\(b\).*\(c\)/s, "Phase 3a must NOT re-enumerate §2's branches");
});

test("t-e43-placement-label-is-one-string: the dispatcher, the SOP, and §2 agree on one label", () => {
  assert.ok(COORD02.includes(PLACEMENT_LABEL), "coord-02 (dispatcher side) must use the label");
  assert.ok(QA_SOP.includes(PLACEMENT_LABEL), "skill-qa-engineer (reader side) must use the same label");
  const bullet = conditionalBullet(CONST05);
  assert.match(bullet, /skill-coordinator/, "§2 must point at the coordinator SOP that owns the brief line");
  assert.match(bullet, /Dispatch Brief Template/, "§2 must name the template by its heading");
});

test("t-e43-branches-survive-strip: the normative branch text is delivered in NON-fullDetail bundles too", () => {
  const rendered = applyTextTransforms(CONST05, { fullDetail: false });
  const bullet = conditionalBullet(rendered);
  const b = branches(bullet);
  assert.deepEqual([...b.keys()], ["a", "b", "c"], "all three branches must survive the strip passes");
  assert.match(bullet, /Halting the round to ask is never compliant/, "the halting prohibition is normative and must survive the strip passes");
  assert.doesNotMatch(bullet, /origin:start|rationale:start/, "no fence markers may leak into delivered text");
});

test("t-e43-assertions-red-against-pre-e43-text (guard-the-guard): the pins above genuinely detect the pre-E43 wording", () => {
  assert.throws(() => {
    const b = branches(PRE_E43_BULLET);
    assert.deepEqual([...b.keys()], ["a", "b", "c"]);
  }, "the pre-E43 bullet had no lettered branches at all — the partition pin must red on it");

  assert.throws(() => {
    assert.match(PRE_E43_BULLET, /Never create, and never skip, silently\./);
  }, "the no-silent pin must red on the pre-E43 bullet");

  assert.throws(() => {
    assert.doesNotMatch(PRE_E43_BULLET, /MUST ask the user before creating/i);
  }, "the retired-form sweep must red on the pre-E43 bullet");

  const ROUND1_BULLET =
    "- **Conditional test writing** (qa-engineer): If NO relevant test file exists, resolve placement by the channel actually available to you: (a) your dispatch brief names the target test file(s) or pre-authorizes creation → proceed on it, no ask; (b) no such line, but a human is reachable in your own context → ask before creating; (c) Task-dispatched, brief silent, no ask channel → decide, create, and disclose the choice in BOTH `pending_notes` and `qa_review`. Never create silently.";
  const r1 = branches(ROUND1_BULLET);
  assert.throws(() => assert.match(r1.get("c"), /^otherwise\b/i), "F2 pin must red on the round-1 draft");
  assert.throws(() => assert.match(r1.get("c"), /no new test is warranted/i), "F1 pin must red on the round-1 draft");
});
