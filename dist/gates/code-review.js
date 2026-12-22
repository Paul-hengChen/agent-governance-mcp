import * as fs from "fs";
import * as path from "path";
import { buildCoverageIndex, encodeEvidenceId } from "../tools/evidence-file.js";
function codeReviewDir(workspacePath) {
    return path.join(workspacePath, "review_reports");
}
function codeReviewPath(workspacePath, taskId) {
    return path.join(codeReviewDir(workspacePath), `review_${encodeEvidenceId(taskId)}.md`);
}
export async function recordCodeReviewInFile(workspacePath, taskIds, verdict, reviewer, notes) {
    const dir = codeReviewDir(workspacePath);
    if (!fs.existsSync(dir))
        fs.mkdirSync(dir, { recursive: true });
    const ts = new Date().toISOString();
    for (const id of taskIds) {
        const filePath = codeReviewPath(workspacePath, id);
        const existed = fs.existsSync(filePath);
        const header = existed
            ? ""
            : `# Code review — ${id}\n\n<!-- Auto-appended by tw_update_state. -->\n\n`;
        const section = `## ${ts} — ${verdict} — by ${reviewer}\n\n${notes.trim()}\n\n`;
        fs.appendFileSync(filePath, `${header}${section}`, "utf-8");
    }
}
export function hasCodeReviewEvidenceInFile(workspacePath, taskIds) {
    const present = [];
    const missing = [];
    let coverage = null;
    for (const id of taskIds) {
        if (fs.existsSync(codeReviewPath(workspacePath, id))) {
            present.push(id);
            continue;
        }
        if (coverage === null)
            coverage = buildCoverageIndex(codeReviewDir(workspacePath));
        if (coverage.has(id)) {
            present.push(id);
        }
        else {
            missing.push(id);
        }
    }
    return { present, missing };
}
//# sourceMappingURL=code-review.js.map