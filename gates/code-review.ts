import * as fs from "fs";
import * as path from "path";
import { buildCoverageIndex, encodeEvidenceId } from "../tools/evidence-file.js";

function codeReviewDir(workspacePath: string): string {
  return path.join(workspacePath, "review_reports");
}

function codeReviewPath(workspacePath: string, taskId: string): string {
  return path.join(codeReviewDir(workspacePath), `review_${encodeEvidenceId(taskId)}.md`);
}

export async function recordCodeReviewInFile(
  workspacePath: string,
  taskIds: string[],
  verdict: "APPROVED" | "CHANGES_REQUESTED",
  reviewer: string,
  notes: string,
): Promise<void> {
  const dir = codeReviewDir(workspacePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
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

export function hasCodeReviewEvidenceInFile(
  workspacePath: string,
  taskIds: string[],
): { present: string[]; missing: string[] } {
  const present: string[] = [];
  const missing: string[] = [];
  let coverage: Map<string, string> | null = null;
  for (const id of taskIds) {
    if (fs.existsSync(codeReviewPath(workspacePath, id))) {
      present.push(id);
      continue;
    }
    if (coverage === null) coverage = buildCoverageIndex(codeReviewDir(workspacePath));
    if (coverage.has(id)) {
      present.push(id);
    } else {
      missing.push(id);
    }
  }
  return { present, missing };
}
