// Coded by @qa-engineer
// Tests for tools/lane-migrate.ts, which moves a workspace's per-lane files from the flat `.current/` layout into
// the per-lane `.current/<lane>/` layout (specs/e123a-lane-layout-migration.md AC6, AC7, AC10, AC15).
// Labels: FL (flat to lane), CONFLICT, CALLERS1, COUNT (moved + skipped count).
// Rationale: specs/e260g-comment-rationale.md (test/lane-migrate.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { migrateFlatToLane, hasFlatLaneFiles } from "../dist/tools/lane-migrate.js";
import { LANE_FILES } from "../dist/tools/lane-paths.js";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

// A minimal, real-shaped handoff.md whose active_feature resolves (via
// resolveLaneName) to lane "e163" — the spec's own AC4 worked example.
function handoffBody(activeFeature) {
  return `---
schema_version: 15
active_feature: "${activeFeature}"
status: "In_Progress"
last_updated: "2026-01-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
---
## Completed
- 無

## Pending & Handoff Notes
- 無
`;
}

function mkFlatWorkspace(prefix = "lane-migrate-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function currentDir(ws) {
  return path.join(ws, ".current");
}

function writeFlatFile(ws, filename, content) {
  fs.writeFileSync(path.join(currentDir(ws), filename), content);
}

function laneDir(ws, lane) {
  return path.join(currentDir(ws), lane);
}

// LANE_FILES also carries "tasks" (tasks.md), marked `noFlatCounterpart`: its older location is not flat
// `.current/tasks.md`, so the runner never moves it. OPTIONAL_FILENAMES and ALL_FILENAMES stay derived from the
// full registry; assertions about what the runner MOVES use MOVABLE_FILENAMES, the same filter lane-migrate.ts
// applies.
const OPTIONAL_FILENAMES = LANE_FILES.filter((f) => !f.required).map((f) => f.filename);
const ALL_FILENAMES = LANE_FILES.map((f) => f.filename);
const MOVABLE_FILENAMES = LANE_FILES.filter((f) => !f.noFlatCounterpart).map((f) => f.filename);
const MOVABLE_OPTIONAL_FILENAMES = LANE_FILES.filter((f) => !f.required && !f.noFlatCounterpart).map(
  (f) => f.filename,
);

// Seeds every LANE_FILES entry the runner moves, including pendingTickets and baseSha, but not tasks
// (noFlatCounterpart). The name "Five" is kept so call sites stay unchanged; callers compare against
// MOVABLE_FILENAMES / MOVABLE_OPTIONAL_FILENAMES, both derived from LANE_FILES, so the helper tracks the registry.
function seedAllFiveFiles(ws, activeFeature) {
  writeFlatFile(ws, "handoff.md", handoffBody(activeFeature));
  writeFlatFile(ws, "telemetry.jsonl", '{"ts":"t1","gate":"g","error_code":"e","agent_id":"a","feature":"f"}\n');
  writeFlatFile(ws, "metrics.jsonl", '{"ts":"t1","feature":"f"}\n');
  writeFlatFile(ws, "usage.jsonl", '{"ts":"t1","tokens":100}\n');
  writeFlatFile(ws, "dispatch.jsonl", '{"ts":"t1","feature":"f","agent_id":"a","dispatch_mechanism":"task","dispatch_mechanism_tier":"fable"}\n');
  writeFlatFile(ws, "pending-tickets.md", "# pending tickets\n\nA seeded finding.\n");
  writeFlatFile(ws, "base-sha", "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2");
}

// ============================================================================
// AC6 — flat -> lane
// ============================================================================

