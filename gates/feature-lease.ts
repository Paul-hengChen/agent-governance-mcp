// Coded by @sr-engineer
// Feature lease: while one feature's recent in-flight state owns the workspace,
// a write for a different feature is refused. Derived, not stored: a pure,
// import-free predicate over active_feature, status and last_updated. Blocked
// counts as held, except a batch stop (Blocked with a blocking_reason that starts
// "stopped — "); that stop, PASS, an unparseable or future-dated stamp, or an
// age past the TTL releases it.
// Specs: specs/e1-feature-scoped-state-design.md, specs/e13-terminal-marker-advisory.md.

export interface FeatureLeaseFields {
  active_feature: string;
  status: string;
  last_updated: string;
  // Batch-stop input, passed in every storage mode. Absence never matches.
  blocking_reason?: string;
}

// The status-line prefix a batch-lane ticket stop writes into blocking_reason.
const BATCH_STOP_PREFIX = "stopped — ";

export function isFeatureLeaseHeld(
  prevState: FeatureLeaseFields | null | undefined,
  incomingFeature: string,
  nowMs: number,
  ttlMin: number,
): boolean {
  if (!prevState) return false; // fresh workspace — no incumbent, no lease
  if (prevState.active_feature === incomingFeature) return false; // same feature — never gates
  if (prevState.status === "PASS") return false; // incumbent terminal — lease released
  if (
    prevState.status === "Blocked" &&
    (prevState.blocking_reason ?? "").startsWith(BATCH_STOP_PREFIX)
  ) {
    return false; // batch-lane ticket stopped — lease released
  }
  const ageMs = nowMs - Date.parse(prevState.last_updated);
  // NaN (unparseable stamp) or a negative age (future-dated stamp) cannot
  // prove elapsed time, so both fail open: lease not held.
  return ageMs >= 0 && ageMs < ttlMin * 60_000;
}
