import { GATE_REGISTRY, type GateProducer } from "../gates/registry.js";
import {
  enumerateLaneSidecarSources,
  resolveCurrentLanePaths,
  resolveFlatLanePaths,
  type LaneFileKey,
  type SkippedLaneSidecarSource,
} from "./lane-paths.js";
import type { ToolResult, WorkspaceOnlyInput } from "./registry.js";

export interface GateFireStat {
  error_code: string;
  category: "gate-backed";
  producer: GateProducer;
  fires: number;
  by_feature: Record<string, number>;
  by_agent: Record<string, number>;
  first_ts: string | null;
  last_ts: string | null;
}

export interface UnregisteredFireStat {
  error_code: string;
  category: "unregistered";
  fires: number;
  by_feature: Record<string, number>;
  first_ts: string | null;
  last_ts: string | null;
}

export interface ProseBehavioralRule {
  rule: string;
  category: "prose-behavioral";
  where: string;
  fires: null;
  adjudication: string;
}

export interface FeatureOutcome {
  feature: string;
  version: string | null;
  tickets: number;
  review_rounds: number;
  hops: number;
  one_pass: boolean;
}

export interface GateStatsReport {
  category_boundary: string;
  telemetry: {
    path: string;
    sources: string[];
    exists: boolean;
    lines_total: number;
    lines_malformed: number;
    total_fires: number;
    first_ts: string | null;
    last_ts: string | null;
  };
  fired: GateFireStat[];
  zero_fire: string[];
  unregistered: UnregisteredFireStat[];
  prose_behavioral: ProseBehavioralRule[];
  metrics: {
    path: string;
    sources: string[];
    exists: boolean;
    lines_total: number;
    lines_malformed: number;
    duplicates_skipped: number;
    features: number;
    one_pass_count: number;
    one_pass_rate: number | null;
    mean_review_rounds: number | null;
    mean_hops: number | null;
    per_feature: FeatureOutcome[];
  };
  caveats: string[];
}

const TRANSCRIPT_SAMPLING =
  "Transcript sampling — inspect real session transcripts for compliance; " +
  "this tool carries NO signal for this rule.";

export const PROSE_BEHAVIORAL_RULES: readonly ProseBehavioralRule[] = [
  {
    rule: "§1 terse cap (default chat replies ≤ 15 words)",
    category: "prose-behavioral",
    where: "agc's content/const-01-core-head.md",
    fires: null,
    adjudication: TRANSCRIPT_SAMPLING,
  },
  {
    rule: "§5 read cap (max 3 file reads per target, anti-loop)",
    category: "prose-behavioral",
    where: "agc's content/const-01-core-head.md caps table + agc's content/const-15-core-tail.md",
    fires: null,
    adjudication: TRANSCRIPT_SAMPLING,
  },
  {
    rule: "dispatch_pins honoring (roles run on the human-pinned model tier)",
    category: "prose-behavioral",
    where:
      "advisory handoff field, no gate (dispatch_pins in agc's tools/registry.ts; DISPATCH_PIN_TIER_REJECTED checks only the tier names)",
    fires: null,
    adjudication:
      "Transcript sampling (watermark model-tier suffix vs pinned tier); " +
      "this tool carries NO signal for this rule.",
  },
  {
    rule: "coordinator token-budget brake (prose-side spend discipline)",
    category: "prose-behavioral",
    where: "agc's content/coord-06-host-token.md §Token Budget Brake",
    fires: null,
    adjudication:
      "Read usage.jsonl (D2 sidecar, lane-scoped like the two above — a SEPARATE stream this tool " +
      "does not aggregate) plus transcript sampling; the gate-backed half of " +
      "D2 is HOP_CAP_EXCEEDED, which IS counted above.",
  },
];

interface JsonlRead {
  exists: boolean;
  linesTotal: number;
  linesMalformed: number;
  records: Record<string, unknown>[];
}

interface SidecarRead extends JsonlRead {
  sources: string[];
  skipped: SkippedLaneSidecarSource[];
}

function readJsonlSidecar(workspacePath: string, key: LaneFileKey): SidecarRead {
  const { sources, skipped } = enumerateLaneSidecarSources(workspacePath, key);
  const out: SidecarRead = {
    exists: sources.length > 0,
    linesTotal: 0,
    linesMalformed: 0,
    records: [],
    sources: sources.map((s) => s.path),
    skipped,
  };
  for (const source of sources) {
    const parsed = parseJsonl(source.bytes.toString("utf-8"));
    out.linesTotal += parsed.linesTotal;
    out.linesMalformed += parsed.linesMalformed;
    for (const rec of parsed.records) out.records.push(rec);
  }
  return out;
}

