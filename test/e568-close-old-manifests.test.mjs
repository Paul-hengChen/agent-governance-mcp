// Coded by @qa-engineer
// Tests (T-E568-01) for docs/tickets/E568.md S1 and S2 (specs/e566-e568-integrator-manifests.md, Copy / Strings
// integrator.stage1.step6.close-old). S3 is a command scenario the judge runs verbatim; it has no test here.
// WHY: a fan-out manifest `specs/fanout-<feature>.md` is read until its last wave is confirmed done and never
// after, yet nothing deleted it, so closed manifests piled up under `specs/`. It cannot go at its own last-wave
// close (the conductor and Stage 6 still read it then); the first safe moment is when the integrator writes the
// next manifest at Stage 1 step 6. So step 6 now says: in the commit that writes the new manifest (after copying
// the latest one as the starting layout), delete every other closed manifest — the status line `狀態：已結案`,
// the one `isManifestClosed` accepts — keep one whose status line names a next wave, and in a
// `"knowledge": "local"` workspace (manifests are untracked) delete the closed ones from the primary checkout's
// `specs/` instead.
// Positive checks read the COMPOSED integrator prompt (what an adopter's integrator receives) and the content
// file's Stage 1 step 6, each found by its section heading and step number, never by a line index. Every title
// starts with its scenario id.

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

// FROZEN: Copy / Strings integrator.stage1.step6.close-old of specs/e566-e568-integrator-manifests.md, verbatim.
const CLOSE_OLD =
  "In the same commit that writes the new manifest, after that copy, delete every other `specs/fanout-*.md` on the target branch whose status line reads `狀態：已結案`, and keep a manifest whose status line names a next wave; with `\"knowledge\": \"local\"`, delete the closed ones from the primary checkout's `specs/` instead.";
// The step 6 sentence the new one follows after one space (the copy step it says "after that copy" of).
const COPY_ANCHOR = "start from the latest `specs/fanout-*.md`; do not hand-invent a layout.";
// The step 6 sentence that follows the new one after one space (other tests pin it directly before the target line).
const BRANCH_NAMING = "Branch naming `feat/<ticket-id>-<slug>`;";
// The status-line literal the sentence quotes.
const CLOSED_STATUS = "狀態：已結案";

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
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

/** Lines of the section whose heading starts with `heading`, up to the next heading of the same or a higher level. */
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
/** Stage 1 step 6 (the single line of the Stage 1 section starting "6. "). */
function stage1Step6(text) {
  const hits = section(text.split("\n"), "## Stage 1").filter((l) => l.startsWith("6. "));
  assert.equal(hits.length, 1, "exactly one Stage 1 step 6");
  return hits[0];
}

test("S1: Stage 1 step 6 tells the integrator to delete the other closed manifests in the new manifest's commit and keep those naming a next wave", () => {
  // Sanity on the frozen literal: the quoted status line is the one the manifest parser treats as closed,
  // written the way a manifest carries it (bold status line before the first `## `).
  assert.ok(isManifestClosed(`# fanout-x\n\n**${CLOSED_STATUS} 2026-12-11。**\n\n## Lanes\n`), "the quoted status line is a closed manifest's");
  assert.ok(!isManifestClosed(`# fanout-x\n\n**狀態：wave 2 進行中**\n\n## Lanes\n`), "a status line naming a next wave is not closed");

  for (const [where, step6] of [
    ["served", stage1Step6(composedIntegrator())],
    ["content", stage1Step6(readSop())],
  ]) {
    assert.equal(count(step6, CLOSE_OLD), 1, `${where} Stage 1 step 6 holds integrator.stage1.step6.close-old exactly once`);
    // Placement: after the copy-the-latest-manifest sentence (it deletes "after that copy"), before branch naming.
    assert.ok(step6.includes(COPY_ANCHOR + " " + CLOSE_OLD + " " + BRANCH_NAMING), `${where}: the sentence sits right after "do not hand-invent a layout." and before "Branch naming", one space each side`);
    // Meaning, clause by clause.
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
