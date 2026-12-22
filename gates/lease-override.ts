export const LEASE_OVERRIDE_NOTE_RE = /^lease-override:/;

export function classifyLeaseOverride(
  input: { lease_override?: boolean; pending_notes?: string[] } | null | undefined,
): "absent" | "audited" | "unaudited" {
  if (input?.lease_override !== true) return "absent";
  return LEASE_OVERRIDE_NOTE_RE.test(input.pending_notes?.[0] ?? "")
    ? "audited"
    : "unaudited";
}
