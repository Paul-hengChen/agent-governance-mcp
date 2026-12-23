import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  LANE_FILES,
  LEGACY_LANE,
  PRIMARY_LANE,
  HANDOFF_LOCK_FILENAME,
  laneFile,
  resolveCurrentLane,
  resolveCurrentLanePaths,
  resolveLaneName,
  resolveLanePaths,
  resolveFlatLanePaths,
  resolveLaneLockPath,
} from "../dist/tools/lane-paths.js";
import { dispatchLogPath } from "../dist/tools/dispatch-log.js";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

const RESOLVE_LANE_NAME_CASES = [
  ["e163-ci-gate-ordering", "e163", "the spec's first worked example"],
  ["e123a-lane-layout-migration", "e123a", "the spec's second worked example (this feature's own name, alnum ticket id)"],
  ["lane-layout-migration", LEGACY_LANE, "no leading ticket-id token (doesn't match the [a-z]+\\d+[a-z]* shape)"],
  ["", LEGACY_LANE, "empty string"],
  [undefined, LEGACY_LANE, "absent (undefined)"],
  ["_primary", LEGACY_LANE, "already-legacy-shaped input must not round-trip to itself as a real ticket id"],
  ["E99", "e99", "bare uppercase ticket id, no trailing hyphenated slug — must lowercase"],
  ["e1x-some-feature", "e1x", "ticket id with a trailing single-letter suffix after the digits"],
  ["not-a-ticket-at-all", LEGACY_LANE, "ordinary English words with hyphens, no digit run"],
  ["e123b0-lane-runtime-resolver", "e123b0", "AC3: widened suffix resolves this ticket's own id distinctly (was truncated before the widening)"],
  ["e123b1-core-write-path", "e123b1", "AC3: a sibling parallel-lane id resolves distinctly from e123b0/e123b9"],
  ["e123b9", "e123b9", "AC3: bare id with a digit trailing suffix, no hyphenated slug at all"],
];

for (const [input, expected, why] of RESOLVE_LANE_NAME_CASES) {
  test(`RN: resolveLaneName(${JSON.stringify(input)}) === ${JSON.stringify(expected)} (${why})`, () => {
    assert.equal(resolveLaneName(input), expected);
  });
}

test("RN-never-primary: resolveLaneName must NEVER return \"_primary\" for any input in the table above", () => {
  for (const [input] of RESOLVE_LANE_NAME_CASES) {
    assert.notEqual(
      resolveLaneName(input),
      "_primary",
      `resolveLaneName(${JSON.stringify(input)}) must never return "_primary" — that is the LIVE resolver's branch-based fallback (F1-owed), not this migration-time resolver's (spec AC4/Out of Scope)`,
    );
  }
});

test("RN-type-guard: resolveLaneName never throws on a non-string activeFeature (defensive)", () => {
  for (const hostile of [null, 42, {}, [], true]) {
    assert.doesNotThrow(() => resolveLaneName(hostile), `resolveLaneName(${JSON.stringify(hostile)}) must not throw`);
    assert.equal(resolveLaneName(hostile), LEGACY_LANE, `a non-string activeFeature must fall back to ${LEGACY_LANE}`);
  }
});

test(
  "AC6-PERF: a 10k-digit ticket-id-shaped input with no valid terminator anywhere in the run returns promptly, not quadratically",
  { timeout: 5000 },
  () => {
    const hostile = "e" + "9".repeat(10_000) + "@";
    assert.equal(
      resolveLaneName(hostile),
      LEGACY_LANE,
      "no ticket-id token terminates before the trailing '@', so this must fall back to _legacy regardless of which regex shape produced it — only the TIME to reach that answer is what AC6 fixes",
    );
  },
);

