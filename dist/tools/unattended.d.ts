import type { ConductorStep } from "./conductor.js";
import type { ListWaiting, MailedQuestion } from "./conductor-events.js";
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
export interface AnswerableQuestion {
    mail: number;
    text: string;
    asked: string;
    deadline?: string;
    subject: string;
    ticket?: string;
}
export type OutsideChoice = {
    kind: "pick";
    question: AnswerableQuestion;
    token: string;
} | {
    kind: "recommended";
    question: AnswerableQuestion;
} | {
    kind: "ratify";
    rulings: number[];
} | {
    kind: "overturn";
    ruling: number;
} | {
    kind: "accept";
    id: string;
    scenarios?: string[];
};
export interface StoredFromOutside {
    number: number;
    line: string;
    hint?: string;
}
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
    refusedMail: (mail: number) => string;
    refusedMailTime: (mail: number) => string;
    refusedMailText: (mail: number) => string;
    refusedMailSubject: (mail: number) => string;
    refusedMailManifest: (mail: number) => string;
    refusedMailReplied: (mail: number, n: number) => string;
    refusedMailLate: (mail: number, deadline: string) => string;
    refusedMailOutdated: (mail: number, subject: string) => string;
    refusedRulingAnswered: (n: number) => string;
    refusedRulingPart: (n: number) => string;
    refusedNoCheck: (id: string) => string;
    refusedCheck: (scenario: string, id: string) => string;
};
export declare const splitScenarioIds: (ids: string) => string[];
export declare function answerableQuestion(mail: number, line: MailedQuestion | undefined, recorded: string | undefined): {
    ok: true;
    question: AnswerableQuestion;
    manifest: string;
} | {
    ok: false;
    reason: string;
};
export declare function storeFromOutside(ctx: UnattendedContext, choice: OutsideChoice, by: string | undefined): Promise<StoredFromOutside | undefined>;
export declare function runUnattended(ctx: UnattendedContext, command: UnattendedCommand): Promise<number>;
//# sourceMappingURL=unattended.d.ts.map