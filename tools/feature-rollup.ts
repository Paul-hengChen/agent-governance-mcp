import { execFileSync } from "node:child_process";
import { parseHandoff } from "./handoff-parse.js";
import { HOP_CAP_EXPORTED } from "./transitions.js";

export interface LaneInfo {
  workspacePath: string;
  branch: string | null;
  activeFeature: string | null;
  status: string | null;
  hopCount: number | null;
  lastAgent: string | null;
  lastUpdated: string | null;
  readable: boolean;
  error?: string;
  completedTasks?: string[] | null;
  featureHistory?: string[] | null;
}

export interface LaneListResult {
  source: "lane-registry" | "local-fallback";
  lanes: LaneInfo[];
  degraded: boolean;
  degradedReason?: string;
}

export type LaneListProvider = (repoRoot: string) => LaneListResult;

export function localFallbackLaneList(
  repoRoot: string,
  opts?: { timeoutMs?: number },
): LaneListResult {
  let output: string;
  try {
    output = execFileSync("git", ["worktree", "list", "--porcelain"], {
      cwd: repoRoot,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
      ...(opts?.timeoutMs !== undefined && { timeout: opts.timeoutMs }),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      source: "local-fallback",
      lanes: [],
      degraded: true,
      degradedReason: `git worktree list failed (not a git repo, or git is unavailable): ${message}`,
    };
  }

  const branchByPath = new Map<string, string | null>();
  const worktreePaths: string[] = [];
  for (const block of output.split(/(?:\r?\n){2,}/)) {
    let blockPath: string | null = null;
    let blockBranch: string | null = null;
    const flush = () => {
      if (blockPath !== null) {
        worktreePaths.push(blockPath);
        branchByPath.set(blockPath, blockBranch);
      }
    };
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith("worktree ")) {
        if (blockPath !== null) flush();
        const wp = line.slice("worktree ".length).trim();
        blockPath = wp !== "" ? wp : null;
        blockBranch = null;
      } else if (line.startsWith("branch ")) {
        const raw = line.slice("branch ".length).trim();
        blockBranch = raw.startsWith("refs/heads/") ? raw.slice("refs/heads/".length) : raw || null;
      }
    }
    flush();
  }

  if (worktreePaths.length === 0) {
    return {
      source: "local-fallback",
      lanes: [],
      degraded: true,
      degradedReason: "git worktree list --porcelain returned no worktrees",
    };
  }

  const lanes: LaneInfo[] = [];
  let anyUnreadable = false;
  for (const workspacePath of worktreePaths) {
    const branch = branchByPath.get(workspacePath) ?? null;
    try {
      const state = parseHandoff(workspacePath);
      if (!state) {
        lanes.push({
          workspacePath,
          branch,
          activeFeature: null,
          status: null,
          hopCount: null,
          lastAgent: null,
          lastUpdated: null,
          readable: false,
          error: "no .current/handoff.md found for this worktree",
        });
        anyUnreadable = true;
        continue;
      }
      lanes.push({
        workspacePath,
        branch,
        activeFeature: state.active_feature || null,
        status: state.status || null,
        hopCount: typeof state.hop_count === "number" ? state.hop_count : null,
        lastAgent: state.last_agent ?? null,
        lastUpdated: state.last_updated || null,
        readable: true,
        completedTasks: state.completed_tasks,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      lanes.push({
        workspacePath,
        branch,
        activeFeature: null,
        status: null,
        hopCount: null,
        lastAgent: null,
        lastUpdated: null,
        readable: false,
        error: message,
      });
      anyUnreadable = true;
    }
  }

  if (lanes.length === 1 && !anyUnreadable) {
    return {
      source: "local-fallback",
      lanes,
      degraded: true,
      degradedReason:
        "only one worktree found (no sibling lanes) — this tree is not fanned out across lanes",
    };
  }

  return {
    source: "local-fallback",
    lanes,
    degraded: anyUnreadable,
    ...(anyUnreadable && {
      degradedReason: "one or more lane handoffs could not be read/parsed (see per-lane `error`)",
    }),
  };
}

export interface RollupReportLane {
  workspacePath: string;
  activeFeature: string | null;
  ticketsCompleted: string[];
  status: string | null;
  hopCount: number | null;
  readable: boolean;
  featureHistory?: string[] | null;
}

export interface RollupReport {
  featureId: string;
  lanes: RollupReportLane[];
  totals: { hopCount: number; ticketCount: number };
  capComparison: {
    hopCap: number;
    totalHop: number;
    overCapBy: number;
    anySingleLaneReportsOverCap: boolean;
  };
  degraded: boolean;
  degradedReason?: string;
}

export function computeFeatureRollup(
  featureId: string,
  opts?: { repoRoot?: string; laneListProvider?: LaneListProvider },
): RollupReport {
  const repoRoot = opts?.repoRoot ?? process.cwd();
  const laneListProvider = opts?.laneListProvider ?? localFallbackLaneList;

  let laneListResult: LaneListResult;
  try {
    laneListResult = laneListProvider(repoRoot);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    laneListResult = {
      source: "local-fallback",
      lanes: [],
      degraded: true,
      degradedReason: `lane list provider threw: ${message}`,
    };
  }

  let anyLaneUnreadableHere = false;
  const lanes: RollupReportLane[] = laneListResult.lanes.map((lane): RollupReportLane => {
    if (!lane.readable) {
      anyLaneUnreadableHere = true;
      return {
        workspacePath: lane.workspacePath,
        activeFeature: lane.activeFeature,
        ticketsCompleted: [],
        status: lane.status,
        hopCount: lane.hopCount,
        readable: false,
        featureHistory: lane.featureHistory,
      };
    }
    if (Array.isArray(lane.completedTasks)) {
      return {
        workspacePath: lane.workspacePath,
        activeFeature: lane.activeFeature,
        ticketsCompleted: lane.completedTasks,
        status: lane.status,
        hopCount: lane.hopCount,
        readable: true,
        featureHistory: lane.featureHistory,
      };
    }
    try {
      const state = parseHandoff(lane.workspacePath);
      if (!state) {
        anyLaneUnreadableHere = true;
        return {
          workspacePath: lane.workspacePath,
          activeFeature: lane.activeFeature,
          ticketsCompleted: [],
          status: lane.status,
          hopCount: lane.hopCount,
          readable: false,
          featureHistory: lane.featureHistory,
        };
      }
      return {
        workspacePath: lane.workspacePath,
        activeFeature: lane.activeFeature,
        ticketsCompleted: state.completed_tasks,
        status: lane.status,
        hopCount: lane.hopCount,
        readable: true,
        featureHistory: lane.featureHistory,
      };
    } catch {
      anyLaneUnreadableHere = true;
      return {
        workspacePath: lane.workspacePath,
        activeFeature: lane.activeFeature,
        ticketsCompleted: [],
        status: lane.status,
        hopCount: lane.hopCount,
        readable: false,
        featureHistory: lane.featureHistory,
      };
    }
  });

  const matchingLanes = lanes.filter((lane) => lane.activeFeature === featureId);
  const zeroMatchingLanes = matchingLanes.length === 0;
  const anyUnattributableLane = lanes.some(
    (lane) => lane.readable && lane.activeFeature == null,
  );
  const historicalOnlyMatchLanes = lanes.filter(
    (lane) =>
      lane.readable &&
      lane.activeFeature !== featureId &&
      Array.isArray(lane.featureHistory) &&
      lane.featureHistory.includes(featureId),
  );
  const anyHistoricalOnlyMatch = historicalOnlyMatchLanes.length > 0;

  const totalHop = matchingLanes.reduce((sum, lane) => sum + (lane.hopCount ?? 0), 0);
  const ticketCount = matchingLanes.reduce((sum, lane) => sum + lane.ticketsCompleted.length, 0);
  const overCapBy = Math.max(0, totalHop - HOP_CAP_EXPORTED);
  const anySingleLaneReportsOverCap = matchingLanes.some(
    (lane) => lane.hopCount !== null && lane.hopCount >= HOP_CAP_EXPORTED,
  );

  const degraded =
    laneListResult.degraded ||
    anyLaneUnreadableHere ||
    anyHistoricalOnlyMatch ||
    zeroMatchingLanes ||
    anyUnattributableLane;
  const degradedReason = laneListResult.degraded
    ? laneListResult.degradedReason
    : anyLaneUnreadableHere
      ? "one or more lane handoffs could not be read/parsed while computing ticket counts"
      : anyHistoricalOnlyMatch
        ? `${historicalOnlyMatchLanes.length} lane(s) previously worked "${featureId}" (per featureHistory) but have since moved to a different active_feature — excluded from totals/capComparison to avoid double-counting against E109's current-feature-anchored caps`
        : zeroMatchingLanes
          ? `no lane reports active_feature === "${featureId}" — nothing to roll up for this feature`
          : anyUnattributableLane
            ? "one or more readable lanes have no active_feature recorded and cannot be attributed to this feature — totals may be incomplete"
            : undefined;

  return {
    featureId,
    lanes,
    totals: { hopCount: totalHop, ticketCount },
    capComparison: {
      hopCap: HOP_CAP_EXPORTED,
      totalHop,
      overCapBy,
      anySingleLaneReportsOverCap,
    },
    degraded,
    ...(degraded && { degradedReason: degradedReason ?? "roll-up degraded (unspecified reason)" }),
  };
}

export function renderRollupReport(report: RollupReport): string {
  const lines: string[] = [];
  const totalLanes = report.lanes.length;
  const readableLanes = report.lanes.filter((lane) => lane.readable).length;

  if (report.degraded) {
    lines.push(
      `ROLL-UP INCOMPLETE — ${readableLanes} of ${totalLanes} lane(s) readable; totals below are NOT a verified feature total.`,
    );
    if (report.degradedReason) {
      lines.push(`Reason: ${report.degradedReason}`);
    }
    lines.push("");
  }

  lines.push(`Feature roll-up: ${report.featureId}`);
  lines.push("");

  if (totalLanes === 0) {
    lines.push("(no lanes found)");
  } else {
    lines.push("workspace | active_feature | status | hop_count | tickets | readable | matches");
    lines.push("--- | --- | --- | --- | --- | --- | ---");
    for (const lane of report.lanes) {
      const matches = lane.activeFeature === report.featureId;
      lines.push(
        `${lane.workspacePath} | ${lane.activeFeature ?? "(none)"} | ${lane.status ?? "(unknown)"} | ${
          lane.hopCount ?? "(unknown)"
        } | ${lane.ticketsCompleted.length} | ${lane.readable} | ${matches}`,
      );
    }
  }

  const matchingLaneCount = report.lanes.filter((lane) => lane.activeFeature === report.featureId).length;
  lines.push("");
  lines.push(
    `Rolled up ${matchingLaneCount} of ${totalLanes} lane(s) with active_feature === "${report.featureId}"; totals below reflect only the matching lane(s).`,
  );
  lines.push(
    `Totals — hop: ${report.totals.hopCount} (cap ${report.capComparison.hopCap}${
      report.capComparison.overCapBy > 0 ? `, OVER BY ${report.capComparison.overCapBy}` : ""
    }), tickets: ${report.totals.ticketCount}`,
  );

  if (report.capComparison.anySingleLaneReportsOverCap) {
    lines.push("note: at least one individual lane already reports hop_count >= cap on its own.");
  }

  const historicalOnlyMatchLanes = report.lanes.filter(
    (lane) =>
      lane.readable &&
      lane.activeFeature !== report.featureId &&
      Array.isArray(lane.featureHistory) &&
      lane.featureHistory.includes(report.featureId),
  );
  if (historicalOnlyMatchLanes.length > 0) {
    lines.push(
      `note: ${historicalOnlyMatchLanes.length} lane(s) previously worked "${report.featureId}" per featureHistory but have since moved to a different active_feature — excluded from totals/capComparison above (not retro-summed; see degradedReason).`,
    );
  }

  if (report.degraded) {
    lines.push(
      "VERDICT: undetermined — resolve the issue above (see Reason) and re-run before declaring this feature closed.",
    );
  } else if (report.capComparison.overCapBy > 0) {
    lines.push(
      `VERDICT: feature total hop_count exceeds the cap by ${report.capComparison.overCapBy}, even though no single lane's own tw_get_state read ever showed it — surface this to the human before declaring the feature closed. This is a reporting obligation only; per-lane caps remain correct for each lane (E109) and this never makes the cap itself span workspaces.`,
    );
  } else {
    lines.push("VERDICT: feature total is within cap across all lanes.");
  }

  return lines.join("\n");
}
