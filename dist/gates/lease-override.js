export const LEASE_OVERRIDE_NOTE_RE = /^lease-override:/;
export function classifyLeaseOverride(input) {
    if (input?.lease_override !== true)
        return "absent";
    return LEASE_OVERRIDE_NOTE_RE.test(input.pending_notes?.[0] ?? "")
        ? "audited"
        : "unaudited";
}
//# sourceMappingURL=lease-override.js.map