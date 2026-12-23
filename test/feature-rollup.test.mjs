import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import {
  computeFeatureRollup,
  renderRollupReport,
  localFallbackLaneList,
} from "../dist/tools/feature-rollup.js";
import { HOP_CAP_EXPORTED } from "../dist/tools/transitions.js";
import { writeHandoffState } from "../dist/tools/handoff.js";
import { resetSession } from "../dist/guards/session.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function mkRealLane({ activeFeature, hopCount, completedTasks = [] }) {
  const ws = mkWorkspace();
  resetSession();
  await writeHandoffState({
    workspacePath: ws,
    activeFeature,
    status: "In_Progress",
    completedTasks,
    pendingNotes: [],
    hopCount,
    lastAgent: "sr-engineer",
  });
  return ws;
}

function providerFor(lanes, opts = {}) {
  return (_repoRoot) => ({
    source: opts.source ?? "local-fallback",
    lanes,
    degraded: opts.degraded ?? false,
    ...(opts.degradedReason ? { degradedReason: opts.degradedReason } : {}),
  });
}

test("AC2: localFallbackLaneList is exported and is the documented default provider", () => {
  assert.equal(typeof localFallbackLaneList, "function");
  assert.equal(typeof computeFeatureRollup, "function");
  assert.equal(typeof renderRollupReport, "function");
});

test("AC2: a substitute LaneListProvider works with the SAME computeFeatureRollup call site (zero call-site change)", async () => {
  const ws = await mkRealLane({ activeFeature: "seam-feature", hopCount: 2 });

  const laneInfo = {
    workspacePath: ws,
    activeFeature: "seam-feature",
    status: "In_Progress",
    hopCount: 2,
    lastAgent: "sr-engineer",
    lastUpdated: new Date().toISOString(),
    readable: true,
  };

  const localFallbackShaped = providerFor([laneInfo], { source: "local-fallback" });
  const laneRegistryShaped = providerFor([laneInfo], { source: "lane-registry" });

  const reportA = computeFeatureRollup("seam-feature", { laneListProvider: localFallbackShaped });
  const reportB = computeFeatureRollup("seam-feature", { laneListProvider: laneRegistryShaped });

  assert.equal(reportA.totals.hopCount, 2);
  assert.equal(reportB.totals.hopCount, 2);
  assert.deepEqual(reportA.totals, reportB.totals);
  assert.deepEqual(reportA.capComparison, reportB.capComparison);
});

test("AC3: sums matching lanes' hop_count and compares against the imported HOP_CAP_EXPORTED, never a bare 10", async () => {
  assert.equal(typeof HOP_CAP_EXPORTED, "number");

  const hopA = HOP_CAP_EXPORTED - 3;
  const hopB = 5;
  const wsA = await mkRealLane({ activeFeature: "cap-feature", hopCount: hopA, completedTasks: ["T-1"] });
  const wsB = await mkRealLane({ activeFeature: "cap-feature", hopCount: hopB, completedTasks: ["T-2", "T-3"] });

  const provider = providerFor([
    { workspacePath: wsA, activeFeature: "cap-feature", status: "In_Progress", hopCount: hopA, lastAgent: null, lastUpdated: null, readable: true },
    { workspacePath: wsB, activeFeature: "cap-feature", status: "In_Progress", hopCount: hopB, lastAgent: null, lastUpdated: null, readable: true },
  ]);

  const report = computeFeatureRollup("cap-feature", { laneListProvider: provider });

  assert.equal(report.totals.hopCount, hopA + hopB);
  assert.equal(report.totals.ticketCount, 3);
  assert.equal(report.capComparison.hopCap, HOP_CAP_EXPORTED);
  assert.equal(report.capComparison.totalHop, hopA + hopB);
  assert.equal(report.capComparison.overCapBy, Math.max(0, hopA + hopB - HOP_CAP_EXPORTED));
  assert.ok(report.capComparison.overCapBy > 0, "fixture is constructed to land over cap");
});

