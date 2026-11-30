import type { ToolResult, SwitchRoleInput } from "./registry.js";
declare const ROLE_SKILL_MAP: {
    readonly pm: "skill-pm.md";
    readonly researcher: "skill-researcher.md";
    readonly "design-auditor": "skill-design-auditor.md";
    readonly "sr-engineer": "skill-sr-engineer.md";
    readonly "code-reviewer": "skill-code-reviewer.md";
    readonly "qa-engineer": "skill-qa-engineer.md";
    readonly architect: "skill-architect.md";
    readonly "doc-writer": "skill-doc-writer.md";
    readonly "release-engineer": "skill-release-engineer.md";
    readonly coordinator: "skill-coordinator.md";
    readonly "ticket-reviewer": "skill-ticket-reviewer.md";
};
export type RoleName = keyof typeof ROLE_SKILL_MAP;
export declare function switchRole(role: RoleName, workspacePath: string): string;
export declare function handleSwitchRole(args: SwitchRoleInput): Promise<ToolResult>;
export {};
//# sourceMappingURL=role.d.ts.map