import * as fs from "fs";
import * as path from "path";
import { buildCoverageIndex, encodeEvidenceId, judgeReportStanding, resolveJudgeReport } from "./evidence-file.js";
function sanitizeTaskId(taskId) {
    return encodeEvidenceId(taskId);
}
function safeReaddir(dir) {
    try {
        return fs.readdirSync(dir);
    }
    catch {
        return [];
    }
}
function safeIsDirectory(p) {
    try {
        return fs.lstatSync(p).isDirectory();
    }
    catch {
        return false;
    }
}
function archivedFeatureDirs(workspacePath) {
    const archiveRoot = path.join(resolveJudgeReport(workspacePath).dir, "archive");
    return safeReaddir(archiveRoot)
        .map((name) => path.join(archiveRoot, name))
        .filter(safeIsDirectory);
}
function evidenceQualifies(content) {
    return judgeReportStanding(content).verdict !== "FAIL";
}
function fileQualifiesAsEvidence(filePath) {
    let content;
    try {
        content = fs.readFileSync(filePath, "utf-8");
    }
    catch {
        return false;
    }
    return evidenceQualifies(content);
}
export function hasEvidenceAnywhere(workspacePath, taskIds) {
    const result = new Set();
    if (taskIds.length === 0)
        return result;
    const qaReportsDir = resolveJudgeReport(workspacePath).dir;
    const archiveDirs = archivedFeatureDirs(workspacePath);
    const remaining = [];
    for (const taskId of taskIds) {
        const filename = `review_${sanitizeTaskId(taskId)}.md`;
        let found = fileQualifiesAsEvidence(path.join(qaReportsDir, filename));
        if (!found) {
            for (const dir of archiveDirs) {
                if (fileQualifiesAsEvidence(path.join(dir, filename))) {
                    found = true;
                    break;
                }
            }
        }
        if (found) {
            result.add(taskId);
        }
        else {
            remaining.push(taskId);
        }
    }
    if (remaining.length === 0)
        return result;
    const coverageDirs = [qaReportsDir, ...archiveDirs];
    const coverageIndexes = coverageDirs.map((dir) => ({ dir, index: buildCoverageIndex(dir) }));
    for (const taskId of remaining) {
        for (const { dir, index } of coverageIndexes) {
            const filename = index.get(taskId);
            if (filename && fileQualifiesAsEvidence(path.join(dir, filename))) {
                result.add(taskId);
                break;
            }
        }
    }
    return result;
}
//# sourceMappingURL=evidence-lookup.js.map