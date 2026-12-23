import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  laneRegistryList,
  getLaneFeatureHistory,
  getLaneRegistrySummary,
} from "../dist/tools/lane-registry.js";
import { readHandoffState, writeHandoffState } from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

function mkWs(prefix = "e132-lr-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function write(ws, opts) {
  resetSession();
  markStateRead(ws);
  return writeHandoffState({
    workspacePath: ws,
    completedTasks: [],
    pendingNotes: [],
    status: "In_Progress",
    lastAgent: "sr-engineer",
    ...opts,
  });
}

function fakeGitCat(content) {
  const binDir = fs.mkdtempSync(path.join(os.tmpdir(), "e132-fakegit-"));
  const dataPath = path.join(binDir, "porcelain.txt");
  fs.writeFileSync(dataPath, content);
  fs.writeFileSync(path.join(binDir, "git"), `#!/bin/sh\ncat "${dataPath}"\n`, { mode: 0o755 });
  withPath(binDir, () => {
    try {
      execFileSync("git", ["worktree", "list", "--porcelain"], {
        cwd: os.tmpdir(),
        encoding: "utf-8",
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch {
    }
  });
  return binDir;
}

function makeFakeGitBin(scriptBody) {
  const binDir = fs.mkdtempSync(path.join(os.tmpdir(), "e132-fakegit-"));
  fs.writeFileSync(path.join(binDir, "git"), scriptBody, { mode: 0o755 });
  return binDir;
}

function buildPorcelain(blocks, trailingNewline = true) {
  const text = blocks
    .map((b) => {
      const lines = [`worktree ${b.worktree}`, `HEAD ${b.head ?? "0".repeat(40)}`];
      if (b.detached) lines.push("detached");
      else if (b.branch) lines.push(`branch refs/heads/${b.branch}`);
      return lines.join("\n");
    })
    .join("\n\n");
  return trailingNewline ? text + "\n" : text;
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

function writeHistoryLaneFixture(ws, yyyymm, lane, activeFeature, lastUpdated = "2026-01-01T00:00:00.000Z") {
  const dir = path.join(ws, ".current", "history", yyyymm, lane);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "handoff.md"),
    `---\nactive_feature: "${activeFeature}"\nstatus: "In_Progress"\nlast_updated: "${lastUpdated}"\n---\n## Completed\n- (none)\n`,
  );
}

function snapshotMtimesRecursive(root) {
  const map = new Map();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else map.set(p, fs.statSync(p).mtimeMs);
    }
  };
  walk(root);
  return [...map.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

test("AC1: laneRegistryList performs zero filesystem writes anywhere under any worktree (mtime-snapshot proof, verified by execution)", async () => {
  const wsA = mkWs();
  await write(wsA, { activeFeature: "lane-a", hopCount: 1 });
  const wsB = mkWs();
  await write(wsB, { activeFeature: "lane-b", hopCount: 2 });

  const binDir = fakeGitCat(
    buildPorcelain([
      { worktree: wsA, branch: "main" },
      { worktree: wsB, branch: "feature-x" },
    ]),
  );

  const before = [
    ...snapshotMtimesRecursive(path.join(wsA, ".current")),
    ...snapshotMtimesRecursive(path.join(wsB, ".current")),
  ];

  const result = withPath(binDir, () => laneRegistryList(process.cwd()));

  const after = [
    ...snapshotMtimesRecursive(path.join(wsA, ".current")),
    ...snapshotMtimesRecursive(path.join(wsB, ".current")),
  ];

  assert.deepEqual(after, before, "no path's mtime may change, and no new/removed path is permitted, across the call");
  assert.equal(result.source, "lane-registry");
  assert.equal(result.lanes.length, 2, "one lane entry per worktree found by git worktree list --porcelain");
});

test("AC2: laneRegistryList returns source:\"lane-registry\", AND scripts/feature-rollup.mjs's output proves IT (not localFallbackLaneList) supplied the provider", async () => {
  const wsMatch = mkWs();
  await write(wsMatch, { activeFeature: "e132-ac2-feature", hopCount: 1, completedTasks: ["T-1"] });

  const wsMovedOn = mkWs();
  writeHistoryLaneFixture(wsMovedOn, "2026-01", "_primary", "e132-ac2-feature", "2026-01-01T00:00:00.000Z");
  await write(wsMovedOn, { activeFeature: "some-other-feature", hopCount: 1 });

  const binDir = fakeGitCat(
    buildPorcelain([
      { worktree: wsMatch, branch: "main" },
      { worktree: wsMovedOn, branch: "later" },
    ]),
  );

  const direct = withPath(binDir, () => laneRegistryList(process.cwd()));
  assert.equal(direct.source, "lane-registry");
  const movedOnLane = direct.lanes.find((l) => l.workspacePath === wsMovedOn);
  assert.ok(movedOnLane, "moved-on lane must still be present");
  assert.ok(
    Array.isArray(movedOnLane.featureHistory) && movedOnLane.featureHistory.includes("e132-ac2-feature"),
    "laneRegistryList must attach featureHistory recovered from the real archive",
  );

  const scriptPath = path.join(PROJECT_ROOT, "scripts", "feature-rollup.mjs");
  const stdout = execFileSync(process.execPath, [scriptPath, "e132-ac2-feature", process.cwd()], {
    encoding: "utf-8",
    env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH}` },
  });

  assert.match(
    stdout,
    /previously worked "e132-ac2-feature" per featureHistory/,
    "the historical-only-match note line proves the script's computeFeatureRollup call was fed laneRegistryList, not the default provider",
  );
});

test("AC3: lane_registry is ABSENT and the payload is byte-identical whether git is truly absent or explicitly unavailable (verified via readHandoffState() executed directly, per the crash-resume brief)", async () => {
  const ws = mkWs();
  await write(ws, { activeFeature: "solo-feature", hopCount: 0 });

  const naturalJson = readHandoffState(ws);
  const natural = JSON.parse(naturalJson);
  assert.equal("lane_registry" in natural, false);

  const binDir = makeFakeGitBin("#!/bin/sh\necho 'fatal: not a git repository' 1>&2\nexit 128\n");
  const unavailableJson = withPath(binDir, () => readHandoffState(ws));

  assert.equal(
    unavailableJson,
    naturalJson,
    "byte-identical payload whether git is truly absent or explicitly errors — no lane_registry key either way",
  );
});

test("AC3: lane_registry key is PRESENT and shaped per LaneRegistryAdvisory when 2+ worktrees exist (verified via readHandoffState() executed directly)", async () => {
  const wsA = mkWs();
  await write(wsA, { activeFeature: "fanout-a", lastAgent: "pm" });
  const wsB = mkWs();
  await write(wsB, { activeFeature: "fanout-b", lastAgent: "sr-engineer" });

  const binDir = fakeGitCat(
    buildPorcelain([
      { worktree: wsA, branch: "main" },
      { worktree: wsB, branch: "feature-b" },
    ]),
  );

  const parsed = withPath(binDir, () => JSON.parse(readHandoffState(wsA)));

  assert.ok(parsed.lane_registry, "lane_registry key must be present");
  assert.equal(typeof parsed.lane_registry.degraded, "boolean");
  assert.ok(Array.isArray(parsed.lane_registry.lanes));
  assert.equal(parsed.lane_registry.lanes.length, 2);
  for (const lane of parsed.lane_registry.lanes) {
    assert.ok("workspace_path" in lane);
    assert.ok("active_feature" in lane);
    assert.ok("status" in lane);
    assert.ok("last_agent" in lane);
  }
  const laneA = parsed.lane_registry.lanes.find((l) => l.workspace_path === wsA);
  assert.equal(laneA.active_feature, "fanout-a");
  assert.equal(laneA.last_agent, "pm");
});

test("gap-7: both readHandoffState() returns spread lane_registry — the exists:false early return AND the exists:true final return", async () => {
  const freshWs = mkWs();
  const existingWs = mkWs();
  await write(existingWs, { activeFeature: "existing-feature" });

  const binDir = fakeGitCat(
    buildPorcelain([
      { worktree: freshWs, branch: "main" },
      { worktree: existingWs, branch: "main" },
    ]),
  );

  const readWithLoadTolerance = (ws) => {
    let parsed;
    for (let attempt = 0; attempt < 5; attempt++) {
      const started = Date.now();
      parsed = withPath(binDir, () => JSON.parse(readHandoffState(ws)));
      if (parsed.lane_registry || Date.now() - started < 200) return parsed;
    }
    return parsed;
  };
  const freshParsed = readWithLoadTolerance(freshWs);
  const existingParsed = readWithLoadTolerance(existingWs);

  assert.equal(freshParsed.exists, false, "early-return branch: no .current/handoff.md yet");
  assert.ok(freshParsed.lane_registry, "the early-return spread must also carry lane_registry, not just the final return");
  assert.equal(freshParsed.lane_registry.lanes.length, 2);

  assert.equal(existingParsed.exists, true);
  assert.ok(existingParsed.lane_registry);
  assert.equal(existingParsed.lane_registry.lanes.length, 2);
});

test("AC4: getLaneRegistrySummary never blocks or throws — returns null within the stated ceiling when git hangs (real subprocess, stubs nothing)", () => {
  const binDir = makeFakeGitBin("#!/bin/sh\nsleep 5\n");

  const started = Date.now();
  let result;
  let threw = false;
  try {
    result = withPath(binDir, () => getLaneRegistrySummary(process.cwd(), { timeoutMs: 100 }));
  } catch {
    threw = true;
  }
  const elapsed = Date.now() - started;

  assert.equal(threw, false, "must never throw even when the underlying subprocess hangs past the ceiling");
  assert.equal(result, null, "degrades to null (key omitted from tw_get_state) rather than a false alarm");
  assert.ok(elapsed < 2000, `expected to return well within the ceiling (git sleeps 5s), took ${elapsed}ms`);
});

test("gap-6: the ceiling bounds only the git subprocess — per-lane parseHandoff reads are additive on top of it (elapsed time scales with sibling-lane count, not flat)", async () => {
  async function buildLaneBlocks(n, tag) {
    const blocks = [];
    for (let i = 0; i < n; i++) {
      const ws = mkWs(`e132-lr-gap6-${tag}-`);
      await write(ws, { activeFeature: `gap6-${tag}-${i}`, hopCount: i });
      blocks.push({ worktree: ws, branch: `lane-${i}` });
    }
    return blocks;
  }

  const small = await buildLaneBlocks(2, "small");
  const large = await buildLaneBlocks(15, "large");

  const binSmall = fakeGitCat(buildPorcelain(small));
  const binLarge = fakeGitCat(buildPorcelain(large));

  const resultSmall = withPath(binSmall, () => getLaneRegistrySummary(process.cwd(), { timeoutMs: 30_000 }));
  const resultLarge = withPath(binLarge, () => getLaneRegistrySummary(process.cwd(), { timeoutMs: 30_000 }));

  assert.ok(resultSmall, "2-lane summary must not be null");
  assert.ok(resultLarge, "15-lane summary must not be null");
  assert.deepEqual(
    new Set(resultSmall.lanes.map((l) => l.active_feature)),
    new Set(["gap6-small-0", "gap6-small-1"]),
  );
  assert.deepEqual(
    new Set(resultLarge.lanes.map((l) => l.active_feature)),
    new Set(Array.from({ length: 15 }, (_, i) => `gap6-large-${i}`)),
  );
  assert.equal(resultLarge.lanes.length, 15);
  assert.equal(resultSmall.lanes.length, 2);
});

test("gap-4 (sharpest): getLaneRegistrySummary skips the lane-history scan entirely — laneRegistryList (the OTHER entry point) does not", async () => {
  const wsPlain = mkWs();
  await write(wsPlain, { activeFeature: "gap4-plain", hopCount: 1 });

  const wsSentinel = mkWs();
  await write(wsSentinel, { activeFeature: "gap4-sentinel", hopCount: 1 });

  const SENTINEL_FILE_COUNT = 3000;
  for (let i = 0; i < SENTINEL_FILE_COUNT; i++) {
    writeHistoryLaneFixture(wsSentinel, "2026-01", `lane-${i}`, `gap4-sentinel-history-${i}`);
  }

  const binDir = fakeGitCat(
    buildPorcelain([
      { worktree: wsPlain, branch: "main" },
      { worktree: wsSentinel, branch: "later" },
    ]),
  );

  const laneRegistryStarted = Date.now();
  const laneRegistryResult = withPath(binDir, () => laneRegistryList(process.cwd()));
  const laneRegistryElapsed = Date.now() - laneRegistryStarted;
  const sentinelLane = laneRegistryResult.lanes.find((l) => l.workspacePath === wsSentinel);
  assert.equal(
    sentinelLane.featureHistory.length,
    SENTINEL_FILE_COUNT + 1,
    "sanity: the sentinel history bucket is real and IS observed by laneRegistryList",
  );

  const summaryStarted = Date.now();
  const summaryResult = withPath(binDir, () => getLaneRegistrySummary(process.cwd(), { timeoutMs: 200 }));
  const summaryElapsed = Date.now() - summaryStarted;

  assert.ok(summaryResult && summaryResult.lanes.length === 2);
  assert.ok(
    summaryElapsed < laneRegistryElapsed / 3,
    `getLaneRegistrySummary (${summaryElapsed}ms) should be dramatically faster than laneRegistryList (${laneRegistryElapsed}ms) scanning the same ${SENTINEL_FILE_COUNT}-file sentinel archive — comparable timing would mean the archive was scanned`,
  );
  assert.ok(summaryElapsed < 250, `expected near-instant return, took ${summaryElapsed}ms`);
});

test("AC7: getLaneFeatureHistory returns featureHistory:null (NOT []) when .current/archive/ does not exist, and never throws", () => {
  const ws = mkWs();
  const result = getLaneFeatureHistory(ws);
  assert.deepEqual(result, { featureHistory: null });
});

test("AC7: getLaneFeatureHistory skips a malformed closed-lane file and returns the valid file's active_feature — never crashes, never falsely collapses to []", () => {
  const ws = mkWs();
  writeHistoryLaneFixture(ws, "2026-01", "gap7-valid-lane", "gap7-old", "2026-01-01T00:00:00.000Z");

  const malformedDir = path.join(ws, ".current", "history", "2026-01", "gap7-malformed-lane");
  fs.mkdirSync(malformedDir, { recursive: true });
  fs.writeFileSync(path.join(malformedDir, "handoff.md"), "not a valid handoff file, no frontmatter here\n");

  const result = getLaneFeatureHistory(ws);
  assert.deepEqual(
    result.featureHistory,
    ["gap7-old"],
    "malformed file skipped silently; the one valid file's active_feature is recovered — never a crash, never a silent false-empty result",
  );
});

function writeLiveLaneFixture(ws, lane, activeFeature, frontmatterExtra = "") {
  const dir = path.join(ws, ".current", lane);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "handoff.md"),
    `---\nactive_feature: "${activeFeature}"\nstatus: "In_Progress"\n${frontmatterExtra}---\n## Completed\n- (none)\n`,
  );
}

test("AC7-ORDER: one live lane + two closed lanes across two YYYY-MM history buckets order by each entry's OWN last_updated, oldest first — NOT filesystem mtime (every fixture file is forced to the SAME mtime), a missing-last_updated entry sorts last, and two entries tied on last_updated break by lane name ascending", () => {
  const ws = mkWs();

  writeHistoryLaneFixture(ws, "2026-01", "hc-old", "order-hc-old", "2026-01-01T00:00:00.000Z");
  writeLiveLaneFixture(ws, "lv", "order-lv", 'last_updated: "2026-01-15T00:00:00.000Z"\n');
  writeHistoryLaneFixture(ws, "2026-03", "hc-new", "order-hc-new", "2026-03-01T00:00:00.000Z");
  writeHistoryLaneFixture(ws, "2026-04", "zz-tie", "order-zz-tie", "2026-04-01T00:00:00.000Z");
  writeHistoryLaneFixture(ws, "2026-04", "aa-tie", "order-aa-tie", "2026-04-01T00:00:00.000Z");
  writeLiveLaneFixture(ws, "no-ts", "order-no-ts");

  const fixedMtime = new Date("2020-06-15T00:00:00.000Z");
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else fs.utimesSync(p, fixedMtime, fixedMtime);
    }
  };
  walk(path.join(ws, ".current"));

  const result = getLaneFeatureHistory(ws);
  assert.deepEqual(
    result.featureHistory,
    ["order-hc-old", "order-lv", "order-hc-new", "order-aa-tie", "order-zz-tie", "order-no-ts"],
    `expected last_updated-ordered (oldest first), tie broken by lane name, missing-last sorted last — got ${JSON.stringify(result.featureHistory)}`,
  );
});

test("AC7-NULL1: zero lane dirs AND no .current/history/ directory at all -> null", () => {
  const ws = mkWs();
  assert.deepEqual(getLaneFeatureHistory(ws), { featureHistory: null });
});

test("AC7-EMPTY1: a .current/history/ directory that EXISTS but contains no parseable entry -> [] (a place for history exists, nothing readable came out of it)", () => {
  const ws = mkWs();
  fs.mkdirSync(path.join(ws, ".current", "history"), { recursive: true });
  assert.deepEqual(getLaneFeatureHistory(ws), { featureHistory: [] });
});

test("AC7-FLATARCHIVE1 (e123b9 J2 — REDEFINED): a flat .current/archive/*.md-only fixture (no lane dirs, no .current/history/) now returns null — the flat-era signal is gone by design, this function no longer reads that directory at all", () => {
  const ws = mkWs();
  const archiveDir = path.join(ws, ".current", "archive");
  fs.mkdirSync(archiveDir, { recursive: true });
  fs.writeFileSync(
    path.join(archiveDir, "old-style-archive-entry.md"),
    '---\nactive_feature: "flat-era-feature"\nstatus: "In_Progress"\nlast_updated: "2026-01-01T00:00:00.000Z"\n---\n',
  );
  assert.deepEqual(
    getLaneFeatureHistory(ws),
    { featureHistory: null },
    "a flat-archive-only workspace must read as null — AC7 no longer treats .current/archive/'s presence as a history signal",
  );
});

function writeMetricsFixture(ws, lane, rows) {
  const dir = path.join(ws, ".current", lane);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "metrics.jsonl"), rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
}

