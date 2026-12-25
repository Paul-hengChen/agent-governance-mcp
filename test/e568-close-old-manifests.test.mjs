import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOP_FILE = path.join(ROOT, "content", "skill-integrator.md");
const count = (hay, needle) => hay.split(needle).length - 1;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { isManifestClosed } = await import(path.join(ROOT, "dist", "tools", "fanout-manifest.js"));

const CLOSE_OLD =
  "In the same commit that writes the new manifest, after that copy, delete every other `specs/fanout-*.md` on the target branch whose status line reads `狀態：已結案`, and keep a manifest whose status line names a next wave; with `\"knowledge\": \"local\"`, delete the closed ones from the primary checkout's `specs/` instead.";
const COPY_ANCHOR = "start from the latest `specs/fanout-*.md`; do not hand-invent a layout.";
const BRANCH_NAMING = "Branch naming `feat/<ticket-id>-<slug>`;";
const CLOSED_STATUS = "狀態：已結案";

function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  assert.equal(entry.skillFile, "skill-integrator.md");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e568-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}
const readSop = () => fs.readFileSync(SOP_FILE, "utf-8");

function section(lines, heading) {
  const level = heading.match(/^#+/)[0].length;
  const at = lines.findIndex((l) => l.startsWith(heading));
  assert.ok(at >= 0, `section ${heading} present`);
  const end = lines.findIndex((l, i) => {
    if (i <= at) return false;
    const m = l.match(/^(#+) /);
    return m !== null && m[1].length <= level;
  });
  return lines.slice(at, end < 0 ? lines.length : end);
}
function stage1Step6(text) {
  const hits = section(text.split("\n"), "## Stage 1").filter((l) => l.startsWith("6. "));
  assert.equal(hits.length, 1, "exactly one Stage 1 step 6");
  return hits[0];
}

test("S1: Stage 1 step 6 tells the integrator to delete the other closed manifests in the new manifest's commit and keep those naming a next wave", () => {
  assert.ok(isManifestClosed(`# fanout-x\n\n**${CLOSED_STATUS} 2026-12-11。**\n\n## Lanes\n`), "the quoted status line is a closed manifest's");
  assert.ok(!isManifestClosed(`# fanout-x\n\n**狀態：wave 2 進行中**\n\n## Lanes\n`), "a status line naming a next wave is not closed");

  for (const [where, step6] of [
    ["served", stage1Step6(composedIntegrator())],
    ["content", stage1Step6(readSop())],
  ]) {
    assert.equal(count(step6, CLOSE_OLD), 1, `${where} Stage 1 step 6 holds integrator.stage1.step6.close-old exactly once`);
    assert.ok(step6.includes(CLOSE_OLD + " " + BRANCH_NAMING), `${where}: the sentence sits right before "Branch naming", one space between`);
    assert.ok(step6.includes(COPY_ANCHOR) && step6.indexOf(COPY_ANCHOR) < step6.indexOf(CLOSE_OLD), `${where}: the sentence comes after "do not hand-invent a layout."`);
    const s = step6.slice(step6.indexOf(CLOSE_OLD), step6.indexOf(CLOSE_OLD) + CLOSE_OLD.length);
    assert.ok(s.includes("In the same commit that writes the new manifest"), `${where}: the deletion rides the new manifest's commit`);
    assert.ok(s.includes("delete every other `specs/fanout-*.md` on the target branch"), `${where}: every other manifest on the target branch is in scope, the new one is not`);
    assert.ok(s.includes(`whose status line reads \`${CLOSED_STATUS}\``), `${where}: only manifests whose status line reads ${CLOSED_STATUS} are deleted`);
    assert.ok(s.includes("keep a manifest whose status line names a next wave"), `${where}: a manifest naming a next wave is kept`);
  }
});

test("S2: with \"knowledge\": \"local\" Stage 1 step 6 deletes the closed manifests from the primary checkout's specs/", () => {
  for (const [where, step6] of [
    ["served", stage1Step6(composedIntegrator())],
    ["content", stage1Step6(readSop())],
  ]) {
    const at = step6.indexOf(CLOSE_OLD);
    assert.ok(at >= 0, `${where} Stage 1 step 6 holds integrator.stage1.step6.close-old`);
    const s = step6.slice(at, at + CLOSE_OLD.length);
    assert.ok(
      s.endsWith("with `\"knowledge\": \"local\"`, delete the closed ones from the primary checkout's `specs/` instead."),
      `${where}: in knowledge-local mode the closed manifests are deleted from the primary checkout's specs/, not in a commit`,
    );
  }
});
