export type StackRole = "sr-engineer" | "qa-engineer" | "code-reviewer";
export declare const STACK_SLOTS: Readonly<Record<StackRole, readonly string[]>>;
export declare const STACK_NEUTRAL: Readonly<Record<string, string>>;
export declare const DEFAULT_STACK = "default";
/** A name that may become part of a file name; anything else is a stack with no pack, and no file is read for it. */
export declare function isStackName(name: string): boolean;
/** The pack's file name, under `.current/` (workspace) or `content/` (built in). Only for a name isStackName accepts. */
export declare function stackPackFile(name: string): string;
/** The one warning line a stack with no pack gets; the name is JSON-quoted so any value stays on one line. */
export declare function stackWarning(name: string): string;
export type StackPack = Record<string, Record<string, string>>;
/**
 * A pack file: `## <role>` opens a role section (to the next `## ` line); inside it `### <slot>` opens a slot whose
 * value runs to the next `### ` / `## ` line or end of file, leading and trailing blank lines removed, the other
 * lines verbatim, joined by "\n". The first heading of a duplicated slot wins; text before the first `## ` line and
 * `### ` lines outside a role section are ignored.
 */
export declare function parseStackPack(text: string): StackPack;
/** `skill-<role>.md` -> the stack role, or null for a skill with no slots. */
export declare function stackRoleOf(skillFile: string): StackRole | null;
export interface StackSources {
    stackName: () => string | undefined;
    loadPack: (packFile: string) => string | null;
}
export interface StackExpansion {
    text: string;
    warning: string | null;
}
/**
 * Fill every `{{STACK:<slot>}}` token of a role's composed skill text. Text without a token is returned unchanged
 * and no config or pack is read. A filled slot takes the pack's value (a non-empty `references` value with one
 * leading space); an unfilled one takes its neutral sentence; a token naming no slot of the role becomes a visible
 * error marker. Single pass: a token inside a pack value stays verbatim.
 */
export declare function expandStack(text: string, skillFile: string, sources: StackSources): StackExpansion;
/** Put the warning line, if any, in front of the role SOP part (after the text transforms). */
export declare function withStackWarning(sop: string, warning: string | null): string;
//# sourceMappingURL=stack-manifest.d.ts.map