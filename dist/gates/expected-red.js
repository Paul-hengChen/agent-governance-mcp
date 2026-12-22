import * as fs from "fs";
import * as path from "path";
import { sliceH2SectionAt, buildCoverageIndex, encodeEvidenceId, resolveJudgeReport } from "../tools/evidence-file.js";
const DISPOSITION_HEADING = "Expected-Red Diff";
function qaReportsDir(workspacePath) {
    return path.join(workspacePath, "qa_reports");
}
function safeFeatureName(activeFeature) {
    return activeFeature
        .replace(/[^A-Za-z0-9._-]/g, "_")
        .replace(/\.\.+/g, "_");
}
export function expectedRedManifestPath(workspacePath, activeFeature) {
    return path.join(qaReportsDir(workspacePath), `expected-red_${safeFeatureName(activeFeature)}.txt`);
}
export function noNewTestRecordPath(workspacePath, activeFeature) {
    return path.join(qaReportsDir(workspacePath), `no-new-test_${safeFeatureName(activeFeature)}.txt`);
}
function reviewPath(workspacePath, taskId) {
    return path.join(resolveJudgeReport(workspacePath).dir, `review_${encodeEvidenceId(taskId)}.md`);
}
export function hasExpectedRedManifest(workspacePath, activeFeature) {
    const manifestPath = expectedRedManifestPath(workspacePath, activeFeature);
    if (!activeFeature)
        return { present: false, manifestPath };
    return { present: fs.existsSync(manifestPath), manifestPath };
}
export function countExpectedRedManifestEntries(workspacePath, activeFeature) {
    const { present, manifestPath } = hasExpectedRedManifest(workspacePath, activeFeature);
    if (!present)
        return { present, manifestPath, entries: 0 };
    let content;
    try {
        content = fs.readFileSync(manifestPath, "utf-8");
    }
    catch {
        return { present, manifestPath, entries: 0 };
    }
    let entries = 0;
    for (const line of content.split(/\r?\n/)) {
        if (line.trim().length > 0 && !line.trimStart().startsWith("#"))
            entries++;
    }
    return { present, manifestPath, entries };
}
export function hasNoNewTestRecord(workspacePath, activeFeature) {
    const recordPath = noNewTestRecordPath(workspacePath, activeFeature);
    if (!activeFeature)
        return { present: false, recordPath };
    return { present: fs.existsSync(recordPath), recordPath };
}
export function hasExpectedRedDisposition(workspacePath, taskIds, evidenceSchema) {
    const dir = resolveJudgeReport(workspacePath).dir;
    let coverage = null;
    const checked = new Set();
    const hasHeading = (file) => {
        if (checked.has(file))
            return false;
        checked.add(file);
        try {
            return sliceH2SectionAt(fs.readFileSync(file, "utf-8"), DISPOSITION_HEADING, evidenceSchema) !== null;
        }
        catch {
            return false;
        }
    };
    for (const id of taskIds) {
        const direct = reviewPath(workspacePath, id);
        if (fs.existsSync(direct) && hasHeading(direct))
            return { present: true };
        if (coverage === null)
            coverage = buildCoverageIndex(dir);
        const covering = coverage.get(id);
        if (covering !== undefined && hasHeading(path.join(dir, covering))) {
            return { present: true };
        }
    }
    return { present: false };
}
//# sourceMappingURL=expected-red.js.map