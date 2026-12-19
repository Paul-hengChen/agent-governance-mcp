// Coded by @qa-engineer
// Tests (T-E608-01) for docs/tickets/E608.md S1 and S2 (specs/e608-drop-design-link.md): the pm cut table loses its
// `design-link` column. When a design file was armed, that column asked for a full design-tool URL, which embeds the
// file key the constitution's information-hygiene rule keeps out of every durable output, and the table is copied
// into the spec's `## Cut`. Its only reader was the human approving the cut (`check --cut` reads only `id` and
// `touches`), so the pm core drops the rule and the header cell, and the checker accepts only the five-column header.
// S3 (full suite) is command-verified; no test here. All check --cut fixtures are in-test manifests / specs under
// os.tmpdir(); nothing reads a real specs/fanout-*.md.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e608-qa-"));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const readPm = () => fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
const lineStarting = (text, prefix) => {
  const hits = text.split("\n").filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `exactly one line starts with ${JSON.stringify(prefix)}`);
  return hits[0];
};

// Ticket strings, verbatim (docs/tickets/E608.md Context 1; spec Copy / Strings pm.cut-header).
const NEW_HEADER = "id | desc | depends_on | est. files | touches";
const OLD_HEADER = "id | desc | depends_on | est. files | touches | design-link";
// The row text on either side of the deleted passage: "…below this table." then directly the dispatch branch.
const JOIN = "One row per ticket with the exact header quoted below this table. **Dispatch branch (who sets the flag)**:";
const DISPATCH_BRANCH =
  "**Dispatch branch (who sets the flag)**: Same-context dispatch (full non-subagent or tw_switch_role fallback): if you directly witness the approval yourself, set cut_approved: true on your own step-8 write. Subagent dispatch: if your turn ends after presenting this draft, do NOT set cut_approved — end your turn with the draft in your final reply; the coordinator sets it before routing to build. Under the Constitution §3.1 manifest tier the writer may set the flag without the halt; you still present the cut and still halt. |";
// content/skill-pm.md line count measured before the change (E607 baseline, ticket Context 1: "The line count does
// not change"); the same count e413, e426, e499 and e562 pin.
// E612 re-pin (docs/tickets/E612.md change 6): the Source-Credibility Gate row is deleted, 89 -> 88.
// E615 re-pin (docs/tickets/E615.md change 8, S15): the Release-bookkeeping paragraph and its blank line go, 88 -> 86.
const PM_LINES = 86;

test("S1 — The pm guide has no design-link column", () => {
  // WHY: a design-tool URL in the cut table carries a file key into the durable spec; the column and the rule that
  // fills it are gone, while the rest of the Cut-Approval row (who sets cut_approved) is process every pm still needs.
  const pm = readPm();
  const headerIntro = "Cut-Approval inline cut table header (exact, one row per ticket):";
  const lines = pm.split("\n");
  const introAt = lines.findIndex((l) => l.includes(headerIntro));
  assert.ok(introAt >= 0, "the header intro line is still there");
  const headerLine = lines.slice(introAt + 1).find((l) => l.trim() !== "");
  assert.equal(headerLine, "`" + NEW_HEADER + "`", "the cut table header line is the five-column header");
  assert.ok(!pm.includes(OLD_HEADER), "the six-column header is gone");
  assert.ok(!pm.includes("design-link"), "no `design-link` rule or column name remains anywhere in the pm core");

  const row = lineStarting(pm, "| **Cut-Approval Gate** |");
  assert.ok(row.includes(JOIN), "the passage is deleted with its trailing space: '…below this table.' joins the dispatch branch");
  assert.ok(row.endsWith(DISPATCH_BRANCH), "the dispatch branch text is unchanged and still closes the row");
  assert.ok(!/node id|canonical URL|fileKey/.test(row), "no design-tool node id / URL instruction is left in the row");

  assert.equal(pm.replace(/\n$/, "").split("\n").length, PM_LINES, "the file has as many lines as before the change");
});

// --- S2: check --cut on an in-test lane ---------------------------------------------------------------------------

let seq = 0;
function tmpFile(name, text) {
  const p = path.join(TMP, `${seq++}-${name}`);
  fs.writeFileSync(p, text);
  return p;
}
function cli(args) {
  const r = spawnSync(process.execPath, [FANOUT, ...args], { cwd: ROOT, encoding: "utf8" });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}
const errCodes = (r) =>
  r.stderr.split("\n").filter((l) => l.startsWith("fanout: error:")).map((l) => l.split(":")[2].trim());

const MANIFEST = tmpFile(
  "m.md",
  [
    "# Fan-out: fixture",
    "base: abc1234    integration branch: integ/fx",
    "mailbox: ../lanes/_mailbox",
    "",
    "## Lanes",
    "| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 |",
    "|---|---|---|---|---|---|---|---|",
    "| a | E1 | feat/a | ../lanes/a | `tools/a.ts` | `docs/**` | 做：x。　不做：y | 無 |",
    "",
    "## Dispatch pins",
    "- a：`sr-engineer=opus`。",
    "",
    "## Decisions",
    "| 日期 | 裁決者 | 內容 | 出處 |",
    "|---|---|---|---|",
    "| 2026-10-13 | 人類 | 開波 | s |",
    "",
  ].join("\n"),
);
const spec = (header, rowCells) => {
  const n = header.split("|").length;
  return [
    "# x",
    "",
    "## Cut",
    "",
    `| ${header} |`,
    "|" + "---|".repeat(n),
    `| ${rowCells.join(" | ")} |`,
    "",
  ].join("\n");
};
const runCut = (text) => cli(["check", "--cut", MANIFEST, "a", tmpFile("spec.md", text)]);
const ROW5 = ["T-X-01", "x", "none", "1", "`tools/a.ts`"];

test("S2 — The cut checker takes only the five-column header", () => {
  // WHY: the pm core quotes exactly one header; the checker must accept that header and reject the old one with the
  // existing code, so a spec written before the change fails loudly instead of being half-read.
  const ok = runCut(spec(NEW_HEADER, ROW5));
  assert.equal(ok.status, 0, `five-column header inside the owned set exits 0: ${ok.stderr}`);
  assert.deepEqual(errCodes(ok), [], "no error line");

  const old = runCut(spec(OLD_HEADER, [...ROW5, "—"]));
  assert.notEqual(old.status, 0, "the old six-column header does not pass");
  assert.equal(old.status, 2, "a spec-side format error is exit 2");
  assert.deepEqual(errCodes(old), ["CUT_HEADER_DIFFERS"], `the old header fails with CUT_HEADER_DIFFERS only: ${old.stderr}`);

  // Boundary: the old header over five-cell rows (only the header left behind) is still the header error, not
  // silently accepted as a five-column table.
  const halfMoved = runCut(spec(OLD_HEADER, ROW5));
  assert.equal(halfMoved.status, 2);
  assert.equal(errCodes(halfMoved)[0], "CUT_HEADER_DIFFERS", `old header with five-cell rows: ${halfMoved.stderr}`);
});
