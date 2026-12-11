// Coded by @qa-engineer
// E558 T-E558-02: checker scenarios S4–S7 (docs/tickets/E558.md). The checker keeps the map from going stale:
// a drifted block (S4), a dead citation (S5, R4), a bad rulings index line (S6, R6), an oversized file (S7, R8).
// Each case starts from a generated stand-in the checker passes, so each red comes from the one added defect.
// Stand-ins live in a temp --root; records are copied from test/fixtures/e558/discussions/.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  CLOSE,
  expectedBlocks,
  installRecords,
  open,
  padToBytes,
  runChecker,
  runGenerator,
  standInMap,
  tempRoot,
} from "./fixtures/e558/stand-in.mjs";

// E561 T-E561-01: the cap is 102,400 bytes (100 KB) per R1 of docs/discussions/2026-12-11-agent-map-release-and-reading.md,
// replacing R8 of the 2026-12-10 record (40,960).
const CAP = 102400;

/** Writes the stand-in map, fills it with the generator, and confirms the checker passes it before any defect. */
function validMap(prefix, opts, setupRoot = () => {}) {
  const { root, map } = tempRoot(prefix);
  setupRoot(root);
  fs.writeFileSync(map, standInMap(opts));
  const gen = runGenerator(map, root);
  const base = gen.status === 0 ? runChecker(map, root) : null;
  if (gen.status !== 0 || base.status !== 0) {
    fs.rmSync(root, { recursive: true, force: true });
    if (gen.status !== 0) assert.fail(`generator exit ${gen.status}:\n${gen.stdout}${gen.stderr}`);
    assert.fail(`baseline: the checker must pass the generated stand-in (exit ${base.status}):\n${base.stderr}`);
  }
  return { root, map, text: fs.readFileSync(map, "utf8") };
}

const stderrLines = (res) => res.stderr.split("\n").filter((l) => l.trim() !== "");

