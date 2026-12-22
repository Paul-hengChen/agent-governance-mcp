export function hasUnresolvedRefs(handoffState) {
    const refs = handoffState?.external_refs;
    if (!Array.isArray(refs))
        return false;
    return refs.some((r) => r?.state === "unresolved");
}
export function listUnresolvedRefs(handoffState) {
    const refs = handoffState?.external_refs;
    if (!Array.isArray(refs))
        return [];
    return refs.filter((r) => r?.state === "unresolved").map((r) => r.ref);
}
//# sourceMappingURL=external-refs.js.map