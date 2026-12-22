import type { CliResult, DispatchableLane, FanoutError, TicketFileInfo } from "./fanout-manifest.js";
export declare const WAVE_TABLE_HEADER: readonly ["wave", "ticket", "depends on"];
export declare const WAVES_CODES: {
    readonly columnAbsent: "WAVES_COLUMN_ABSENT";
    readonly tableUnreadable: "WAVE_TABLE_UNREADABLE";
    readonly tableAbsent: "WAVE_TABLE_ABSENT";
    readonly tableDuplicate: "WAVE_TABLE_DUPLICATE";
    readonly rowMalformed: "WAVE_TABLE_ROW_MALFORMED";
    readonly ticketAdded: "TICKET_ADDED";
    readonly ticketRemoved: "TICKET_REMOVED";
    readonly ticketInTwoLanes: "TICKET_IN_TWO_LANES";
    readonly dependencyDropped: "DEPENDENCY_DROPPED";
    readonly ownedOutsideAllowed: "OWNED_OUTSIDE_ALLOWED";
};
export declare const WAVES_REASON_LINE: (n: number, d: number) => string;
export declare const WAVES_OK_LINE: (n: number, m: number, d: number) => string;
export declare const WAVES_FAIL_SUMMARY: (k: number) => string;
export interface WaveTableRow {
    wave: number;
    ticket: string;
    dependsOn: string[];
    line: number;
}
export type WaveTableResult = {
    ok: true;
    rows: WaveTableRow[];
} | {
    ok: false;
    errors: FanoutError[];
};
export declare function parseWaveTable(text: string, file: string): WaveTableResult;
interface Failure {
    code: string;
    message: string;
}
export interface WavesReport {
    failures: [Failure[], Failure[], Failure[]];
    tickets: number;
    lanes: number;
    dependenciesKept: number;
}
export declare function compareWaves(lanes: DispatchableLane[], table: WaveTableRow[], tickets: TicketFileInfo[]): WavesReport;
export declare function formatWavesReport(r: WavesReport): CliResult;
export declare function runWaves(args: string[]): CliResult;
export {};
//# sourceMappingURL=fanout-waves.d.ts.map