test("FL1: full-fixture move — all 5 present files move from flat .current/ into .current/<lane>/, none touched by non-LANE_FILES paths", async () => {
  const ws = mkFlatWorkspace();
  seedAllFiveFiles(ws, "e163-ci-gate-ordering");
  // Non-lane files that must NEVER be touched.
  fs.writeFileSync(path.join(currentDir(ws), ".config.json"), '{"taskPattern":"x"}');
  fs.writeFileSync(path.join(currentDir(ws), "exemptions.json"), "{}");
  fs.writeFileSync(path.join(ws, "tasks.md"), "# tasks\n");
  fs.writeFileSync(path.join(currentDir(ws), "feature-split.md"), "# split\n");

  const result = await migrateFlatToLane(ws, { lane: "e163" });
  assert.equal(result.lane, "e163", "lane must be derived via resolveLaneName(active_feature)");
  assert.deepEqual(result.moved.sort(), MOVABLE_FILENAMES.slice().sort(), "all 5 present files must be reported moved");
  assert.deepEqual(result.skipped, [], "nothing skipped when all 5 are present");

  for (const filename of MOVABLE_FILENAMES) {
    assert.ok(fs.existsSync(path.join(laneDir(ws, "e163"), filename)), `${filename} must exist under .current/e163/`);
    assert.ok(!fs.existsSync(path.join(currentDir(ws), filename)), `${filename} must no longer exist at the flat path`);
  }

  // Never-touched files verification.
  assert.equal(fs.readFileSync(path.join(currentDir(ws), ".config.json"), "utf-8"), '{"taskPattern":"x"}', ".config.json must be untouched");
  assert.equal(fs.readFileSync(path.join(currentDir(ws), "exemptions.json"), "utf-8"), "{}", "exemptions.json must be untouched");
  assert.equal(fs.readFileSync(path.join(ws, "tasks.md"), "utf-8"), "# tasks\n", "tasks.md must be untouched");
  assert.equal(fs.readFileSync(path.join(currentDir(ws), "feature-split.md"), "utf-8"), "# split\n", "feature-split.md must be untouched");
});

test("FL2: handoff-only fixture — the 4 optional sidecars are skipped silently, no error, moved contains only handoff.md", async () => {
  const ws = mkFlatWorkspace();
  writeFlatFile(ws, "handoff.md", handoffBody("e163-ci-gate-ordering"));

  const result = await migrateFlatToLane(ws, { lane: "e163" });
  assert.deepEqual(result.moved, ["handoff.md"]);
  assert.deepEqual(result.skipped.sort(), MOVABLE_OPTIONAL_FILENAMES.slice().sort(), "all 4 optional entries absent at the source must be reported skipped");
  assert.ok(fs.existsSync(path.join(laneDir(ws, "e163"), "handoff.md")));
  for (const filename of MOVABLE_OPTIONAL_FILENAMES) {
    assert.ok(!fs.existsSync(path.join(laneDir(ws, "e163"), filename)), `${filename} must not be materialized when absent at the source`);
  }
});

test("FL3: a missing required entry (handoff.md absent) throws and moves nothing", async () => {
  const ws = mkFlatWorkspace();
  writeFlatFile(ws, "telemetry.jsonl", "{}\n"); // optional file present, but handoff.md missing
  await assert.rejects(() => migrateFlatToLane(ws, { lane: "e163" }), /required lane file handoff\.md not found/);
  // Nothing moved: the optional file must still be at its flat path.
  assert.ok(fs.existsSync(path.join(currentDir(ws), "telemetry.jsonl")), "no move may have occurred when the required entry is absent");
});

test("FL4 (e123b9 J2, spec AC2, Decision 1 — FLIPPED): with no opts.lane, migrateFlatToLane derives the destination from resolveCurrentLane(ws) (PRIMARY_LANE for a workspace with no .git), NOT from the flat handoff's active_feature (the retired D1 fallback)", async () => {
  const ws = mkFlatWorkspace();
  // active_feature names a real ticket-id-shaped token ("e163..."), but the
  // lane must NOT be derived from it: this workspace has no .git, so
  // resolveCurrentLane falls back to PRIMARY_LANE regardless of
  // active_feature's content. (AC2; the old D1 fallback that read the lane
  // from active_feature is retired)
  writeFlatFile(ws, "handoff.md", handoffBody("e163-ci-gate-ordering"));
  const result = await migrateFlatToLane(ws); // no opts.lane — exercise the real default
  assert.equal(result.lane, "_primary", "AC2: default lane is resolveCurrentLane(ws), not resolveLaneName(active_feature)");
  assert.ok(fs.existsSync(path.join(laneDir(ws, "_primary"), "handoff.md")));
  assert.ok(!fs.existsSync(laneDir(ws, "e163")), "the retired active_feature-derived lane must NOT be used");
});

