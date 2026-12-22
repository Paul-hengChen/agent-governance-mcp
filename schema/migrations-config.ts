import { CURRENT_VERSIONS, registerMigration } from "./versions.js";

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "config",
  from: 0,
  to: 1,
  up: (input) => ({ ...input, schema_version: 1 }),
});

registerMigration<Record<string, unknown>, Record<string, unknown>>({
  kind: "config",
  from: 1,
  to: 2,
  up: (input) => ({ ...input, schema_version: 2 }),
});

void CURRENT_VERSIONS.config;
