import type { ConductorStep } from "./conductor.js";
import type { ListWaiting } from "./conductor-events.js";
import { type DispatchableLane } from "./fanout-manifest.js";
export type ReplyRequest = {
    kind: "ratify";
} | {
    kind: "overturn";
    ruling: number;
    text: string;
} | {
    kind: "ticket";
    id: string;
    text: string;
} | {
    kind: "accept";
    id: string;
    scenarios?: string[];
    text: string;
} | {
    kind: "topic";
    topic: string;
    text: string;
};
export type UnattendedCommand = {
    cmd: "list";
    ticket?: string;
} | {
    cmd: "cap";
} | {
    cmd: "answer";
    reply: ReplyRequest;
} | {
    cmd: "take-answers";
};
export interface UnattendedContext {
    primary: string;
    gitCommonDir: string;
    mailboxDir: string;
    manifestKey: string;
    run?: {
        step: ConductorStep;
        wave: number;
    };
    recordNames: (lane: DispatchableLane) => string[];
    integratorOpen: () => Promise<boolean>;
    mailIntegrator: (message: {
        re: string;
        body: string;
    }) => void;
    out: (line: string) => void;
    refuse: (reason: string) => void;
    listed?: (waiting: ListWaiting) => void;
    now: () => Date;
}
export declare const UNATTENDED_OUT: {
    title: (manifest: string) => string;
    empty: (manifest: string) => string;
    warning: (k: number) => string;
    rulings: (count: number) => string;
    waiting: (count: number) => string;
    pending: (count: number) => string;
    stored: (count: number) => string;
    waitsForCut: (lane: string) => string;
    reason: (why: string) => string;
    notMoved: string;
    noHistory: string;
    cap: (k: number) => string;
    storedReply: (row: string) => string;
    recorded: (n: number, row: string) => string;
    appended: (row: string) => string;
    nothing: string;
    openCommand: (manifest: string, wave: number) => string;
    waveClosed: (wave: number) => string;
    mail: (n: number, manifest: string) => string;
    refusedNoManifest: string;
    refusedUnreadable: (manifest: string) => string;
    refusedNoTable: (manifest: string) => string;
    refusedStore: (file: string) => string;
    refusedRuling: (manifest: string, n: number) => string;
    refusedText: string;
    refusedTicket: (manifest: string, id: string) => string;
    refusedScenario: (scenario: string, id: string) => string;
    refusedTopic: string;
};
export declare const splitScenarioIds: (ids: string) => string[];
export declare function runUnattended(ctx: UnattendedContext, command: UnattendedCommand): Promise<number>;
//# sourceMappingURL=unattended.d.ts.map