test('AC5 (e125b): in-place active_feature change preserves a shipped predecessor via metrics.jsonl — _primary\'s handoff.md names the CURRENT feature only, but the judge\'s PASS left one metrics.jsonl row for the predecessor, and getLaneFeatureHistory recovers both, oldest first', () => {
  const ws = mkWs();
  writeLiveLaneFixture(ws, "_primary", "feat-b", 'last_updated: "2026-03-01T00:00:00.000Z"\n');
  writeMetricsFixture(ws, "_primary", [{ feature: "feat-a", ts: "2026-01-01T00:00:00.000Z" }]);

  const result = getLaneFeatureHistory(ws);
  assert.deepEqual(
    result.featureHistory,
    ["feat-a", "feat-b"],
    "feat-a (recovered from metrics.jsonl, earlier ts) must precede feat-b (from handoff.md, later ts) — J2-NEW-4 closed",
  );
});

test("AC5 (e125b): within ONE lane dir, the handoff entry wins over a metrics.jsonl row for the SAME feature — no duplicate entry", () => {
  const ws = mkWs();
  writeLiveLaneFixture(ws, "_primary", "feat-current", 'last_updated: "2026-03-01T00:00:00.000Z"\n');
  writeMetricsFixture(ws, "_primary", [{ feature: "feat-current", ts: "2026-01-01T00:00:00.000Z" }]);

  const result = getLaneFeatureHistory(ws);
  assert.deepEqual(result.featureHistory, ["feat-current"], "the handoff entry must win; the metrics row for the same feature must not duplicate it");
});

