import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { createHash } from "node:crypto";

import { runLaneWatch, WATCH_EXIT_EXPIRED } from "../dist/tools/lane-status.js";

const START = Date.UTC(2026, 8, 27, 12, 0, 0);
const MINUTE = 60_000;
const EXPIRING = "expiring — re-arm";
const isoAt = (ms) => new Date(ms).toISOString();

function handoff(feature, over = {}) {
  return {
    active_feature: feature,
    status: "In_Progress",
    last_agent: "pm",
    next_role: "sr-engineer",
    hop_count: 1,
    review_round: 0,
    last_updated: isoAt(START - 10 * MINUTE),
    pending_notes: [],
    completed_tasks: [],
    ...over,
  };
}

function stateLine(h, prereview) {
  const v = (x) => (x === null || x === undefined || String(x).trim() === "" ? "-" : String(x).trim().replace(/\s+/g, "_"));
  const parts = [
    `feature=${v(h.active_feature)}`,
    `status=${v(h.status)}`,
    `last_agent=${v(h.last_agent)}`,
    `next_role=${v(h.next_role)}`,
    `hop=${v(h.hop_count)}`,
    `review_round=${v(h.review_round)}`,
  ];
  if (prereview !== undefined) parts.push(`cut_prereview=${prereview}`);
  return parts.join(" ");
}

const fp = (line) => createHash("sha256").update(line, "utf8").digest("hex").slice(0, 12);

function mkWorld(entries, base = "/fake/agm-lanes") {
  const world = { lanes: new Map(), present: new Set(), listFails: false };
  world.add = (key, h) => {
    world.lanes.set(key, { ws: path.join(base, key), handoff: h });
    world.present.add(key);
  };
  world.set = (key, over) => {
    const l = world.lanes.get(key);
    l.handoff = { ...l.handoff, ...over };
    return l.handoff;
  };
  for (const [key, h] of entries) world.add(key, h);
  return world;
}

async function runWatch(argv, world, steps = []) {
  const out = [];
  const err = [];
  const printed = [];
  let now = START;
  let sleeps = 0;
  let seen = 0;
  const code = await runLaneWatch(["--watch", "--interval", "30", ...argv], {
    laneListProvider: () => {
      if (world.listFails) throw new Error("git worktree list failed");
      return {
        source: "lane-registry",
        degraded: false,
        lanes: [...world.present].map((k) => ({
          workspacePath: world.lanes.get(k).ws,
          branch: `feat/${k}`,
          activeFeature: null,
          status: null,
          hopCount: null,
          lastAgent: null,
          lastUpdated: null,
          readable: true,
        })),
      };
    },
    handoffReader: (ws) => {
      const l = [...world.lanes.values()].find((x) => x.ws === ws);
      if (l.handoff instanceof Error) throw l.handoff;
      return l.handoff;
    },
    io: {
      out: (l) => out.push(l),
      err: (l) => err.push(l),
      now: () => now,
      sleep: async (ms) => {
        printed.push(out.slice(seen));
        seen = out.length;
        now += ms;
        if (steps[sleeps]) steps[sleeps](world);
        sleeps++;
      },
    },
  });
  const [start, ...readings] = printed;
  const end = out.slice(seen);
  assert.equal(code, WATCH_EXIT_EXPIRED, `the watch runs to its deadline:\n${err.join("\n")}`);
  assert.ok(readings.length >= steps.length, `every step got a reading: ${readings.length} reading(s), ${steps.length} step(s)`);
  return { out, err, start, readings, during: readings.flat(), end };
}

const minutesFor = (steps) => String(Math.ceil((steps.length + 1) / 2));

