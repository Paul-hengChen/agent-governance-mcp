// Coded by @qa-engineer
// E447 (T-E447-01) AC11: the SOP texts of the local knowledge-files mode. The three SOP
// items (C-C08K, C-CO3K, C-IN-R4) ship to every adopter, so besides their placement they must cite no
// repo-only path or bare ticket id and quote no gate error code; coord-03's addition must stay Task-free
// (the coord-03 Task-alias sentences themselves are another lane's and are not asserted here).
// Spec: specs/e447-local-knowledge-files.md AC11, Copy / Strings (SOP text).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf-8");
const count = (hay, needle) => hay.split(needle).length - 1;

const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

// ------------------------------------------------------------------ frozen literals (spec Copy / Strings)
// E610 re-pin (docs/tickets/E610.md change 3): const-08 names agc's `docs/config.md` as agc's.
const C_C08K =
  "  - **Local knowledge files**: in a workspace whose `.current/.config.json` sets `\"knowledge\": \"local\"` (agc's `docs/config.md`), the lane branch carries no manifest, so the lane's seeded copy of `specs/fanout-<id>.md` — the copy `agc feature start` made — meets condition (2) in place of the branch copy, provided the `check --cut` of condition (3) also found it byte-identical to the primary checkout's current copy. In that mode the fresh `人類` row a mid-wave manifest change needs reaches the lane by `agc feature reseed`, not by a merge.";
// E618 re-pin (docs/tickets/E618.md change 11): coord-03 names agc's `docs/config.md` as agc's.
const C_CO3K =
  " When `.current/.config.json` sets `\"knowledge\": \"local\"` (agc's `docs/config.md`), the backlog, ticket files and fan-out manifests are git-ignored: edit them in the primary checkout with no commit, branch or pull request, and a running lane sees a manifest edit only after `agc feature reseed`.";
// E620 re-pin (docs/tickets/E620.md change 3): the integrator names agc's `docs/config.md` as agc's.
const C_IN_R4 =
  " When `.current/.config.json` sets `\"knowledge\": \"local\"` (agc's `docs/config.md`), B fans out only after `agc feature finish --shipped` has run for every lane B needs, not merely after their merge: each lane starts from a snapshot of the primary checkout, and a lane's specs, design, research and ticket edits reach the primary checkout only through that finish. In that mode the manifest is git-ignored too: edit it in the primary checkout, uncommitted.";

// Adopter-portability checks on an SOP text (AC11): no repo-only path, no bare ticket id, no
// backticked gate-style error code.
const REPO_ONLY_PATH = /(^|[\s`(（])(test|dist|tools|gates|prompts|bin|content|schema|qa_reports|review_reports)\//;
const BARE_TICKET_ID = /(^|[^A-Za-z0-9_-])E\d+[A-Za-z]?(?![A-Za-z0-9])/;
const BACKTICKED_CODE = /`[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+`/;
function assertPortable(label, text) {
  assert.doesNotMatch(text, REPO_ONLY_PATH, `${label}: cites a repo-only path`);
  assert.doesNotMatch(text, BARE_TICKET_ID, `${label}: carries a bare ticket id`);
  assert.doesNotMatch(text, BACKTICKED_CODE, `${label}: quotes a gate error code`);
}

// ------------------------------------------------------------------ composition helpers (e425 precedent)
const BUILD_SEP = "\n\n---\n\n";
const FEATURE = "e447-probe-feat";
async function makeWorkspace({ design }) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e447-ws-"));
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  if (design) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(path.join(ws, "design", `${FEATURE}.md`), "# Design\n\n## Mode\n\nfigma\n");
  }
  return ws;
}
const built = (skillFile, ws) => buildPromptForRole(skillFile, "e447", ws, false).messages[0].content.text;
const constitutionOf = (t) => {
  const i = t.indexOf(BUILD_SEP);
  assert.notEqual(i, -1, "no skill separator in prompt output");
  return t.slice(0, i);
};
const BATCH_LANE_PREFIX = "  - **Batch lane**: in a batch lane";

// ============================================================================
// AC11 (Fix 6)
// ============================================================================

test("AC11: C-C08K served once directly after the Batch-lane line on both design arms, not in lite; C-CO3K ends coord-03's bookkeeping line; C-IN-R4 ends Stage 1 step 3; all portable", async () => {
  for (const design of [true, false]) {
    const ws = await makeWorkspace({ design });
    const cons = constitutionOf(built("skill-sr-engineer.md", ws));
    const ls = cons.split("\n");
    assert.equal(count(cons, C_C08K), 1, `C-C08K served exactly once (design=${design})`);
    const b = ls.findIndex((l) => l.startsWith(BATCH_LANE_PREFIX));
    assert.ok(b >= 0, `Batch-lane line present (design=${design})`);
    assert.equal(ls[b + 1], C_C08K, `C-C08K is the line directly after the Batch-lane line (design=${design})`);
    fs.rmSync(ws, { recursive: true, force: true });
  }
  const ws = await makeWorkspace({ design: false });
  assert.ok(!built("skill-coordinator-lite.md", ws).includes("**Local knowledge files**"), "lite does not carry C-C08K");
  fs.rmSync(ws, { recursive: true, force: true });

  // Raw fragment: the new const-08 line sits directly after the Batch-lane line there too.
  const c08 = read("content/const-08-chain-31-mid.md").split("\n");
  const b8 = c08.findIndex((l) => l.startsWith(BATCH_LANE_PREFIX));
  assert.equal(c08[b8 + 1], C_C08K, "const-08 source: C-C08K directly after the Batch-lane line");

  // coord-03: appended to the end of the existing bookkeeping line (same line, no line added).
  const coord3 = read("content/coord-03-core-fallback.md");
  const book = coord3.split("\n").filter((l) => l.startsWith("**Bookkeeping never lands on local `main`**"));
  assert.equal(book.length, 1, "exactly one bookkeeping line");
  assert.ok(book[0].endsWith(C_CO3K), "the bookkeeping line ends with C-CO3K");
  assert.ok(book[0].includes("A protected `main` moves only by pull request merge." + C_CO3K), "appended after the line's existing last sentence");
  assert.equal(count(coord3, C_CO3K), 1);
  assert.ok(!C_CO3K.includes("Task"), "coord-03 addition is Task-free");

  // skill-integrator Stage 1 step 3: one line, ending with C-IN-R4.
  const integ = read("content/skill-integrator.md").split("\n");
  const s1 = integ.findIndex((l) => l.startsWith("## Stage 1"));
  const s2 = integ.findIndex((l) => l.startsWith("## Stage 2"));
  const step3 = integ.slice(s1, s2).filter((l) => l.startsWith("3. **Hard constraints**"));
  assert.equal(step3.length, 1, "Stage 1 step 3 is one line");
  assert.ok(step3[0].endsWith(C_IN_R4), "Stage 1 step 3 ends with C-IN-R4");
  assert.ok(step3[0].startsWith("3. **Hard constraints**: owned sets of any two lanes are disjoint;"), "existing head kept");

  for (const [label, text] of [["C-C08K", C_C08K], ["C-CO3K", C_CO3K], ["C-IN-R4", C_IN_R4]]) assertPortable(label, text);
});
