export type TicketFieldKind = "text" | "id-list" | "path-list" | "yes-no" | "status" | "source" | "design";
export interface TicketFieldDef {
    name: string;
    required: boolean;
    kind: TicketFieldKind;
}
export declare const TICKET_FIELDS: readonly TicketFieldDef[];
export declare const FORBIDDEN_FIELD_NAMES: readonly string[];
export type TicketVerification = {
    kind: "automated-test";
} | {
    kind: "test";
    file: string;
    title: string;
} | {
    kind: "command";
    command: string;
} | {
    kind: "device-or-person";
    check?: string;
};
export interface TicketScenario {
    id: string;
    title: string;
    verification: TicketVerification | null;
    addedDuringBuild: boolean;
}
export interface TicketParseResult {
    fields: Record<string, string | string[]>;
    scenarios: TicketScenario[];
    problems: string[];
}
export interface CheckTicketsResult {
    output: string;
    exitCode: number;
    stream: "stdout" | "stderr";
}
export declare function parseTicketFile(text: string): TicketParseResult;
export declare function runCheckTicketsCli(argv: readonly string[], cwd: string): CheckTicketsResult;
//# sourceMappingURL=ticket-file.d.ts.map