test("REG1: LANE_FILES has exactly 9 entries — 1 required (handoff) + 8 optional (telemetry/metrics/usage/dispatch/pendingTickets/tasks/baseSha/knowledgeSeed)", () => {
  assert.equal(LANE_FILES.length, 9, "LANE_FILES must have exactly 9 entries (e125b spec AC11 added baseSha; E447 D4 added knowledgeSeed)");
  const required = LANE_FILES.filter((f) => f.required);
  const optional = LANE_FILES.filter((f) => !f.required);
  assert.equal(required.length, 1, "exactly 1 required entry");
  assert.equal(optional.length, 8, "exactly 8 optional entries");
  assert.equal(required[0].key, "handoff", "the sole required entry must be handoff.md");
  assert.deepEqual(
    LANE_FILES.map((f) => f.filename).sort(),
    ["base-sha", "dispatch.jsonl", "handoff.md", "knowledge-seed.json", "metrics.jsonl", "pending-tickets.md", "tasks.md", "telemetry.jsonl", "usage.jsonl"],
    "LANE_FILES must name exactly today's 9 .current/ filenames — no more, no fewer",
  );
  const tasksEntry = LANE_FILES.find((f) => f.key === "tasks");
  assert.ok(tasksEntry, "LANE_FILES must carry a 'tasks' entry (e125a spec AC1)");
  assert.equal(tasksEntry.filename, "tasks.md");
  assert.equal(tasksEntry.required, false, "a lane with no tasks has no ledger — required:false");
  assert.equal(
    tasksEntry.noFlatCounterpart,
    true,
    "tasks.md's legacy location is the taskPaths-resolved root file, not .current/tasks.md — noFlatCounterpart marks that the E123 flat<->lane runners never move it (architecture D1)",
  );
});

test("AC11 (e125b): LANE_FILES carries the baseSha entry — key, filename, required:false, no noFlatCounterpart", () => {
  const baseShaEntry = LANE_FILES.find((f) => f.key === "baseSha");
  assert.ok(baseShaEntry, "LANE_FILES must carry a 'baseSha' entry (e125b spec AC11)");
  assert.equal(baseShaEntry.filename, "base-sha");
  assert.equal(baseShaEntry.required, false, "a lane started before this ticket shipped has no base-sha file — required:false");
  assert.equal(
    baseShaEntry.noFlatCounterpart,
    undefined,
    "baseSha must NOT carry noFlatCounterpart — no other migration module owns its flat<->lane transition (unlike tasks.md), so the E123 runners must move it",
  );
});

test("AC11 (e125b): LanePaths exposes baseShaPath at .current/<lane>/base-sha (via LANE_PATH_FIELD's baseSha: \"baseShaPath\" row)", () => {
  const paths = resolveLanePaths("/some/workspace", "e125b");
  assert.equal(paths.baseShaPath, path.join("/some/workspace", ".current", "e125b", "base-sha"));
});

test("AC1 (e125a): resolveLanePaths exposes tasksPath at .current/<lane>/tasks.md", () => {
  const paths = resolveLanePaths("/some/workspace", "e125a");
  assert.equal(paths.tasksPath, path.join("/some/workspace", ".current", "e125a", "tasks.md"));
});

test("REG2: laneFile() looks up a registry entry by key and throws on an unknown key", () => {
  assert.equal(laneFile("dispatch").filename, "dispatch.jsonl");
  assert.equal(laneFile("handoff").required, true);
  assert.throws(() => laneFile("no-such-key"), /unknown lane file key/);
});

test("AC1 (e179): LANE_FILES carries the pendingTickets entry — key, filename, and required:false", () => {
  const entry = laneFile("pendingTickets");
  assert.equal(entry.key, "pendingTickets");
  assert.equal(entry.filename, "pending-tickets.md");
  assert.equal(
    entry.required,
    false,
    "required:false is load-bearing — a lane that never filed a finding has no pending-tickets.md at all, and an ordinary lane<->flat migration must never refuse over its absence",
  );
});

test("AC1 (e179): resolveLanePaths exposes pendingTicketsPath at .current/<lane>/pending-tickets.md", () => {
  const paths = resolveLanePaths("/some/workspace", "e179");
  assert.equal(paths.pendingTicketsPath, path.join("/some/workspace", ".current", "e179", "pending-tickets.md"));
});

