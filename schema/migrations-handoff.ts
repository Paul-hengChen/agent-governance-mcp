import { CURRENT_VERSIONS, registerMigration } from "./versions.js";

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 0,
  to: 1,
  up: (input) => ({ ...input, schema_version: 1 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 1,
  to: 2,
  up: (input) => ({ ...input, schema_version: 2, review_round: 0 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 2,
  to: 3,
  up: (input) => ({ ...input, schema_version: 3, visual_round: 0 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 3,
  to: 4,
  up: (input) => ({ ...input, schema_version: 4 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 4,
  to: 5,
  up: (input) => ({ ...input, schema_version: 5 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 5,
  to: 6,
  up: (input) => ({ ...input, schema_version: 6 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 6,
  to: 7,
  up: (input) => ({ ...input, schema_version: 7 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 7,
  to: 8,
  up: (input) => ({ ...input, schema_version: 8 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 8,
  to: 9,
  up: (input) => ({ ...input, schema_version: 9, hop_count: 0 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 9,
  to: 10,
  up: (input) => ({ ...input, schema_version: 10 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 10,
  to: 11,
  up: (input) => ({ ...input, schema_version: 11 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 11,
  to: 12,
  up: (input) => ({
    ...input,
    schema_version: 12,
    qa_rounds_total: 0,
    review_rounds_total: 0,
    visual_rounds_total: 0,
  }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 12,
  to: 13,
  up: (input) => ({ ...input, schema_version: 13 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 13,
  to: 14,
  up: (input) => ({ ...input, schema_version: 14 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 14,
  to: 15,
  up: (input) => ({ ...input, schema_version: 15 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 15,
  to: 16,
  up: (input) => ({ ...input, schema_version: 16 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 16,
  to: 17,
  up: (input) => {
    const { chain_path: _c, qa_round: _q, qa_rounds_total: _t, ...rest } = input;
    return { ...rest, schema_version: 17 };
  },
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "handoff",
  from: 17,
  to: 18,
  up: (input) => {
    const { visual_round: _v, visual_rounds_total: _vt, ...rest } = input;
    return { ...rest, schema_version: 18 };
  },
});

void CURRENT_VERSIONS.handoff;
