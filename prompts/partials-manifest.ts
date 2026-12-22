export interface PartialSegment {
  readonly token: string;
  readonly file: string;
}

export const PARTIALS: readonly PartialSegment[] = [
  { token: "step1-preflight", file: "partial-step1-preflight.md" },
];

const BY_TOKEN = new Map(PARTIALS.map((p) => [p.token, p.file]));
const PARTIAL_RE = /\{\{PARTIAL:([a-z0-9-]+)\}\}/g;

export function expandPartials(
  text: string,
  load: (partialFile: string) => string,
): string {
  return text.replace(PARTIAL_RE, (match, token: string) => {
    const file = BY_TOKEN.get(token);
    if (!file) {
      return `[ERROR: unknown partial token '${token}']`;
    }
    return load(file).replace(/\r?\n$/, "");
  });
}
