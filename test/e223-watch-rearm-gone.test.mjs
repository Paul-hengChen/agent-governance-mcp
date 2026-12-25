import { test } from "node:test";
import assert from "node:assert/strict";
import * as path from "node:path";
import { createHash } from "node:crypto";

import {
  runLaneWatch,
  parseWatchBaseline,
  WATCH_EXIT_EXPIRED,
  WATCH_EXIT_USAGE,
} from "../dist/tools/lane-status.js";

function handoff(feature, over = {}) {
  return {
    active_feature: feature,
    status: "In_Progress",
    last_agent: "pm",
    next_role: "sr-engineer",
    hop_count: 1,
    review_round: 0,
    last_updated: "2026-09-27T00:00:00.000Z",
    pending_notes: [],
    completed_tasks: [],
    ...over,
  };
}

function stateLine(h) {
  const v = (x) => (x === null || x === undefined || String(x).trim() === "" ? "-" : String(x).trim().replace(/\s+/g, "_"));
  return [
    `feature=${v(h.active_feature)}`,
    `status=${v(h.status)}`,
    `last_agent=${v(h.last_agent)}`,
    `next_role=${v(h.next_role)}`,
    `hop=${v(h.hop_count)}`,
    `review_round=${v(h.review_round)}`,
  ].join(" ");
}

const fp = (line) => createHash("sha256").update(line, "utf8").digest("hex").slice(0, 12);
const FP = fp("closed lane, state no longer readable");

function mkWorld(entries, base = "/fake/agm-lanes") {
  const lanes = new Map();
  for (const [key, h] of entries) lanes.set(key, { ws: path.join(base, key), handoff: h });
  return { lanes, present: [...lanes.keys()] };
}

function providerFor(world) {
  return () => ({
    source: "lane-registry",
    degraded: false,
    lanes: world.present.map((k) => ({
      workspacePath: world.lanes.get(k).ws,
      branch: `feat/${k}`,
      activeFeature: null,
      status: null,
      hopCount: null,
      lastAgent: null,
      lastUpdated: null,
      readable: true,
    })),
  });
}

function readerFor(world) {
  return (ws) => {
    for (const l of world.lanes.values()) if (l.ws === ws) return l.handoff;
    return null;
  };
}

async function runWatch(argv, world) {
  const out = [];
  const err = [];
  let now = 1_000_000;
  const code = await runLaneWatch(argv, {
    laneListProvider: providerFor(world),
    handoffReader: readerFor(world),
    io: {
      out: (l) => out.push(l),
      err: (l) => err.push(l),
      now: () => now,
      sleep: async (ms) => {
        now += ms;
      },
    },
  });
  return { code, out, err };
}

const baselineOf = (cmd) => {
  const m = / --baseline (\S+)$/.exec(cmd);
  return m ? m[1] : null;
};

test("AC1 gone key on start in the default set", async () => {
  const a = handoff("e901-alpha");
  const b = handoff("e902-beta");
  const world = mkWorld([["alpha", a], ["beta", b]]);
  const r = await runWatch(["--watch", "--deadline", "1", "--baseline", `alpha=${fp(stateLine(a))},zeta=${FP}`], world);

  assert.notEqual(r.code, WATCH_EXIT_USAGE, `must not be a usage error:\n${r.err.join("\n")}`);
  assert.equal(r.code, WATCH_EXIT_EXPIRED);
  assert.deepEqual(r.err, [], "no usage/error message for a closed lane");
  assert.equal(r.out[0], "armed: watching 2 lane(s) — interval 30s, deadline 1 min");
  assert.deepEqual(r.out.slice(1, 4), [
    `[alpha] baseline: ${stateLine(a)}`,
    `[beta] baseline: ${stateLine(b)}`,
    "[zeta] gone",
  ]);
  assert.deepEqual(r.out.filter((l) => l.startsWith("[zeta]")), ["[zeta] gone"], "reported exactly once, at the start: a lane known only from --baseline is not watched");
  assert.deepEqual(
    r.out.slice(4).map((l) => l.split(" feature=")[0]),
    ["[alpha] at expiry:", "[beta] at expiry:", "expiring — re-arm", r.out.at(-1)],
    "[zeta] gone is the last start line; the lines at expiry name the watched lanes",
  );
});

test("AC2 gone ordering", async () => {
  const a = handoff("e901-alpha");
  const b = handoff("e902-beta");
  const world = mkWorld([["alpha", a], ["beta", b]]);
  const moved = handoff("e902-beta", { status: "PASS" });
  const value = [`zeta=${FP}`, `beta=${fp(stateLine(b))}`, `omega=${FP}`, `alpha=${fp(stateLine(a))}`, `kappa=${FP}`].join(",");
  world.lanes.get("beta").handoff = moved;
  const r = await runWatch(["--watch", "--deadline", "1", "--baseline", value], world);

  assert.equal(r.code, WATCH_EXIT_EXPIRED, r.err.join("\n"));
  assert.equal(r.out[0], "armed: watching 2 lane(s) — interval 30s, deadline 1 min");
  assert.deepEqual(r.out.slice(1, 6), [
    `[alpha] baseline: ${stateLine(a)}`,
    `[beta] changed since last watch: ${stateLine(moved)}`,
    "[zeta] gone",
    "[omega] gone",
    "[kappa] gone",
  ]);
  for (const k of ["zeta", "omega", "kappa"]) {
    assert.equal(r.out.filter((l) => l === `[${k}] gone`).length, 1, `${k} printed exactly once`);
  }
  assert.equal(r.out.filter((l) => l.endsWith(" gone")).length, 3, "no watched lane reported gone");
});

