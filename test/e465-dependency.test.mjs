import { test, after } from "node:test";
import assert from "node:assert/strict";
import { loadLaunch, makeEnv, cleanup, makeBranch, historyRecord, laneRecord, laneStatus } from "./fixtures/e443b/harness.mjs";
import { lane, runLaneToFinish, finishShipped, mergeIntoMain, makeDeps, runCore, laneReport, gitOk } from "./fixtures/e465/flow.mjs";

after(cleanup);

const LANES = [lane("t1", "T1", 1), lane("t3", "T3", 2, ["t1"]), lane("t4", "T4", 2)];
const PR_OPEN = { waveDoneAt: "pr-open" };
const NOT_MERGED = (l, dep, ref) => `waiting ${l} — depends on ${dep}: ${dep}'s work has not merged into ${ref}`;
const NO_TIP = (l, dep, branch, ref) =>
  `waiting ${l} — depends on ${dep}: branch ${branch} is gone and the launcher recorded no tip for ${dep}, so it cannot tell whether ${dep}'s work has merged into ${ref}`;
const NOT_ANCESTOR = (l, dep, branch, ref) => `waiting ${l} — depends on ${dep}: branch ${branch} is not an ancestor of ${ref}`;
const GONE_NO_RECORD = (l, dep, branch) => `waiting ${l} — depends on ${dep}: branch ${branch} is gone and ${dep} has no finish record`;
const NOT_FINISHED_LOCAL = (l, dep) => `waiting ${l} — depends on ${dep}: agc feature finish --shipped has not run for ${dep}`;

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

async function shippedNotMerged(L, config) {
  const env = makeEnv({ lanes: LANES, config });
  const tip = await runLaneToFinish(L, env, "t1");
  assert.equal(laneStatus(env, "t1"), "finished", "the launcher recorded A finished while its branch existed");
  finishShipped(env, "t1");
  return { env, tip };
}

test("S2: pr-open, A shipped but its pull request not merged — D starts, C waits naming A's work as not merged into main", async () => {
  const L = await loadLaunch();
  const { env } = await shippedNotMerged(L, PR_OPEN);
  const { r, h } = await runWave(L, env);
  assert.equal(r.code, 0, h.out.join("\n"));
  assert.ok(h.out.includes(NOT_MERGED("t3", "t1", "main")), h.out.join("\n"));
  assert.deepEqual(h.driver.opens.map((o) => o.lane), ["t4"], "D starts; C does not");
  assert.deepEqual(h.calls.featureStart.map((c) => c.slug), ["t4-fx"]);
  assert.equal(laneRecord(env, "t3"), undefined, "C has no launch record: it was never started");
});

test("S2: pr-open, A's branch still exists but is not merged — C waits with the not-merged reason", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: LANES, config: PR_OPEN });
  makeBranch(env, "feat/t1-fx");
  laneReport(env, "t1");
  historyRecord(env, "t1");
  const { r, h } = await runWave(L, env);
  assert.equal(r.code, 0);
  assert.ok(h.out.includes(NOT_MERGED("t3", "t1", "main")), h.out.join("\n"));
  assert.deepEqual(h.driver.opens.map((o) => o.lane), ["t4"]);
});

test("S2: pr-open, A's branch is gone and the launcher never recorded a tip — a finish record alone does not meet the dependency", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: LANES, config: PR_OPEN });
  laneReport(env, "t1");
  historyRecord(env, "t1");
  const { r, h } = await runWave(L, env);
  assert.equal(r.code, 0);
  assert.ok(h.out.includes(NO_TIP("t3", "t1", "feat/t1-fx", "main")), h.out.join("\n"));
  assert.deepEqual(h.driver.opens.map((o) => o.lane), ["t4"], "D still starts");
});

test("S2: pr-open with knowledge local — the finish record is still required, and the merged check applies too", async () => {
  const L = await loadLaunch();
  const cfg = { artifacts: "local", knowledge: "local", waveDoneAt: "pr-open" };

  const merged = makeEnv({ lanes: LANES, config: cfg });
  makeBranch(merged, "feat/t1-fx", { merge: true });
  laneReport(merged, "t1");
  const a = await runWave(L, merged);
  assert.equal(a.r.code, 0);
  assert.ok(a.h.out.includes(NOT_FINISHED_LOCAL("t3", "t1")), `merged but no finish record:\n${a.h.out.join("\n")}`);
  assert.ok(!a.h.driver.opens.some((o) => o.lane === "t3"));

  const unmerged = makeEnv({ lanes: LANES, config: cfg });
  makeBranch(unmerged, "feat/t1-fx");
  laneReport(unmerged, "t1");
  historyRecord(unmerged, "t1");
  const b = await runWave(L, unmerged);
  assert.equal(b.r.code, 0);
  assert.ok(b.h.out.includes(NOT_MERGED("t3", "t1", "main")), `finish record but not merged:\n${b.h.out.join("\n")}`);
  assert.ok(!b.h.driver.opens.some((o) => o.lane === "t3"));
});

