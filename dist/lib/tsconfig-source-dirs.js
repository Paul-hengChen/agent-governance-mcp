import { readFileSync } from "node:fs";
export function getTsConfigSourceDirs(tsconfigPath) {
    const raw = readFileSync(tsconfigPath, "utf8");
    const parsed = JSON.parse(raw);
    const include = parsed.include;
    if (!Array.isArray(include)) {
        return [];
    }
    const dirs = [];
    const seen = new Set();
    for (const entry of include) {
        if (typeof entry !== "string") {
            continue;
        }
        const slashIndex = entry.indexOf("/");
        if (slashIndex <= 0) {
            continue;
        }
        const dir = entry.slice(0, slashIndex);
        if (!seen.has(dir)) {
            seen.add(dir);
            dirs.push(dir);
        }
    }
    return dirs;
}
//# sourceMappingURL=tsconfig-source-dirs.js.map