test("S4 — a stale generated block fails the check: a `gates` block lacking one registry entry exits 1 naming the gates block and npm run agent-map", async () => {
  // WHY: R11/R12 — the generated blocks are only trustworthy if a registry change that was not regenerated
  // turns the check red and tells the reader the one command that fixes it.
  const expected = await expectedBlocks();
  const { root, map, text } = validMap("e558-s4-");
  try {
    const dropped = expected.gates[Math.floor(expected.gates.length / 2)];
    const gatesStart = text.indexOf(open("gates"));
    const gatesEnd = text.indexOf(CLOSE, gatesStart);
    const inner = text.slice(gatesStart, gatesEnd);
    assert.ok(inner.includes(`\n${dropped}\n`), "the generated gates block holds the entry being dropped");
    fs.writeFileSync(map, text.slice(0, gatesStart) + inner.replace(`\n${dropped}\n`, "\n") + text.slice(gatesEnd));

    const res = runChecker(map, root);
    assert.equal(res.status, 1, `expected exit 1, got ${res.status}:\n${res.stderr}`);
    const line = stderrLines(res).find((l) => l.includes("gates"));
    assert.ok(line, `stderr names the gates block:\n${res.stderr}`);
    assert.ok(line.includes("npm run agent-map"), `the gates problem line names npm run agent-map:\n${res.stderr}`);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("S5 — a broken citation fails the check: a missing file and a line past an existing file's end are both named; a citation inside a generated block is not checked", () => {
  // WHY: R4 — a hand-written `path:N` that names nothing sends the reader to a premise that no longer exists.
  // Valid N, N-M and N,M citations (line 5 of a 5-line file is the boundary) must not be reported.
  const notes = [
    "Broken: `missing/nope.ts:3` names a file that does not exist.",
    "Broken: `src/sample.txt:99` is past the end of a 5-line file.",
    "Valid: `src/sample.txt:5`, `src/sample.txt:2-4`, `src/sample.txt:1,5`.",
    "",
  ].join("\n");
  const sample = (root) => {
    fs.mkdirSync(path.join(root, "src"), { recursive: true });
    fs.writeFileSync(path.join(root, "src", "sample.txt"), "one\ntwo\nthree\nfour\nfive\n");
  };

  // The stand-in is generated and checked without the broken lines first, so its baseline is clean.
  const { root, map, text } = validMap("e558-s5-", {}, sample);
  try {
    const anchor = "Hand-written notes.\n";
    const withNotes = text.replace(anchor, anchor + notes);
    fs.writeFileSync(map, withNotes);
    const res = runChecker(map, root);
    assert.equal(res.status, 1, `expected exit 1, got ${res.status}:\n${res.stderr}`);
    assert.ok(res.stderr.includes("missing/nope.ts:3"), `names the missing-file citation:\n${res.stderr}`);
    assert.ok(res.stderr.includes("src/sample.txt:99"), `names the past-the-end citation:\n${res.stderr}`);
    assert.ok(stderrLines(res).length >= 2, `one stderr line per problem:\n${res.stderr}`);
    for (const ok of ["src/sample.txt:5", "src/sample.txt:2-4", "src/sample.txt:1,5"]) {
      assert.ok(!stderrLines(res).some((l) => l.includes(ok)), `valid citation ${ok} not reported:\n${res.stderr}`);
    }

    // A broken citation inside a generated block: the block is stale (and reported as such), but the citation
    // itself is not checked — the generator owns that text, not the citation rule.
    const toolsOpen = text.indexOf(open("tools")) + open("tools").length;
    fs.writeFileSync(map, text.slice(0, toolsOpen) + "\n- `ghost/inside.ts:7`" + text.slice(toolsOpen));
    const inside = runChecker(map, root);
    assert.equal(inside.status, 1, `a hand-edited generated block is stale, exit 1:\n${inside.stderr}`);
    // Exactly one problem, the stale tools block: no second line reports the citation.
    assert.equal(stderrLines(inside).length, 1, `only the stale block is reported, not the in-block citation:\n${inside.stderr}`);
    assert.ok(stderrLines(inside)[0].includes("tools"), `the one problem is the tools block:\n${inside.stderr}`);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("S6 — a bad rulings index line fails the check: an id the record lacks, a record that does not exist and the id — are named; the well-formed line is not", () => {
  // WHY: R6 — the rulings index points agents at the ruling behind each architecture fact; a line whose record or
  // row is gone, or whose id is the ambiguous `—` (several records carry more than one `—` row), points at nothing.
  // The alpha record has escaped `\|` inside cells, the beta record has two `—` rows.
  const lines = {
    lacksId: "- Alpha has no such ruling — docs/discussions/2026-01-01-alpha.md R9",
    noRecord: "- Gamma was never recorded — docs/discussions/2026-01-03-gamma.md R1",
    dashId: "- Beta's withdrawn question — docs/discussions/2026-01-02-beta.md —",
    good: "- Escaped pipes stay inside one cell — docs/discussions/2026-01-01-alpha.md R2",
  };
  const { root, map, text } = validMap("e558-s6-", {}, installRecords);
  try {
    // The baseline index was empty; the four lines go in under the `## Rulings index` heading, which is last.
    fs.writeFileSync(map, text + Object.values(lines).map((l) => `${l}\n`).join(""));
    const res = runChecker(map, root);
    assert.equal(res.status, 1, `expected exit 1, got ${res.status}:\n${res.stderr}`);
    assert.ok(res.stderr.includes("docs/discussions/2026-01-01-alpha.md R9"), `names the line whose id the record lacks:\n${res.stderr}`);
    assert.ok(res.stderr.includes("docs/discussions/2026-01-03-gamma.md R1"), `names the line whose record does not exist:\n${res.stderr}`);
    assert.ok(res.stderr.includes("docs/discussions/2026-01-02-beta.md —"), `names the line whose id is —:\n${res.stderr}`);
    assert.ok(!res.stderr.includes("2026-01-01-alpha.md R2"), `the well-formed line (escaped \\| in its row) is not named:\n${res.stderr}`);
    assert.equal(stderrLines(res).length, 3, `one stderr line per bad index line, nothing else:\n${res.stderr}`);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("S7 — an oversized map fails the check: 102,401 bytes exits 1 naming the size and the 102,400-byte cap; 102,400 bytes exits 0", () => {
  // WHY: R1 of docs/discussions/2026-12-11-agent-map-release-and-reading.md — the map is read whole by agents before
  // they discuss a change; 100 KB lets it carry the release and lane processes with their sources while staying
  // cheap to load. 100 KB is a ceiling, not a target. The cap is inclusive: exactly 102,400 bytes passes.
  const { root, map, text } = validMap("e558-s7-");
  try {
    const over = padToBytes(text, CAP + 1);
    assert.equal(Buffer.byteLength(over, "utf8"), CAP + 1);
    fs.writeFileSync(map, over);
    const res = runChecker(map, root);
    assert.equal(res.status, 1, `expected exit 1 at ${CAP + 1} bytes, got ${res.status}:\n${res.stderr}`);
    const line = stderrLines(res).find((l) => /102,?401/.test(l));
    assert.ok(line, `stderr names the size 102401:\n${res.stderr}`);
    assert.match(line, /102,?400/, `the size line names the 102,400-byte cap:\n${res.stderr}`);
    assert.equal(stderrLines(res).length, 1, `the size is the only problem:\n${res.stderr}`);

    const atCap = padToBytes(text, CAP);
    assert.equal(Buffer.byteLength(atCap, "utf8"), CAP);
    fs.writeFileSync(map, atCap);
    const ok = runChecker(map, root);
    assert.equal(ok.status, 0, `expected exit 0 at exactly ${CAP} bytes, got ${ok.status}:\n${ok.stderr}`);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
