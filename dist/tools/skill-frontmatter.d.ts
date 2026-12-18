export declare const MODEL_TIERS: readonly ["opus", "sonnet", "haiku", "fable"];
export type ModelTier = (typeof MODEL_TIERS)[number];
export interface SkillFrontmatter {
    recommended_model?: ModelTier;
}
export interface ParsedSkillFile {
    frontmatter: SkillFrontmatter;
    body: string;
}
export declare function parseSkillFile(text: string): ParsedSkillFile;
export interface RoleGuideFrontmatter {
    name?: string;
    compatibility?: string;
    recommended_model?: ModelTier;
}
export interface ParsedRoleGuideFile {
    frontmatter: RoleGuideFrontmatter;
    body: string;
}
export declare function parseRoleGuideFile(text: string): ParsedRoleGuideFile;
//# sourceMappingURL=skill-frontmatter.d.ts.map