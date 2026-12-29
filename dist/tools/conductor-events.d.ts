import type { ConductorContext, ConductorDeps } from "./conductor.js";
export declare const CONDUCTOR_EVENTS_FILE = "agc-conductor-events.jsonl";
export declare const CONDUCTOR_EVENTS_PREV_FILE = "agc-conductor-events.prev.jsonl";
export interface RunStart {
    window: string;
    by?: string;
}
export type RunStarted = {
    type: "run-started";
    kind: "progress";
    text: string;
    record: string;
    target: string;
} & Partial<RunStart>;
export interface QuestionSubject {
    manifest?: string;
    ticket?: string;
    topic?: string;
}
export interface MailedQuestion extends QuestionSubject {
    mail: number;
    text: string;
    asked?: string;
    deadline?: string;
}
export type ReplyAnswer = {
    answer: "pick";
    mail: number;
    token: string;
} | {
    answer: "recommended";
    mail: number;
} | {
    answer: "ratify" | "overturn";
    rulings: number[];
} | {
    answer: "accept";
    ticket: string;
    scenarios?: string[];
};
export interface ListWaiting {
    rulings: number[];
    checks: {
        ticket: string;
        scenarios: string[];
    }[];
}
export type RefusedCommand = "state" | "open" | "close" | "wake" | "wave-done" | "check";
export type ConductorEvent = RunStarted | {
    type: "integrator-opened";
    kind: "progress";
    text: string;
    wave: number;
    window: string;
    manifest?: string;
} | {
    type: "wave-closed";
    kind: "progress";
    text: string;
    wave: number;
    manifest: string;
    prs: number[];
} | {
    type: "conductor-opened";
    kind: "progress";
    text: string;
    window: string;
} | {
    type: "conductor-told";
    kind: "progress";
    text: string;
    window: string;
    manifest: string;
} | {
    type: "run-ended";
    kind: "progress" | "human-only";
    text: string;
    manifest: string;
    waiting: {
        lane: string;
        why: string[];
    }[];
} | ({
    type: "question";
    kind: "timed-question" | "human-only";
    text: string;
    mail: number;
    window: string;
    asked?: string;
    deadline?: string;
} & QuestionSubject) | ({
    type: "list";
    kind: "human-only" | "progress";
    text: string;
    manifest: string;
} & ListWaiting) | ({
    type: "reply";
    kind: "progress";
    text: string;
    reply: number;
    manifest: string;
    by?: string;
} & ReplyAnswer) | {
    type: "close-window-by-hand";
    kind: "human-only";
    text: string;
} | {
    type: "integrator-gone";
    kind: "problem";
    text: string;
    wave: number;
    window: string;
} | {
    type: "window-not-closed";
    kind: "problem";
    text: string;
    window: string;
    of: "integrator" | "conductor";
} | {
    type: "conductor-not-opened";
    kind: "problem";
    text: string;
} | {
    type: "pr-unverifiable";
    kind: "problem";
    text: string;
    pr: number;
} | {
    type: "refused";
    kind: "problem";
    text: string;
    command: RefusedCommand;
} | {
    type: "alive";
    kind: "alive";
    text: string;
    step: string;
    wave: number;
};
export interface ConductorEventLog {
    begin(first: RunStarted): Promise<void>;
    add(...events: ConductorEvent[]): Promise<void>;
}
export declare const EVENTS_OUT: {
    notWritten: (why: string) => string;
    runStarted: (record: string, target: string, by?: string) => string;
    waveClosed: (wave: number, manifest: string, prs: number[]) => string;
    alive: (step: string, wave: number) => string;
};
export declare const formatUtcSecond: (d: Date) => string;
export declare function runStartedEvent(record: string, target: string, start?: RunStart): RunStarted;
export declare function pathMarker(primary: string): (text: string) => string;
export declare function readQuestion(gitCommonDir: string, mail: number): MailedQuestion | undefined;
export declare function openConductorEvents(ctx: ConductorContext, deps: Pick<ConductorDeps, "now" | "err">): ConductorEventLog | undefined;
//# sourceMappingURL=conductor-events.d.ts.map