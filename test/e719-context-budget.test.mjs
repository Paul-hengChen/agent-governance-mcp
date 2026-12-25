import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { composeConstitution, stripOriginTags, stripRationale } from "../dist/prompts/build.js";
import { composeSkill, hostCapabilitiesFor } from "../dist/prompts/skill-manifest.js";
import { expandPartials } from "../dist/prompts/partials-manifest.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUDGET = path.join("test", "context-budget.test.mjs");
const SEP = "\n\n---\n\n";
const load = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
const stripFrontmatter = (s) => (s.startsWith("---") ? s.slice(s.indexOf("---", 3) + 3).trimStart() : s);
const strip = (s) => stripRationale(stripOriginTags(s));
const constitution = (design) => strip(composeConstitution({ chain: true, design }));
const skill = (f) => strip(expandPartials(stripFrontmatter(load(f)), load));

const CAPS = [
  ["AC2: lean always-on bundle", () => composeConstitution({ chain: false, design: true }).replace(/\n{3,}/g, "\n\n") + SEP + load("skill-coordinator-lite.md")],
  ["AC1/AC2: skill-pm ", () => skill("skill-pm.md")],
  ["AC21 (spec-workshop)", () => skill("skill-spec-workshop.md")],
  ["AC1/AC2: skill-sr-engineer ", () => skill("skill-sr-engineer.md")],
  ["AC8/AC-P2-7: rationale-stripped (design-arm) constitution", () => constitution(true)],
  ["AC8/AC-P2-7: teamwork coordinator bundle", () => constitution(true) + SEP + strip(stripFrontmatter(composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), load)))],
  ["AC8/AC-P2-7: non-design (design-only + rationale stripped) constitution", () => constitution(false)],
];

const READERS = [
  ["e516-spec-workshop-git-grant.test.mjs", "S5: The context caps move by the measured amount only — the five caps this ticket moves equal their re-measured size (zero headroom) and the context-budget suite passes"],
  ["e517-coord-batch-stop-lease.test.mjs", "E517 S3: the coordinator bundle cap moves by the measured amount only — title cap = assertion cap = re-measured size"],
];

function runOne(file, title) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const pattern = `^${title.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}$`;
  return spawnSync(process.execPath, ["--test", "--test-reporter=tap", "--test-name-pattern", pattern, path.join("test", file)], { cwd: ROOT, encoding: "utf-8", env });
}

test("S12: the context budget is stated in characters — every upper cap is the size measured again, the three lower bounds are 960, 6628 and 7136, and no token is counted", () => {
  const src = fs.readFileSync(path.join(ROOT, BUDGET), "utf-8");
  const blocks = src.split(/^(?=test\()/m);

  const caps = CAPS.map(([title, text]) => {
    const own = blocks.filter((b) => b.startsWith(`test("${title}`));
    assert.equal(own.length, 1, `one budget test starts ${JSON.stringify(title)}`);
    const asserted = [...own[0].matchAll(/assert\.ok\(\w+ <= (\d+),/g)].map((m) => Number(m[1]));
    assert.equal(asserted.length, 1, `${title}: one cap assertion`);
    return { title, cap: asserted[0], size: text().length };
  });
  for (const bound of [960, 6628, 7136]) {
    assert.equal([...src.matchAll(new RegExp(` - \\w+ >= ${bound},`, "g"))].length, 1, `one saving has the lower bound ${bound}, in characters`);
  }

  const counted = blocks.filter((b) => !b.startsWith('test("AC1: measure')).join("");
  assert.doesNotMatch(counted, /approxTokens|~tok/, "no token is counted outside the tests of the measuring script");
  assert.doesNotMatch(src, /approxTokens/, "the conversion to tokens is gone");

  assert.deepEqual(caps.filter((c) => c.cap !== c.size), [], "each cap equals the size measured in characters, with no room left");

  for (const [file, title] of READERS) {
    const r = runOne(file, title);
    assert.equal(r.status, 0, `${file}, "${title}" passes:\n${r.stdout.split("\n").filter((l) => /^not ok|error:/.test(l)).join("\n")}`);
    assert.ok(r.stdout.split("\n").some((l) => /^ok \d+ - /.test(l) && l.endsWith(title)), `${file} still holds a test titled "${title}"`);
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "test", file), "utf-8"), /approxTokens|~tok/, `${file} measures in characters`);
  }
});
