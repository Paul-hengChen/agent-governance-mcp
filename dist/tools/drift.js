import * as fs from "fs";
import * as path from "path";
import * as yaml from "js-yaml";
import { getActiveStorage } from "./storage.js";
import { findTasksFile, loadConfig } from "./config.js";
import { CURRENT_VERSIONS, peekVersion } from "../schema/versions.js";
import { hasEvidenceAnywhere } from "./evidence-lookup.js";
import { resolveCurrentLanePaths, resolveFlatLanePaths } from "./lane-paths.js";
function buildEvidenceBackedLine(ids) {
    const idList = formatIdRange(ids);
    return (`${ids.length} task(s) (${idList}) show as completed in the task list with no matching entry in handoff ` +
        `state. A QA record exists on disk for them (qa_reports/ or qa_reports/archive/<feature>/) whose most ` +
        `recently recorded verdict is PASS, or which records no verdict at all (a hand-authored covering report) — ` +
        `that is what this check establishes, not an independent re-verification that the work is correct. ` +
        `completed_tasks is feature-scoped: it carries forward across same-feature writes and empties on an ` +
        `active_feature change (E150). ` +
        `Do NOT run tw_sync to "fix" this: tw_sync would carry the previous feature's completion marks into the new ` +
        `feature's ledger. Verify via the cited qa_reports evidence instead.`);
}
function isLinkedWorktree(workspacePath) {
    try {
        return fs.statSync(path.join(workspacePath, ".git")).isFile();
    }
    catch {
        return false;
    }
}
function hasFeatureSplit(workspacePath) {
    try {
        return fs.statSync(path.join(workspacePath, ".current", "feature-split.md")).isFile();
    }
    catch {
        return false;
    }
}
function computeFanoutAdvisory(workspacePath, incompleteTasks) {
    if (incompleteTasks.length === 0)
        return null;
    const signals = [];
    if (hasFeatureSplit(workspacePath)) {
        signals.push("a `.current/feature-split.md` multi-unit split artifact exists in this workspace");
    }
    if (isLinkedWorktree(workspacePath)) {
        signals.push("this workspace is a linked git worktree, not the primary checkout");
    }
    const signalText = signals.length > 0
        ? ` Positive lane signal(s) found: ${signals.join("; ")} — consistent with this feature being fanned out across lanes.`
        : "";
    return (`${incompleteTasks.length} active-scope task(s) (${incompleteTasks.join(", ")}) are not recorded as complete in ` +
        `this workspace's ledger. This comparison is anchored to workspace_path and scoped to this lane alone (E109: the ` +
        `server is deliberately workspace-scoped, not cross-machine) — when a feature fans out across multiple ` +
        `lanes/worktrees, the other lanes' completions live in their own ledgers and are structurally invisible from ` +
        `here. This is a scope caveat, not a cross-workspace read and not a drift signal: it does not mean these tasks ` +
        `are undone, only that this workspace cannot see whether they were done elsewhere.${signalText}`);
}
function isArchivedSection(section) {
    return section.trim().toLowerCase() === "completed";
}
function partitionTasks(tasks) {
    const completed = [];
    const incomplete = [];
    for (const t of tasks) {
        if (t.completed)
            completed.push(t.id);
        else
            incomplete.push(t.id);
    }
    return { completed, incomplete };
}
function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
const DRIFT_COMPRESS_THRESHOLD = 5;
function formatIdRange(ids) {
    if (ids.length <= 3)
        return ids.join(", ");
    return `${ids[0]}–${ids[ids.length - 1]}`;
}
function compressDriftDetails(details) {
    const VIBE_RE = /^Task list shows (\S+) completed, but handoff state doesn't mention it\. Possible vibe-coding drift\.$/;
    const HANDOFF_AHEAD_RE = /^Handoff says (\S+) completed, but task list shows it as incomplete\.$/;
    const vibeIds = [];
    const handoffAheadIds = [];
    const passthrough = [];
    for (const d of details) {
        const v = d.match(VIBE_RE);
        if (v) {
            vibeIds.push(v[1]);
            continue;
        }
        const h = d.match(HANDOFF_AHEAD_RE);
        if (h) {
            handoffAheadIds.push(h[1]);
            continue;
        }
        passthrough.push(d);
    }
    const out = [];
    if (vibeIds.length === 1) {
        out.push(`Task list shows ${vibeIds[0]} completed, but handoff state doesn't mention it. Possible vibe-coding drift.`);
    }
    else if (vibeIds.length > 1 && vibeIds.length <= DRIFT_COMPRESS_THRESHOLD) {
        out.push(`Task list shows ${vibeIds.length} task(s) completed (${vibeIds.join(", ")}) that handoff state doesn't mention. Possible vibe-coding drift.`);
    }
    else if (vibeIds.length > DRIFT_COMPRESS_THRESHOLD) {
        out.push(`${vibeIds.length} tasks (${formatIdRange(vibeIds)}) completed in task list but not in handoff state. Likely accumulated prior-session drift.`);
    }
    if (handoffAheadIds.length === 1) {
        out.push(`Handoff says ${handoffAheadIds[0]} completed, but task list shows it as incomplete.`);
    }
    else if (handoffAheadIds.length > 1 && handoffAheadIds.length <= DRIFT_COMPRESS_THRESHOLD) {
        out.push(`Handoff says ${handoffAheadIds.length} task(s) completed (${handoffAheadIds.join(", ")}) that task list shows as incomplete.`);
    }
    else if (handoffAheadIds.length > DRIFT_COMPRESS_THRESHOLD) {
        out.push(`${handoffAheadIds.length} tasks (${formatIdRange(handoffAheadIds)}) marked completed in handoff but incomplete in task list.`);
    }
    out.push(...passthrough);
    return out;
}
function readFileIfPresent(filePath) {
    if (!fs.existsSync(filePath))
        return null;
    try {
        return fs.readFileSync(filePath, "utf-8");
    }
    catch (err) {
        const code = err.code;
        if (code !== "ENOENT" && code !== "ENOTDIR")
            throw err;
        return null;
    }
}
function readArtifactVersion(workspacePath, kind) {
    try {
        if (kind === "handoff") {
            const abs = path.resolve(workspacePath);
            const lanePath = resolveCurrentLanePaths(abs).handoffPath;
            const flatPath = resolveFlatLanePaths(abs).handoffPath;
            const p = fs.existsSync(lanePath) ? lanePath : flatPath;
            let content = readFileIfPresent(p);
            if (content === null) {
                const otherPath = p === lanePath ? flatPath : lanePath;
                if (!fs.existsSync(otherPath))
                    return null;
                content = readFileIfPresent(otherPath);
                if (content === null)
                    return null;
            }
            const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
            if (!match)
                return 0;
            const parsed = yaml.load(match[1]);
            return peekVersion(parsed);
        }
        if (kind === "tasks") {
            const tasksPath = findTasksFile(workspacePath);
            if (!tasksPath)
                return null;
            const raw = fs.readFileSync(tasksPath, "utf-8");
            const sentinel = raw.match(/^<!--\s*schema_version:\s*(\d+)\s*-->/);
            if (!sentinel)
                return 0;
            const v = Number(sentinel[1]);
            return Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
        }
        if (kind === "config") {
            const p = path.join(workspacePath, ".current", ".config.json");
            if (!fs.existsSync(p))
                return null;
            const parsed = JSON.parse(fs.readFileSync(p, "utf-8"));
            return peekVersion(parsed);
        }
        return null;
    }
    catch {
        return null;
    }
}
function checkVersionSkew(workspacePath) {
    const drifts = [];
    for (const kind of ["handoff", "tasks", "config"]) {
        const onDisk = readArtifactVersion(workspacePath, kind);
        if (onDisk === null)
            continue;
        const target = CURRENT_VERSIONS[kind];
        if (onDisk > target) {
            drifts.push(`Schema version skew: ${kind} on-disk v${onDisk} > server max v${target}. ` +
                `Workspace was written by a newer server. Upgrade or migrate manually.`);
        }
    }
    return drifts;
}
export function detectDrift(workspacePath) {
    const skewDrifts = checkVersionSkew(workspacePath);
    if (skewDrifts.length > 0) {
        const report = {
            driftDetected: true,
            details: skewDrifts,
            handoffLastTask: "",
            tasksCompleted: [],
            tasksIncomplete: [],
            fanoutAdvisory: null,
            evidenceBackedIds: [],
        };
        return JSON.stringify(report);
    }
    const storage = getActiveStorage();
    const handoff = storage.parse(workspacePath);
    const tasks = storage.listTasks(workspacePath);
    if (!handoff && !tasks) {
        const report = {
            driftDetected: false,
            details: ["No handoff state or task list found. Fresh project."],
            handoffLastTask: "",
            tasksCompleted: [],
            tasksIncomplete: [],
            fanoutAdvisory: null,
            evidenceBackedIds: [],
        };
        return JSON.stringify(report);
    }
    if (!handoff) {
        const report = {
            driftDetected: true,
            details: ["Task list exists but handoff state is missing. State was never initialized."],
            handoffLastTask: "",
            tasksCompleted: [],
            tasksIncomplete: [],
            fanoutAdvisory: null,
            evidenceBackedIds: [],
        };
        return JSON.stringify(report);
    }
    if (!tasks) {
        const report = {
            driftDetected: false,
            details: ["Handoff state exists but no task list found. Likely vibe-coding only mode."],
            handoffLastTask: handoff.active_feature,
            tasksCompleted: handoff.completed_tasks,
            tasksIncomplete: [],
            fanoutAdvisory: null,
            evidenceBackedIds: [],
        };
        return JSON.stringify(report);
    }
    const usesActiveCompletedConvention = tasks.some((t) => {
        const s = t.section.trim().toLowerCase();
        return s === "active" || s === "completed";
    });
    const activeScopeTasks = usesActiveCompletedConvention
        ? tasks.filter((t) => !isArchivedSection(t.section))
        : tasks;
    const { completed: completedTasks, incomplete: incompleteTasks } = partitionTasks(activeScopeTasks);
    const baselineIds = new Set(loadConfig(workspacePath).driftBaselineIds ?? []);
    const drifts = [];
    const idVocab = new Set([...completedTasks, ...incompleteTasks]);
    const idPatterns = new Map();
    for (const id of idVocab) {
        idPatterns.set(id, new RegExp(`\\b${escapeRegExp(id)}\\b`));
    }
    const handoffTaskIds = handoff.completed_tasks.flatMap((c) => [...idPatterns].filter(([, re]) => re.test(c)).map(([id]) => id));
    for (const taskId of handoffTaskIds) {
        if (!completedTasks.includes(taskId)) {
            drifts.push(`Handoff says ${taskId} completed, but task list shows it as incomplete.`);
        }
    }
    const evidenceCandidateIds = completedTasks.filter((taskId) => !baselineIds.has(taskId) && !handoffTaskIds.includes(taskId));
    const evidenceQualifiedIds = hasEvidenceAnywhere(workspacePath, evidenceCandidateIds);
    const evidenceBackedIds = [];
    for (const taskId of completedTasks) {
        if (baselineIds.has(taskId))
            continue;
        if (handoffTaskIds.includes(taskId))
            continue;
        if (evidenceQualifiedIds.has(taskId)) {
            evidenceBackedIds.push(taskId);
            continue;
        }
        drifts.push(`Task list shows ${taskId} completed, but handoff state doesn't mention it. Possible vibe-coding drift.`);
    }
    if (handoff.status === "FAIL" || handoff.status === "Blocked") {
        if (incompleteTasks.length > 0) {
            drifts.push(`Handoff status is ${handoff.status}, but ${incompleteTasks.length} tasks remain incomplete.`);
        }
    }
    const fanoutAdvisory = computeFanoutAdvisory(workspacePath, incompleteTasks);
    let details;
    if (drifts.length > 0) {
        details = compressDriftDetails(drifts);
    }
    else if (fanoutAdvisory) {
        details = [
            `No drift detected within this workspace. ${incompleteTasks.length} active-scope task(s) are not yet ` +
                `recorded as complete here — see fanoutAdvisory.`,
        ];
    }
    else {
        details = ["No drift detected. Handoff and tasks are synchronized."];
    }
    if (evidenceBackedIds.length > 0) {
        details.push(buildEvidenceBackedLine(evidenceBackedIds));
    }
    const report = {
        driftDetected: drifts.length > 0,
        details,
        handoffLastTask: handoff.active_feature,
        tasksCompleted: completedTasks.filter((id) => !baselineIds.has(id)),
        tasksIncomplete: incompleteTasks,
        fanoutAdvisory,
        evidenceBackedIds,
    };
    return JSON.stringify(report);
}
export async function handleDetectDrift(args) {
    const { workspace_path } = args;
    const result = detectDrift(workspace_path);
    return { content: [{ type: "text", text: result }] };
}
//# sourceMappingURL=drift.js.map