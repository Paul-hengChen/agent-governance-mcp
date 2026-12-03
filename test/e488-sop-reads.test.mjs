// Coded by @qa-engineer
// Test (T-E488-04) for docs/tickets/E488.md S9 (specs/e487-conductor-target.md; Copy / Strings sop.where-it-reads).
// WHY: the conductor session acts on what its SOP tells it. Once reads follow the run's target branch and files git
// does not track come from the primary checkout, an SOP still saying "origin/main" would send the conductor (and a
// human reading it) to the wrong branch. Line 10 is edited in place — only the text from `**Where it reads**:` to
// the end of the line changes; the head of the line (the tool-call form other tests and the install-path filler rely
// on) stays byte-identical, and the file keeps its 41 lines, because other suites pin line numbers in this file.
// The SOP ships to every adopting repository, so the new text names no ticket id.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { ROOT } from "./fixtures/e466/harness.mjs";

const SOP = path.join(ROOT, "content", "skill-conductor.md");
const CONDUCTOR_SOP_LINES = 41;
const MARK = "**Where it reads**:";
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

// The text before `**Where it reads**:` on line 10, unchanged by this ticket.
const LINE_10_HEAD =
  "**Tool calls**: `node <agc install>/scripts/conductor.mjs <command>`, where `<agc install>` is the directory agc is installed in; when `.current/.config.json` sets `laneProtocolAddendum`, the addendum may give the repo's own call form. The same holds for `mailbox-watch.mjs`, `lane-launch.mjs` and `fanout.mjs`. ";

// Copy / Strings sop.where-it-reads (docs/tickets/E488.md, verbatim).
const SOP_WHERE_IT_READS =
  "**Where it reads**: the conductor reads the fan-out manifest and `.current/.config.json` only through `conductor.mjs`. A file git does not track in this workspace — the manifest under `\"knowledge\": \"local\"`, `.current/.config.json` under `\"artifacts\": \"local\"` — is read from the primary checkout; any other is read from `origin/<target>` after a fetch, never from the working tree, since the integrator switches this checkout between branches. `<target>` is the run's target branch: `open --record <record> --target <branch>` when the human names one, else the origin's default branch, else `main`; `open` prints it and refuses when the fetch fails or the manifest is not there.";

test("E488 S9: content/skill-conductor.md line 10 reads sop.where-it-reads from **Where it reads**: to its end, the text before it is unchanged, and the file still has 41 lines", () => {
  const raw = fs.readFileSync(SOP, "utf8");
  const lines = raw.split("\n");
  assert.equal(lines.length - 1, CONDUCTOR_SOP_LINES, "the SOP keeps its 41 lines");
  const line10 = lines[9];
  const at = line10.indexOf(MARK);
  assert.ok(at >= 0, "line 10 holds **Where it reads**:");
  assert.equal(line10.slice(0, at), LINE_10_HEAD, "the text before **Where it reads**: is unchanged");
  assert.equal(line10.slice(at), SOP_WHERE_IT_READS, "from **Where it reads**: to the end of the line: sop.where-it-reads");
  assert.equal(raw.split(MARK).length - 1, 1, "**Where it reads**: appears once in the SOP");
  assert.ok(!raw.includes("fetches `origin/main` and reads both from there"), "the origin/main wording is gone");
  assert.ok(!BARE_TICKET_RE.test(SOP_WHERE_IT_READS), "no bare ticket id in served text");
});
