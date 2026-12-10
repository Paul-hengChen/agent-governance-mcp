// Coded by @qa-engineer
// E558 (docs/tickets/E558.md, specs/e558-agent-map-skeleton.md) T-E558-01: scenarios S1–S3 for the generator,
// `node scripts/agent-map.mjs [--map <file>] [--root <dir>]`. The map is useful to agents only if its generated
// blocks say what the code says today (S1), the generator never clobbers the hand-written parts around them (S2),
// and the blocks carry no line numbers, which would go stale on every ordinary edit (S3, ruling R13).
// Stand-in maps in a temp directory only: tests never read docs/agent-map.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import {
  BLOCK_NAMES,
  blockLines,
  blocksOf,
  expectedBlocks,
  outsideBlocks,
  runGenerator,
  standInMap,
  tempRoot,
} from "./fixtures/e558/stand-in.mjs";

function generate(prefix, text) {
  const { root, map } = tempRoot(prefix);
  fs.writeFileSync(map, text);
  const res = runGenerator(map, root);
  if (res.status !== 0) {
    fs.rmSync(root, { recursive: true, force: true });
    assert.fail(`generator exit ${res.status}:\n${res.stdout}${res.stderr}`);
  }
  return { root, map, out: fs.readFileSync(map, "utf8") };
}

test("S1 — the generator fills every block from the registries: tool names, prompt ids with skill file and tw_switch_role loadability, gates with producer and arm condition, pipeline steps with codes, fragments per flag combination and host profile, in registry order", async () => {
  // WHY: the map exists so an agent's ticket rests on what the code does today; a block that drops, adds or
  // reorders an entry would mislead exactly the reader it is for.
  const expected = await expectedBlocks();
  const { root, out } = generate("e558-s1-", standInMap());
  try {
    const blocks = blocksOf(out);
    assert.deepEqual(
      blocks.map((b) => b.name),
      BLOCK_NAMES,
      "the five marker pairs survive, in their original order",
    );
    for (const b of blocks) {
      assert.ok(!b.inner.includes("stale"), `${b.name}: stale text replaced`);
      assert.deepEqual(blockLines(b.inner), expected[b.name], `${b.name} block lists exactly the registry entries in order`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("S2 — the generator leaves hand-written text alone: every byte outside the marker pairs is unchanged, and a second run changes nothing", () => {
  // WHY: E560's hand-written parts live in the same file (R11); a generator that rewrites outside its markers
  // would silently destroy them, and one that is not idempotent would make the checker flap.
  const before =
    "Preamble before the title — ünïcödé, tabs\tand `code`.\n\n" +
    standInMap({ notes: "Notes paragraph between blocks and index.\n\n  indented line kept\n" }) +
    "\nTrailing hand-written text after everything, no final newline";
  const { root, map, out } = generate("e558-s2-", before);
  try {
    assert.equal(outsideBlocks(out), outsideBlocks(before), "bytes outside the marker pairs are unchanged");

    const res = runGenerator(map, root);
    assert.equal(res.status, 0, `second run exit ${res.status}:\n${res.stdout}${res.stderr}`);
    assert.equal(fs.readFileSync(map, "utf8"), out, "a second run leaves the file byte-identical");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("S3 — generated blocks hold no `path:N` line-number citation", () => {
  // WHY: R13 — blocks hold names and order, never line numbers, so an ordinary code edit does not change them.
  const { root, out } = generate("e558-s3-", standInMap());
  try {
    const blocks = blocksOf(out);
    assert.equal(blocks.length, BLOCK_NAMES.length);
    const citation = /[A-Za-z0-9_.\/-]+\.[A-Za-z0-9]+:\d+/;
    for (const b of blocks) {
      assert.ok(blockLines(b.inner).length > 0, `${b.name} block is not empty`);
      const hit = b.inner.match(citation);
      assert.equal(hit, null, `${b.name} block holds a line-number citation: ${hit?.[0]}`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
