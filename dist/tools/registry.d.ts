import { z } from "zod";
import type { CallToolResult, Tool } from "@modelcontextprotocol/sdk/types.js";
/** zod error for a resume_of value other than "code-reviewer". */
export declare const RESUME_OF_ENUM_MESSAGE = "resume_of accepts only \"code-reviewer\"; pm:In_Progress \u2192 qa-engineer:In_Progress is an ordinary edge, so omit resume_of there.";
export type ToolResult = CallToolResult;
export interface ToolRegistryEntry {
    name: string;
    description: string;
    inputSchema: Tool["inputSchema"];
    run: (rawArgs: unknown) => Promise<ToolResult>;
}
export interface PromptRegistryEntry {
    name: string;
    description: string;
    arguments: Array<{
        name: string;
        description: string;
        required: boolean;
    }>;
    skillFile: string;
}
export declare function defineTool<TSchema extends z.ZodTypeAny>(spec: {
    name: string;
    description: string;
    inputSchema: Tool["inputSchema"];
    zodSchema: TSchema;
    handler: (args: z.infer<TSchema>) => Promise<ToolResult>;
}): ToolRegistryEntry;
declare const WorkspaceOnly: z.ZodObject<{
    workspace_path: z.ZodString;
}, z.core.$strip>;
export declare const EXPECTED_RED_DIFF_SKIPPED = "skipped-no-manifest";
declare const UpdateStateArgs: z.ZodObject<{
    workspace_path: z.ZodString;
    active_feature: z.ZodString;
    status: z.ZodEnum<{
        In_Progress: "In_Progress";
        PASS: "PASS";
        FAIL: "FAIL";
        Blocked: "Blocked";
    }>;
    completed_tasks: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    pending_notes: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    blocking_reason: z.ZodOptional<z.ZodString>;
    agent_id: z.ZodOptional<z.ZodString>;
    qa_review: z.ZodOptional<z.ZodString>;
    qa_suite_result: z.ZodOptional<z.ZodObject<{
        passed: z.ZodNumber;
        total: z.ZodNumber;
        failed: z.ZodOptional<z.ZodNumber>;
        exit_code: z.ZodOptional<z.ZodNumber>;
        command: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    expected_red_diff: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"skipped-no-manifest">, z.ZodObject<{
        manifest_entries: z.ZodNumber;
        still_red: z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            disposition: z.ZodString;
        }, z.core.$strict>>;
        red_off_manifest: z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            disposition: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>]>>;
    ac_execution_log: z.ZodOptional<z.ZodArray<z.ZodObject<{
        scenario_id: z.ZodString;
        ran: z.ZodString;
        outcome: z.ZodString;
        result: z.ZodEnum<{
            pass: "pass";
            fail: "fail";
            manual: "manual";
        }>;
    }, z.core.$strict>>>;
    prd_path: z.ZodOptional<z.ZodString>;
    scope_decision: z.ZodOptional<z.ZodEnum<{
        "single-feature": "single-feature";
    }>>;
    scope_decision_why: z.ZodOptional<z.ZodString>;
    cut_approved: z.ZodOptional<z.ZodBoolean>;
    external_refs: z.ZodOptional<z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        state: z.ZodEnum<{
            fetched: "fetched";
            indexed: "indexed";
            "user-confirmed-ignorable": "user-confirmed-ignorable";
            unresolved: "unresolved";
        }>;
    }, z.core.$strip>>>;
    next_role: z.ZodOptional<z.ZodEnum<{
        pm: "pm";
        researcher: "researcher";
        "design-auditor": "design-auditor";
        architect: "architect";
        "sr-engineer": "sr-engineer";
        "code-reviewer": "code-reviewer";
        "qa-engineer": "qa-engineer";
        "release-engineer": "release-engineer";
    }>>;
    resume_of: z.ZodOptional<z.ZodEnum<{
        "code-reviewer": "code-reviewer";
    }>>;
    review_verdict: z.ZodOptional<z.ZodEnum<{
        APPROVED: "APPROVED";
        CHANGES_REQUESTED: "CHANGES_REQUESTED";
    }>>;
    dispatch_pins: z.ZodOptional<z.ZodObject<{
        pm: z.ZodOptional<z.ZodEnum<{
            opus: "opus";
            sonnet: "sonnet";
            haiku: "haiku";
            fable: "fable";
        }>>;
        researcher: z.ZodOptional<z.ZodEnum<{
            opus: "opus";
            sonnet: "sonnet";
            haiku: "haiku";
            fable: "fable";
        }>>;
        "design-auditor": z.ZodOptional<z.ZodEnum<{
            opus: "opus";
            sonnet: "sonnet";
            haiku: "haiku";
            fable: "fable";
        }>>;
        architect: z.ZodOptional<z.ZodEnum<{
            opus: "opus";
            sonnet: "sonnet";
            haiku: "haiku";
            fable: "fable";
        }>>;
        "sr-engineer": z.ZodOptional<z.ZodEnum<{
            opus: "opus";
            sonnet: "sonnet";
            haiku: "haiku";
            fable: "fable";
        }>>;
        "code-reviewer": z.ZodOptional<z.ZodEnum<{
            opus: "opus";
            sonnet: "sonnet";
            haiku: "haiku";
            fable: "fable";
        }>>;
        "qa-engineer": z.ZodOptional<z.ZodEnum<{
            opus: "opus";
            sonnet: "sonnet";
            haiku: "haiku";
            fable: "fable";
        }>>;
        "release-engineer": z.ZodOptional<z.ZodEnum<{
            opus: "opus";
            sonnet: "sonnet";
            haiku: "haiku";
            fable: "fable";
        }>>;
    }, z.core.$strict>>;
    dispatch_mode: z.ZodOptional<z.ZodEnum<{
        feature: "feature";
        bugfix: "bugfix";
    }>>;
    cut_approved_source: z.ZodOptional<z.ZodString>;
    dispatch_mechanism: z.ZodOptional<z.ZodEnum<{
        task: "task";
        switch_role: "switch_role";
        inline: "inline";
    }>>;
    dispatch_mechanism_tier: z.ZodOptional<z.ZodString>;
    lease_override: z.ZodOptional<z.ZodBoolean>;
    review_task_ids: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
