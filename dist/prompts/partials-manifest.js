export const PARTIALS = [
    { token: "step1-preflight", file: "partial-step1-preflight.md" },
];
const BY_TOKEN = new Map(PARTIALS.map((p) => [p.token, p.file]));
const PARTIAL_RE = /\{\{PARTIAL:([a-z0-9-]+)\}\}/g;
export function expandPartials(text, load) {
    return text.replace(PARTIAL_RE, (match, token) => {
        const file = BY_TOKEN.get(token);
        if (!file) {
            return `[ERROR: unknown partial token '${token}']`;
        }
        return load(file).replace(/\r?\n$/, "");
    });
}
//# sourceMappingURL=partials-manifest.js.map