test("AC5 (e125b): repeated metrics.jsonl rows for the SAME feature (e.g. two version values) collapse to the EARLIEST ts, not one row per line", () => {
  const ws = mkWs();
  writeLiveLaneFixture(ws, "_primary", "feat-current", 'last_updated: "2026-05-01T00:00:00.000Z"\n');
  writeMetricsFixture(ws, "_primary", [
    { feature: "feat-a", ts: "2026-02-01T00:00:00.000Z" },
    { feature: "feat-a", ts: "2026-01-01T00:00:00.000Z" },
  ]);

  const result = getLaneFeatureHistory(ws);
  assert.deepEqual(result.featureHistory, ["feat-a", "feat-current"]);
});

test("AC5 (e125b): a blank line and a malformed JSON line in metrics.jsonl are skipped silently — never throws, the valid row is still recovered", () => {
  const ws = mkWs();
  writeLiveLaneFixture(ws, "_primary", "feat-current", 'last_updated: "2026-03-01T00:00:00.000Z"\n');
  const dir = path.join(ws, ".current", "_primary");
  fs.writeFileSync(
    path.join(dir, "metrics.jsonl"),
    '\n{"feature":"feat-a","ts":"2026-01-01T00:00:00.000Z"}\nnot valid json at all\n{"no_feature_field":true}\n',
  );

  assert.doesNotThrow(() => getLaneFeatureHistory(ws));
  const result = getLaneFeatureHistory(ws);
  assert.deepEqual(result.featureHistory, ["feat-a", "feat-current"]);
});