test("S1: an ordinary step of a lane's chain prints nothing — last_agent, next_role, hop, review_round, feature, a status other than Blocked, a new lane and a lane that is gone are all silent", async () => {
  const steps = [
    (w) => w.set("alpha", { last_agent: "qa-engineer" }),
    (w) => w.set("alpha", { next_role: "code-reviewer" }),
    (w) => w.set("alpha", { hop_count: 7 }),
    (w) => w.set("alpha", { review_round: 2 }),
    (w) => w.set("alpha", { active_feature: "e909-next" }),
    (w) => w.set("alpha", { status: "FAIL" }),
    (w) => w.set("alpha", { status: "PASS" }),
    (w) => w.set("beta", { status: "In_Progress", last_agent: "sr-engineer", hop_count: 5 }),
    (w) => w.add("gamma", handoff("e903-gamma")),
    (w) => w.present.delete("gamma"),
    (w) => w.present.add("gamma"),
  ];
  const world = () => mkWorld([["alpha", handoff("e901-alpha")], ["beta", handoff("e902-beta", { status: "Blocked" })]]);

  const all = await runWatch(["--deadline", minutesFor(steps)], world(), steps);
  assert.deepEqual(all.during, [], "a watch of every lane stays silent");

  const named = await runWatch(["--deadline", minutesFor(steps), "--lanes", "alpha,beta,gamma"], world(), steps);
  assert.deepEqual(named.during, [], "a watch of named lanes stays silent");
});

test("S2: a lane that becomes Blocked is printed once, and again only after another status", async () => {
  const world = mkWorld([
    ["alpha", handoff("e901-alpha")],
    ["beta", handoff("e902-beta", { status: "Blocked" })],
  ]);
  const steps = [
    (w) => w.set("alpha", { status: "Blocked" }),
    (w) => w.set("alpha", { hop_count: 2, last_agent: "qa-engineer" }),
    (w) => (w.listFails = true),
    (w) => (w.listFails = false),
    (w) => w.set("alpha", { status: "In_Progress" }),
    (w) => w.set("alpha", { status: "Blocked" }),
    (w) => w.add("gamma", handoff("e903-gamma", { status: "Blocked" })),
    (w) => w.present.delete("gamma"),
    (w) => w.present.add("gamma"),
  ];
  const r = await runWatch(["--deadline", minutesFor(steps)], world, steps);

  const first = handoff("e901-alpha", { status: "Blocked" });
  const second = handoff("e901-alpha", { status: "Blocked", hop_count: 2, last_agent: "qa-engineer" });
  const gamma = handoff("e903-gamma", { status: "Blocked" });
  assert.deepEqual(r.readings.slice(0, steps.length), [
    [`[alpha] blocked: ${stateLine(first)}`],
    [],
    [],
    [],
    [],
    [`[alpha] blocked: ${stateLine(second)}`],
    [`[gamma] blocked: ${stateLine(gamma)}`],
    [],
    [`[gamma] blocked: ${stateLine(gamma)}`],
  ], "one line per beginning; beta was Blocked at the start and is not printed again");
});

test("S3: a lane whose state can no longer be read is printed with the reason, a lane that has not written a state yet is not", async () => {
  const world = mkWorld([["alpha", handoff("e901-alpha")], ["beta", new Error("not written yet")]]);
  const steps = [
    (w) => (w.lanes.get("alpha").handoff = new Error("bad yaml at line 3\n  context line")),
    (w) => (w.lanes.get("alpha").handoff = new Error("bad yaml at line 9")),
    (w) => w.add("gamma", null),
    (w) => (w.lanes.get("gamma").handoff = handoff("e903-gamma")),
    (w) => (w.lanes.get("gamma").handoff = null),
    (w) => (w.lanes.get("alpha").handoff = handoff("e901-alpha")),
    (w) => (w.lanes.get("alpha").handoff = new Error("bad yaml at line 4")),
    (w) => w.present.delete("alpha"),
    (w) => w.present.add("alpha"),
  ];
  const r = await runWatch(["--deadline", minutesFor(steps)], world, steps);
  assert.deepEqual(r.readings.slice(0, steps.length), [
    ["[alpha] no longer readable: unreadable (handoff unparseable: bad yaml at line 3)"],
    [],
    [],
    [],
    ["[gamma] no longer readable: unreadable (handoff not found)"],
    [],
    ["[alpha] no longer readable: unreadable (handoff unparseable: bad yaml at line 4)"],
    [],
    [],
  ]);
});

