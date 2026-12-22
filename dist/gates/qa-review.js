import * as fs from "fs";
import * as path from "path";
import { buildCoverageIndex, encodeEvidenceId, isPassStanding, judgeReportStanding, parseCoversIds, resolveJudgeReport, } from "../tools/evidence-file.js";
function evidenceDir(workspacePath) {
    return resolveJudgeReport(workspacePath).dir;
}
function evidencePath(workspacePath, taskId) {
    return path.join(evidenceDir(workspacePath), `review_${encodeEvidenceId(taskId)}.md`);
}
export function qaEvidencePath(workspacePath, taskId) {
    return evidencePath(workspacePath, taskId);
}
export async function recordReviewInFile(workspacePath, taskIds, status, reviewer, notes) {
    await recordReviewInFileUndoable(workspacePath, taskIds, status, reviewer, notes);
}
function sizeOrNull(filePath) {
    try {
        return fs.statSync(filePath).size;
    }
    catch {
        return null;
    }
}
function lacksTrailingNewline(filePath) {
    let fd = null;
    try {
        const size = fs.statSync(filePath).size;
        if (size === 0)
            return false;
        fd = fs.openSync(filePath, "r");
        const last = Buffer.alloc(1);
        fs.readSync(fd, last, 0, 1, size - 1);
        return last[0] !== 0x0a;
    }
    catch {
        return false;
    }
    finally {
        if (fd !== null) {
            try {
                fs.closeSync(fd);
            }
            catch {
            }
        }
    }
}
function undoRecordedAppends(records, dir, dirExistedBefore) {
    for (let i = records.length - 1; i >= 0; i--) {
        const r = records[i];
        try {
            if (r.appended.length === 0)
                continue;
            if (sizeOrNull(r.filePath) !== r.postSize)
                continue;
            if (!r.existedBefore) {
                fs.unlinkSync(r.filePath);
                continue;
            }
            const tail = fs.readFileSync(r.filePath).subarray(r.preSize);
            if (!tail.equals(r.appended))
                continue;
            fs.truncateSync(r.filePath, r.preSize);
        }
        catch {
        }
    }
    if (!dirExistedBefore) {
        try {
            if (fs.readdirSync(dir).length === 0)
                fs.rmdirSync(dir);
        }
        catch {
        }
    }
}
export async function recordReviewInFileUndoable(workspacePath, taskIds, status, reviewer, notes) {
    const dir = evidenceDir(workspacePath);
    const dirExistedBefore = fs.existsSync(dir);
    const records = [];
    const byPath = new Map();
    for (const id of taskIds) {
        const filePath = evidencePath(workspacePath, id);
        if (byPath.has(filePath))
            continue;
        const preSize = sizeOrNull(filePath);
        const record = {
            filePath,
            existedBefore: preSize !== null,
            preSize: preSize ?? 0,
            appended: Buffer.alloc(0),
            postSize: preSize ?? 0,
        };
        byPath.set(filePath, record);
        records.push(record);
    }
    const undo = () => undoRecordedAppends(records, dir, dirExistedBefore);
    try {
        if (!dirExistedBefore)
            fs.mkdirSync(dir, { recursive: true });
        const ts = new Date().toISOString();
        for (const id of taskIds) {
            const filePath = evidencePath(workspacePath, id);
            const existed = fs.existsSync(filePath);
            const header = existed ? "" : `# Review — ${id}\n\n<!-- Auto-appended by tw_update_state(qa_review=...). -->\n\n`;
            const lead = existed && lacksTrailingNewline(filePath) ? "\n" : "";
            const section = `## ${ts} — ${status} — by ${reviewer}\n\n${notes.trim()}\n\n`;
            const text = `${lead}${header}${section}`;
            fs.appendFileSync(filePath, text, "utf-8");
            const record = byPath.get(filePath);
            record.appended = Buffer.concat([record.appended, Buffer.from(text, "utf-8")]);
            record.postSize = record.preSize + record.appended.length;
        }
    }
    catch (err) {
        undo();
        throw err;
    }
    return undo;
}
function readOrNull(filePath) {
    try {
        return fs.readFileSync(filePath, "utf-8");
    }
    catch {
        return null;
    }
}
function passCoveredIds(dir) {
    const covered = new Set();
    let entries;
    try {
        entries = fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort();
    }
    catch {
        return covered;
    }
    for (const name of entries) {
        const content = readOrNull(path.join(dir, name));
        if (content === null || !isPassStanding(judgeReportStanding(content)))
            continue;
        for (const id of parseCoversIds(content))
            covered.add(id);
    }
    return covered;
}
export function hasPassEvidenceInFile(workspacePath, taskIds) {
    const present = [];
    const missing = [];
    let covered = null;
    for (const id of taskIds) {
        const direct = readOrNull(evidencePath(workspacePath, id));
        if (direct !== null && isPassStanding(judgeReportStanding(direct))) {
            present.push(id);
            continue;
        }
        if (covered === null)
            covered = passCoveredIds(evidenceDir(workspacePath));
        if (covered.has(id)) {
            present.push(id);
        }
        else {
            missing.push(id);
        }
    }
    return { present, missing };
}
export function hasEvidenceInFile(workspacePath, taskIds) {
    const present = [];
    const missing = [];
    let coverage = null;
    for (const id of taskIds) {
        if (fs.existsSync(evidencePath(workspacePath, id))) {
            present.push(id);
            continue;
        }
        if (coverage === null)
            coverage = buildCoverageIndex(evidenceDir(workspacePath));
        if (coverage.has(id)) {
            present.push(id);
        }
        else {
            missing.push(id);
        }
    }
    return { present, missing };
}
export function renderSuiteResultLine(r, includeCounts = true) {
    let figures = `${r.passed}/${r.total} passed`;
    if (includeCounts && r.failed !== undefined)
        figures += `, ${r.failed} failed`;
    if (includeCounts && r.exit_code !== undefined)
        figures += `, exit code ${r.exit_code}`;
    const base = `suite-result: ${figures} (server-recorded from qa_suite_result`;
    return r.command !== undefined ? `${base}; command: ${r.command})` : `${base})`;
}
function renderDiffRows(rows) {
    return rows.map((row) => `  - ${row.test} — ${row.disposition}`);
}
export function renderExpectedRedDiffSection(diff) {
    const heading = "## Expected-Red Diff";
    if (diff === "skipped-no-manifest") {
        return `${heading}\n\nExpected-Red Diff: skipped (no manifest)`;
    }
    const body = [
        `- manifest entries: ${diff.manifest_entries}`,
        `- still red: ${diff.still_red.length}`,
        ...renderDiffRows(diff.still_red),
        `- red off manifest: ${diff.red_off_manifest.length}`,
        ...renderDiffRows(diff.red_off_manifest),
    ];
    return `${heading}\n\n${body.join("\n")}`;
}
export function renderAcExecutionLogSection(log) {
    const lines = log.map((e) => `- ${e.scenario_id} — ${e.ran} — ${e.outcome} — ${e.result}`);
    return `## AC Execution Log\n\n${lines.join("\n")}`;
}
export function hasJudgeReportField(f) {
    return (f.suite?.failed !== undefined ||
        f.suite?.exit_code !== undefined ||
        f.expectedRedDiff !== undefined ||
        (f.acExecutionLog !== undefined && f.acExecutionLog.length > 0));
}
export function composeJudgeReportNotes(f) {
    if (!hasJudgeReportField(f)) {
        const review = f.qaReview ?? "";
        if (f.suite === undefined)
            return review;
        return `${renderSuiteResultLine(f.suite)}\n\n${review.trim()}`;
    }
    const parts = [];
    if (f.suite !== undefined)
        parts.push(renderSuiteResultLine(f.suite));
    if (f.qaReview !== undefined && f.qaReview.trim().length > 0)
        parts.push(f.qaReview.trim());
    if (f.expectedRedDiff !== undefined)
        parts.push(renderExpectedRedDiffSection(f.expectedRedDiff));
    if (f.acExecutionLog !== undefined && f.acExecutionLog.length > 0) {
        parts.push(renderAcExecutionLogSection(f.acExecutionLog));
    }
    return parts.join("\n\n");
}
//# sourceMappingURL=qa-review.js.map