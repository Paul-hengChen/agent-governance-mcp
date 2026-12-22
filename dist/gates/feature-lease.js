const BATCH_STOP_PREFIX = "stopped — ";
export function isFeatureLeaseHeld(prevState, incomingFeature, nowMs, ttlMin) {
    if (!prevState)
        return false;
    if (prevState.active_feature === incomingFeature)
        return false;
    if (prevState.status === "PASS")
        return false;
    if (prevState.status === "Blocked" &&
        (prevState.blocking_reason ?? "").startsWith(BATCH_STOP_PREFIX)) {
        return false;
    }
    const ageMs = nowMs - Date.parse(prevState.last_updated);
    return ageMs >= 0 && ageMs < ttlMin * 60_000;
}
//# sourceMappingURL=feature-lease.js.map