test("FL5 (e123b9 J2, spec AC2 proof — Decision 1): a checked-out feat/<id>-* branch wins over a flat handoff's active_feature naming a DIFFERENT ticket", async () => {
  const ws = mkFlatWorkspace();
  // active_feature names a DIFFERENT ticket than the checked-out branch.
  writeFlatFile(ws, "handoff.md", handoffBody("e999-some-other-stale-ticket"));
  fs.mkdirSync(path.join(ws, ".git"));
  fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/e163-ci-gate-ordering\n");
  const result = await migrateFlatToLane(ws); // no opts.lane
  assert.equal(result.lane, "e163", "the migrated lane must match the checked-out branch, not the stale active_feature");
  assert.ok(fs.existsSync(path.join(laneDir(ws, "e163"), "handoff.md")));
  assert.ok(!fs.existsSync(laneDir(ws, "e999")), "the stale active_feature-derived lane must never be created");
});

// ============================================================================
// AC7 — conflict: refuse, never clobber.
// ============================================================================

test("CONFLICT1: a pre-existing DIFFERING .current/<lane>/handoff.md throws, and BOTH the source and destination stay byte-unchanged", async () => {
  const ws = mkFlatWorkspace();
  const flatBody = handoffBody("e163-ci-gate-ordering");
  writeFlatFile(ws, "handoff.md", flatBody);
  fs.mkdirSync(laneDir(ws, "e163"), { recursive: true });
  const conflictingBody = handoffBody("e163-some-other-stale-run");
  fs.writeFileSync(path.join(laneDir(ws, "e163"), "handoff.md"), conflictingBody);

  await assert.rejects(() => migrateFlatToLane(ws, { lane: "e163" }), /already exists with different.*content|refusing to clobber/);

  assert.equal(fs.readFileSync(path.join(currentDir(ws), "handoff.md"), "utf-8"), flatBody, "the flat SOURCE must be byte-unchanged after a refused move");
  assert.equal(fs.readFileSync(path.join(laneDir(ws, "e163"), "handoff.md"), "utf-8"), conflictingBody, "the conflicting DESTINATION must be byte-unchanged after a refused move — no silent clobber");
});

test("CONFLICT2 (documented safety posture, not itself an AC): an IDENTICAL-content destination is treated as a resumed move — the redundant source is dropped, no throw", async () => {
  const ws = mkFlatWorkspace();
  const body = handoffBody("e163-ci-gate-ordering");
  writeFlatFile(ws, "handoff.md", body);
  fs.mkdirSync(laneDir(ws, "e163"), { recursive: true });
  fs.writeFileSync(path.join(laneDir(ws, "e163"), "handoff.md"), body); // byte-identical to the source

  const result = await migrateFlatToLane(ws, { lane: "e163" });
  assert.deepEqual(result.moved, ["handoff.md"], "an identical-content destination still counts as moved (idempotent resume)");
  assert.equal(fs.readFileSync(path.join(laneDir(ws, "e163"), "handoff.md"), "utf-8"), body, "the destination content is unchanged (still byte-identical)");
  assert.ok(!fs.existsSync(path.join(currentDir(ws), "handoff.md")), "the redundant flat source must be removed, not left behind");
});

// ============================================================================
// The migration is wired into the server only through the lock-free core migrateFlatToLaneLocked. The public
// lock-acquiring wrapper stays referenced only inside tools/lane-migrate.ts: a
// caller already holding the per-lane lock must call the core, or it would self-deadlock re-acquiring the lock (AC12).
// ============================================================================

