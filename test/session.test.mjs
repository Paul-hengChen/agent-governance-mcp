import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import {
  markStateRead,
  hasReadState,
  enforcePreFlight,
  verifyFreshness,
  refreshSnapshotFor,
  resetSession,
  cleanupStaleSessions,
} from "../dist/guards/session.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twsess-"));
  const handoff = resolveCurrentLanePaths(ws).handoffPath;
  fs.mkdirSync(path.dirname(handoff), { recursive: true });
  fs.writeFileSync(handoff, "---\nactive_feature: t\nstatus: In_Progress\nlast_updated: t\n---\n");
  return { ws, handoff };
}

test("enforcePreFlight blocks tools until markStateRead is called", () => {
  const { ws } = mkWorkspace();
  resetSession(ws);

  assert.equal(hasReadState(ws), false);
  assert.throws(() => enforcePreFlight(ws, "tw_update_state"), /BLOCKED/);

  markStateRead(ws);
  assert.equal(hasReadState(ws), true);
  assert.doesNotThrow(() => enforcePreFlight(ws, "tw_update_state"));
});

test("verifyFreshness passes when on-disk mtime matches the snapshot", () => {
  const { ws, handoff } = mkWorkspace();
  resetSession(ws);
  markStateRead(ws);
  assert.doesNotThrow(() => verifyFreshness(ws, handoff, "handoff"));
});

test("verifyFreshness throws when another writer touches the file", () => {
  const { ws, handoff } = mkWorkspace();
  resetSession(ws);
  markStateRead(ws);

  const future = (Date.now() + 60_000) / 1000;
  fs.utimesSync(handoff, future, future);

  assert.throws(() => verifyFreshness(ws, handoff, "handoff"), /STATE DRIFT/);
});

test("verifyFreshness handles missing-file mtime symmetrically", () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twsess-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  const handoff = resolveCurrentLanePaths(ws).handoffPath;

  resetSession(ws);
  markStateRead(ws);

  fs.mkdirSync(path.dirname(handoff), { recursive: true });
  fs.writeFileSync(handoff, "appeared");
  assert.throws(() => verifyFreshness(ws, handoff, "handoff"), /STATE DRIFT/);
});

test("verifyFreshness is a no-op when there is no session at all", () => {
  const { ws, handoff } = mkWorkspace();
  resetSession(ws);
  assert.doesNotThrow(() => verifyFreshness(ws, handoff, "handoff"));
});

test("refreshSnapshotFor lets a successful writer keep using the session", () => {
  const { ws, handoff } = mkWorkspace();
  resetSession(ws);
  markStateRead(ws);

  const future = (Date.now() + 60_000) / 1000;
  fs.utimesSync(handoff, future, future);
  refreshSnapshotFor(ws, handoff, "handoff");

  assert.doesNotThrow(() => verifyFreshness(ws, handoff, "handoff"));
});

test("cleanupStaleSessions evicts old sessions and keeps fresh ones", async () => {
  const a = fs.mkdtempSync(path.join(os.tmpdir(), "twsess-a-"));
  const b = fs.mkdtempSync(path.join(os.tmpdir(), "twsess-b-"));
  resetSession(a);
  resetSession(b);
  markStateRead(a);

  await new Promise((r) => setTimeout(r, 20));
  markStateRead(b);

  cleanupStaleSessions(10);
  assert.equal(hasReadState(a), false, "A should have been evicted");
  assert.equal(hasReadState(b), true, "B is fresh and must remain");
});

test("resetSession clears the pre-flight flag", () => {
  const { ws } = mkWorkspace();
  markStateRead(ws);
  assert.equal(hasReadState(ws), true);
  resetSession(ws);
  assert.equal(hasReadState(ws), false);
});
