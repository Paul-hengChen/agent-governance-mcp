// Coded by @qa-engineer
// E558 (docs/tickets/E558.md, specs/e558-agent-map-skeleton.md) T-E558-03: scenario S8, where the agent-map check
// runs (ruling R12). Locally it runs in `pretest`, after the build it needs (the scripts import dist/). CI calls
// `node --test` directly and never runs `pretest`, so CI gets its own last step; it is last and `!cancelled()` so a
// red map does not skip the Test and scenario-check steps. It does not run at build: `postbuild` stays as it was,
// because the Docker image build copies only sources (test/e539-dockerfile-sources.test.mjs).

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

test("S8 — the check runs before tests and in CI, not at build: pretest builds then runs check:agent-map, the last CI step is Check agent map (!cancelled()) right after Check ticket scenario tests, postbuild unchanged", () => {
  const s = PKG.scripts;
  assert.equal(s["agent-map"], "node scripts/agent-map.mjs", "npm run agent-map runs the generator");
  assert.equal(s["check:agent-map"], "node scripts/check-agent-map.mjs", "npm run check:agent-map runs the checker");
  const pretest = norm(s.pretest).split(" && ");
  assert.deepEqual(pretest.slice(0, 2), ["npm run build", "npm run check:agent-map"], "pretest: the build first, then the check");
  // Frozen pre-E558 value: the check must not move to build time.
  assert.equal(s.postbuild, "npm run check:transitions-sync", "postbuild unchanged");

  const steps = CI?.jobs?.test?.steps;
  assert.ok(Array.isArray(steps) && steps.length >= 2, "ci.yml job test has steps");
  const last = steps[steps.length - 1];
  assert.equal(steps[steps.length - 2].name, "Check ticket scenario tests", "the step before it is Check ticket scenario tests");
  assert.deepEqual(Object.keys(last).sort(), ["if", "name", "run"]);
  assert.equal(last.name, "Check agent map");
  assert.equal(norm(last.if), "${{ !cancelled() }}");
  assert.equal(norm(last.run), "npm run check:agent-map");
});

test("E646 S7: pretest runs the build, then the agent-map check, then the no-comments ratchet, and nothing else", () => {
  assert.equal(
    PKG.scripts.pretest,
    "npm run build && npm run check:agent-map && node scripts/check-no-comments.mjs --ratchet",
    "a file cleaned of comments stays clean on every npm test",
  );
});
