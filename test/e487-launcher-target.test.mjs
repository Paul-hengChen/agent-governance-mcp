import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import { loadLaunch, makeEnv, makeDeps, runCore, cleanup, laneReport, laneRecord, makeBranch, gitOk } from "./fixtures/e443b/harness.mjs";

after(cleanup);

const lane = (id, ticket, wave = 1, deps = []) => ({ lane: id, tickets: [ticket], wave, deps });
const LANES = [lane("t1", "T1", 1), lane("t3", "T3", 2, ["t1"]), lane("t4", "T4", 2)];

function addTargetLine(env, branch) {
  const text = fs.readFileSync(env.manifest, "utf8");
  const next = text.replace(/^(base: .*)$/m, `$1\ntarget: ${branch}`);
  assert.notEqual(next, text, "fixture: the manifest has a base: line");
  fs.writeFileSync(env.manifest, next);
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", "target line"], env.primary);
}

function devOnly(env) {
  gitOk(["branch", "-m", "main", "dev"], env.primary);
  assert.notEqual(gitOk(["branch", "--list", "dev"], env.primary), "", "fixture: dev exists");
  assert.equal(gitOk(["branch", "--list", "main"], env.primary), "", "fixture: no main branch");
}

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
  const L = await loadLaunch();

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

  const first = makeEnv({ lanes: LANES });
  addTargetLine(first, "dev");
  devOnly(first);
  const w1 = await runWave(L, first);
  assert.equal(w1.r.code, 0, `${w1.h.out.join("\n")}\n${w1.h.err.join("\n")}`);
  assert.deepEqual(w1.h.driver.opens.map((o) => o.lane), ["t1"]);
  assert.deepEqual(w1.h.calls.featureStart.map((c) => c.base), [first.baseSha], "the lowest wave starts from base:, not the target");
  assert.equal(laneRecord(first, "t1")?.baseSha, first.baseSha);
});