test("S4: a lane that left the pm step while its cut never reached the mailbox is printed once; a sent cut and a watch without --mailbox-root print nothing", async (t) => {
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e719-s4-")));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const lanesDir = path.join(tmp, "lanes");
  const mbox = path.join(tmp, "mailbox");
  const features = {
    approved: "e911-approved",
    stepped: "e912-stepped",
    nobox: "e913-nobox",
    sent: "e914-sent",
    both: "e915-both",
    early: "e916-early",
    nospec: "e917-nospec",
    late: "e918-late",
  };
  for (const [lane, feature] of Object.entries(features)) {
    fs.mkdirSync(path.join(lanesDir, lane, "specs"), { recursive: true });
    if (lane !== "nospec") fs.writeFileSync(path.join(lanesDir, lane, "specs", `${feature}.md`), "# cut\n");
    if (lane === "nobox") continue;
    fs.mkdirSync(path.join(mbox, lane), { recursive: true });
    const type = lane === "sent" ? "proposal" : "question";
    fs.writeFileSync(
      path.join(mbox, lane, "to-integrator.md"),
      `--- msg\nseq: 1\nfrom: ${lane}\ntype: ${type}\nre: ${feature.slice(0, 4).toUpperCase()} PM cut pre-review\n---\nx\n`,
    );
  }
  const start = (lane) => handoff(features[lane]);
  const mkLanes = () =>
    mkWorld(
      ["approved", "stepped", "nobox", "sent", "both", "nospec"]
        .map((lane) => [lane, start(lane)])
        .concat([["early", handoff(features.early, { last_agent: "architect" })]]),
      lanesDir,
    );
  const everyLane = ["approved", "stepped", "nobox", "sent", "both", "nospec"];
  const steps = [
    (w) => everyLane.forEach((l) => w.set(l, { hop_count: 2, next_role: "pm", cut_approved: false })),
    (w) => {
      w.set("approved", { cut_approved: true });
      w.set("stepped", { last_agent: "qa-engineer" });
      w.set("nobox", { cut_approved: true });
      w.set("sent", { cut_approved: true });
      w.set("nospec", { cut_approved: true });
    },
    (w) => {
      w.set("approved", { last_agent: "qa-engineer" });
      w.set("stepped", { cut_approved: true });
      w.set("nobox", { last_agent: "architect" });
      w.set("sent", { last_agent: "qa-engineer" });
      w.set("nospec", { last_agent: "qa-engineer" });
    },
    (w) => w.set("both", { last_agent: "qa-engineer", status: "Blocked" }),
    (w) => w.add("late", handoff(features.late, { last_agent: "qa-engineer" })),
  ];

  const r = await runWatch(["--deadline", minutesFor(steps), "--mailbox-root", mbox], mkLanes(), steps);
  const pmStep = (lane, over = {}) => handoff(features[lane], { hop_count: 2, next_role: "pm", ...over });
  const both = stateLine(pmStep("both", { last_agent: "qa-engineer", status: "Blocked" }), "missing");
  assert.ok(r.start.includes(`[approved] baseline: ${stateLine(start("approved"), "missing")}`), r.start.join("\n"));
  assert.ok(r.start.includes(`[nobox] baseline: ${stateLine(start("nobox"), "no-mailbox")}`), r.start.join("\n"));
  assert.deepEqual(r.readings.slice(0, steps.length), [
    [],
    [
      `[approved] cut not in the mailbox: ${stateLine(pmStep("approved"), "missing")}`,
      `[stepped] cut not in the mailbox: ${stateLine(pmStep("stepped", { last_agent: "qa-engineer" }), "missing")}`,
      `[nobox] cut not in the mailbox: ${stateLine(pmStep("nobox"), "no-mailbox")}`,
    ],
    [],
    [`[both] blocked: ${both}`, `[both] cut not in the mailbox: ${both}`],
    [`[late] cut not in the mailbox: ${stateLine(handoff(features.late, { last_agent: "qa-engineer" }), "missing")}`],
  ]);

  const plain = await runWatch(["--deadline", minutesFor(steps)], mkLanes(), steps);
  assert.deepEqual(
    plain.during,
    [`[both] blocked: ${stateLine(pmStep("both", { last_agent: "qa-engineer", status: "Blocked" }))}`],
    "without --mailbox-root the watch knows nothing of the cut",
  );
});

