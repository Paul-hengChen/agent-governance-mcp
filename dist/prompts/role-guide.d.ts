import { type ModelTier } from "../tools/skill-frontmatter.js";
export declare const ROLE_GUIDE_REGISTRY: Readonly<Record<string, number>>;
export declare const CORE_HEADING = "## Core SOP (agc)";
export declare const CORE_SENTENCE: string;
export declare const ROLE_GUIDE_HEADING = "## Role guide";
export interface ComposeRoleSopInput {
    skillFile: string;
    workspacePath: string;
    fullDetail: boolean;
    load: (file: string) => string;
    loadServed: (file: string) => string;
    hasOverride: (file: string) => boolean;
}
export interface ComposedRoleSop {
    sop: string;
    recommendedModel?: ModelTier;
}
export declare function roleOfSkillFile(skillFile: string): string | null;
export declare function composeRoleSop(input: ComposeRoleSopInput): ComposedRoleSop;
//# sourceMappingURL=role-guide.d.ts.map