test("round-1 regression PIN: lanes belonging to OTHER features never enter totals/capComparison (healthy no-banner path)", async () => {
  const wsMatch = await mkRealLane({ activeFeature: "rollup-target", hopCount: 4, completedTasks: ["T-1"] });
  const wsOther1 = await mkRealLane({ activeFeature: "unrelated-feature-1", hopCount: 99 });
  const wsOther2 = await mkRealLane({ activeFeature: "unrelated-feature-2", hopCount: 99 });

  const provider = providerFor([
    { workspacePath: wsMatch, activeFeature: "rollup-target", status: "In_Progress", hopCount: 4, lastAgent: null, lastUpdated: null, readable: true },
    { workspacePath: wsOther1, activeFeature: "unrelated-feature-1", status: "In_Progress", hopCount: 99, lastAgent: null, lastUpdated: null, readable: true },
    { workspacePath: wsOther2, activeFeature: "unrelated-feature-2", status: "PASS", hopCount: 99, lastAgent: null, lastUpdated: null, readable: true },
  ]);

  const report = computeFeatureRollup("rollup-target", { laneListProvider: provider });

  assert.equal(report.totals.hopCount, 4);
  assert.equal(report.capComparison.overCapBy, 0);
  assert.equal(report.capComparison.anySingleLaneReportsOverCap, false);

  assert.equal(report.degraded, false);
  assert.equal(report.degradedReason, undefined);

  assert.equal(report.lanes.length, 3);

  const rendered = renderRollupReport(report);
  const lines = rendered.split("\n");
  assert.notEqual(lines[0], "ROLL-UP INCOMPLETE", "no banner on the healthy matching-lane path");
  assert.ok(!rendered.startsWith("ROLL-UP INCOMPLETE"));
  assert.match(rendered, /Totals — hop: 4 \(cap/);
  assert.doesNotMatch(rendered, /Totals — hop: 202/, "must never print the whole-repo (4+99+99) sum");
});

test("AC4: an unreadable lane is carried with readable:false / hopCount:null (never dropped, never zero-filled), and degrades the report", async () => {
  const wsMatch = await mkRealLane({ activeFeature: "unread-feature", hopCount: 4, completedTasks: ["T-1"] });

  const unreadableLane = {
    workspacePath: path.join(os.tmpdir(), "twfr-does-not-exist"),
    activeFeature: null,
    status: null,
    hopCount: null,
    lastAgent: null,
    lastUpdated: null,
    readable: false,
    error: "no .current/handoff.md found for this worktree",
  };

  const provider = providerFor([
    { workspacePath: wsMatch, activeFeature: "unread-feature", status: "In_Progress", hopCount: 4, lastAgent: null, lastUpdated: null, readable: true },
    unreadableLane,
  ]);

  const report = computeFeatureRollup("unread-feature", { laneListProvider: provider });

  assert.equal(report.lanes.length, 2);
  const carried = report.lanes.find((l) => l.workspacePath === unreadableLane.workspacePath);
  assert.ok(carried, "unreadable lane must still appear in report.lanes");

  assert.equal(carried.hopCount, null);
  assert.equal(carried.readable, false);

  assert.equal(report.totals.hopCount, 4);

  assert.equal(report.degraded, true);
  assert.ok(report.degradedReason && report.degradedReason.length > 0);

  const rendered = renderRollupReport(report);
  assert.ok(rendered.startsWith("ROLL-UP INCOMPLETE"));
});

test("AC4: an unreadable lane provided already-flagged unreadable by the provider is also carried, never dropped", async () => {
  const provider = providerFor([
    {
      workspacePath: "/nonexistent/lane/path",
      activeFeature: "unread-feature-2",
      status: null,
      hopCount: null,
      lastAgent: null,
      lastUpdated: null,
      readable: false,
      error: "synthetic: provider itself reports unreadable",
    },
  ]);

  const report = computeFeatureRollup("unread-feature-2", { laneListProvider: provider });

  assert.equal(report.lanes.length, 1);
  assert.equal(report.lanes[0].readable, false);
  assert.equal(report.lanes[0].hopCount, null);
  assert.equal(report.degraded, true);
});

test("AC5: banner leads the output (line index 0) when zero lanes match the requested feature", async () => {
  const wsA = await mkRealLane({ activeFeature: "feature-a", hopCount: 3 });
  const wsB = await mkRealLane({ activeFeature: "feature-b", hopCount: 5 });

  const provider = providerFor([
    { workspacePath: wsA, activeFeature: "feature-a", status: "In_Progress", hopCount: 3, lastAgent: null, lastUpdated: null, readable: true },
    { workspacePath: wsB, activeFeature: "feature-b", status: "In_Progress", hopCount: 5, lastAgent: null, lastUpdated: null, readable: true },
  ]);

  const report = computeFeatureRollup("feature-z-nobody-matches", { laneListProvider: provider });

  assert.equal(report.degraded, true);
  assert.match(report.degradedReason ?? "", /no lane reports active_feature/);
  assert.equal(report.totals.hopCount, 0);

  const rendered = renderRollupReport(report);
  const lines = rendered.split("\n");
  assert.ok(lines[0].startsWith("ROLL-UP INCOMPLETE"), `expected banner at line 0, got: ${lines[0]}`);
  assert.match(rendered, /feature-a/);
  assert.match(rendered, /feature-b/);
});

test("AC5: banner leads the output (line index 0) when a readable lane has no active_feature recorded (unattributable)", async () => {
  const wsMatch = await mkRealLane({ activeFeature: "attrib-feature", hopCount: 4 });
  const wsUnattributed = await mkRealLane({ activeFeature: "whatever-was-on-disk", hopCount: 7 });

  const provider = providerFor([
    { workspacePath: wsMatch, activeFeature: "attrib-feature", status: "In_Progress", hopCount: 4, lastAgent: null, lastUpdated: null, readable: true },
    { workspacePath: wsUnattributed, activeFeature: null, status: "In_Progress", hopCount: 7, lastAgent: null, lastUpdated: null, readable: true },
  ]);

  const report = computeFeatureRollup("attrib-feature", { laneListProvider: provider });

  assert.equal(report.degraded, true);
  assert.match(report.degradedReason ?? "", /cannot be attributed/);

  const rendered = renderRollupReport(report);
  const lines = rendered.split("\n");
  assert.ok(lines[0].startsWith("ROLL-UP INCOMPLETE"), `expected banner at line 0, got: ${lines[0]}`);

  assert.equal(report.totals.hopCount, 4);
});

test("AC5 (spec proof, literal): a real `git worktree list` failure (non-git directory) degrades localFallbackLaneList honestly, and computeFeatureRollup/renderRollupReport surface the banner", () => {
  const nonGitDir = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-nogit-"));

  const laneListResult = localFallbackLaneList(nonGitDir);
  assert.equal(laneListResult.degraded, true);
  assert.match(laneListResult.degradedReason ?? "", /git worktree list failed/);
  assert.deepEqual(laneListResult.lanes, []);

  const report = computeFeatureRollup("whatever-feature", { repoRoot: nonGitDir });
  assert.equal(report.degraded, true);

  const rendered = renderRollupReport(report);
  const lines = rendered.split("\n");
  assert.ok(lines[0].startsWith("ROLL-UP INCOMPLETE"), `expected banner at line 0, got: ${lines[0]}`);
  assert.equal(lines[0].indexOf("ROLL-UP INCOMPLETE"), 0);
});

test("AC5: no bare numeric total line prints without the banner across every degraded fixture in this file", async () => {
  const wsMatch = await mkRealLane({ activeFeature: "combo-feature", hopCount: 2 });

  const provider = providerFor([
    { workspacePath: "/nonexistent/combo/lane", activeFeature: null, status: null, hopCount: null, lastAgent: null, lastUpdated: null, readable: false, error: "synthetic" },
    { workspacePath: wsMatch, activeFeature: null, status: "In_Progress", hopCount: 2, lastAgent: null, lastUpdated: null, readable: true },
  ]);

  const report = computeFeatureRollup("combo-feature", { laneListProvider: provider });
  assert.equal(report.degraded, true);

  const rendered = renderRollupReport(report);
  const lines = rendered.split("\n");
  assert.ok(lines[0].startsWith("ROLL-UP INCOMPLETE"));

  const totalsIdx = lines.findIndex((l) => l.startsWith("Totals —"));
  assert.ok(totalsIdx > 0, "a Totals line should still be present, just preceded by the banner");
});

function fakeGitCat(content) {
  const binDir = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-fakegit-"));
  const dataPath = path.join(binDir, "porcelain.txt");
  fs.writeFileSync(dataPath, content);
  fs.writeFileSync(path.join(binDir, "git"), `#!/bin/sh\ncat "${dataPath}"\n`, { mode: 0o755 });
  return binDir;
}

function withPath(binDir, fn) {
  const orig = process.env.PATH;
  process.env.PATH = `${binDir}${path.delimiter}${orig}`;
  try {
    return fn();
  } finally {
    process.env.PATH = orig;
  }
}

test("AC5 (E132): computeFeatureRollup prefers the provider's completedTasks over a second parseHandoff read — proven by deleting the on-disk handoff after the provider is built, so a stray re-read surfaces loudly instead of silently succeeding", async () => {
  const ws = await mkRealLane({ activeFeature: "ac5-feature", hopCount: 3, completedTasks: ["ON-DISK-1", "ON-DISK-2"] });

  const provider = providerFor([
    {
      workspacePath: ws,
      activeFeature: "ac5-feature",
      status: "In_Progress",
      hopCount: 3,
      lastAgent: null,
      lastUpdated: null,
      readable: true,
      completedTasks: ["PROVIDER-1"],
    },
  ]);

  fs.rmSync(resolveCurrentLanePaths(ws).handoffPath);

  const report = computeFeatureRollup("ac5-feature", { laneListProvider: provider });

  assert.equal(report.lanes.length, 1);
  assert.equal(
    report.lanes[0].readable,
    true,
    "must stay readable — proves no second parseHandoff attempt was made against the now-deleted file",
  );
  assert.deepEqual(
    report.lanes[0].ticketsCompleted,
    ["PROVIDER-1"],
    "must use the provider's completedTasks verbatim, not a (failed) re-read",
  );
  assert.equal(report.totals.ticketCount, 1);
  assert.equal(report.degraded, false, "a provider-populated lane must never trigger the unreadable-lane degrade path");
});

test("AC6 (E132): a lane whose featureHistory includes featureId but whose CURRENT active_feature differs is excluded from totals/capComparison, sets degraded:true with a stated reason, and renderRollupReport prints a note line naming the count (also covers gap-11's positive control)", async () => {
  const wsMatch = await mkRealLane({ activeFeature: "ac6-feature", hopCount: 4, completedTasks: ["T-1"] });
  const wsMovedOn = await mkRealLane({ activeFeature: "later-feature", hopCount: 99, completedTasks: ["SHOULD-NOT-COUNT-1", "SHOULD-NOT-COUNT-2"] });

  const provider = providerFor([
    { workspacePath: wsMatch, activeFeature: "ac6-feature", status: "In_Progress", hopCount: 4, lastAgent: null, lastUpdated: null, readable: true, completedTasks: ["T-1"] },
    {
      workspacePath: wsMovedOn,
      activeFeature: "later-feature",
      status: "PASS",
      hopCount: 99,
      lastAgent: null,
      lastUpdated: null,
      readable: true,
      completedTasks: ["SHOULD-NOT-COUNT-1", "SHOULD-NOT-COUNT-2"],
      featureHistory: ["ac6-feature"],
    },
  ]);

  const report = computeFeatureRollup("ac6-feature", { laneListProvider: provider });

  assert.equal(report.totals.hopCount, 4);
  assert.equal(report.totals.ticketCount, 1);

  assert.equal(report.degraded, true);
  assert.match(report.degradedReason ?? "", /1 lane\(s\) previously worked "ac6-feature"/);

  const rendered = renderRollupReport(report);
  assert.match(rendered, /note: 1 lane\(s\) previously worked "ac6-feature" per featureHistory but have since moved/);
  assert.match(rendered, new RegExp(wsMovedOn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

test("gap-1 (C1, two-sided): localFallbackLaneList's git failure never prints to the real process stderr, AND the diagnostic still reaches degradedReason", () => {
  const nonGitDir = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-c1-"));

  const chunks = [];
  const originalWrite = process.stderr.write.bind(process.stderr);
  process.stderr.write = (chunk, ...rest) => {
    chunks.push(typeof chunk === "string" ? chunk : chunk.toString("utf-8"));
    return originalWrite(chunk, ...rest);
  };

  let result;
  try {
    result = localFallbackLaneList(nonGitDir);
  } finally {
    process.stderr.write = originalWrite;
  }

  const capturedStderr = chunks.join("");
  assert.doesNotMatch(capturedStderr, /fatal:/, "git's stderr must not be inherited onto the process's own stderr");

  assert.match(
    result.degradedReason ?? "",
    /fatal:|not a git repository/i,
    "the git error detail must still reach degradedReason",
  );
  assert.equal(result.degraded, true);
  assert.deepEqual(result.lanes, []);
});

test("gap-2 (C2): CRLF-terminated porcelain output produces the SAME lane set as the LF fixture — only the line ending differs", () => {
  const wsA = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-crlf-a-"));
  const wsB = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-crlf-b-"));

  const lf = `worktree ${wsA}\nHEAD ${"a".repeat(40)}\nbranch refs/heads/main\n\nworktree ${wsB}\nHEAD ${"b".repeat(40)}\nbranch refs/heads/feature-x\n`;
  const crlf = lf.replace(/\n/g, "\r\n");

  const lfResult = withPath(fakeGitCat(lf), () => localFallbackLaneList(process.cwd()));
  const crlfResult = withPath(fakeGitCat(crlf), () => localFallbackLaneList(process.cwd()));

  const strip = (r) => r.lanes.map((l) => ({ workspacePath: l.workspacePath, branch: l.branch }));
  assert.deepEqual(
    strip(crlfResult),
    strip(lfResult),
    "CRLF input must survive with the same worktrees and the same per-block branch attribution as the LF fixture",
  );
  assert.equal(crlfResult.lanes.length, 2);
});

test("gap-3 & gap-10 (C3, refined + adversarial): an UNREADABLE lane whose featureHistory would otherwise match reports the read-failure reason (never the 'moved on' note), even alongside a readable MATCHING lane — and degraded stays true", async () => {
  const wsMatch = await mkRealLane({ activeFeature: "c3-feature", hopCount: 2, completedTasks: ["T-1"] });

  const provider = providerFor([
    { workspacePath: wsMatch, activeFeature: "c3-feature", status: "In_Progress", hopCount: 2, lastAgent: null, lastUpdated: null, readable: true, completedTasks: ["T-1"] },
    {
      workspacePath: "/nonexistent/c3-unreadable-lane",
      activeFeature: "later-feature",
      status: null,
      hopCount: null,
      lastAgent: null,
      lastUpdated: null,
      readable: false,
      error: "synthetic: unreadable",
      featureHistory: ["c3-feature"],
    },
  ]);

  const report = computeFeatureRollup("c3-feature", { laneListProvider: provider });

  assert.equal(report.degraded, true);

  assert.doesNotMatch(report.degradedReason ?? "", /previously worked/);
  assert.match(report.degradedReason ?? "", /could not be read\/parsed/);

  const rendered = renderRollupReport(report);
  assert.doesNotMatch(
    rendered,
    /previously worked "c3-feature"/,
    "an unreadable lane must never be credited with a historical-only-match note",
  );

  assert.equal(report.totals.hopCount, 2);
  assert.equal(report.totals.ticketCount, 1);
});

test("gap-5: branch is extracted from 'branch refs/heads/<name>', stripped of the prefix, null for a detached worktree, and attributed to the RIGHT worktree across multiple blocks", () => {
  const wsMain = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-branch-main-"));
  const wsFeature = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-branch-feat-"));
  const wsDetached = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-branch-detached-"));

  const porcelain =
    `worktree ${wsMain}\nHEAD ${"1".repeat(40)}\nbranch refs/heads/main\n\n` +
    `worktree ${wsFeature}\nHEAD ${"2".repeat(40)}\nbranch refs/heads/feature/deep-name\n\n` +
    `worktree ${wsDetached}\nHEAD ${"3".repeat(40)}\ndetached\n`;

  const result = withPath(fakeGitCat(porcelain), () => localFallbackLaneList(process.cwd()));

  const byPath = Object.fromEntries(result.lanes.map((l) => [l.workspacePath, l.branch]));
  assert.equal(byPath[wsMain], "main");
  assert.equal(byPath[wsFeature], "feature/deep-name");
  assert.equal(byPath[wsDetached], null);
});

test("gap-8 (C2's flush() rewrite): two 'worktree ' lines with no blank-line separator still yield TWO lanes, the first appearing exactly once (defensive flush, not a silent drop)", () => {
  const wsA = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-flush-a-"));
  const wsB = fs.mkdtempSync(path.join(os.tmpdir(), "twfr-flush-b-"));

  const porcelain = `worktree ${wsA}\nHEAD ${"a".repeat(40)}\nbranch refs/heads/main\nworktree ${wsB}\nHEAD ${"b".repeat(40)}\nbranch refs/heads/feature-x\n`;

  const result = withPath(fakeGitCat(porcelain), () => localFallbackLaneList(process.cwd()));

  const paths = result.lanes.map((l) => l.workspacePath);
  assert.equal(paths.filter((p) => p === wsA).length, 1, "the first lane must appear exactly once — never dropped, never duplicated");
  assert.equal(result.lanes.length, 2);
  const byPath = Object.fromEntries(result.lanes.map((l) => [l.workspacePath, l.branch]));
  assert.equal(byPath[wsA], "main");
  assert.equal(byPath[wsB], "feature-x");
});

test("gap-9: porcelain terminal shapes — no trailing newline, fully empty output, and a single-worktree output", async () => {
  const wsOnly = await mkRealLane({ activeFeature: "gap9-a", hopCount: 0 });
  const noTrailing = `worktree ${wsOnly}\nHEAD ${"1".repeat(40)}\nbranch refs/heads/main`;
  const resultNoTrailing = withPath(fakeGitCat(noTrailing), () => localFallbackLaneList(process.cwd()));
  assert.equal(resultNoTrailing.lanes.length, 1);
  assert.equal(resultNoTrailing.lanes[0].workspacePath, wsOnly);
  assert.equal(resultNoTrailing.lanes[0].readable, true);
  assert.equal(resultNoTrailing.degraded, true);
  assert.match(resultNoTrailing.degradedReason ?? "", /only one worktree found/);

  const resultEmpty = withPath(fakeGitCat(""), () => localFallbackLaneList(process.cwd()));
  assert.deepEqual(resultEmpty.lanes, []);
  assert.equal(resultEmpty.degraded, true);
  assert.match(resultEmpty.degradedReason ?? "", /returned no worktrees/);

  const wsOnly2 = await mkRealLane({ activeFeature: "gap9-c", hopCount: 0 });
  const singleWithTrailing = `worktree ${wsOnly2}\nHEAD ${"2".repeat(40)}\nbranch refs/heads/main\n`;
  const resultSingle = withPath(fakeGitCat(singleWithTrailing), () => localFallbackLaneList(process.cwd()));
  assert.equal(resultSingle.lanes.length, 1);
  assert.equal(resultSingle.lanes[0].readable, true);
  assert.equal(resultSingle.degraded, true);
  assert.match(resultSingle.degradedReason ?? "", /only one worktree found/);
});

test("gap-12 (Q2, predicate parity): one fixture driven through BOTH computeFeatureRollup's degrade predicate and renderRollupReport's note predicate agree on the historical-only-match count", async () => {
  const wsMatch = await mkRealLane({ activeFeature: "parity-feature", hopCount: 1, completedTasks: ["T-1"] });
  const wsMovedOn = await mkRealLane({ activeFeature: "moved-on", hopCount: 1 });
  const wsUnrelated = await mkRealLane({ activeFeature: "totally-unrelated", hopCount: 1 });

  const provider = providerFor([
    { workspacePath: wsMatch, activeFeature: "parity-feature", status: "In_Progress", hopCount: 1, lastAgent: null, lastUpdated: null, readable: true, completedTasks: ["T-1"] },
    { workspacePath: wsMovedOn, activeFeature: "moved-on", status: "In_Progress", hopCount: 1, lastAgent: null, lastUpdated: null, readable: true, featureHistory: ["parity-feature"] },
    { workspacePath: wsUnrelated, activeFeature: "totally-unrelated", status: "In_Progress", hopCount: 1, lastAgent: null, lastUpdated: null, readable: true },
  ]);

  const report = computeFeatureRollup("parity-feature", { laneListProvider: provider });
  const rendered = renderRollupReport(report);

  assert.equal(report.degraded, true);
  assert.match(report.degradedReason ?? "", /1 lane\(s\) previously worked "parity-feature"/);

  const noteMatch = rendered.match(/note: (\d+) lane\(s\) previously worked "parity-feature"/);
  assert.ok(noteMatch, "expected the historical-only-match note line to be present");
  const reasonCountMatch = (report.degradedReason ?? "").match(/^(\d+) lane\(s\) previously worked/);
  assert.ok(reasonCountMatch);
  assert.equal(
    noteMatch[1],
    reasonCountMatch[1],
    "computeFeatureRollup's degradedReason count and renderRollupReport's note count must agree (predicate parity)",
  );
});