test("AC1 (e179): resolveFlatLanePaths exposes pendingTicketsPath at the legacy flat .current/pending-tickets.md", () => {
  const paths = resolveFlatLanePaths("/some/workspace");
  assert.equal(paths.pendingTicketsPath, path.join("/some/workspace", ".current", "pending-tickets.md"));
});

test("RP1 (e123b9 J2, spec AC1 — FLIPPED): resolveLanePaths returns lane-scoped .current/<lane>/<filename> paths for every LANE_FILES entry", () => {
  const paths = resolveLanePaths("/some/workspace", "e163");
  assert.equal(paths.handoffPath, path.join("/some/workspace", ".current", "e163", "handoff.md"));
  assert.equal(paths.telemetryPath, path.join("/some/workspace", ".current", "e163", "telemetry.jsonl"));
  assert.equal(paths.metricsPath, path.join("/some/workspace", ".current", "e163", "metrics.jsonl"));
  assert.equal(paths.usagePath, path.join("/some/workspace", ".current", "e163", "usage.jsonl"));
  assert.equal(paths.dispatchLogPath, path.join("/some/workspace", ".current", "e163", "dispatch.jsonl"));
});

test("RP2 (e123b9 J2, spec AC1 — FLIPPED, retires the old zero-behaviour-change contract): resolveLanePaths returns genuinely DIFFERENT, lane-scoped output for distinct SAFE lane arguments", () => {
  const ws = "/another/workspace";
  const a = resolveLanePaths(ws, "e163");
  const b = resolveLanePaths(ws, "_legacy");
  const c = resolveLanePaths(ws, "_primary");
  assert.notEqual(JSON.stringify(a), JSON.stringify(b), "lane='e163' vs lane='_legacy' must now differ — the lane argument is load-bearing, not ignored");
  assert.notEqual(JSON.stringify(b), JSON.stringify(c), "lane='_legacy' vs lane='_primary' must differ");
  assert.equal(a.handoffPath, path.join(ws, ".current", "e163", "handoff.md"));
  assert.equal(b.handoffPath, path.join(ws, ".current", "_legacy", "handoff.md"));
  assert.equal(c.handoffPath, path.join(ws, ".current", "_primary", "handoff.md"));
});

test("RP3: resolveLanePaths's returned key count equals LANE_FILES.length (AC15 — derived by iterating the registry, not hand-enumerated)", () => {
  const paths = resolveLanePaths("/ws", "e163");
  assert.equal(Object.keys(paths).length, LANE_FILES.length, "resolveLanePaths must return exactly one path field per LANE_FILES entry — no more, no fewer");
});

test("RP4 (e123b9 J2, spec AC1 — FLIPPED, retires the old tolerate-anything contract): resolveLanePaths THROWS on an unsafe lane argument — a hostile string, undefined, null, or empty", () => {
  assert.throws(() => resolveLanePaths("/ws", "../garbage"), /invalid lane name/);
  assert.throws(() => resolveLanePaths("/ws", ""), /invalid lane name/);
  assert.throws(() => resolveLanePaths("/ws", undefined), /invalid lane name/);
  assert.throws(() => resolveLanePaths("/ws", null), /invalid lane name/);
});

const LOCK_PATH_CASES = [
  ["e163", "a ticket-id lane"],
  ["_primary", "the primary-checkout lane"],
  ["_legacy", "the legacy-fallback lane"],
];

for (const [lane, why] of LOCK_PATH_CASES) {
  test(`LOCK1 (AC5): resolveLaneLockPath("/ws", "${lane}") is .current/${lane}/${HANDOFF_LOCK_FILENAME}, never the workspace-wide path — ${why}`, () => {
    const resolved = resolveLaneLockPath("/ws", lane);
    assert.equal(resolved, path.join("/ws", ".current", lane, HANDOFF_LOCK_FILENAME));
    assert.notEqual(resolved, path.join("/ws", ".current", HANDOFF_LOCK_FILENAME), "must not resolve to the retired workspace-wide lock path");
  });
}

