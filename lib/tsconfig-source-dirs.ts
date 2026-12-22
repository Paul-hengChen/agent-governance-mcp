import { readFileSync } from "node:fs";

interface TsConfigShape {
  include?: unknown;
}

export function getTsConfigSourceDirs(tsconfigPath: string): string[] {
  const raw = readFileSync(tsconfigPath, "utf8");
  const parsed = JSON.parse(raw) as TsConfigShape;
  const include = parsed.include;

  if (!Array.isArray(include)) {
    return [];
  }

  const dirs: string[] = [];
  const seen = new Set<string>();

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
