// Coded by @sr-engineer
// Shared parser for the leading YAML frontmatter block in content/skill-*.md
// and in role guide SKILL.md files (prompts/role-guide.ts).
// Consumed by tools/role.ts, prompts/build.ts, and bin/agent-governance-context.mjs
// so the wire contract lives in exactly one place.
import * as yaml from "js-yaml";
export const MODEL_TIERS = ["opus", "sonnet", "haiku", "fable"];
const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
function isModelTier(v) {
    return typeof v === "string" && MODEL_TIERS.includes(v);
}
// Parse the front matter block off `text`. `null` raw value = no block or
// malformed YAML (reported on stderr, as for a core file).
function splitFrontmatter(text) {
    const match = text.match(FRONTMATTER_RE);
    if (!match)
        return { raw: null, body: text };
    const body = text.slice(match[0].length);
    let raw;
    try {
        raw = yaml.load(match[1]);
    }
    catch (err) {
        process.stderr.write(`[skill-frontmatter] malformed YAML frontmatter — ignoring: ${err.message}\n`);
        return { raw: null, body };
    }
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        return { raw: raw, body };
    }
    return { raw: null, body };
}
// A model tier, or undefined with the invalid-value stderr line when `rec`
// sets `key` to anything else.
function readModelTier(rec, key) {
    if (!(key in rec))
        return undefined;
    const value = rec[key];
    if (isModelTier(value))
        return value;
    process.stderr.write(`[skill-frontmatter] invalid recommended_model value ${JSON.stringify(value)} — expected one of ${MODEL_TIERS.join("/")}\n`);
    return undefined;
}
export function parseSkillFile(text) {
    const { raw, body } = splitFrontmatter(text);
    const frontmatter = {};
    if (raw) {
        const tier = readModelTier(raw, "recommended_model");
        if (tier)
            frontmatter.recommended_model = tier;
    }
    return { frontmatter, body };
}
export function parseRoleGuideFile(text) {
    const { raw, body } = splitFrontmatter(text);
    const frontmatter = {};
    if (raw) {
        if (typeof raw.name === "string" && raw.name.length > 0)
            frontmatter.name = raw.name;
        if (typeof raw.compatibility === "string" && raw.compatibility.length > 0) {
            frontmatter.compatibility = raw.compatibility;
        }
        const metadata = raw.metadata;
        if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
            const tier = readModelTier(metadata, "recommended_model");
            if (tier)
                frontmatter.recommended_model = tier;
        }
    }
    return { frontmatter, body };
}
//# sourceMappingURL=skill-frontmatter.js.map