test("LOCK2 (AC5): resolveLaneLockPath composes resolveLaneDir + the single-owned HANDOFF_LOCK_FILENAME constant, not a restated literal", () => {
  const a = resolveLaneLockPath("/ws", "e999");
  const b = path.join("/ws", ".current", "e999", HANDOFF_LOCK_FILENAME);
  assert.equal(a, b);
});

test("CALLERS1 (e125b spec AC11 — allow-list, was a zero-callers check): grep -rn resolveLanePaths tools/ gates/ guards/ prompts/ bin/ index.ts names exactly tools/lane-paths.ts + bin/agc-init.mjs — a NEW unlisted caller still fails this", () => {
  const dirs = ["tools", "gates", "guards", "prompts", "bin", "index.ts"];
  let output;
  try {
    output = execFileSync("grep", ["-rn", "resolveLanePaths", ...dirs], { cwd: PROJECT_ROOT, encoding: "utf-8" });
  } catch (err) {
    if (err.status === 1) {
      output = "";
    } else {
      throw err;
    }
  }
  const files = new Set(
    output
      .split("\n")
      .filter((line) => line.length > 0)
      .map((line) => line.split(":")[0]),
  );
  assert.deepEqual(
    [...files].sort(),
    ["bin/agc-init.mjs", "tools/lane-paths.ts"],
    `resolveLanePaths must be referenced ONLY inside tools/lane-paths.ts itself and the e125b AC11-sanctioned bin/agc-init.mjs — found in: ${[...files].join(", ")}`,
  );
});

test("CALLERS2 (allow-list): grep -rln \"lane-paths\" tools/ gates/ guards/ prompts/ bin/ index.ts names exactly the sanctioned F0 + L1-L3 importer set — a NEW unlisted importer still fails this", () => {
  const SANCTIONED_LANE_PATHS_IMPORTERS = [
    "tools/dispatch-log.ts",
    "tools/lane-migrate.ts",
    "tools/lane-paths.ts",
    "guards/session.ts",
    "tools/drift.ts",
    "tools/handoff-parse.ts",
    "tools/handoff-write.ts",
    "tools/metrics.ts",
    "tools/telemetry.ts",
    "bin/agent-governance-context.mjs",
    "bin/agent-governance-usage-hook.mjs",
    "prompts/build.ts",
    "tools/lane-registry.ts",
    "tools/gate-stats.ts",
    "tools/usage-accounting.ts",
    "bin/agc-init.mjs",
    "tools/config.ts",
    "tools/tasks-file.ts",
    "tools/tasks-lane-migrate.ts",
    "tools/merge-invariants.ts",
    "tools/lane-status.ts",
    "tools/lane-launch.ts",
    "tools/conductor.ts",
  ].sort();
  let output;
  try {
    output = execFileSync("grep", ["-rln", "lane-paths", "tools", "gates", "guards", "prompts", "bin", "index.ts"], {
      cwd: PROJECT_ROOT,
      encoding: "utf-8",
    });
  } catch (err) {
    if (err.status === 1) output = "";
    else throw err;
  }
  const files = output
    .split("\n")
    .filter((l) => l.length > 0)
    .sort();
  assert.deepEqual(
    files,
    SANCTIONED_LANE_PATHS_IMPORTERS,
    `"lane-paths" importers must be exactly the sanctioned F0 + L1-L3 set — found: ${files.join(", ")}. A missing entry means this allow-list is stale (reconcile against .current/feature-split.md rows 1.0-1.3); an extra, unlisted entry is a genuine new caller — verify it against the feature split before adding it here, never allow-list it blind.`,
  );
});

test("AC1-1: PRIMARY_LANE is exported and equals \"_primary\"", () => {
  assert.equal(PRIMARY_LANE, "_primary");
});