function parseJsonl(text: string): Omit<JsonlRead, "exists"> {
  const records: Record<string, unknown>[] = [];
  let linesTotal = 0;
  let linesMalformed = 0;
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    linesTotal++;
    try {
      const parsed: unknown = JSON.parse(line);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        linesMalformed++;
        continue;
      }
      records.push(parsed as Record<string, unknown>);
    } catch {
      linesMalformed++;
    }
  }
  return { linesTotal, linesMalformed, records };
}

function skipCaveat(file: string, skip: SkippedLaneSidecarSource): string {
  const why =
    skip.kind === "flat"
      ? "a half-merged flat sidecar (an interrupted flat->lane merge published flat++lane at the lane path before unlinking the flat file)"
      : "a mid-move closed-history copy of a live lane";
  return (
    `Skipped ${file} copy ${skip.path}: its bytes are identical to or a prefix of ` +
    `${skip.authorityPath} — ${why}; its records are counted once, from ${skip.authorityPath}.`
  );
}

function noDataCaveat(label: string, filename: string, lanePath: string, flatPath: string): string {
  return (
    `No ${label} yet: ${flatPath} not found, nor ${lanePath}, nor any other ` +
    `.current/<lane>/${filename} or .current/history/<YYYY-MM>/<lane>/${filename}.`
  );
}