test("AC3 gone keys are not carried", async () => {
  const a = handoff("e901-alpha");
  const world = mkWorld([["alpha", a]]);
  const first = await runWatch(["--watch", "--deadline", "1", "--baseline", `alpha=${fp(stateLine(a))},zeta=${FP}`], world);
  assert.equal(first.code, WATCH_EXIT_EXPIRED, "reaches its deadline -> exit 3");
  const cmd = first.out.at(-1);
  assert.equal(cmd, `node scripts/lane-status.mjs --watch --deadline 1 --baseline alpha=${fp(stateLine(a))}`);
  assert.doesNotMatch(cmd, /zeta/, "gone key dropped from the re-arm --baseline (decision (e))");

  const again = await runWatch(["--watch", "--deadline", "1", "--baseline", baselineOf(cmd)], world);
  assert.equal(again.code, WATCH_EXIT_EXPIRED, again.err.join("\n"));
  assert.equal(again.out.filter((l) => l.includes("gone")).length, 0, again.out.join("\n"));
  assert.equal(again.out.filter((l) => l.includes("changed since last watch")).length, 0, again.out.join("\n"));
  assert.equal(again.out.at(-1), cmd, "an unchanged world re-arms with the same (valid) command");

  const empty = mkWorld([]);
  const allGone = await runWatch(["--watch", "--deadline", "1", "--baseline", `alpha=${FP},zeta=${FP}`], empty);
  assert.equal(allGone.code, WATCH_EXIT_EXPIRED, allGone.err.join("\n"));
  assert.deepEqual(allGone.out.slice(0, 3), [
    "armed: watching 0 lane(s) — interval 30s, deadline 1 min",
    "[alpha] gone",
    "[zeta] gone",
  ]);
  assert.equal(allGone.out.at(-1), "node scripts/lane-status.mjs --watch --deadline 1");
  assert.equal(baselineOf(allGone.out.at(-1)), null, "no --baseline flag at all");
  const next = await runWatch(["--watch", "--deadline", "1"], empty);
  assert.equal(next.code, WATCH_EXIT_EXPIRED);
  assert.equal(next.out.filter((l) => l.includes("gone")).length, 0);
});

test("AC4 --lanes unknown key stays a usage error", async () => {
  const a = handoff("e901-alpha");
  const b = handoff("e902-beta");
  const world = mkWorld([["alpha", a], ["beta", b]]);
  for (const value of [`zeta=${FP}`, `alpha=${fp(stateLine(a))},zeta=${FP}`, `alhpa=${fp(stateLine(a))}`]) {
    const r = await runWatch(["--watch", "--lanes", "a,b", "--deadline", "1", "--baseline", value], world);
    assert.equal(r.code, WATCH_EXIT_USAGE, `--lanes a,b --baseline ${value}`);
    assert.match(r.err[0], /^lane-status: /, "usage message on stderr");
    assert.deepEqual(r.out, [], "empty stdout — nothing armed");
  }
  const r = await runWatch(["--watch", "--lanes", "alpha,beta", "--deadline", "1", "--baseline", `zeta=${FP}`], world);
  assert.equal(r.code, WATCH_EXIT_USAGE);
  assert.match(r.err[0], /^lane-status: .*zeta/);
  assert.deepEqual(r.out, []);
  const ok = await runWatch(["--watch", "--lanes", "alpha,beta", "--deadline", "1", "--baseline", `alpha=${fp(stateLine(a))}`], world);
  assert.equal(ok.code, WATCH_EXIT_EXPIRED, ok.err.join("\n"));
});

test("parseWatchBaseline boundary inputs", () => {
  const keys = ["alpha"];
  const gone = { unknownIsGone: true };
  assert.equal(parseWatchBaseline(undefined, keys, gone).size, 0);
  assert.deepEqual([...parseWatchBaseline(`zeta=${FP},alpha=${FP},eta=${FP}`, keys, gone).keys()], ["zeta", "alpha", "eta"]);
  for (const bad of [
    "",
    ",",
    `zeta=${FP},zeta=${FP}`,
    `zeta=${FP.toUpperCase()}`,
    `zeta=${FP}0`,
    "zeta=",
    `=${FP}`,
    `ze ta;rm -rf /=${FP}x`,
    `${"z".repeat(10_000)}=nothex`,
  ]) {
    assert.throws(() => parseWatchBaseline(bad, keys, gone), `--baseline ${JSON.stringify(bad.slice(0, 40))} must throw`);
  }
  assert.throws(() => parseWatchBaseline(`zeta=${FP}`, keys), /names no watched lane/);
  assert.throws(() => parseWatchBaseline(`Alpha=${FP}`, keys), /names no watched lane/);
  assert.deepEqual([...parseWatchBaseline(`Alpha=${FP}`, keys, gone).keys()], ["Alpha"]);
});
