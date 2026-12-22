import * as yaml from "js-yaml";
export const MODEL_TIERS = ["opus", "sonnet", "haiku", "fable"];
const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
function isModelTier(v) {
    return typeof v === "string" && MODEL_TIERS.includes(v);
}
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