function num(v: unknown): number {
  return Number.isFinite(Number(v)) ? Number(v) : 0;
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

interface FireAccumulator {
  fires: number;
  byFeature: Record<string, number>;
  byAgent: Record<string, number>;
  firstTs: string | null;
  lastTs: string | null;
}

const GATE_CODE_RENAMES: ReadonlyMap<string, string> = new Map([
  ["NON_QA_COMPLETED_TASKS_REJECTED", "NON_JUDGE_COMPLETED_TASKS_REJECTED"],
]);

function round2(x: number): number {
  return Math.round(x * 100) / 100;
}

export function computeGateStats(workspacePath: string): GateStatsReport {
  const lanePaths = resolveCurrentLanePaths(workspacePath);
  const flatPaths = resolveFlatLanePaths(workspacePath);

  const tel = readJsonlSidecar(workspacePath, "telemetry");
  const byCode = new Map<string, FireAccumulator>();
  let totalFires = 0;
  let windowFirst: string | null = null;
  let windowLast: string | null = null;

  for (const rec of tel.records) {
    const rawCode = str(rec.error_code);
    if (!rawCode) {
      continue;
    }
    const code = GATE_CODE_RENAMES.get(rawCode) ?? rawCode;
    totalFires++;
    const feature = str(rec.feature) ?? "(none)";
    const agent = str(rec.agent_id) ?? "(none)";
    const ts = str(rec.ts);

    let acc = byCode.get(code);
    if (!acc) {
      acc = { fires: 0, byFeature: {}, byAgent: {}, firstTs: null, lastTs: null };
      byCode.set(code, acc);
    }
    acc.fires++;
    acc.byFeature[feature] = (acc.byFeature[feature] ?? 0) + 1;
    acc.byAgent[agent] = (acc.byAgent[agent] ?? 0) + 1;
    if (ts) {
      if (acc.firstTs === null || ts < acc.firstTs) acc.firstTs = ts;
      if (acc.lastTs === null || ts > acc.lastTs) acc.lastTs = ts;
      if (windowFirst === null || ts < windowFirst) windowFirst = ts;
      if (windowLast === null || ts > windowLast) windowLast = ts;
    }
  }

  const fired: GateFireStat[] = [];
  const zeroFire: string[] = [];
  const registryCodes = new Set<string>();
  for (const def of GATE_REGISTRY) {
    registryCodes.add(def.errorCode);
    const acc = byCode.get(def.errorCode);
    if (!acc) {
      zeroFire.push(def.errorCode);
      continue;
    }
    fired.push({
      error_code: def.errorCode,
      category: "gate-backed",
      producer: def.producer,
      fires: acc.fires,
      by_feature: acc.byFeature,
      by_agent: acc.byAgent,
      first_ts: acc.firstTs,
      last_ts: acc.lastTs,
    });
  }
  fired.sort((a, b) => b.fires - a.fires);

  const unregistered: UnregisteredFireStat[] = [];
  for (const [code, acc] of byCode) {
    if (registryCodes.has(code)) continue;
    unregistered.push({
      error_code: code,
      category: "unregistered",
      fires: acc.fires,
      by_feature: acc.byFeature,
      first_ts: acc.firstTs,
      last_ts: acc.lastTs,
    });
  }
  unregistered.sort((a, b) => b.fires - a.fires);

  const met = readJsonlSidecar(workspacePath, "metrics");
  const perFeature: FeatureOutcome[] = [];
  const seenOutcomes = new Set<string>();
  let duplicatesSkipped = 0;
  for (const rec of met.records) {
    const feature = str(rec.feature) ?? "(unknown)";
    const version = str("version" in rec ? rec.version : rec.released_version);
    const key = JSON.stringify([feature, version]);
    if (seenOutcomes.has(key)) {
      duplicatesSkipped++;
      continue;
    }
    seenOutcomes.add(key);
    perFeature.push({
      feature,
      version,
      tickets: num(rec.tickets),
      review_rounds: num(rec.review_rounds),
      hops: num(rec.hops),
      one_pass: rec.one_pass === true,
    });
  }

  const featureCount = perFeature.length;
  const onePassCount = perFeature.filter((f) => f.one_pass).length;
  const mean = (field: "review_rounds" | "hops"): number | null =>
    featureCount === 0
      ? null
      : round2(perFeature.reduce((sum, f) => sum + f[field], 0) / featureCount);

  const caveats = [
    "Zero fires ≠ dead rule: a gate-backed zero can mean the gate deters perfectly or its edge was never exercised in the window (e.g. the visual family without a design-armed feature). Categorize per agc's docs/gate-retro-procedure.md step 5; retirement is always a human decision via an ordinary ticket.",
    "Rejection-only counts: successful writes are not recorded, so these are raw fire counts with no denominator — never firing *rates*.",
    "Lifetime aggregation: counts span every copy of each sidecar in this workspace's .current/ tree (live lanes, closed .current/history/ lanes, and a not-yet-migrated flat file), not a retro window. Window the sidecars externally (or truncate per the retention caveat) when adjudicating 'zero fires across the last N shipped features'. Sibling worktrees' .current/ trees are NOT read.",
    "Unregistered codes mean the sidecar and today's GATE_REGISTRY disagree (gate added/removed mid-window) — investigate rather than count.",
  ];
  if (!tel.exists) {
    caveats.push(noDataCaveat("telemetry", "telemetry.jsonl", lanePaths.telemetryPath, flatPaths.telemetryPath));
  }
  if (!met.exists) {
    caveats.push(noDataCaveat("metrics", "metrics.jsonl", lanePaths.metricsPath, flatPaths.metricsPath));
  }
  for (const skip of tel.skipped) caveats.push(skipCaveat("telemetry.jsonl", skip));
  for (const skip of met.skipped) caveats.push(skipCaveat("metrics.jsonl", skip));

  return {
    category_boundary:
      "Telemetry proves GATE-BACKED rules only. Rules in `fired`/`zero_fire` have a server gate " +
      "that emits a GATE_REGISTRY error code — their counts are evidence. Rules in " +
      "`prose_behavioral` have NO gate and NO telemetry: their `fires` is null, not 0, because " +
      "zero-here means 'not measured', never 'dead' — adjudicate them by transcript sampling.",
    telemetry: {
      path: lanePaths.telemetryPath,
      sources: tel.sources,
      exists: tel.exists,
      lines_total: tel.linesTotal,
      lines_malformed: tel.linesMalformed,
      total_fires: totalFires,
      first_ts: windowFirst,
      last_ts: windowLast,
    },
    fired,
    zero_fire: zeroFire,
    unregistered,
    prose_behavioral: [...PROSE_BEHAVIORAL_RULES],
    metrics: {
      path: lanePaths.metricsPath,
      sources: met.sources,
      exists: met.exists,
      lines_total: met.linesTotal,
      lines_malformed: met.linesMalformed,
      duplicates_skipped: duplicatesSkipped,
      features: featureCount,
      one_pass_count: onePassCount,
      one_pass_rate: featureCount === 0 ? null : round2(onePassCount / featureCount),
      mean_review_rounds: mean("review_rounds"),
      mean_hops: mean("hops"),
      per_feature: perFeature,
    },
    caveats,
  };
}

export async function handleGateStats(args: WorkspaceOnlyInput): Promise<ToolResult> {
  const report = computeGateStats(args.workspace_path);
  return { content: [{ type: "text" as const, text: JSON.stringify(report) }] };
}
