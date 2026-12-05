// Coded by @qa-engineer
// E512 (docs/tickets/E512.md, specs/e512-config-key-cleanup.md): the `host` key that `agc init`
// writes to .current/.config.json decides which role-guide segments every role prompt and
// tw_switch_role serve, yet docs/config.md had no section for it. S4 pins that docs/config.md
// documents it once, after the Conductor section, and states the facts an adopter needs to
// predict what the server serves. S1-S3 are ticket commands and S5 is `npm test`; none has a test.
//
// The assertions pin the heading prefix, the placement and each fact by its load-bearing words;
// the prose around them is free (spec: "leaves the prose around them free").

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOC = path.join(ROOT, "docs", "config.md");

const HOST_PREFIX = "### `host`";
const CONDUCTOR_HEADING = "### Conductor — what it reads";
const CONST_HEADING = "## `.current/const-*.md`";

function readDocLines() {
  return fs.readFileSync(DOC, "utf-8").split("\n");
}

// The host section: from its heading to the first line that closes it (`---`) or starts the
// next heading. Returns the body lines (heading excluded).
function hostSection(lines) {
  const start = lines.findIndex((l) => l.startsWith(HOST_PREFIX));
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && (l === "---" || /^#{1,6} /.test(l)));
  if (end < 0) end = lines.length;
  return { start, end, body: lines.slice(start + 1, end) };
}

// Units a fact must be stated within: each paragraph, list item or table row on its own, so
// one fact's words cannot be satisfied by words scattered across unrelated sentences.
function units(bodyLines) {
  const out = [];
  let cur = [];
  const flush = () => {
    if (cur.length) out.push(cur.join(" ").replace(/\s+/g, " ").trim());
    cur = [];
  };
  for (const line of bodyLines) {
    if (line.trim() === "") {
      flush();
    } else if (/^\s*(?:[-*] |\d+\. |\|)/.test(line)) {
      flush();
      cur.push(line);
    } else {
      cur.push(line);
    }
  }
  flush();
  return out;
}

function someUnit(us, predicate) {
  return us.some(predicate);
}

// ============================================================================
// S4 — docs/config.md documents the host key after the Conductor section.
// WHY: `agc init` writes `host` into every adopter's config, and its value silently changes the
// served role guides; an adopter reading docs/config.md must find it once, next to the other
// config keys, and learn what writes it, which value counts, and what it does not filter.
// ============================================================================

test("S4: docs/config.md holds exactly one `host` section, after the Conductor section's closing --- and before the const-*.md heading", () => {
  const lines = readDocLines();
  const hostIdx = lines
    .map((l, i) => (l.startsWith(HOST_PREFIX) ? i : -1))
    .filter((i) => i >= 0);
  assert.equal(hostIdx.length, 1, `exactly one heading starting with ${HOST_PREFIX} (found ${hostIdx.length})`);

  const conductor = lines.findIndex((l) => l.startsWith(CONDUCTOR_HEADING));
  assert.ok(conductor >= 0, "the Conductor section is present");
  const conductorClose = lines.findIndex((l, i) => i > conductor && l === "---");
  assert.ok(conductorClose > conductor, "the Conductor section closes with ---");
  const constHeading = lines.findIndex((l) => l.startsWith(CONST_HEADING));
  assert.ok(constHeading >= 0, "the const-*.md heading is present");

  assert.ok(
    hostIdx[0] > conductorClose,
    "the host section comes after the Conductor section's closing ---"
  );
  assert.ok(hostIdx[0] < constHeading, "the host section comes before the const-*.md heading");
  // The Conductor section itself still closes right where it did: no heading inside it.
  assert.ok(
    !lines.slice(conductor + 1, conductorClose).some((l) => /^#{1,6} /.test(l)),
    "nothing is spliced into the Conductor section"
  );
});

test("S4: the host section states each fact of the key", () => {
  const sec = hostSection(readDocLines());
  assert.ok(sec, `a heading starting with ${HOST_PREFIX} exists`);
  const us = units(sec.body);
  assert.ok(us.length > 0, "the host section has a body");

  // agc init writes `claude-code`, whatever adapter is chosen.
  assert.ok(
    someUnit(us, (u) => u.includes("agc init") && u.includes("claude-code") && /adapter/i.test(u) && /whatever|regardless|any|every|no matter/i.test(u)),
    "states that agc init writes claude-code whatever adapter is chosen"
  );

  // agc init never overwrites a key that already holds a non-empty string.
  assert.ok(
    someUnit(us, (u) => /never overwrite|does not overwrite|doesn't overwrite|not overwritten|never replace/i.test(u) && /non-empty string/i.test(u)),
    "states that agc init never overwrites a key holding a non-empty string"
  );

  // Only the value claude-code loads the role-guide segments marked for Claude Code.
  assert.ok(
    someUnit(us, (u) => /\bonly\b/i.test(u) && u.includes("`claude-code`") && /segment/i.test(u) && /Claude Code/.test(u)),
    "states that only the value claude-code loads the segments marked for Claude Code"
  );

  // An absent key or any other value leaves them out.
  assert.ok(
    someUnit(us, (u) => /absent/i.test(u) && /any other value/i.test(u) && /leaves? (?:them|those segments|the segments)? ?out|left out|omit|exclude/i.test(u)),
    "states that an absent key or any other value leaves those segments out"
  );

  // A whole-file .current/skill-<role>.md override is served without this filtering.
  assert.ok(
    someUnit(
      us,
      (u) =>
        u.includes(".current/skill-<role>.md") &&
        /whole-file/i.test(u) &&
        /without (?:this |the |any )?filtering|not filtered|unfiltered|no filtering/i.test(u)
    ),
    "states that a whole-file .current/skill-<role>.md override is served without this filtering"
  );
});
