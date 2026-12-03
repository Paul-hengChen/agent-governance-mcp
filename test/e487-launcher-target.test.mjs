// Coded by @qa-engineer
// Tests (T-E487-02) for docs/tickets/E487.md S2 (specs/e487-manifest-target.md).
// WHY: the lane launcher starts every wave after the lowest from the branch the fan-out merges into. When that
// branch is not `main` (a `dev` trunk), starting from the literal `main` fails in a repository without `main`
// and, with a stale local `main`, starts the lane without the earlier wave's work. The manifest's `target:` line
// (rulings R4 / R22) names that branch, so later waves must start from it: the dependency ancestry check,
// `agc feature start --base` and the dispatch base sha all follow it. The lowest wave still starts from `base:`.
// Seams: the E443b stand-ins (test/fixtures/e443b/harness.mjs, imported read-only) — scripted window driver, fake
// clock, a feature-start runner that only runs `git worktree add` in a temp primary under os.tmpdir(). The `dev`-only
// primary is made here by renaming the harness's `main`. S3 (no target: line) is the command
// `node --test test/e443b-scheduling.test.mjs test/e465-dependency.test.mjs`, recorded in the qa report.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import { loadLaunch, makeEnv, makeDeps, runCore, cleanup, laneReport, laneRecord, makeBranch, gitOk } from "./fixtures/e443b/harness.mjs";

after(cleanup);

const lane = (id, ticket, wave = 1, deps = []) => ({ lane: id, tickets: [ticket], wave, deps });
// t1 = wave 1; t3 = wave 2, depends on t1; t4 = wave 2, no dependency.
const LANES = [lane("t1", "T1", 1), lane("t3", "T3", 2, ["t1"]), lane("t4", "T4", 2)];

/** Insert `target: <branch>` below the manifest's `base:` line and commit it on the current branch. */
function addTargetLine(env, branch) {
  const text = fs.readFileSync(env.manifest, "utf8");
  const next = text.replace(/^(base: .*)$/m, `$1\ntarget: ${branch}`);
  assert.notEqual(next, text, "fixture: the manifest has a base: line");
  fs.writeFileSync(env.manifest, next);
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", "target line"], env.primary);
}

/** Rename the primary's `main` to `dev`: afterwards the repository has no `main` branch. */
function devOnly(env) {
  gitOk(["branch", "-m", "main", "dev"], env.primary);
  assert.notEqual(gitOk(["branch", "--list", "dev"], env.primary), "", "fixture: dev exists");
  assert.equal(gitOk(["branch", "--list", "main"], env.primary), "", "fixture: no main branch");
}

/** A run in which every lane it opens posts its lane report on the next poll. */
async function runWave(L, env) {
  let h;
  const reported = new Set();
  h = makeDeps(env, {
    onPoll: () => {
      for (const o of h.driver.opens) if (!reported.has(o.lane)) { laneReport(env, o.lane); reported.add(o.lane); }
    },
  });
  const r = await runCore(L, env, h.deps);
  return { r, h };
}

test("E487 S2: with target: dev in a dev-only primary and wave 1 finished, each wave-2 lane starts from dev with dev's sha as its dispatch base; the lowest wave still starts from base:", async () => {
  // WHY: the later wave must branch from the target branch, which holds the earlier wave's merged work; `main`
  // does not exist here, so a literal `main` would leave the wave unstarted.
  const L = await loadLaunch();

  // later wave: wave 1 (t1) finished and merged into the trunk, which is then renamed to dev
  const env = makeEnv({ lanes: LANES });
  makeBranch(env, "feat/t1-fx", { merge: true });
  laneReport(env, "t1");
  addTargetLine(env, "dev");
  devOnly(env);
  const devSha = gitOk(["rev-parse", "dev"], env.primary);

  const { r, h } = await runWave(L, env);
  assert.equal(r.stopped, false, h.out.join("\n"));
  assert.equal(r.code, 0, `${h.out.join("\n")}\n${h.err.join("\n")}`);
  assert.deepEqual(h.driver.opens.map((o) => o.lane).sort(), ["t3", "t4"], `both wave-2 lanes start\n${h.out.join("\n")}`);
  assert.ok(!h.out.some((l) => l.startsWith("waiting ")), h.out.join("\n"));
  assert.deepEqual(
    h.calls.featureStart.map((c) => ({ slug: c.slug, base: c.base })).sort((a, b) => a.slug.localeCompare(b.slug)),
    [{ slug: "t3-fx", base: "dev" }, { slug: "t4-fx", base: "dev" }],
    "agc feature start runs on base dev for each wave-2 lane",
  );
  assert.ok(h.calls.ancestry.length > 0 && h.calls.ancestry.every((c) => c.ref === "dev"), "t3's dependency is checked against dev");
  assert.equal(laneRecord(env, "t3")?.baseSha, devSha, "t3's dispatch base is the commit dev resolves to");
  assert.equal(laneRecord(env, "t4")?.baseSha, devSha, "t4's dispatch base is the commit dev resolves to");

  // lowest wave: same dev-only primary with target: dev, nothing finished — t1 starts from the manifest's base:
  const first = makeEnv({ lanes: LANES });
  addTargetLine(first, "dev");
  devOnly(first);
  const w1 = await runWave(L, first);
  assert.equal(w1.r.code, 0, `${w1.h.out.join("\n")}\n${w1.h.err.join("\n")}`);
  assert.deepEqual(w1.h.driver.opens.map((o) => o.lane), ["t1"]);
  assert.deepEqual(w1.h.calls.featureStart.map((c) => c.base), [first.baseSha], "the lowest wave starts from base:, not the target");
  assert.equal(laneRecord(first, "t1")?.baseSha, first.baseSha);
});
