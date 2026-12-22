export function hasUnresolvedRefs(
  handoffState: { external_refs?: { ref: string; state: string }[] } | null | undefined,
): boolean {
  const refs = handoffState?.external_refs;
  if (!Array.isArray(refs)) return false;
  return refs.some((r) => r?.state === "unresolved");
}

export function listUnresolvedRefs(
  handoffState: { external_refs?: { ref: string; state: string }[] } | null | undefined,
): string[] {
  const refs = handoffState?.external_refs;
  if (!Array.isArray(refs)) return [];
  return refs.filter((r) => r?.state === "unresolved").map((r) => r.ref);
}
