import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { parseHandoff } from "./handoff-parse.js";

export interface LaneAncestryResult {
  branch: string;
  isAncestor: boolean;
  error?: string;
}

export function checkLaneAncestry(branches: string[], repoRoot: string, ref: string): LaneAncestryResult[] {
  const target = (ref as string | undefined) ?? "HEAD";
  return branches.map((branch): LaneAncestryResult => {
    try {
      execFileSync("git", ["merge-base", "--is-ancestor", branch, target], {
        cwd: repoRoot,
        stdio: ["ignore", "ignore", "pipe"],
      });
      return { branch, isAncestor: true };
    } catch (err) {
      const status = (err as NodeJS.ErrnoException & { status?: number }).status;
      if (status === 1) {
        return { branch, isAncestor: false };
      }
      const stderrBuf = (err as { stderr?: Buffer | string }).stderr;
      const stderrText = stderrBuf ? stderrBuf.toString().trim() : "";
      const message =
        stderrText || (err instanceof Error ? err.message : String(err)) ||
        "git merge-base --is-ancestor failed";
      return { branch, isAncestor: false, error: message };
    }
  });
}

export interface LaneIdentityMismatch {
  declaredFeatureIds: string[];
  actual: string;
}

export interface LaneIdentityCheckResult {
  compared: boolean;
  reason?: string;
  mismatches: LaneIdentityMismatch[];
}

const FEATURE_SPLIT_RELATIVE_PATH = path.join(".current", "feature-split.md");

const DECLARED_FEATURE_COLUMN_ALIASES = new Set(["feature id", "feature_id", "active_feature"]);

function splitMarkdownTableRow(line: string): string[] {
  const stripped = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return stripped.split("|").map((cell) => cell.trim());
}

function stripMarkdownDecoration(cell: string): string {
  return cell.trim().replace(/^[*`_]+|[*`_]+$/g, "").trim();
}

function parseDeclaredFeatureIds(markdown: string): string[] {
  const declared: string[] = [];
  let featureColIndex = -1;

  for (const rawLine of markdown.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed.startsWith("|")) {
      featureColIndex = -1;
      continue;
    }

    const cells = splitMarkdownTableRow(trimmed);

    if (featureColIndex === -1) {
      const idx = cells.findIndex((cell) =>
        DECLARED_FEATURE_COLUMN_ALIASES.has(stripMarkdownDecoration(cell).toLowerCase()),
      );
      if (idx !== -1) featureColIndex = idx;
      continue;
    }

    if (cells.every((cell) => /^:?-+:?$/.test(cell))) continue;

    const value = stripMarkdownDecoration(cells[featureColIndex] ?? "");
    if (value === "" || (value.startsWith("<") && value.endsWith(">"))) continue;
    declared.push(value);
  }

  return declared;
}

export function checkDeclaredVsActualLaneIdentity(repoRoot: string): LaneIdentityCheckResult {
  const splitPath = path.join(repoRoot, FEATURE_SPLIT_RELATIVE_PATH);

  let raw: string;
  try {
    raw = fs.readFileSync(splitPath, "utf-8");
  } catch {
    return {
      compared: false,
      reason: `no .current/feature-split.md found in this workspace (${splitPath}) — nothing to compare`,
      mismatches: [],
    };
  }

  const declaredFeatureIds = parseDeclaredFeatureIds(raw);
  if (declaredFeatureIds.length === 0) {
    return {
      compared: false,
      reason:
        "found .current/feature-split.md but no populated feature id / active_feature column could be located",
      mismatches: [],
    };
  }

  let actual: string | null;
  try {
    const state = parseHandoff(repoRoot);
    actual = state?.active_feature || null;
  } catch (err) {
    return {
      compared: false,
      reason: `this workspace's own .current/handoff.md could not be parsed: ${
        err instanceof Error ? err.message : String(err)
      }`,
      mismatches: [],
    };
  }

  if (actual === null) {
    return {
      compared: false,
      reason:
        "this workspace has no readable .current/handoff.md (or no active_feature recorded) to compare against",
      mismatches: [],
    };
  }

  const mismatches: LaneIdentityMismatch[] = declaredFeatureIds.includes(actual)
    ? []
    : [{ declaredFeatureIds, actual }];

  return { compared: true, mismatches };
}

export function renderJoinPreconditionReport(
  ancestry: LaneAncestryResult[],
  identity: LaneIdentityCheckResult,
): string {
  const lines: string[] = [];
  lines.push("Join precondition check");
  lines.push("");
  lines.push("Lane ancestry (depends_on branches):");
  if (ancestry.length === 0) {
    lines.push("  (no branches given)");
  } else {
    for (const r of ancestry) {
      const mark = r.isAncestor ? "OK — merged into HEAD" : "NOT MERGED";
      lines.push(`  - ${r.branch}: ${mark}${r.error ? ` (${r.error})` : ""}`);
    }
  }
  lines.push("");
  lines.push("Declared vs actual lane identity:");
  if (!identity.compared) {
    lines.push(`  not compared — ${identity.reason}`);
  } else if (identity.mismatches.length === 0) {
    lines.push("  OK — actual active_feature found among declared lanes");
  } else {
    for (const m of identity.mismatches) {
      lines.push(
        `  MISMATCH — actual "${m.actual}" not found among declared: ${m.declaredFeatureIds.join(", ")}`,
      );
    }
  }
  lines.push("");

  const allAncestorsSatisfied = ancestry.length > 0 && ancestry.every((r) => r.isAncestor);
  const noIdentityMismatch = !identity.compared || identity.mismatches.length === 0;

  if (allAncestorsSatisfied && noIdentityMismatch) {
    lines.push("VERDICT: join precondition satisfied — clear to proceed.");
  } else {
    lines.push(
      "VERDICT: join precondition NOT satisfied — resolve the issue(s) above before proceeding.",
    );
  }

  return lines.join("\n");
}
