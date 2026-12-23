import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CURRENT_VERSIONS,
  VERSION_WHEN_ABSENT,
  registerMigration,
  peekVersion,
  runMigrations,
  _clearRegistryForTests,
} from "../dist/schema/versions.js";

function reset() {
  _clearRegistryForTests();
}

test("CURRENT_VERSIONS exposes the four kinds at their E591 levels (handoff 18; tasks, sqlite, config unchanged)", () => {
  assert.equal(CURRENT_VERSIONS.handoff, 18);
  assert.equal(CURRENT_VERSIONS.tasks, 2);
  assert.equal(CURRENT_VERSIONS.sqlite, 2);
  assert.equal(CURRENT_VERSIONS.config, 2);
});

test("VERSION_WHEN_ABSENT is 0", () => {
  assert.equal(VERSION_WHEN_ABSENT, 0);
});

test("registerMigration accepts adjacent integer step", () => {
  reset();
  assert.doesNotThrow(() =>
    registerMigration({ kind: "handoff", from: 0, to: 1, up: (x) => x })
  );
});

test("registerMigration rejects non-adjacent step (to !== from+1)", () => {
  reset();
  assert.throws(
    () => registerMigration({ kind: "handoff", from: 0, to: 2, up: (x) => x }),
    /only adjacent integer steps allowed/
  );
});

test("registerMigration rejects backwards step (to < from)", () => {
  reset();
  assert.throws(
    () => registerMigration({ kind: "handoff", from: 2, to: 1, up: (x) => x }),
    /only adjacent integer steps allowed/
  );
});

test("registerMigration rejects non-integer from", () => {
  reset();
  assert.throws(
    () => registerMigration({ kind: "handoff", from: 0.5, to: 1.5, up: (x) => x }),
    /from\/to must be integers/
  );
});

test("registerMigration rejects non-integer to", () => {
  reset();
  assert.throws(
    () => registerMigration({ kind: "handoff", from: 1, to: 2.5, up: (x) => x }),
    /from\/to must be integers/
  );
});

test("registerMigration rejects NaN from/to", () => {
  reset();
  assert.throws(
    () => registerMigration({ kind: "handoff", from: NaN, to: 1, up: (x) => x }),
    /from\/to must be integers/
  );
});

test("registerMigration rejects negative from/to", () => {
  reset();
  assert.throws(
    () => registerMigration({ kind: "handoff", from: -1, to: 0, up: (x) => x }),
    /from\/to must be non-negative/
  );
});

test("registerMigration idempotent overwrite — last write wins", () => {
  reset();
  registerMigration({ kind: "handoff", from: 0, to: 1, up: () => ({ schema_version: 1, who: "first" }) });
  registerMigration({ kind: "handoff", from: 0, to: 1, up: () => ({ schema_version: 1, who: "second" }) });
  registerMigration({ kind: "handoff", from: 1, to: 2, up: (input) => ({ ...input, schema_version: 2 }) });
  registerMigration({ kind: "handoff", from: 2, to: 3, up: (input) => ({ ...input, schema_version: 3 }) });
  registerMigration({ kind: "handoff", from: 3, to: 4, up: (input) => ({ ...input, schema_version: 4 }) });
  registerMigration({ kind: "handoff", from: 4, to: 5, up: (input) => ({ ...input, schema_version: 5 }) });
  registerMigration({ kind: "handoff", from: 5, to: 6, up: (input) => ({ ...input, schema_version: 6 }) });
  registerMigration({ kind: "handoff", from: 6, to: 7, up: (input) => ({ ...input, schema_version: 7 }) });
  registerMigration({ kind: "handoff", from: 7, to: 8, up: (input) => ({ ...input, schema_version: 8 }) });
  registerMigration({ kind: "handoff", from: 8, to: 9, up: (input) => ({ ...input, schema_version: 9, hop_count: 0 }) });
  registerMigration({ kind: "handoff", from: 9, to: 10, up: (input) => ({ ...input, schema_version: 10 }) });
  registerMigration({ kind: "handoff", from: 10, to: 11, up: (input) => ({ ...input, schema_version: 11 }) });
  registerMigration({ kind: "handoff", from: 11, to: 12, up: (input) => ({ ...input, schema_version: 12, qa_rounds_total: 0, review_rounds_total: 0, visual_rounds_total: 0 }) });
  registerMigration({ kind: "handoff", from: 12, to: 13, up: (input) => ({ ...input, schema_version: 13 }) });
  registerMigration({ kind: "handoff", from: 13, to: 14, up: (input) => ({ ...input, schema_version: 14 }) });
  registerMigration({ kind: "handoff", from: 14, to: 15, up: (input) => ({ ...input, schema_version: 15 }) });
  registerMigration({ kind: "handoff", from: 15, to: 16, up: (input) => ({ ...input, schema_version: 16 }) });
  registerMigration({ kind: "handoff", from: 16, to: 17, up: (input) => ({ ...input, schema_version: 17 }) });
  registerMigration({ kind: "handoff", from: 17, to: 18, up: (input) => ({ ...input, schema_version: 18 }) });
  const result = runMigrations("handoff", {});
  assert.equal(result.payload.who, "second");
});

