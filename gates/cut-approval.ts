export function hasCutApproval(
  handoffState: { cut_approved?: boolean } | null | undefined,
): boolean {
  return handoffState?.cut_approved === true;
}
