export const CURRENT_VERSIONS = {
    handoff: 18,
    tasks: 2,
    sqlite: 2,
    config: 2,
};
export const VERSION_WHEN_ABSENT = 0;
const registry = new Map();
export function registerMigration(m) {
    if (!Number.isInteger(m.from) || !Number.isInteger(m.to)) {
        throw new Error(`schema-versioning: ${m.kind} ${m.from}→${m.to}: from/to must be integers.`);
    }
    if (m.from < 0 || m.to < 0) {
        throw new Error(`schema-versioning: ${m.kind} ${m.from}→${m.to}: from/to must be non-negative.`);
    }
    if (m.to !== m.from + 1) {
        throw new Error(`schema-versioning: ${m.kind} ${m.from}→${m.to}: only adjacent integer steps allowed (to === from + 1).`);
    }
    let kindMap = registry.get(m.kind);
    if (!kindMap) {
        kindMap = new Map();
        registry.set(m.kind, kindMap);
    }
    kindMap.set(m.from, m);
}
export function peekVersion(raw) {
    if (!raw || typeof raw !== "object")
        return VERSION_WHEN_ABSENT;
    const v = raw.schema_version;
    if (typeof v === "number" && Number.isFinite(v) && v >= 0)
        return Math.floor(v);
    return VERSION_WHEN_ABSENT;
}
export function runMigrations(kind, raw) {
    const target = CURRENT_VERSIONS[kind];
    const current = peekVersion(raw);
    if (current > target) {
        throw new Error(`⛔ schema-versioning: ${kind} on-disk version ${current} > server max ${target}. ` +
            `This artifact was written by a newer server. Upgrade the server or migrate manually.`);
    }
    if (current === target) {
        return { payload: raw, fromVersion: current, toVersion: target, applied: [] };
    }
    let payload = raw;
    const applied = [];
    const kindMap = registry.get(kind);
    for (let v = current; v < target; v++) {
        const step = kindMap?.get(v);
        if (!step) {
            throw new Error(`⛔ schema-versioning: missing migration step ${kind} v${v}→v${v + 1}. ` +
                `Register one via registerMigration() before any read of this artifact.`);
        }
        payload = step.up(payload);
        applied.push(v + 1);
    }
    return { payload: payload, fromVersion: current, toVersion: target, applied };
}
export function _clearRegistryForTests() {
    registry.clear();
}
//# sourceMappingURL=versions.js.map