test("S5: at expiry the status watch lists every lane, with the whole minutes since its last state write when it has one", async () => {
  const deadline = START + MINUTE;
  const alpha = handoff("e901-alpha", { last_updated: isoAt(deadline - 130 * MINUTE - 40_000) });
  const world = mkWorld([["alpha", alpha], ["beta", new Error("bad yaml at line 3")]]);
  const r = await runWatch(["--deadline", "1", "--lanes", "alpha,beta,gamma"], world);
  const unreadable = "unreadable (handoff unparseable: bad yaml at line 3)";
  assert.deepEqual(r.start, [
    "armed: watching 3 lane(s) — interval 30s, deadline 1 min",
    `[alpha] baseline: ${stateLine(alpha)}`,
    `[beta] baseline: ${unreadable}`,
    "[gamma] gone",
  ]);
  assert.deepEqual(r.during, []);
  assert.deepEqual(r.end.slice(0, -2).sort(), [
    `[alpha] at expiry: ${stateLine(alpha)} — last state write 130 min ago`,
    `[beta] at expiry: ${unreadable}`,
    "[gamma] at expiry: gone",
  ]);
  assert.deepEqual(r.end.slice(-2), [
    EXPIRING,
    `node scripts/lane-status.mjs --watch --lanes alpha,beta,gamma --deadline 1 --baseline alpha=${fp(stateLine(alpha))},beta=${fp(unreadable)},gamma=${fp("gone")}`,
  ]);

  const times = mkWorld([
    ["noted", handoff("e904-noted", { last_updated: isoAt(deadline - 90 * MINUTE) })],
    ["words", handoff("e905-words", { last_updated: "yesterday, about noon" })],
    ["absent", handoff("e906-absent", { last_updated: undefined })],
    ["ahead", handoff("e907-ahead", { last_updated: isoAt(deadline + 5 * MINUTE) })],
  ]);
  const e = await runWatch(["--deadline", "1"], times, [
    (w) => w.set("noted", { last_updated: isoAt(deadline - 3 * MINUTE), pending_notes: ["a write that moves no watched field"] }),
  ]);
  assert.deepEqual(e.during, []);
  assert.deepEqual(e.end.slice(0, -2).sort(), [
    `[absent] at expiry: ${stateLine(handoff("e906-absent"))}`,
    `[ahead] at expiry: ${stateLine(handoff("e907-ahead"))} — last state write 0 min ago`,
    `[noted] at expiry: ${stateLine(handoff("e904-noted"))} — last state write 3 min ago`,
    `[words] at expiry: ${stateLine(handoff("e905-words"))}`,
  ], "the last reading counts; a last_updated that is no time gives no minutes, one ahead of the clock gives 0");
});

test("S14: a lane that goes away under a watch of every lane is listed as gone at expiry, and the re-arm command names only the lane that is still there", async () => {
  const beta = handoff("e902-beta");
  const world = mkWorld([["alpha", handoff("e901-alpha")], ["beta", beta]]);
  const steps = [() => {}, (w) => w.present.delete("alpha"), () => {}];
  const r = await runWatch(["--deadline", "2"], world, steps);
  assert.deepEqual(r.during, []);
  assert.deepEqual(r.end.slice(0, -2).sort(), [
    "[alpha] at expiry: gone",
    `[beta] at expiry: ${stateLine(beta)} — last state write 12 min ago`,
  ]);
  assert.deepEqual(r.end.slice(-2), [
    EXPIRING,
    `node scripts/lane-status.mjs --watch --deadline 2 --baseline beta=${fp(stateLine(beta))}`,
  ]);
});
