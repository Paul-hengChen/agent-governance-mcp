import * as fs from "fs";
import * as path from "path";
import * as yaml from "js-yaml";
import { localFallbackLaneList } from "./feature-rollup.js";
import { isSafeLaneName, laneFile } from "./lane-paths.js";
const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const NON_LANE_DIRS = new Set(["archive", "history"]);
const HISTORY_BUCKET_RE = /^\d{4}-\d{2}$/;
function listDirs(dir) {
    try {
        return fs
            .readdirSync(dir, { withFileTypes: true })
            .filter((e) => e.isDirectory())
            .map((e) => e.name);
    }
    catch {
        return [];
    }
}
function isFile(p) {
    try {
        return fs.statSync(p).isFile();
    }
    catch {
        return false;
    }
}
function toEpochMs(v) {
    if (v instanceof Date)
        return v.getTime();
    if (typeof v === "string" && v.length > 0)
        return Date.parse(v);
    return NaN;
}
function readHandoffEntry(file) {
    try {
        const match = fs.readFileSync(file, "utf-8").match(FRONTMATTER_RE);
        if (!match)
            return null;
        const raw = yaml.load(match[1]);
        if (raw === null || typeof raw !== "object" || Array.isArray(raw))
            return null;
        const rec = raw;
        if (typeof rec.active_feature !== "string" || rec.active_feature.length === 0)
            return null;
        return { feature: rec.active_feature, ts: toEpochMs(rec.last_updated) };
    }
    catch {
        return null;
    }
}
function readMetricsEntries(file) {
    let text;
    try {
        text = fs.readFileSync(file, "utf-8");
    }
    catch {
        return [];
    }
    const byFeature = new Map();
    for (const line of text.split("\n")) {
        if (line.trim() === "")
            continue;
        let rec;
        try {
            rec = JSON.parse(line);
        }
        catch {
            continue;
        }
        if (rec === null || typeof rec !== "object" || Array.isArray(rec))
            continue;
        const { feature, ts } = rec;
        if (typeof feature !== "string" || feature.length === 0)
            continue;
        const t = toEpochMs(ts);
        const prev = byFeature.get(feature);
        if (prev === undefined || (Number.isFinite(t) && (!Number.isFinite(prev) || t < prev))) {
            byFeature.set(feature, t);
        }
    }
    return [...byFeature].map(([feature, ts]) => ({ feature, ts }));
}
export function getLaneFeatureHistory(workspacePath) {
    try {
        const currentDir = path.join(workspacePath, ".current");
        const historyDir = path.join(currentDir, "history");
        const handoffName = laneFile("handoff").filename;
        const metricsName = laneFile("metrics").filename;
        const candidates = [];
        const addCandidate = (lane, dir) => {
            const handoff = path.join(dir, handoffName);
            const metrics = path.join(dir, metricsName);
            const h = isFile(handoff) ? handoff : null;
            const m = isFile(metrics) ? metrics : null;
            if (h !== null || m !== null)
                candidates.push({ lane, dir, handoff: h, metrics: m });
        };
        for (const lane of listDirs(currentDir)) {
            if (NON_LANE_DIRS.has(lane) || !isSafeLaneName(lane))
                continue;
            addCandidate(lane, path.join(currentDir, lane));
        }
        let historyExists = false;
        try {
            historyExists = fs.statSync(historyDir).isDirectory();
        }
        catch {
            historyExists = false;
        }
        if (historyExists) {
            for (const bucket of listDirs(historyDir)) {
                if (!HISTORY_BUCKET_RE.test(bucket))
                    continue;
                for (const lane of listDirs(path.join(historyDir, bucket))) {
                    if (!isSafeLaneName(lane))
                        continue;
                    addCandidate(lane, path.join(historyDir, bucket, lane));
                }
            }
        }
        if (candidates.length === 0 && !historyExists) {
            return { featureHistory: null };
        }
        const parsed = [];
        for (const { lane, handoff, metrics } of candidates) {
            let handoffFeature = null;
            if (handoff !== null) {
                const entry = readHandoffEntry(handoff);
                if (entry !== null) {
                    handoffFeature = entry.feature;
                    parsed.push({ lane, file: handoff, ...entry });
                }
            }
            if (metrics !== null) {
                for (const entry of readMetricsEntries(metrics)) {
                    if (entry.feature === handoffFeature)
                        continue;
                    parsed.push({ lane, file: metrics, ...entry });
                }
            }
        }
        parsed.sort((a, b) => {
            const aOk = Number.isFinite(a.ts);
            const bOk = Number.isFinite(b.ts);
            if (aOk !== bOk)
                return aOk ? -1 : 1;
            if (aOk && a.ts !== b.ts)
                return a.ts - b.ts;
            if (a.lane !== b.lane)
                return a.lane < b.lane ? -1 : 1;
            return a.file < b.file ? -1 : a.file > b.file ? 1 : 0;
        });
        return { featureHistory: parsed.map((p) => p.feature) };
    }
    catch {
        return { featureHistory: [] };
    }
}
export function laneRegistryList(repoRoot) {
    const result = localFallbackLaneList(repoRoot);
    const lanes = result.lanes.map((lane) => ({
        ...lane,
        featureHistory: getLaneFeatureHistory(lane.workspacePath).featureHistory,
    }));
    return {
        ...result,
        source: "lane-registry",
        lanes,
    };
}
const _laneRegistryListIsLaneListProvider = laneRegistryList;
void _laneRegistryListIsLaneListProvider;
export function getLaneRegistrySummary(repoRoot, opts) {
    try {
        const timeoutMs = opts?.timeoutMs ?? 200;
        const result = localFallbackLaneList(repoRoot, { timeoutMs });
        if (result.lanes.length <= 1) {
            return null;
        }
        const lanes = result.lanes.map((lane) => ({
            workspace_path: lane.workspacePath,
            active_feature: lane.activeFeature,
            status: lane.status,
            last_agent: lane.lastAgent,
        }));
        const anyUnreadable = result.lanes.some((lane) => !lane.readable);
        const degraded = result.degraded || anyUnreadable;
        return {
            lanes,
            degraded,
            ...(degraded && {
                degraded_reason: result.degradedReason ??
                    "one or more sibling lane handoffs could not be read/parsed (see per-lane readable status)",
            }),
        };
    }
    catch (err) {
        void err;
        return null;
    }
}
//# sourceMappingURL=lane-registry.js.map