test("CALLERS1 (e123b9 J2, spec AC12): the PUBLIC migrateFlatToLane( wrapper is CALLED ONLY in tools/lane-migrate.ts's own SOURCE — never by readHandoffState/writeHandoffStateCore/tw_get_state/tw_update_state/any gates/ predicate/index.ts/TOOL_REGISTRY", () => {
  // Scoped to the TypeScript source tree (not dist/, which also names the symbols, nor test/). Matches an actual
  // CALL, the name directly followed by "(", so "migrateFlatToLaneLocked(" never counts and neither do comments in
  // tools/handoff-parse.ts and tools/handoff-write.ts that merely name the wrapper in prose.
  const dirs = ["tools", "gates", "guards", "prompts", "bin", "index.ts"];
  let output;
  try {
    output = execFileSync(
      "grep",
      ["-rnE", "-e", "migrateFlatToLane\\(", "--include=*.ts", ...dirs],
      { cwd: PROJECT_ROOT, encoding: "utf-8" },
    );
  } catch (err) {
    if (err.status === 1) output = "";
    else throw err;
  }
  const files = new Set(
    output
      .split("\n")
      .filter((line) => line.length > 0)
      .map((line) => line.split(":")[0]),
  );
  assert.deepEqual(
    [...files],
    ["tools/lane-migrate.ts"],
    `The public migrateFlatToLane( wrapper must be CALLED ONLY inside tools/lane-migrate.ts's own source — found in: ${[...files].join(", ")}`,
  );
});

test("CALLERS-LOCKED (e123b9 J2, spec AC12/AC13 — allow-list): migrateFlatToLaneLocked's production callers are exactly tools/handoff-parse.ts (readHandoffState, AC3) and tools/handoff-write.ts (writeHandoffStateCore, AC3) — a NEW unlisted caller still fails this", () => {
  const SANCTIONED_LOCKED_CORE_CALLERS = ["tools/handoff-parse.ts", "tools/handoff-write.ts", "tools/lane-migrate.ts"].sort();
  const dirs = ["tools", "gates", "guards", "prompts", "bin", "index.ts"];
  let output;
  try {
    output = execFileSync("grep", ["-rlw", "migrateFlatToLaneLocked", "--include=*.ts", ...dirs], {
      cwd: PROJECT_ROOT,
      encoding: "utf-8",
    });
  } catch (err) {
    if (err.status === 1) output = "";
    else throw err;
  }
  const files = output.split("\n").filter((l) => l.length > 0).sort();
  assert.deepEqual(
    files,
    SANCTIONED_LOCKED_CORE_CALLERS,
    `migrateFlatToLaneLocked callers must be exactly the sanctioned AC3 own-workspace entry points — found: ${files.join(", ")}`,
  );
});

// ============================================================================
// AC15 — the runner's moved-or-skipped key count equals the MOVABLE subset of LANE_FILES.length on the full
// fixture, derived from the registry. "tasks" is registered but noFlatCounterpart, so the runner neither moves nor
// skips it and it must be excluded from the count.
// ============================================================================

test("COUNT1: migrateFlatToLane's moved+skipped count equals MOVABLE_FILENAMES.length (LANE_FILES minus the noFlatCounterpart tasks entry) on the full 5-file fixture", async () => {
  const ws = mkFlatWorkspace();
  seedAllFiveFiles(ws, "e163-ci-gate-ordering");
  const result = await migrateFlatToLane(ws, { lane: "e163" });
  assert.equal(result.moved.length + result.skipped.length, MOVABLE_FILENAMES.length);
});

// ============================================================================
// AC15 — sidecar merge at migration: a pre-existing lane sidecar merges with the flat source's lines first (flat =
// oldest), never refuses, and is atomic. handoff.md is unchanged by this AC (CONFLICT1 covers its
// refuse-on-differing-content posture); this block covers the 4 optional LANE_FILES entries.
// ============================================================================

const MERGE_CASES = [
  ["telemetry.jsonl", '{"ts":"t1","gate":"g1"}\n', '{"ts":"t2","gate":"g2"}\n', '{"ts":"c1","gate":"gc1"}\n', '{"ts":"c2","gate":"gc2"}\n'],
  ["metrics.jsonl", '{"ts":"t1","feature":"f1"}\n', '{"ts":"t2","feature":"f2"}\n', '{"ts":"c1","feature":"fc1"}\n', '{"ts":"c2","feature":"fc2"}\n'],
  ["usage.jsonl", '{"ts":"t1","tokens":10}\n', '{"ts":"t2","tokens":20}\n', '{"ts":"c1","tokens":30}\n', '{"ts":"c2","tokens":40}\n'],
  ["dispatch.jsonl", '{"ts":"t1","feature":"f1"}\n', '{"ts":"t2","feature":"f2"}\n', '{"ts":"c1","feature":"fc1"}\n', '{"ts":"c2","feature":"fc2"}\n'],
];