function mkWorkspace(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e123b0-lane-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const CURRENT_LANE_CASES = [
  {
    name: ".git dir, feat/<id>-* branch -> lowercased id (spec's own worked example)",
    setup: (ws) => {
      fs.mkdirSync(path.join(ws, ".git"));
      fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/e123b1-core-write-path\n");
    },
    expected: "e123b1",
  },
  {
    name: ".git dir, feat/e123b0-* branch -> e123b0 (this ticket's own id, distinct from e123b1/e123b9)",
    setup: (ws) => {
      fs.mkdirSync(path.join(ws, ".git"));
      fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/e123b0-lane-runtime-resolver\n");
    },
    expected: "e123b0",
  },
  {
    name: ".git dir, feat/e123b9-* branch -> e123b9 (the J-stage id, distinct from e123b0/e123b1)",
    setup: (ws) => {
      fs.mkdirSync(path.join(ws, ".git"));
      fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/e123b9-flip-the-seam\n");
    },
    expected: "e123b9",
  },
  {
    name: ".git dir, main branch -> PRIMARY_LANE",
    setup: (ws) => {
      fs.mkdirSync(path.join(ws, ".git"));
      fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/main\n");
    },
    expected: PRIMARY_LANE,
  },
  {
    name: ".git dir, integ/wave4 branch (non-feat prefix) -> PRIMARY_LANE",
    setup: (ws) => {
      fs.mkdirSync(path.join(ws, ".git"));
      fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/integ/wave4\n");
    },
    expected: PRIMARY_LANE,
  },
  {
    name: ".git dir, fix/x branch (non-feat prefix) -> PRIMARY_LANE",
    setup: (ws) => {
      fs.mkdirSync(path.join(ws, ".git"));
      fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/fix/x\n");
    },
    expected: PRIMARY_LANE,
  },
  {
    name: ".git dir, feat/ branch whose rest has no leading ticket-id token -> PRIMARY_LANE",
    setup: (ws) => {
      fs.mkdirSync(path.join(ws, ".git"));
      fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/no-ticket-id-here\n");
    },
    expected: PRIMARY_LANE,
  },
  {
    name: ".git dir, detached HEAD (bare sha, no ref:) -> PRIMARY_LANE",
    setup: (ws) => {
      fs.mkdirSync(path.join(ws, ".git"));
      fs.writeFileSync(path.join(ws, ".git", "HEAD"), "4b825dc642cb6eb9a060e54bf8d69288fbee4904\n");
    },
    expected: PRIMARY_LANE,
  },
  {
    name: ".git dir exists but HEAD file is missing -> PRIMARY_LANE (never throws on ENOENT)",
    setup: (ws) => {
      fs.mkdirSync(path.join(ws, ".git"));
    },
    expected: PRIMARY_LANE,
  },
  {
    name: ".git dir exists but HEAD is itself a directory -> PRIMARY_LANE (never throws on EISDIR)",
    setup: (ws) => {
      fs.mkdirSync(path.join(ws, ".git"));
      fs.mkdirSync(path.join(ws, ".git", "HEAD"));
    },
    expected: PRIMARY_LANE,
  },
  {
    name: "missing .git entirely -> PRIMARY_LANE",
    setup: () => {},
    expected: PRIMARY_LANE,
  },
  {
    name: "gitfile with an ABSOLUTE gitdir -> resolves through to the real HEAD (linked-worktree shape)",
    setup: (ws, t) => {
      const realGitDir = fs.mkdtempSync(path.join(os.tmpdir(), "e123b0-gitdir-abs-"));
      t.after(() => fs.rmSync(realGitDir, { recursive: true, force: true }));
      fs.writeFileSync(path.join(ws, ".git"), `gitdir: ${realGitDir}\n`);
      fs.writeFileSync(path.join(realGitDir, "HEAD"), "ref: refs/heads/feat/e123b1-core-write-path\n");
    },
    expected: "e123b1",
  },
  {
    name: "gitfile with a RELATIVE gitdir, resolved against the workspace (not cwd) -> resolves through to the real HEAD",
    setup: (ws, t) => {
      const siblingName = `${path.basename(ws)}-gitdir-rel`;
      const realGitDir = path.join(path.dirname(ws), siblingName);
      fs.mkdirSync(realGitDir);
      t.after(() => fs.rmSync(realGitDir, { recursive: true, force: true }));
      fs.writeFileSync(path.join(ws, ".git"), `gitdir: ../${siblingName}\n`);
      fs.writeFileSync(path.join(realGitDir, "HEAD"), "ref: refs/heads/feat/e123b9-flip-the-seam\n");
    },
    expected: "e123b9",
  },
  {
    name: "malformed gitfile (no 'gitdir:' prefix at all) -> PRIMARY_LANE",
    setup: (ws) => {
      fs.writeFileSync(path.join(ws, ".git"), "this is not a gitfile\n");
    },
    expected: PRIMARY_LANE,
  },
  {
    name: "malformed gitfile ('gitdir:' with an empty/whitespace-only value) -> PRIMARY_LANE",
    setup: (ws) => {
      fs.writeFileSync(path.join(ws, ".git"), "gitdir:    \n");
    },
    expected: PRIMARY_LANE,
  },
  {
    name: "gitfile points at a gitdir that does not exist (dangling) -> PRIMARY_LANE (never throws on ENOENT)",
    setup: (ws) => {
      fs.writeFileSync(path.join(ws, ".git"), `gitdir: ${path.join(ws, "nonexistent-gitdir")}\n`);
    },
    expected: PRIMARY_LANE,
  },
  {
    name: "workspacePath itself does not exist -> PRIMARY_LANE",
    setup: () => {},
    expected: PRIMARY_LANE,
    skipMkdir: true,
  },
];

for (const { name, setup, expected, skipMkdir } of CURRENT_LANE_CASES) {
  test(`CL: resolveCurrentLane — ${name}`, (t) => {
    const ws = skipMkdir
      ? path.join(os.tmpdir(), `e123b0-lane-test-nonexistent-${process.pid}-${Math.random().toString(36).slice(2)}`)
      : mkWorkspace(t);
    setup(ws, t);
    assert.equal(resolveCurrentLane(ws), expected);
  });
}

test("CL-type-guard: resolveCurrentLane never throws on a non-string workspacePath (defensive)", () => {
  for (const hostile of [null, undefined, 42, {}, [], true]) {
    assert.doesNotThrow(() => resolveCurrentLane(hostile), `resolveCurrentLane(${JSON.stringify(hostile)}) must not throw`);
    assert.equal(resolveCurrentLane(hostile), PRIMARY_LANE, `a non-string workspacePath must fall back to ${PRIMARY_LANE}`);
  }
});

test("CLP1: resolveCurrentLanePaths(ws) deep-equals resolveLanePaths(ws, resolveCurrentLane(ws)) for a feat-branch workspace", (t) => {
  const ws = mkWorkspace(t);
  fs.mkdirSync(path.join(ws, ".git"));
  fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/e123b1-core-write-path\n");
  const expected = resolveLanePaths(ws, resolveCurrentLane(ws));
  assert.deepEqual(resolveCurrentLanePaths(ws), expected);
});

test("CLP2: resolveCurrentLanePaths(ws) deep-equals resolveLanePaths(ws, resolveCurrentLane(ws)) for a primary-checkout (main) workspace", (t) => {
  const ws = mkWorkspace(t);
  fs.mkdirSync(path.join(ws, ".git"));
  fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/main\n");
  const expected = resolveLanePaths(ws, resolveCurrentLane(ws));
  assert.deepEqual(resolveCurrentLanePaths(ws), expected);
});

test("CLP3 (e123b9 J2, spec AC1 — FLIPPED): resolveCurrentLanePaths returns genuinely lane-scoped .current/<lane>/<filename> paths, keyed off the checked-out branch's ticket id", (t) => {
  const ws = mkWorkspace(t);
  fs.mkdirSync(path.join(ws, ".git"));
  fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/e123b0-lane-runtime-resolver\n");
  const paths = resolveCurrentLanePaths(ws);
  assert.equal(paths.handoffPath, path.join(ws, ".current", "e123b0", "handoff.md"));
  assert.equal(paths.telemetryPath, path.join(ws, ".current", "e123b0", "telemetry.jsonl"));
  assert.equal(paths.metricsPath, path.join(ws, ".current", "e123b0", "metrics.jsonl"));
  assert.equal(paths.usagePath, path.join(ws, ".current", "e123b0", "usage.jsonl"));
  assert.equal(paths.dispatchLogPath, path.join(ws, ".current", "e123b0", "dispatch.jsonl"));
});

test("CALLERS3 (allow-list): grep -rn resolveCurrentLane tools/ gates/ guards/ prompts/ bin/ index.ts names exactly the sanctioned L1-L3 caller set — a NEW unlisted caller still fails this", () => {
  const SANCTIONED_RESOLVE_CURRENT_LANE_CALLERS = [
    "tools/lane-paths.ts",
    "guards/session.ts",
    "tools/drift.ts",
    "tools/handoff-parse.ts",
    "tools/handoff-write.ts",
    "tools/metrics.ts",
    "tools/telemetry.ts",
    "bin/agent-governance-context.mjs",
    "bin/agent-governance-usage-hook.mjs",
    "prompts/build.ts",
    "tools/dispatch-log.ts",
    "tools/lane-migrate.ts",
    "tools/gate-stats.ts",
    "tools/usage-accounting.ts",
    "bin/agc-init.mjs",
    "tools/config.ts",
    "tools/tasks-file.ts",
    "tools/tasks-lane-migrate.ts",
  ].sort();
  const dirs = ["tools", "gates", "guards", "prompts", "bin", "index.ts"];
  let output;
  try {
    output = execFileSync("grep", ["-rn", "resolveCurrentLane", ...dirs], { cwd: PROJECT_ROOT, encoding: "utf-8" });
  } catch (err) {
    if (err.status === 1) {
      output = "";
    } else {
      throw err;
    }
  }
  const files = [
    ...new Set(
      output
        .split("\n")
        .filter((line) => line.length > 0)
        .map((line) => line.split(":")[0]),
    ),
  ].sort();
  assert.deepEqual(
    files,
    SANCTIONED_RESOLVE_CURRENT_LANE_CALLERS,
    `resolveCurrentLane references must be exactly the sanctioned F0 + L1-L3 set — found: ${files.join(", ")}. A missing entry means this allow-list is stale (reconcile against .current/feature-split.md rows 1.0-1.3); an extra, unlisted entry is a genuine new caller — verify it against the feature split before adding it here, never allow-list it blind.`,
  );
});

test("AC1-DL1 (e123b9 J2, spec AC1 — FLIPPED): dispatchLogPath(absoluteWs) is lane-scoped .current/_primary/dispatch.jsonl for a workspace with no .git (PRIMARY_LANE fallback)", () => {
  const ws = "/some/absolute/workspace";
  assert.equal(dispatchLogPath(ws), path.join(ws, ".current", "_primary", "dispatch.jsonl"));
});

test("AC1-DL2: dispatchLogPath(absoluteWs) equals resolveCurrentLanePaths(ws).dispatchLogPath exactly — proves the call site now delegates to the shared resolver instead of restating the join", () => {
  const ws = "/another/absolute/workspace";
  assert.equal(dispatchLogPath(ws), resolveCurrentLanePaths(ws).dispatchLogPath);
});

test("AC1-DL3: dispatchLogPath resolves a RELATIVE workspacePath to an absolute path (path.resolve precedent from tools/handoff-write.ts's getHandoffPath), never returning a relative path", () => {
  const relative = "relative-workspace-dir";
  const result = dispatchLogPath(relative);
  assert.ok(path.isAbsolute(result), `dispatchLogPath("${relative}") must return an absolute path, got: ${result}`);
  assert.equal(result, path.join(path.resolve(relative), ".current", "_primary", "dispatch.jsonl"));
});

test("AC1-DL4 (grep): tools/dispatch-log.ts contains no direct `.current` string-literal join — the path comes ONLY from the lane-path resolver", () => {
  const file = path.join(PROJECT_ROOT, "tools", "dispatch-log.ts");
  const src = fs.readFileSync(file, "utf-8");
  assert.doesNotMatch(
    src,
    /["']\.current["']/,
    "tools/dispatch-log.ts must not construct a `.current` path itself (AC1) — any lane-file path must come from resolveCurrentLanePaths",
  );
});
