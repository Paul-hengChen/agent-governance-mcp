import { CURRENT_VERSIONS, registerMigration } from "./versions.js";
registerMigration({
    kind: "tasks",
    from: 0,
    to: 1,
    up: (input) => ({ schema_version: 1, body: input.body }),
});
registerMigration({
    kind: "tasks",
    from: 1,
    to: 2,
    up: (input) => ({ schema_version: 2, body: input.body }),
});
void CURRENT_VERSIONS.tasks;
//# sourceMappingURL=migrations-tasks.js.map