test("peekVersion reads numeric schema_version from object", () => {
  assert.equal(peekVersion({ schema_version: 3 }), 3);
});

test("peekVersion collapses null to 0", () => {
  assert.equal(peekVersion(null), 0);
});

test("peekVersion collapses undefined to 0", () => {
  assert.equal(peekVersion(undefined), 0);
});

test("peekVersion collapses non-object (number) to 0", () => {
  assert.equal(peekVersion(42), 0);
});

test("peekVersion collapses non-object (string) to 0", () => {
  assert.equal(peekVersion("1"), 0);
});

test("peekVersion collapses object with string schema_version to 0", () => {
  assert.equal(peekVersion({ schema_version: "1" }), 0);
});

test("peekVersion collapses NaN schema_version to 0", () => {
  assert.equal(peekVersion({ schema_version: NaN }), 0);
});

test("peekVersion collapses Infinity schema_version to 0", () => {
  assert.equal(peekVersion({ schema_version: Infinity }), 0);
});

test("peekVersion collapses negative schema_version to 0", () => {
  assert.equal(peekVersion({ schema_version: -1 }), 0);
});

test("peekVersion floors fractional schema_version", () => {
  assert.equal(peekVersion({ schema_version: 1.9 }), 1);
});

test("peekVersion returns 0 when schema_version field missing", () => {
  assert.equal(peekVersion({ other: "data" }), 0);
});

test("peekVersion handles array as non-object payload", () => {
  assert.equal(peekVersion([1, 2, 3]), 0);
});

test("runMigrations no-op when current === target (handoff at 18, E591)", () => {
  reset();
  registerMigration({ kind: "handoff", from: 0, to: 1, up: (input) => ({ ...input, schema_version: 1 }) });
  registerMigration({ kind: "handoff", from: 1, to: 2, up: (input) => ({ ...input, schema_version: 2 }) });
  registerMigration({ kind: "handoff", from: 2, to: 3, up: (input) => ({ ...input, schema_version: 3 }) });
  registerMigration({ kind: "handoff", from: 3, to: 4, up: (input) => ({ ...input, schema_version: 4 }) });
  registerMigration({ kind: "handoff", from: 4, to: 5, up: (input) => ({ ...input, schema_version: 5 }) });
  registerMigration({ kind: "handoff", from: 5, to: 6, up: (input) => ({ ...input, schema_version: 6 }) });
  registerMigration({ kind: "handoff", from: 6, to: 7, up: (input) => ({ ...input, schema_version: 7 }) });
  registerMigration({ kind: "handoff", from: 7, to: 8, up: (input) => ({ ...input, schema_version: 8 }) });
  registerMigration({ kind: "handoff", from: 8, to: 9, up: (input) => ({ ...input, schema_version: 9, hop_count: 0 }) });
  registerMigration({ kind: "handoff", from: 9, to: 10, up: (input) => ({ ...input, schema_version: 10 }) });
  registerMigration({ kind: "handoff", from: 10, to: 11, up: (input) => ({ ...input, schema_version: 11 }) });
  registerMigration({ kind: "handoff", from: 11, to: 12, up: (input) => ({ ...input, schema_version: 12, qa_rounds_total: 0, review_rounds_total: 0, visual_rounds_total: 0 }) });
  registerMigration({ kind: "handoff", from: 12, to: 13, up: (input) => ({ ...input, schema_version: 13 }) });
  registerMigration({ kind: "handoff", from: 13, to: 14, up: (input) => ({ ...input, schema_version: 14 }) });
  registerMigration({ kind: "handoff", from: 14, to: 15, up: (input) => ({ ...input, schema_version: 15 }) });
  registerMigration({ kind: "handoff", from: 15, to: 16, up: (input) => ({ ...input, schema_version: 16 }) });
  registerMigration({ kind: "handoff", from: 16, to: 17, up: (input) => ({ ...input, schema_version: 17 }) });
  registerMigration({ kind: "handoff", from: 17, to: 18, up: (input) => ({ ...input, schema_version: 18 }) });
  const result = runMigrations("handoff", { schema_version: 18, kept: true });
  assert.deepEqual(result.applied, []);
  assert.equal(result.fromVersion, 18);
  assert.equal(result.toVersion, 18);
  assert.equal(result.payload.kept, true);
});