for (const [filename, flatA, flatB, laneC, laneD] of MERGE_CASES) {
  test(`MERGE1 (AC15): migrateFlatToLane merges a pre-existing lane ${filename} — flat lines [A,B] first, then the lane's own pre-existing lines [C,D], flat source removed, no throw`, async () => {
    const ws = mkFlatWorkspace();
    writeFlatFile(ws, "handoff.md", handoffBody("e163-ci-gate-ordering"));
    writeFlatFile(ws, filename, flatA + flatB);
    fs.mkdirSync(laneDir(ws, "e163"), { recursive: true });
    fs.writeFileSync(path.join(laneDir(ws, "e163"), filename), laneC + laneD);

    const result = await migrateFlatToLane(ws, { lane: "e163" });
    assert.ok(!result.alreadyMigrated, "a genuine merge run, not a race-loser no-op");
    assert.ok(result.moved.includes(filename), `${filename} must be reported moved`);
    assert.ok(result.merged.includes(filename), `${filename} must be reported merged (AC15), not a plain rename`);

    const merged = fs.readFileSync(path.join(laneDir(ws, "e163"), filename), "utf-8");
    assert.equal(merged, flatA + flatB + laneC + laneD, "merged content must be exactly flat-lines-then-lane-lines, in that order");
    assert.ok(!fs.existsSync(path.join(currentDir(ws), filename)), "the flat source must be removed after a successful merge");
  });
}

test("MERGE2 (AC15): a fixture with ONLY a flat sidecar (no pre-existing lane file) behaves exactly as a plain move — AC8 unaffected, merge branch never exercised", async () => {
  const ws = mkFlatWorkspace();
  writeFlatFile(ws, "handoff.md", handoffBody("e163-ci-gate-ordering"));
  writeFlatFile(ws, "telemetry.jsonl", '{"ts":"solo"}\n');

  const result = await migrateFlatToLane(ws, { lane: "e163" });
  assert.ok(result.moved.includes("telemetry.jsonl"));
  assert.ok(!result.merged.includes("telemetry.jsonl"), "no pre-existing lane file -> plain rename, not a merge");
  assert.equal(fs.readFileSync(path.join(laneDir(ws, "e163"), "telemetry.jsonl"), "utf-8"), '{"ts":"solo"}\n');
});

test("MERGE3 (AC15): a flat sidecar with no trailing newline gets a separator inserted so the two JSONL streams never fuse into one malformed line", async () => {
  const ws = mkFlatWorkspace();
  writeFlatFile(ws, "handoff.md", handoffBody("e163-ci-gate-ordering"));
  writeFlatFile(ws, "usage.jsonl", '{"ts":"no-trailing-newline"}'); // deliberately no \n
  fs.mkdirSync(laneDir(ws, "e163"), { recursive: true });
  fs.writeFileSync(path.join(laneDir(ws, "e163"), "usage.jsonl"), '{"ts":"lane-line"}\n');

  await migrateFlatToLane(ws, { lane: "e163" });
  const merged = fs.readFileSync(path.join(laneDir(ws, "e163"), "usage.jsonl"), "utf-8");
  assert.equal(merged, '{"ts":"no-trailing-newline"}\n{"ts":"lane-line"}\n', "a separator newline must be inserted between the two streams");
});