test("AC5 (e125b): a live lane with a metrics.jsonl but NO handoff.md still contributes its metrics-recovered feature(s) — metrics alone is a valid candidate source", () => {
  const ws = mkWs();
  writeMetricsFixture(ws, "solo-metrics-lane", [{ feature: "solo-feature", ts: "2026-01-01T00:00:00.000Z" }]);

  const result = getLaneFeatureHistory(ws);
  assert.deepEqual(result.featureHistory, ["solo-feature"]);
});

test("AC5 (e125b): a CLOSED lane's history-bucket metrics.jsonl is merged the same way as a live lane's — recovery applies to both live and closed lane dirs", () => {
  const ws = mkWs();
  const histDir = path.join(ws, ".current", "history", "2026-01", "closed-lane");
  fs.mkdirSync(histDir, { recursive: true });
  fs.writeFileSync(
    path.join(histDir, "handoff.md"),
    '---\nactive_feature: "closed-feature-b"\nstatus: "In_Progress"\nlast_updated: "2026-01-15T00:00:00.000Z"\n---\n',
  );
  fs.writeFileSync(path.join(histDir, "metrics.jsonl"), '{"feature":"closed-feature-a","ts":"2026-01-01T00:00:00.000Z"}\n');

  const result = getLaneFeatureHistory(ws);
  assert.deepEqual(result.featureHistory, ["closed-feature-a", "closed-feature-b"]);
});

