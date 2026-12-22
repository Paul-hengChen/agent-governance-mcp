import * as fs from "fs";
import * as path from "path";
import { withFileLock } from "../guards/file-lock.js";
import {
  LANE_FILES,
  isBytePrefix,
  isSafeLaneName,
  resolveCurrentLane,
  resolveLaneDir,
  resolveLaneLockPath,
  type LaneFileEntry,
} from "./lane-paths.js";

export interface FlatToLaneResult {
  lane: string;
  moved: string[];
  skipped: string[];
  merged: string[];
  alreadyMigrated: boolean;
}

export interface FlatToLaneOptions {
  lane?: string;
  allowMissingRequired?: boolean;
}

const MOVABLE_LANE_FILES: ReadonlyArray<LaneFileEntry> = (
  LANE_FILES as ReadonlyArray<LaneFileEntry>
).filter((f) => !f.noFlatCounterpart);

function assertSafeLane(lane: unknown): asserts lane is string {
  if (!isSafeLaneName(lane)) {
    throw new Error(
      `lane-migrate: invalid lane name ${JSON.stringify(lane)} — must be a single path ` +
        `segment (letters, digits, "_" or "-"; no separators, no "." / "..")`,
    );
  }
}

function isFile(p: string): boolean {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function isDirectory(p: string): boolean {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function removeDirIfEmpty(dir: string): void {
  try {
    fs.rmdirSync(dir);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTEMPTY" || code === "EEXIST") return;
    throw err;
  }
}

const isAppendLog = (e: LaneFileEntry): boolean => e.filename.endsWith(".jsonl");

type MoveAction = "rename" | "drop" | "merge";

interface PlannedMove {
  entry: LaneFileEntry;
  src: string;
  dest: string;
  action: MoveAction;
}

function planMoves(
  srcDir: string,
  destDir: string,
  direction: string,
  mergeSidecars: boolean,
  requiredMayBeAbsent = false,
): { plan: PlannedMove[]; skipped: string[] } {
  const plan: PlannedMove[] = [];
  const skipped: string[] = [];
  const sidecarsFirst = [
    ...MOVABLE_LANE_FILES.filter((f) => !f.required),
    ...MOVABLE_LANE_FILES.filter((f) => f.required),
  ];
  for (const entry of sidecarsFirst) {
    const src = path.join(srcDir, entry.filename);
    const dest = path.join(destDir, entry.filename);
    if (!isFile(src)) {
      if (entry.required && requiredMayBeAbsent) continue;
      if (entry.required) {
        throw new Error(
          `lane-migrate (${direction}): required lane file ${entry.filename} not found at ${src} — nothing moved`,
        );
      }
      skipped.push(entry.filename);
      continue;
    }
    let action: MoveAction = "rename";
    if (fs.existsSync(dest)) {
      const destIsFile = isFile(dest);
      const srcBytes = fs.readFileSync(src);
      const destBytes = destIsFile ? fs.readFileSync(dest) : null;
      const sidecarMerge = mergeSidecars && !entry.required && isAppendLog(entry) && destIsFile;
      if (destBytes !== null && destBytes.equals(srcBytes)) {
        action = "drop";
      } else if (sidecarMerge && destBytes !== null && isBytePrefix(srcBytes, destBytes)) {
        action = "drop";
      } else if (sidecarMerge) {
        action = "merge";
      } else {
        throw new Error(
          `lane-migrate (${direction}): destination ${dest} already exists with different ` +
            `content than ${src} — refusing to clobber; nothing moved`,
        );
      }
    }
    plan.push({ entry, src, dest, action });
  }
  return { plan, skipped };
}

const NEWLINE = Buffer.from("\n");
const MERGE_MAX_ATTEMPTS = 5;

function mergeSidecar(src: string, dest: string): void {
  const srcBytes = fs.readFileSync(src);
  const sep =
    srcBytes.length > 0 && srcBytes[srcBytes.length - 1] !== NEWLINE[0] ? NEWLINE : Buffer.alloc(0);
  for (let attempt = 1; ; attempt++) {
    const destBytes = fs.readFileSync(dest);
    const tmp = `${dest}.${process.pid}.${Date.now()}.tmp`;
    try {
      fs.writeFileSync(tmp, Buffer.concat([srcBytes, sep, destBytes]), { flag: "wx" });
      const recheck = fs.readFileSync(dest);
      if (!recheck.equals(destBytes) && attempt < MERGE_MAX_ATTEMPTS) {
        fs.unlinkSync(tmp);
        continue;
      }
      fs.renameSync(tmp, dest);
    } catch (err) {
      try {
        fs.unlinkSync(tmp);
      } catch {
      }
      throw err;
    }
    break;
  }
  fs.unlinkSync(src);
}

function executeMoves(plan: PlannedMove[]): { moved: string[]; merged: string[] } {
  const moved: string[] = [];
  const merged: string[] = [];
  for (const m of plan) {
    if (m.action === "drop") {
      fs.unlinkSync(m.src);
    } else if (m.action === "merge") {
      mergeSidecar(m.src, m.dest);
      merged.push(m.entry.filename);
    } else {
      fs.renameSync(m.src, m.dest);
    }
    moved.push(m.entry.filename);
  }
  return { moved, merged };
}

export function migrateFlatToLaneLocked(
  workspacePath: string,
  opts: FlatToLaneOptions = {},
): FlatToLaneResult {
  const lane = opts.lane ?? resolveCurrentLane(workspacePath);
  assertSafeLane(lane);
  const flatDir = path.join(workspacePath, ".current");
  const laneDir = resolveLaneDir(workspacePath, lane);
  const missingRequired = MOVABLE_LANE_FILES.filter(
    (entry) => entry.required && !isFile(path.join(flatDir, entry.filename)),
  );
  const alreadyInLane =
    missingRequired.length > 0 &&
    missingRequired.every((entry) => isFile(path.join(laneDir, entry.filename)));
  if (missingRequired.length > 0 && !alreadyInLane && !opts.allowMissingRequired) {
    throw new Error(
      `lane-migrate (flat->lane): required lane file ${missingRequired[0].filename} not found in ${flatDir} — nothing moved`,
    );
  }
  if (fs.existsSync(laneDir) && !isDirectory(laneDir)) {
    throw new Error(
      `lane-migrate (flat->lane): ${laneDir} exists and is not a directory — nothing moved`,
    );
  }
  const { plan, skipped } = planMoves(flatDir, laneDir, "flat->lane", true, missingRequired.length > 0);
  if (alreadyInLane && plan.length === 0) {
    return { lane, moved: [], skipped: [], merged: [], alreadyMigrated: true };
  }
  fs.mkdirSync(laneDir, { recursive: true });
  const { moved, merged } = executeMoves(plan);
  return { lane, moved, skipped, merged, alreadyMigrated: false };
}

export function hasFlatLaneFiles(workspacePath: string): boolean {
  const flatDir = path.join(workspacePath, ".current");
  return MOVABLE_LANE_FILES.some((entry) => isFile(path.join(flatDir, entry.filename)));
}

export async function migrateFlatToLane(
  workspacePath: string,
  opts: FlatToLaneOptions = {},
): Promise<FlatToLaneResult> {
  const lane = opts.lane ?? resolveCurrentLane(workspacePath);
  assertSafeLane(lane);
  const flatDir = path.join(workspacePath, ".current");
  const laneDir = resolveLaneDir(workspacePath, lane);
  const requiredNowhere = !opts.allowMissingRequired && MOVABLE_LANE_FILES.some(
    (entry) =>
      entry.required &&
      !isFile(path.join(flatDir, entry.filename)) &&
      !isFile(path.join(laneDir, entry.filename)),
  );
  if (requiredNowhere) {
    const entry = MOVABLE_LANE_FILES.find((f) => f.required);
    throw new Error(
      `lane-migrate (flat->lane): required lane file ${entry?.filename} not found in ${flatDir} — nothing moved`,
    );
  }
  if (fs.existsSync(laneDir) && !isDirectory(laneDir)) {
    throw new Error(
      `lane-migrate (flat->lane): ${laneDir} exists and is not a directory — nothing moved`,
    );
  }
  const createdLaneDir = !fs.existsSync(laneDir);
  fs.mkdirSync(laneDir, { recursive: true });
  try {
    return await withFileLock(resolveLaneLockPath(workspacePath, lane), () =>
      migrateFlatToLaneLocked(workspacePath, { ...opts, lane }),
    );
  } catch (err) {
    if (createdLaneDir) removeDirIfEmpty(laneDir);
    throw err;
  }
}
