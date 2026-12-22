export const MIN_GH_VERSION = "2.40.0";
export const GH_LOOKUP_ATTEMPTS = 3;
export const GH_LOOKUP_RETRY_SECONDS = 10;

const VERSION_LINE = /^gh version (\d+)\.(\d+)\.(\d+)/m;
const lastLine = (text) => String(text ?? "").trim().split("\n").filter(Boolean).pop() ?? "";

export function parseGhVersion(stdout) {
  const m = VERSION_LINE.exec(String(stdout ?? ""));
  return m ? `${Number(m[1])}.${Number(m[2])}.${Number(m[3])}` : null;
}

export function compareVersions(a, b) {
  const [x, y] = [a, b].map((v) => String(v).split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

export function ghVersionProblem(res, required = MIN_GH_VERSION) {
  if (res.status !== 0) return `gh --version exited ${res.status} — ${lastLine(res.stderr) || "gh unavailable"}`;
  const installed = parseGhVersion(res.stdout);
  if (installed === null) {
    const first = String(res.stdout ?? "").split("\n")[0].replace(/\r$/, "");
    return `gh --version printed no version (first line: ${JSON.stringify(first)}) — need gh ${required} or newer`;
  }
  if (compareVersions(installed, required) < 0) {
    return `gh ${installed} is older than ${required}, the minimum the release scripts need (gh run list --commit) — upgrade gh; see .claude/skills/agc-release-engineer/references/release-cd.md, Manual fallback`;
  }
  return null;
}

export function isPrNotFound(stderr) {
  const first = String(stderr ?? "").split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  return first.startsWith("no pull requests found");
}
