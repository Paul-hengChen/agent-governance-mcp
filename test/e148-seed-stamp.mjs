import * as fs from "node:fs";
import * as path from "node:path";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

const LAST_UPDATED_LINE_RE = /^last_updated:\s*"[^"]*"$/m;

export const SAFE_SEED_STAMP = "2026-01-01T00:00:00.123Z";

function handoffPath(workspacePath) {
  return resolveCurrentLanePaths(workspacePath).handoffPath;
}

export function forceSeedStamp(workspacePath, stamp = SAFE_SEED_STAMP) {
  const p = handoffPath(workspacePath);
  const raw = fs.readFileSync(p, "utf8");
  if (!LAST_UPDATED_LINE_RE.test(raw)) {
    throw new Error(`forceSeedStamp: no last_updated frontmatter line found in ${p}`);
  }
  const next = raw.replace(LAST_UPDATED_LINE_RE, `last_updated: "${stamp}"`);
  fs.writeFileSync(p, next, "utf8");
}

export function forceSeedStampIfExists(workspacePath, stamp = SAFE_SEED_STAMP) {
  if (!fs.existsSync(handoffPath(workspacePath))) return;
  forceSeedStamp(workspacePath, stamp);
}

export function freshNonSuspectStamp() {
  return nonSuspectStampAt(0);
}

export function nonSuspectStampAt(offsetMs) {
  const d = new Date(Date.now() + offsetMs);
  if (d.getUTCMilliseconds() === 0) {
    d.setUTCMilliseconds(1);
  }
  return d.toISOString();
}