test("runMigrations applies single v1→v2 step", () => {
  reset();
  registerMigration({
    kind: "config",
    from: 1,
    to: 2,
    up: (input) => ({ ...input, schema_version: 2, migrated_from_v1: true }),
  });
  const result = runMigrations("config", { schema_version: 1, legacy: "field" });
  assert.deepEqual(result.applied, [2]);
  assert.equal(result.fromVersion, 1);
  assert.equal(result.toVersion, 2);
  assert.equal(result.payload.migrated_from_v1, true);
  assert.equal(result.payload.legacy, "field");
});

test("runMigrations refuses-loud when on-disk version > current (AC-4; server max 18, E591)", () => {
  reset();
  assert.throws(
    () => runMigrations("handoff", { schema_version: 99 }),
    /on-disk version 99 > server max 18/
  );
});

test("runMigrations refuse-loud message names the kind", () => {
  reset();
  assert.throws(
    () => runMigrations("sqlite", { schema_version: 7 }),
    /sqlite on-disk version 7/
  );
});

test("runMigrations refuses-loud on missing step", () => {
  reset();
  assert.throws(
    () => runMigrations("handoff", {}),
    /missing migration step handoff v0→v1/
  );
});

test("runMigrations composes a multi-step chain v0→v2 (now the real config target)", () => {
  reset();
  registerMigration({
    kind: "config",
    from: 0,
    to: 1,
    up: (input) => ({ ...input, schema_version: 1, step1: true }),
  });
  registerMigration({
    kind: "config",
    from: 1,
    to: 2,
    up: (input) => ({ ...input, schema_version: 2, step2: true }),
  });
  const result = runMigrations("config", { taskPaths: ["tasks.md"] });
  assert.deepEqual(result.applied, [1, 2]);
  assert.equal(result.payload.step1, true);
  assert.equal(result.payload.step2, true);
  assert.equal(result.payload.taskPaths[0], "tasks.md");
});

test("runMigrations threads payload through steps (output of N = input of N+1)", () => {
  reset();
  const sentinel = Symbol("threaded");
  registerMigration({
    kind: "tasks",
    from: 0,
    to: 1,
    up: (input) => {
      assert.equal(input.original, true);
      return { schema_version: 1, midpoint: true };
    },
  });
  registerMigration({
    kind: "tasks",
    from: 1,
    to: 2,
    up: (input) => {
      assert.equal(input.midpoint, true);
      return { schema_version: 2, threaded: sentinel };
    },
  });
  const result = runMigrations("tasks", { original: true });
  assert.equal(result.payload.threaded, sentinel);
});

test("_clearRegistryForTests empties the registry", () => {
  registerMigration({ kind: "handoff", from: 0, to: 1, up: (x) => x });
  _clearRegistryForTests();
  assert.throws(
    () => runMigrations("handoff", {}),
    /missing migration step/
  );
});