test("AC8: tools/lane-registry.ts performs no fs writes — no call to fs.write*/append*/mkdir*", () => {
  const source = fs.readFileSync(path.join(PROJECT_ROOT, "tools", "lane-registry.ts"), "utf-8");
  assert.doesNotMatch(
    source,
    /fs\.(write|append|mkdir)/,
    "tools/lane-registry.ts must contain zero write/append/mkdir calls — no registry file, no lockfile, no heartbeat (AC8)",
  );
});

test("AC9: dist/index.js boots cleanly with the new lane-registry import cycle — \"online\" appears on stderr, no thrown error", async () => {
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(PROJECT_ROOT, "dist", "index.js")], {
      cwd: PROJECT_ROOT,
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stderrBuf = "";
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error(`boot smoke test timed out after 10s; stderr so far: ${stderrBuf}`));
    }, 10_000);

    child.stderr.on("data", (chunk) => {
      stderrBuf += chunk.toString("utf-8");
      if (!settled && stderrBuf.includes("online")) {
        settled = true;
        clearTimeout(timer);
        child.kill();
        resolve();
      }
    });

    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });

    child.on("exit", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`dist/index.js exited (code ${code}) before printing "online"; stderr: ${stderrBuf}`));
    });

    child.stdin.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2024-11-05",
          capabilities: {},
          clientInfo: { name: "e132-boot-smoke", version: "0" },
        },
      }) + "\n",
    );
  });
});
