import * as fs from "fs";
import * as path from "path";
import { enumerateLaneSidecarSources, resolveCurrentLanePaths } from "./lane-paths.js";

export interface FeatureMetricRecord {
  ts: string;
  feature: string;
  tickets: number;
  review_rounds: number;
  hops: number;
  one_pass: boolean;
  version: string | null;
}

function metricsPath(workspacePath: string): string {
  return resolveCurrentLanePaths(workspacePath).metricsPath;
}

export function deriveTicketCode(feature: string): string {
  return feature.split("-")[0].toUpperCase();
}

export function emitFeatureMetrics(args: {
  workspacePath: string;
  feature: string;
  reviewRoundsTotal: number;
  visualRoundsTotal?: number;
  hops: number;
}): void {
  try {
    const code = deriveTicketCode(args.feature);
    const escapedCode = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const ticketLine = new RegExp(`^\\s*-\\s*\\[x\\]\\s*(T-${escapedCode}-\\S*)`);
    const ids = new Set<string>();
    const collect = (text: string): void => {
      for (const line of text.split("\n")) {
        const m = ticketLine.exec(line);
        if (m) ids.add(m[1]);
      }
    };
    collect(fs.readFileSync(path.join(args.workspacePath, "tasks.md"), "utf-8"));
    for (const src of enumerateLaneSidecarSources(args.workspacePath, "tasks").sources) {
      if (src.kind !== "flat") collect(src.bytes.toString("utf-8"));
    }
    const tickets = ids.size;

    let version: string | null = null;
    try {
      const pkg = JSON.parse(
        fs.readFileSync(path.join(args.workspacePath, "package.json"), "utf-8"),
      ) as { version?: unknown };
      version = typeof pkg.version === "string" ? pkg.version : null;
    } catch {
    }

    const file = metricsPath(args.workspacePath);
    let alreadyEmitted = false;
    try {
      const existing = fs.readFileSync(file, "utf-8");
      for (const line of existing.split("\n")) {
        if (line.trim() === "") continue;
        let parsed: { feature?: unknown; version?: unknown; released_version?: unknown };
        try {
          parsed = JSON.parse(line) as { feature?: unknown; version?: unknown; released_version?: unknown };
        } catch {
          continue;
        }
        const rawVersion = "version" in parsed ? parsed.version : parsed.released_version;
        const parsedVersion = typeof rawVersion === "string" ? rawVersion : null;
        if (parsed.feature === args.feature && parsedVersion === version) {
          alreadyEmitted = true;
          break;
        }
      }
    } catch {
    }
    if (alreadyEmitted) return;

    const record: FeatureMetricRecord = {
      ts: new Date().toISOString(),
      feature: args.feature,
      tickets,
      review_rounds: args.reviewRoundsTotal,
      hops: args.hops,
      one_pass: args.reviewRoundsTotal === 0,
      version,
    };
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, JSON.stringify(record) + "\n", "utf-8");
  } catch {
  }
}
