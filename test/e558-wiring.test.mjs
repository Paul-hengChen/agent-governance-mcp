// Coded by @qa-engineer

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CI = yaml.load(fs.readFileSync(path.join(ROOT, ".github", "workflows", "ci.yml"), "utf8"));
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

const norm = (s) => String(s ?? "").trim().split(/\s+/).join(" ");

test("S8 — the check runs before tests and in CI, not at build: pretest builds then runs check:agent-map, the CI step Check agent map (!cancelled()) comes right after Check ticket scenario tests, postbuild unchanged", () => {
  const s = PKG.scripts;
  assert.equal(s["agent-map"], "node scripts/agent-map.mjs", "npm run agent-map runs the generator");
  assert.equal(s["check:agent-map"], "node scripts/check-agent-map.mjs", "npm run check:agent-map runs the checker");
  const pretest = norm(s.pretest).split(" && ");
  assert.deepEqual(pretest.slice(0, 2), ["npm run build", "npm run check:agent-map"], "pretest: the build first, then the check");
  // Frozen pre-E558 value: the check must not move to build time.
  assert.equal(s.postbuild, "npm run check:transitions-sync", "postbuild unchanged");

  const steps = CI?.jobs?.test?.steps;
  assert.ok(Array.isArray(steps), "ci.yml job test has steps");
  const scenarioCheck = steps.findIndex((step) => step.name === "Check ticket scenario tests");
  assert.ok(scenarioCheck >= 0, "a step named Check ticket scenario tests exists");
  const mapCheck = steps[scenarioCheck + 1];
  assert.equal(mapCheck?.name, "Check agent map", "the step after Check ticket scenario tests");
  assert.deepEqual(Object.keys(mapCheck).sort(), ["if", "name", "run"]);
  assert.equal(norm(mapCheck.if), "${{ !cancelled() }}");
  assert.equal(norm(mapCheck.run), "npm run check:agent-map");
});

test("E647 S8: pretest runs the build, then check:agent-map, then check:no-comments, and nothing else, and CI runs check:no-comments in its own last step", () => {
  assert.deepEqual(
    { pretest: PKG.scripts.pretest, "check:no-comments": PKG.scripts["check:no-comments"] },
    {
      pretest: "npm run build && npm run check:agent-map && npm run check:no-comments",
      "check:no-comments": "node scripts/check-no-comments.mjs",
    },
    "npm test fails on a comment in any source file, not only in a file that was clean before",
  );
  assert.deepEqual(
    CI.jobs.test.steps.at(-1),
    { name: "Check no comments", if: "${{ !cancelled() }}", run: "npm run check:no-comments" },
    "CI never runs pretest, so its last step runs the check, also after a red step",
  );
});
