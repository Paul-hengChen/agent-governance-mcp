import {
  parseHandoff,
  readHandoffState,
  writeHandoffState,
  type HandoffState,
  type WriteHandoffStateOptions,
} from "./handoff.js";
import {
  parseTasksFromFile,
  getNextTaskFromFile,
  completeTaskInFile,
  rollbackTaskInFile,
  voidTaskInFile,
  addTaskInFile,
  type TaskRecord,
} from "./tasks-file.js";
import {
  recordReviewInFile,
  hasEvidenceInFile,
} from "../gates/qa-review.js";
import {
  recordCodeReviewInFile,
  hasCodeReviewEvidenceInFile,
} from "../gates/code-review.js";

export type { HandoffState, TaskRecord };

export interface EvidenceCheck {
  present: string[];
  missing: string[];
}

export interface HandoffStorage {
  readState(workspacePath: string): string;
  writeState(opts: WriteHandoffStateOptions): Promise<string>;
  writeState(
    workspacePath: string,
    activeFeature: string,
    status: string,
    completedTasks: string[],
    pendingNotes: string[],
    blockingReason?: string,
    lastAgent?: string,
    _qaRound?: number,
    prdPath?: string,
    reviewRound?: number,
    _visualRound?: number,
  ): Promise<string>;
  parse(workspacePath: string): HandoffState | null;

  listTasks(workspacePath: string): TaskRecord[] | null;
  getNextTask(workspacePath: string): string;
  completeTask(workspacePath: string, taskId: string, note?: string): Promise<string>;
  rollbackTask(workspacePath: string, taskId: string, reason: string): Promise<string>;
  voidTask(workspacePath: string, taskId: string, reason: string): Promise<string>;
  addTask(
    workspacePath: string,
    taskId: string,
    description: string,
    section?: string,
  ): Promise<string>;

  recordReview(
    workspacePath: string,
    taskIds: string[],
    status: "PASS" | "FAIL",
    reviewer: string,
    notes: string,
  ): Promise<void>;
  recordReviewUndoable?(
    workspacePath: string,
    taskIds: string[],
    status: "PASS" | "FAIL",
    reviewer: string,
    notes: string,
  ): Promise<() => void>;
  hasEvidence(workspacePath: string, taskIds: string[]): Promise<EvidenceCheck>;

  recordCodeReview(
    workspacePath: string,
    taskIds: string[],
    verdict: "APPROVED" | "CHANGES_REQUESTED",
    reviewer: string,
    notes: string,
  ): Promise<void>;
  hasCodeReviewEvidence(workspacePath: string, taskIds: string[]): Promise<EvidenceCheck>;
}

export class FileHandoffStorage implements HandoffStorage {
  readState(workspacePath: string): string {
    return readHandoffState(workspacePath);
  }

  writeState(opts: WriteHandoffStateOptions): Promise<string>;
  writeState(
    workspacePath: string,
    activeFeature: string,
    status: string,
    completedTasks: string[],
    pendingNotes: string[],
    blockingReason?: string,
    lastAgent?: string,
    _qaRound?: number,
    prdPath?: string,
    reviewRound?: number,
    _visualRound?: number,
  ): Promise<string>;
  writeState(
    workspacePathOrOpts: string | WriteHandoffStateOptions,
    activeFeature?: string,
    status?: string,
    completedTasks?: string[],
    pendingNotes?: string[],
    blockingReason?: string,
    lastAgent?: string,
    _qaRound?: number,
    prdPath?: string,
    reviewRound?: number,
    _visualRound?: number,
  ): Promise<string> {
    if (typeof workspacePathOrOpts === "object" && !Array.isArray(workspacePathOrOpts)) {
      return writeHandoffState(workspacePathOrOpts);
    }
    return writeHandoffState({
      workspacePath: workspacePathOrOpts as string,
      activeFeature: activeFeature as string,
      status: status as string,
      completedTasks: completedTasks ?? [],
      pendingNotes: pendingNotes ?? [],
      blockingReason,
      lastAgent,
      prdPath,
      reviewRound,
    });
  }

  parse(workspacePath: string): HandoffState | null {
    return parseHandoff(workspacePath);
  }

  listTasks(workspacePath: string): TaskRecord[] | null {
    return parseTasksFromFile(workspacePath);
  }

  getNextTask(workspacePath: string): string {
    return getNextTaskFromFile(workspacePath);
  }

  completeTask(workspacePath: string, taskId: string, note?: string): Promise<string> {
    return completeTaskInFile(workspacePath, taskId, note);
  }

  rollbackTask(workspacePath: string, taskId: string, reason: string): Promise<string> {
    return rollbackTaskInFile(workspacePath, taskId, reason);
  }

  voidTask(workspacePath: string, taskId: string, reason: string): Promise<string> {
    return voidTaskInFile(workspacePath, taskId, reason);
  }

  addTask(
    workspacePath: string,
    taskId: string,
    description: string,
    section?: string,
  ): Promise<string> {
    return addTaskInFile(workspacePath, taskId, description, section);
  }

  recordReview(
    workspacePath: string,
    taskIds: string[],
    status: "PASS" | "FAIL",
    reviewer: string,
    notes: string,
  ): Promise<void> {
    return recordReviewInFile(workspacePath, taskIds, status, reviewer, notes);
  }

  hasEvidence(workspacePath: string, taskIds: string[]): Promise<EvidenceCheck> {
    return Promise.resolve(hasEvidenceInFile(workspacePath, taskIds));
  }

  recordCodeReview(
    workspacePath: string,
    taskIds: string[],
    verdict: "APPROVED" | "CHANGES_REQUESTED",
    reviewer: string,
    notes: string,
  ): Promise<void> {
    return recordCodeReviewInFile(workspacePath, taskIds, verdict, reviewer, notes);
  }

  hasCodeReviewEvidence(workspacePath: string, taskIds: string[]): Promise<EvidenceCheck> {
    return Promise.resolve(hasCodeReviewEvidenceInFile(workspacePath, taskIds));
  }
}

let active: HandoffStorage = new FileHandoffStorage();

export function getActiveStorage(): HandoffStorage {
  return active;
}

export function setActiveStorage(storage: HandoffStorage): void {
  active = storage;
}
