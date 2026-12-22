export type AgentName = "pm" | "design-auditor" | "architect" | "sr-engineer" | "code-reviewer" | "qa-engineer" | "release-engineer";
export type StatusName = "In_Progress" | "PASS" | "FAIL" | "Blocked";
export interface AgentGateResult {
    ok: boolean;
    message?: string;
}
export interface TransitionTuple {
    agent: AgentName | null;
    status: StatusName | null;
}
export interface TransitionRequest {
    prev: TransitionTuple;
    next: TransitionTuple;
    prev_review_round: number;
    prev_visual_round?: number;
    next_resume_of?: "code-reviewer";
    prev_hop_count?: number;
    feature_changed?: boolean;
    prev_sr_return_count?: number;
}
export interface TransitionRejection {
    error: "TRANSITION_REJECTED" | "REVIEW_ROUND_EXCEEDED" | "HOP_CAP_EXCEEDED" | "SR_RETURN_CAP_EXCEEDED" | "VISUAL_WIDGETS_UNVERIFIED" | "VISUAL_BASELINES_REQUIRED" | "VISUAL_REPORT_INCOMPLETE" | "VISUAL_ASSERTIONS_REQUIRED" | "PIXEL_GATE_ATTESTATION_MISSING" | "CUT_APPROVAL_REQUIRED" | "EXTERNAL_REFS_UNRESOLVED" | "FEATURE_LEASE_HELD" | "AGENT_ID_REQUIRED";
    attempted: {
        prev_agent: string | null;
        prev_status: string | null;
        new_agent: string | null;
        new_status: string | null;
    };
    allowed: Array<{
        new_agent: AgentName;
        new_status: StatusName;
        requires?: {
            resume_of: "code-reviewer";
        };
    }>;
    hint: string;
}
export declare const JUDGE_ROLE: "code-reviewer";
export type JudgeRole = typeof JUDGE_ROLE;
export declare function requireJudge(agentId: string | undefined, toolName: string): AgentGateResult;
export type AllowedNext = ReadonlyArray<{
    agent: AgentName;
    status: StatusName;
}>;
export declare const ALLOWED_TRANSITIONS: ReadonlyMap<string, AllowedNext>;
export declare const PASS_IDENTITY_REFINE_MESSAGE = "status=\"PASS\" requires agent_id=\"code-reviewer\"";
export declare const QA_PASS_REFINE_MESSAGE = "status=\"PASS\" requires agent_id=\"code-reviewer\": code-reviewer is the judge; qa-engineer writes tests and never writes PASS.";
export declare const REMOVED_OLD_PATH_STEPS: ReadonlyArray<{
    prev: TransitionTuple | "any";
    next: TransitionTuple;
    hint: string;
}>;
export declare function oldPathStepHint(prev: TransitionTuple, next: TransitionTuple): string | null;
export declare function allowedSuccessors(key: string): AllowedNext;
export declare function validateTransition(req: TransitionRequest): TransitionRejection | null;
export declare function computeNewRound(prev_review_round: number, prev_visual_round: number, next: TransitionTuple, prev?: TransitionTuple, next_pending_notes?: ReadonlyArray<string>, prev_hop_count?: number, feature_changed?: boolean, prev_review_rounds_total?: number): {
    review_round: number;
    hop_count: number;
    review_rounds_total: number;
};
export declare function computeSrReturnCount(prev_sr_return_count: number, prev: TransitionTuple, next: TransitionTuple, feature_changed: boolean): number;
export declare const REVIEW_ROUND_CAP_EXPORTED = 4;
export declare const HOP_CAP_EXPORTED = 14;
export declare const SR_RETURN_CAP_EXPORTED = 2;
//# sourceMappingURL=transitions.d.ts.map