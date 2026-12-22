import * as fs from "fs";
import * as path from "path";

export const EXEMPTIONS_SCHEMA_VERSION = 1;

export interface ExemptionEntry {
  path: string;
  reason: string;
  expires_when: string;
}

export interface ExemptionsView {
  count: number;
  entries: ExemptionEntry[];
  errors: string[];
}

function readEntryField(
  entry: Record<string, unknown>,
  field: keyof ExemptionEntry,
): string | null {
  const v = entry[field];
  if (typeof v === "string" && v.trim().length > 0) return v;
  return null;
}

export function loadExemptions(workspacePath: string): ExemptionsView | null {
  const manifestPath = path.join(workspacePath, ".current", "exemptions.json");

  let raw: string;
  try {
    raw = fs.readFileSync(manifestPath, "utf-8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    return {
      count: 0,
      entries: [],
      errors: [`Failed to read ${manifestPath}: ${(err as Error).message} — NO exemptions granted.`],
    };
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(raw);
  } catch (err) {
    return {
      count: 0,
      entries: [],
      errors: [`Failed to parse ${manifestPath}: ${(err as Error).message} — NO exemptions granted.`],
    };
  }

  if (!decoded || typeof decoded !== "object" || Array.isArray(decoded)) {
    return {
      count: 0,
      entries: [],
      errors: [`${manifestPath}: manifest root must be a JSON object — NO exemptions granted.`],
    };
  }
  const root = decoded as Record<string, unknown>;

  const version = root.schema_version;
  if (version !== undefined && version !== EXEMPTIONS_SCHEMA_VERSION) {
    return {
      count: 0,
      entries: [],
      errors: [
        `${manifestPath}: unsupported schema_version ${JSON.stringify(version)} ` +
          `(this server supports ${EXEMPTIONS_SCHEMA_VERSION}) — NO exemptions granted.`,
      ],
    };
  }

  const list = root.exemptions;
  if (!Array.isArray(list)) {
    return {
      count: 0,
      entries: [],
      errors: [`${manifestPath}: "exemptions" must be an array — NO exemptions granted.`],
    };
  }

  const entries: ExemptionEntry[] = [];
  const errors: string[] = [];
  list.forEach((candidate, i) => {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      errors.push(`${manifestPath}: exemptions[${i}] is not an object — entry NOT exempted.`);
      return;
    }
    const entry = candidate as Record<string, unknown>;
    const missing = (["path", "reason", "expires_when"] as const).filter(
      (f) => readEntryField(entry, f) === null,
    );
    if (missing.length > 0) {
      errors.push(
        `${manifestPath}: exemptions[${i}] missing/empty required field(s) ` +
          `${missing.join(", ")} — entry NOT exempted.`,
      );
      return;
    }
    entries.push({
      path: readEntryField(entry, "path") as string,
      reason: readEntryField(entry, "reason") as string,
      expires_when: readEntryField(entry, "expires_when") as string,
    });
  });

  return { count: entries.length, entries, errors };
}