test("S3: after the pull request carrying A merges into main, a re-run starts C from main and does not start D again", async () => {
  const L = await loadLaunch();
  const { env, tip } = await shippedNotMerged(L, PR_OPEN);
  const first = await runWave(L, env);
  assert.ok(first.h.out.includes(NOT_MERGED("t3", "t1", "main")), first.h.out.join("\n"));
  assert.deepEqual(first.h.driver.opens.map((o) => o.lane), ["t4"]);

  mergeIntoMain(env, tip, "t1");
  const mainSha = gitOk(["rev-parse", "main"], env.primary);
  const { r, h } = await runWave(L, env);
  assert.equal(r.code, 0, h.out.join("\n"));
  assert.deepEqual(h.driver.opens.map((o) => o.lane), ["t3"], "C starts; D is not started a second time");
  assert.equal(h.calls.featureStart.length, 1);
  assert.equal(h.calls.featureStart[0].base, "main", "C starts from the ref wave 2 starts from");
  assert.equal(laneRecord(env, "t3").baseSha, mainSha, "C's prompt base is main after the merge");
  assert.ok(!h.out.some((l) => l.startsWith("waiting t3")), h.out.join("\n"));
  assert.ok(h.out.some((l) => l.startsWith("started t3 — window ")), h.out.join("\n"));
});

const MERGED_CONFIGS = [{}, { waveDoneAt: "merged" }, { waveDoneAt: "PR-OPEN" }];
const tag = (cfg) => JSON.stringify(cfg);

test("S4: merged mode — a shipped lane with a finish record meets the dependency even though its recorded tip is not in main", async () => {
  const L = await loadLaunch();
  for (const cfg of MERGED_CONFIGS) {
    const { env } = await shippedNotMerged(L, cfg);
    const { r, h } = await runWave(L, env);
    assert.equal(r.code, 0, `${tag(cfg)}: ${h.out.join("\n")}`);
    assert.deepEqual(h.driver.opens.map((o) => o.lane).sort(), ["t3", "t4"], `${tag(cfg)}: both wave-2 lanes start\n${h.out.join("\n")}`);
    assert.ok(!h.out.some((l) => l.startsWith("waiting ")), `${tag(cfg)}: nothing waits`);
  }
});

test("S4: merged mode — the E443b dependency reasons are unchanged (not an ancestor; gone without finish record; knowledge local)", async () => {
  const L = await loadLaunch();
  for (const cfg of MERGED_CONFIGS) {
    const notAncestor = makeEnv({ lanes: LANES, config: cfg });
    makeBranch(notAncestor, "feat/t1-fx");
    laneReport(notAncestor, "t1");
    const a = await runWave(L, notAncestor);
    assert.ok(a.h.out.includes(NOT_ANCESTOR("t3", "t1", "feat/t1-fx", "main")), `${tag(cfg)}:\n${a.h.out.join("\n")}`);
    assert.deepEqual(a.h.driver.opens.map((o) => o.lane), ["t4"]);

    const gone = makeEnv({ lanes: LANES, config: cfg });
    laneReport(gone, "t1");
    const b = await runWave(L, gone);
    assert.ok(b.h.out.includes(GONE_NO_RECORD("t3", "t1", "feat/t1-fx")), `${tag(cfg)}:\n${b.h.out.join("\n")}`);

    const merged = makeEnv({ lanes: LANES, config: cfg });
    makeBranch(merged, "feat/t1-fx", { merge: true });
    laneReport(merged, "t1");
    const c = await runWave(L, merged);
    assert.deepEqual(c.h.driver.opens.map((o) => o.lane).sort(), ["t3", "t4"], `${tag(cfg)}: merged branch meets it`);

    const local = makeEnv({ lanes: LANES, config: { ...cfg, artifacts: "local", knowledge: "local" } });
    makeBranch(local, "feat/t1-fx", { merge: true });
    laneReport(local, "t1");
    const d = await runWave(L, local);
    assert.ok(d.h.out.includes(NOT_FINISHED_LOCAL("t3", "t1")), `${tag(cfg)} knowledge local:\n${d.h.out.join("\n")}`);
    historyRecord(local, "t1");
    const e = await runWave(L, local);
    assert.ok(e.h.driver.opens.some((o) => o.lane === "t3"), `${tag(cfg)} knowledge local + finish record: C starts`);
  }
});