test("MERGE4 (AC15): handoff.md (the required entry) is UNCHANGED by AC15 — a differing pre-existing lane handoff.md still refuses (CONFLICT1's posture), never merges", async () => {
  const ws = mkFlatWorkspace();
  const flatBody = handoffBody("e163-ci-gate-ordering");
  writeFlatFile(ws, "handoff.md", flatBody);
  fs.mkdirSync(laneDir(ws, "e163"), { recursive: true });
  const conflictingBody = handoffBody("e163-some-other-run");
  fs.writeFileSync(path.join(laneDir(ws, "e163"), "handoff.md"), conflictingBody);

  await assert.rejects(() => migrateFlatToLane(ws, { lane: "e163" }), /already exists with different.*content|refusing to clobber/, "handoff.md must never take the sidecar merge branch");
  assert.equal(fs.readFileSync(path.join(laneDir(ws, "e163"), "handoff.md"), "utf-8"), conflictingBody, "the lane handoff.md must be byte-unchanged, never merged with the flat source");
});

test("MERGE5 (AC15): a flat AND lane usage.jsonl present together with NO handoff.md conflict does NOT throw", async () => {
  const ws = mkFlatWorkspace();
  writeFlatFile(ws, "handoff.md", handoffBody("e163-ci-gate-ordering")); // no lane handoff.md yet — no conflict
  writeFlatFile(ws, "usage.jsonl", '{"ts":"flat"}\n');
  fs.mkdirSync(laneDir(ws, "e163"), { recursive: true });
  fs.writeFileSync(path.join(laneDir(ws, "e163"), "usage.jsonl"), '{"ts":"lane"}\n');

  await assert.doesNotReject(() => migrateFlatToLane(ws, { lane: "e163" }));
  assert.equal(fs.readFileSync(path.join(laneDir(ws, "e163"), "usage.jsonl"), "utf-8"), '{"ts":"flat"}\n{"ts":"lane"}\n');
});

// ============================================================================
// pendingTickets moves flat->lane and is never merged. Unlike the four JSONL sidecars (MERGE1-5) it is
// committed markdown, so `isAppendLog` excludes it from the merge branch: identical bytes drop, conflicting bytes
// refuse, as with handoff.md (CONFLICT1/MERGE4). Concatenating would yield duplicate "## Applied" sections and
// duplicate lane_local_ids.
// ============================================================================

test("AC10 (e179): a pendingTickets file present ONLY at the flat source moves in flat->lane like any other optional sidecar", async () => {
  const ws = mkFlatWorkspace();
  writeFlatFile(ws, "handoff.md", handoffBody("e163-ci-gate-ordering"));
  writeFlatFile(ws, "pending-tickets.md", "# pending tickets\n\nA finding.\n");

  const result = await migrateFlatToLane(ws, { lane: "e163" });
  assert.ok(result.moved.includes("pending-tickets.md"));
  assert.ok(!result.merged.includes("pending-tickets.md"), "pending-tickets.md must never be reported merged — it is not a JSONL append log (AC10)");
  assert.equal(fs.readFileSync(path.join(laneDir(ws, "e163"), "pending-tickets.md"), "utf-8"), "# pending tickets\n\nA finding.\n");
});

test("AC10 (e179): matching-content pendingTickets at both flat and lane ends drops the redundant flat copy, never merges — flat->lane, no data loss", async () => {
  const ws = mkFlatWorkspace();
  writeFlatFile(ws, "handoff.md", handoffBody("e163-ci-gate-ordering"));
  const body = "# pending tickets\n\nSame finding on both sides.\n";
  writeFlatFile(ws, "pending-tickets.md", body);
  fs.mkdirSync(laneDir(ws, "e163"), { recursive: true });
  fs.writeFileSync(path.join(laneDir(ws, "e163"), "pending-tickets.md"), body);

  const result = await migrateFlatToLane(ws, { lane: "e163" });
  assert.ok(result.moved.includes("pending-tickets.md"), "identical-content destination still counts as moved (idempotent resume)");
  assert.ok(!result.merged.includes("pending-tickets.md"), "identical content must be a drop, never a merge — concatenating two markdown files would duplicate the content");
  assert.equal(fs.readFileSync(path.join(laneDir(ws, "e163"), "pending-tickets.md"), "utf-8"), body, "the lane copy is unchanged");
  assert.ok(!fs.existsSync(path.join(currentDir(ws), "pending-tickets.md")), "the redundant flat source is removed");
});

