import * as fs from "fs";
import * as path from "path";
import { verifyFreshness, refreshSnapshotFor } from "../guards/session.js";
import { withFileLock } from "../guards/file-lock.js";
import { findTasksFile, resolveTaskRegex } from "./config.js";
import { LEGACY_LANE, PRIMARY_LANE, hasHistoryLedger, resolveCurrentLanePaths, resolveLaneName } from "./lane-paths.js";
import { SECTION_HEADING_RE, ensureTasksMigrated, ensureTasksMigratedLocked, resolveTasksLedgerPath, tasksLaneAdvisory, } from "./tasks-lane-migrate.js";
import { parseHandoff } from "./handoff-parse.js";
import { CURRENT_VERSIONS, runMigrations } from "../schema/versions.js";
import "../schema/migrations-tasks.js";
const SENTINEL_RE = /^<!--\s*schema_version:\s*(\d+)\s*-->\s*\r?\n/;
function stripSentinel(content) {
    const match = content.match(SENTINEL_RE);
    if (!match)
        return { body: content };
    const version = Number(match[1]);
    if (!Number.isFinite(version))
        return { body: content };
    return { version: Math.floor(version), body: content.slice(match[0].length) };
}
const LEGACY_LEDGER_VERSION = 1;
function sentinelVersionFor(filePath) {
    const isLaneLedger = path.basename(path.dirname(path.dirname(filePath))) === ".current";
    return isLaneLedger ? CURRENT_VERSIONS.tasks : LEGACY_LEDGER_VERSION;
}
function prependSentinel(body, version) {
    return `<!-- schema_version: ${version} -->\n${body}`;
}
function parseTaskLine(line, section, regex) {
    const match = line.match(regex);
    if (!match || match[1] === undefined || match[2] === undefined)
        return null;
    const description = match.slice(3).filter(Boolean).join(" ").trim();
    return {
        id: match[2],
        completed: match[1] === "x",
        description: description || match[2],
        section,
    };
}
const FORBIDDEN_TERMINATOR_RE = /[\u2028\u2029]/;
const TASK_LINE_SHAPE_RE = /^- \[[ x]\]\s+\S/;
function laneTasksPathOf(workspacePath) {
    return resolveCurrentLanePaths(workspacePath).tasksPath;
}
function ledgerPathOf(workspacePath) {
    return resolveTasksLedgerPath(workspacePath, laneTasksPathOf(workspacePath));
}
function makeForeignCheck(primaryTasksPath) {
    const seen = new Map();
    const lanesDir = path.dirname(path.dirname(primaryTasksPath));
    return (section) => {
        const lane = resolveLaneName(section);
        if (lane === LEGACY_LANE)
            return false;
        let foreign = seen.get(lane);
        if (foreign === undefined) {
            const filename = path.basename(primaryTasksPath);
            foreign =
                fs.existsSync(path.join(lanesDir, lane, filename)) ||
                    hasHistoryLedger(path.dirname(lanesDir), lane, filename);
            seen.set(lane, foreign);
        }
        return foreign;
    };
}
function isPrimaryLedger(laneTasksPath) {
    return path.basename(path.dirname(laneTasksPath)) === PRIMARY_LANE;
}
function isFresh(workspacePath, filePath) {
    try {
        verifyFreshness(workspacePath, filePath, "tasks");
        return true;
    }
    catch {
        return false;
    }
}
function carrySnapshot(workspacePath, laneTasksPath, migrated, wasFresh) {
    if (migrated && wasFresh)
        refreshSnapshotFor(workspacePath, laneTasksPath, "tasks");
}
function migrateForRead(workspacePath) {
    const laneTasksPath = laneTasksPathOf(workspacePath);
    if (fs.existsSync(laneTasksPath))
        return;
    const pre = findTasksFile(workspacePath);
    const wasFresh = pre !== null && isFresh(workspacePath, pre);
    carrySnapshot(workspacePath, laneTasksPath, ensureTasksMigrated(workspacePath), wasFresh);
}
function migrateForWrite(workspacePath, laneTasksPath, pre) {
    if (pre)
        verifyFreshness(workspacePath, pre, "tasks");
    carrySnapshot(workspacePath, laneTasksPath, ensureTasksMigratedLocked(workspacePath, laneTasksPath), true);
}
function parseTasks(workspacePath) {
    const filePath = ledgerPathOf(workspacePath);
    if (!fs.existsSync(filePath))
        return null;
    const isForeign = isPrimaryLedger(filePath) ? makeForeignCheck(filePath) : () => false;
    const regex = resolveTaskRegex(workspacePath);
    const rawContent = fs.readFileSync(filePath, "utf-8");
    const stripped = stripSentinel(rawContent);
    const migration = runMigrations("tasks", {
        schema_version: stripped.version,
        body: stripped.body,
    });
    const migratedBody = migration.payload.body;
    const migrationApplied = (stripped.version ?? 0) < sentinelVersionFor(filePath);
    const lines = migratedBody.split("\n");
    const tasks = [];
    let currentSection = "Unknown";
    let foreignSection = false;
    for (const line of lines) {
        const sectionMatch = line.match(SECTION_HEADING_RE);
        if (sectionMatch) {
            currentSection = sectionMatch[1].trim();
            foreignSection = isForeign(currentSection);
            continue;
        }
        if (foreignSection)
            continue;
        const trimmedLine = line.trim();
        const task = parseTaskLine(trimmedLine, currentSection, regex);
        if (task) {
            tasks.push(task);
            continue;
        }
        if (FORBIDDEN_TERMINATOR_RE.test(trimmedLine) && TASK_LINE_SHAPE_RE.test(trimmedLine)) {
            throw new Error(`tasks.md is corrupted: an open or completed checkbox task row contains a U+2028 ` +
                `(LINE SEPARATOR) or U+2029 (PARAGRAPH SEPARATOR) character. JavaScript treats these ` +
                `as line terminators even though this file's own line-splitting does not, so the row ` +
                `is physically on disk but cannot be parsed as a task — for a live row like this one ` +
                `(unlike a voided row, which is meant to disappear from readers), that would otherwise ` +
                `happen silently, in every reader of this file (tw_get_next_task, tw_detect_drift, ` +
                `tw_sync). Edit the row by hand to remove the character(s) and re-run. Raw line: ` +
                `${JSON.stringify(trimmedLine)}`);
        }
    }
    return { tasks, filePath, migratedBody, migrationApplied };
}
export function parseTasksFromFile(workspacePath) {
    migrateForRead(workspacePath);
    const result = parseTasks(workspacePath);
    return result ? result.tasks : null;
}
export function getNextTaskFromFile(workspacePath) {
    migrateForRead(workspacePath);
    const result = parseTasks(workspacePath);
    if (!result) {
        return JSON.stringify({ error: "No task list file found in workspace." });
    }
    if (result.migrationApplied) {
        try {
            atomicWrite(result.filePath, result.migratedBody);
        }
        catch {
        }
    }
    const note = tasksLaneAdvisory(workspacePath);
    const advisory = note ? { advisory: note } : {};
    const next = result.tasks.find((t) => !t.completed);
    if (!next) {
        return JSON.stringify({ allComplete: true, totalTasks: result.tasks.length, ...advisory });
    }
    const currentIdx = result.tasks.indexOf(next);
    const prevTask = currentIdx > 0 ? result.tasks[currentIdx - 1] : null;
    const isCheckpoint = prevTask && prevTask.section !== next.section;
    return JSON.stringify({
        next,
        isCheckpoint,
        ...advisory,
        progress: {
            completed: result.tasks.filter((t) => t.completed).length,
            total: result.tasks.length,
        },
    });
}
function atomicWrite(filePath, content) {
    const stripped = stripSentinel(content);
    const stamped = prependSentinel(stripped.body, sentinelVersionFor(filePath));
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, stamped, "utf-8");
    fs.renameSync(tmpPath, filePath);
}
function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function containsLineBreak(s) {
    return /[\r\n\u2028\u2029]/.test(s);
}
export async function completeTaskInFile(workspacePath, taskId, note) {
    if (containsLineBreak(taskId)) {
        return JSON.stringify({
            error: `Refusing to complete ${JSON.stringify(taskId)}: task_id must not contain a line break — ` +
                `tasks.md is a line-oriented format and a multi-line task_id could plant an ` +
                `unrelated, independently parseable line in the file.`,
        });
    }
    if (note !== undefined && containsLineBreak(note)) {
        return JSON.stringify({
            error: `Refusing to complete ${taskId}: note must not contain a line break — ` +
                `tasks.md is a line-oriented format and a multi-line note would plant an ` +
                `unrelated, independently parseable line in the file.`,
        });
    }
    const filePath = findTasksFile(workspacePath);
    if (!filePath) {
        return JSON.stringify({ error: "No task list file found." });
    }
    const laneTasksPath = laneTasksPathOf(workspacePath);
    return withFileLock(`${resolveTasksLedgerPath(workspacePath, laneTasksPath)}.lock`, () => {
        migrateForWrite(workspacePath, laneTasksPath, filePath);
        const result = parseTasks(workspacePath);
        if (!result) {
            return JSON.stringify({ error: "No task list file found." });
        }
        const task = result.tasks.find((t) => t.id === taskId);
        if (!task) {
            return JSON.stringify({ error: `Task ${taskId} not found.` });
        }
        if (task.completed) {
            return JSON.stringify({ error: `Task ${taskId} is already completed.` });
        }
        let content = fs.readFileSync(result.filePath, "utf-8");
        const suffix = note ? ` (note: ${note})` : "";
        const oldPattern = new RegExp(`- \\[ \\] ${escapeRegExp(taskId)}(\\s.+)$`, "m");
        if (!oldPattern.test(content)) {
            return JSON.stringify({
                error: `Could not find an unchecked checkbox line for ${taskId}. ` +
                    `Task lines must use markdown checkbox syntax: "- [ ] ${taskId} ...".`,
            });
        }
        content = content.replace(oldPattern, (_match, p1) => `- [x] ${taskId}${p1}${suffix}`);
        atomicWrite(result.filePath, content);
        refreshSnapshotFor(workspacePath, result.filePath, "tasks");
        return JSON.stringify({
            success: true,
            taskId,
            marked: "completed",
            note: note || null,
        });
    });
}
export async function rollbackTaskInFile(workspacePath, taskId, reason) {
    if (containsLineBreak(taskId)) {
        return JSON.stringify({
            error: `Refusing to rollback ${JSON.stringify(taskId)}: task_id must not contain a line break — ` +
                `tasks.md is a line-oriented format and a multi-line task_id could plant an ` +
                `unrelated, independently parseable line in the file.`,
        });
    }
    if (containsLineBreak(reason)) {
        return JSON.stringify({
            error: `Refusing to rollback ${taskId}: reason must not contain a line break — ` +
                `tasks.md is a line-oriented format and a multi-line reason would plant an ` +
                `unrelated, independently parseable line in the file.`,
        });
    }
    const filePath = findTasksFile(workspacePath);
    if (!filePath) {
        return JSON.stringify({ error: "No task list file found." });
    }
    const laneTasksPath = laneTasksPathOf(workspacePath);
    return withFileLock(`${resolveTasksLedgerPath(workspacePath, laneTasksPath)}.lock`, () => {
        migrateForWrite(workspacePath, laneTasksPath, filePath);
        const result = parseTasks(workspacePath);
        if (!result) {
            return JSON.stringify({ error: "No task list file found." });
        }
        const task = result.tasks.find((t) => t.id === taskId);
        if (!task) {
            return JSON.stringify({ error: `Task ${taskId} not found.` });
        }
        if (!task.completed) {
            return JSON.stringify({ error: `Task ${taskId} is not completed, cannot rollback.` });
        }
        let content = fs.readFileSync(result.filePath, "utf-8");
        const oldPattern = new RegExp(`- \\[x\\] ${escapeRegExp(taskId)}(\\s.+?)(?:\\s+\\((?:note|reverted):[^)]*\\))?$`, "m");
        if (!oldPattern.test(content)) {
            return JSON.stringify({
                error: `Could not find a checked checkbox line for ${taskId}.`,
            });
        }
        content = content.replace(oldPattern, (_match, p1) => `- [ ] ${taskId}${p1} (reverted: ${reason})`);
        atomicWrite(result.filePath, content);
        refreshSnapshotFor(workspacePath, result.filePath, "tasks");
        return JSON.stringify({ success: true, taskId, marked: "reverted", reason });
    });
}
export function voidRefusalMessage(taskId, rowCompleted, ledgerCompleted) {
    const prefix = `Task ${taskId} is already completed and cannot be voided — `;
    if (ledgerCompleted && !rowCompleted) {
        return (prefix +
            `the task list shows it open, but the handoff completed_tasks ledger still records it. ` +
            `Have code-reviewer remove it first with a FAIL write (tw_update_state) carrying ` +
            `review_task_ids=[${taskId}]; then void it.`);
    }
    if (ledgerCompleted) {
        return (prefix +
            `to undo it, roll it back (tw_rollback_task) and have code-reviewer remove it from the ` +
            `handoff completed_tasks ledger with a FAIL write (tw_update_state) carrying ` +
            `review_task_ids=[${taskId}]; then void it.`);
    }
    return prefix + `roll it back first (tw_rollback_task) if it needs to be undone.`;
}
export async function voidTaskInFile(workspacePath, taskId, reason) {
    if (containsLineBreak(taskId)) {
        return JSON.stringify({
            error: `Refusing to void ${JSON.stringify(taskId)}: task_id must not contain a line break — ` +
                `tasks.md is a line-oriented format and a multi-line task_id could plant an ` +
                `unrelated, independently parseable line in the file.`,
        });
    }
    if (containsLineBreak(reason)) {
        return JSON.stringify({
            error: `Refusing to void ${taskId}: reason must not contain a line break — ` +
                `tasks.md is a line-oriented format and a multi-line reason would plant an ` +
                `unrelated, independently parseable line in the file.`,
        });
    }
    const filePath = findTasksFile(workspacePath);
    if (!filePath) {
        return JSON.stringify({ error: "No task list file found." });
    }
    const laneTasksPath = laneTasksPathOf(workspacePath);
    return withFileLock(`${resolveTasksLedgerPath(workspacePath, laneTasksPath)}.lock`, () => {
        migrateForWrite(workspacePath, laneTasksPath, filePath);
        const result = parseTasks(workspacePath);
        if (!result) {
            return JSON.stringify({ error: "No task list file found." });
        }
        const content = fs.readFileSync(result.filePath, "utf-8");
        const task = result.tasks.find((t) => t.id === taskId);
        if (!task) {
            const voidedPattern = new RegExp(`^- \\[-\\] ${escapeRegExp(taskId)}(?=\\s|$)`);
            const alreadyVoided = content.split("\n").some((line) => voidedPattern.test(line.trim()));
            if (alreadyVoided) {
                return JSON.stringify({
                    error: `Task ${taskId} was already voided and cannot be voided again.`,
                    alreadyVoided: true,
                });
            }
            return JSON.stringify({ error: `Task ${taskId} not found.` });
        }
        const handoff = parseHandoff(workspacePath);
        const ledgerRe = new RegExp(`\\b${escapeRegExp(taskId)}\\b`);
        const ledgerCompleted = !!handoff && handoff.completed_tasks.some((c) => ledgerRe.test(c));
        if (task.completed || ledgerCompleted) {
            return JSON.stringify({ error: voidRefusalMessage(taskId, task.completed, ledgerCompleted) });
        }
        const oldPattern = new RegExp(`- \\[ \\] ${escapeRegExp(taskId)}(\\s.+)$`, "m");
        const match = content.match(oldPattern);
        if (!match) {
            return JSON.stringify({
                error: `Could not find an unchecked checkbox line for ${taskId}.`,
            });
        }
        const newContent = content.replace(oldPattern, (_match, p1) => `- [-] ${taskId}${p1} (voided: ${reason})`);
        const readRegex = resolveTaskRegex(workspacePath);
        const stillATask = newContent.split("\n").some((line) => {
            const parsed = parseTaskLine(line.trim(), task.section, readRegex);
            return parsed !== null && parsed.id === taskId;
        });
        if (stillATask) {
            return JSON.stringify({
                error: `Refusing to void ${taskId}: the resulting task list would still contain a ` +
                    `parseable task line for ${taskId} (the configured taskPattern still matches the ` +
                    `voided line, or the reason text planted a new line elsewhere in the file), so it ` +
                    `would remain visible to tw_get_next_task, tw_detect_drift, and tw_sync.`,
            });
        }
        atomicWrite(result.filePath, newContent);
        refreshSnapshotFor(workspacePath, result.filePath, "tasks");
        return JSON.stringify({ success: true, taskId, marked: "voided", reason });
    });
}
export async function addTaskInFile(workspacePath, taskId, description, section) {
    if (containsLineBreak(taskId)) {
        return JSON.stringify({
            error: `Refusing to add ${JSON.stringify(taskId)}: task_id must not contain a line break — ` +
                `tasks.md is a line-oriented format and a multi-line task_id would plant an ` +
                `unrelated, independently parseable line in the file.`,
        });
    }
    if (containsLineBreak(description)) {
        return JSON.stringify({
            error: `Refusing to add ${taskId}: description must not contain a line break — ` +
                `tasks.md is a line-oriented format and a multi-line description would plant an ` +
                `unrelated, independently parseable line in the file.`,
        });
    }
    const pre = findTasksFile(workspacePath);
    const laneTasksPath = laneTasksPathOf(workspacePath);
    const targetPath = resolveTasksLedgerPath(workspacePath, laneTasksPath);
    return withFileLock(`${targetPath}.lock`, () => {
        migrateForWrite(workspacePath, laneTasksPath, pre);
        const existing = fs.existsSync(targetPath) ? targetPath : null;
        if (!existing) {
            const dir = path.dirname(targetPath);
            if (!fs.existsSync(dir))
                fs.mkdirSync(dir, { recursive: true });
        }
        const targetSection = section?.trim() || "Active";
        if (isPrimaryLedger(targetPath) && makeForeignCheck(targetPath)(targetSection)) {
            return JSON.stringify({
                error: `Refusing to add ${taskId} under section "${targetSection}": that section belongs to lane ` +
                    `"${resolveLaneName(targetSection)}", which has its own live task ledger — add it from that lane.`,
            });
        }
        let content = existing ? fs.readFileSync(existing, "utf-8") : `# Tasks\n\n## ${targetSection}\n`;
        if (existing) {
            const regex = resolveTaskRegex(workspacePath);
            const match = content.match(regex);
            if (match && match[2] === taskId) {
                return JSON.stringify({ error: `Task ${taskId} already exists.` });
            }
            for (const line of content.split("\n")) {
                const m = line.trim().match(regex);
                if (m && m[2] === taskId) {
                    return JSON.stringify({ error: `Task ${taskId} already exists.` });
                }
            }
            const voidedPattern = new RegExp(`^- \\[-\\] ${escapeRegExp(taskId)}(?=\\s|$)`);
            const wasVoided = content.split("\n").some((line) => voidedPattern.test(line.trim()));
            if (wasVoided) {
                return JSON.stringify({
                    error: `Refusing to add ${taskId}: this task id was previously voided and cannot be reused — ` +
                        `a re-cut would inherit the voided incarnation's review/QA evidence, which describes ` +
                        `different work. Choose a new task id.`,
                    voided: true,
                });
            }
        }
        const newLine = `- [ ] ${taskId} ${description}`;
        const sectionHeading = `## ${targetSection}`;
        const headingIdx = content.indexOf(sectionHeading);
        if (headingIdx === -1) {
            const trimmed = content.endsWith("\n") ? content : `${content}\n`;
            content = `${trimmed}\n${sectionHeading}\n${newLine}\n`;
        }
        else {
            const afterHeading = content.indexOf("\n", headingIdx) + 1;
            const rest = content.slice(afterHeading);
            const nextSectionIdx = rest.search(/(^|\n)##\s/);
            if (nextSectionIdx === -1) {
                content = `${content.slice(0, afterHeading)}${rest.replace(/\s*$/, "")}\n${newLine}\n`;
            }
            else {
                const sectionBlock = rest.slice(0, nextSectionIdx).replace(/\s*$/, "");
                const tail = rest.slice(nextSectionIdx);
                content = `${content.slice(0, afterHeading)}${sectionBlock}\n${newLine}\n${tail}`;
            }
        }
        atomicWrite(targetPath, content);
        refreshSnapshotFor(workspacePath, targetPath, "tasks");
        return JSON.stringify({
            success: true,
            taskId,
            section: targetSection,
            storage: "file",
            path: targetPath,
        });
    });
}
//# sourceMappingURL=tasks-file.js.map