declare const CompleteTaskArgs: z.ZodObject<{
    workspace_path: z.ZodString;
    task_id: z.ZodString;
    note: z.ZodOptional<z.ZodString>;
    agent_id: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const RollbackTaskArgs: z.ZodObject<{
    workspace_path: z.ZodString;
    task_id: z.ZodString;
    reason: z.ZodString;
}, z.core.$strip>;
declare const VoidTaskArgs: z.ZodObject<{
    workspace_path: z.ZodString;
    task_id: z.ZodString;
    reason: z.ZodString;
}, z.core.$strip>;
declare const AddTaskArgs: z.ZodObject<{
    workspace_path: z.ZodString;
    task_id: z.ZodString;
    description: z.ZodString;
    section: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const SwitchRoleArgs: z.ZodObject<{
    workspace_path: z.ZodString;
    role: z.ZodEnum<{
        pm: "pm";
        researcher: "researcher";
        "design-auditor": "design-auditor";
        architect: "architect";
        "sr-engineer": "sr-engineer";
        "code-reviewer": "code-reviewer";
        "qa-engineer": "qa-engineer";
        "release-engineer": "release-engineer";
        "doc-writer": "doc-writer";
        coordinator: "coordinator";
        "ticket-reviewer": "ticket-reviewer";
    }>;
}, z.core.$strip>;
declare const IndexPrdArgs: z.ZodObject<{
    workspace_path: z.ZodString;
    prd_path: z.ZodString;
    embedding_model: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type WorkspaceOnlyInput = z.infer<typeof WorkspaceOnly>;
export type UpdateStateInput = z.infer<typeof UpdateStateArgs>;
export type CompleteTaskInput = z.infer<typeof CompleteTaskArgs>;
export type RollbackTaskInput = z.infer<typeof RollbackTaskArgs>;
export type VoidTaskInput = z.infer<typeof VoidTaskArgs>;
export type AddTaskInput = z.infer<typeof AddTaskArgs>;
export type SwitchRoleInput = z.infer<typeof SwitchRoleArgs>;
export type IndexPrdInput = z.infer<typeof IndexPrdArgs>;
export declare const TOOL_REGISTRY: ToolRegistryEntry[];
export declare const PROMPT_REGISTRY: PromptRegistryEntry[];
export {};
//# sourceMappingURL=registry.d.ts.map