test("AC10 (e179): conflicting-content pendingTickets at both flat and lane ends REFUSES the whole run — no silent data loss, never concatenated like a JSONL sidecar", async () => {
  const ws = mkFlatWorkspace();
  writeFlatFile(ws, "handoff.md", handoffBody("e163-ci-gate-ordering"));
  const flatBody = "# pending tickets\n\nFlat-side finding.\n";
  const laneBody = "# pending tickets\n\nLane-side DIFFERENT finding.\n";
  writeFlatFile(ws, "pending-tickets.md", flatBody);
  fs.mkdirSync(laneDir(ws, "e163"), { recursive: true });
  fs.writeFileSync(path.join(laneDir(ws, "e163"), "pending-tickets.md"), laneBody);

  await assert.rejects(
    () => migrateFlatToLane(ws, { lane: "e163" }),
    /already exists with different.*content|refusing to clobber/,
    "conflicting pending-tickets.md must refuse, never silently concatenate (AC10 — concatenating two markdown files would yield two ## Applied sections and duplicate lane_local_ids)",
  );
  assert.equal(fs.readFileSync(path.join(currentDir(ws), "pending-tickets.md"), "utf-8"), flatBody, "the flat SOURCE must be byte-unchanged after a refused move — no data loss");
  assert.equal(fs.readFileSync(path.join(laneDir(ws, "e163"), "pending-tickets.md"), "utf-8"), laneBody, "the conflicting DESTINATION must be byte-unchanged after a refused move — no silent clobber, no data loss");
});

// ============================================================================
// The "tasks" entry is noFlatCounterpart: its older location is the taskPaths-resolved root file, not flat
// `.current/tasks.md`, so the runner and hasFlatLaneFiles ignore it.
// ============================================================================

test("AC2 (e125a): a flat .current/tasks.md is neither moved nor read by migrateFlatToLane — it is untouched and absent from moved/skipped", async () => {
  const ws = mkFlatWorkspace();
  writeFlatFile(ws, "handoff.md", handoffBody("e163-ci-gate-ordering"));
  writeFlatFile(ws, "tasks.md", "<!-- schema_version: 1 -->\n# Tasks\n\n## Active\n- [ ] T01 x\n");

  const result = await migrateFlatToLane(ws, { lane: "e163" });
  assert.ok(!result.moved.includes("tasks.md"), "tasks.md must never be reported moved by the E123 flat->lane runner");
  assert.ok(!result.skipped.includes("tasks.md"), "tasks.md must never be reported skipped either — it is not in the runner's plan at all");
  assert.ok(fs.existsSync(path.join(currentDir(ws), "tasks.md")), "the flat tasks.md must still exist at its original path — never moved");
  assert.ok(!fs.existsSync(path.join(laneDir(ws, "e163"), "tasks.md")), "tasks.md must never be materialized under .current/<lane>/ by this runner");
  assert.equal(
    fs.readFileSync(path.join(currentDir(ws), "tasks.md"), "utf-8"),
    "<!-- schema_version: 1 -->\n# Tasks\n\n## Active\n- [ ] T01 x\n",
    "the flat tasks.md must be byte-unchanged",
  );
});

test("AC2 (e125a): hasFlatLaneFiles ignores a flat .current/tasks.md on its own — it is not an own-workspace migration trigger", () => {
  const ws = mkFlatWorkspace();
  writeFlatFile(ws, "tasks.md", "<!-- schema_version: 1 -->\n# Tasks\n\n## Active\n");
  assert.equal(
    hasFlatLaneFiles(ws),
    false,
    "a flat tasks.md alone must not trip hasFlatLaneFiles — its flat<->lane transition belongs to the tasks lane migration, not the E123 own-workspace trigger",
  );
  // Sanity: an ordinary LANE_FILES entry (e.g. telemetry.jsonl) DOES trip it —
  // proves the false result above is about tasks.md specifically, not a
  // broken predicate.
  writeFlatFile(ws, "telemetry.jsonl", "{}\n");
  assert.equal(hasFlatLaneFiles(ws), true, "an ordinary flat sidecar must still trip hasFlatLaneFiles");
});
