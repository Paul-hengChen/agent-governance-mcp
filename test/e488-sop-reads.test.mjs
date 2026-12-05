// Coded by @qa-engineer
// Test (T-E488-04) for docs/tickets/E488.md S9 (specs/e487-conductor-target.md; Copy / Strings sop.where-it-reads).
// WHY: the conductor session acts on what its SOP tells it. Once reads follow the run's target branch and files git
// does not track come from the primary checkout, an SOP still saying "origin/main" would send the conductor (and a
// human reading it) to the wrong branch. The check finds the line by its `**Where it reads**:` mark, wherever it
// sits in the SOP, and checks the rule text that follows the mark.
// The SOP ships to every adopting repository, so the new text names no ticket id.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { ROOT } from "./fixtures/e466/harness.mjs";

const SOP = path.join(ROOT, "content", "skill-conductor.md");
const MARK = "**Where it reads**:";
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

// Copy / Strings sop.where-it-reads (docs/tickets/E488.md, verbatim).
const SOP_WHERE_IT_READS =
  "**Where it reads**: the conductor reads the fan-out manifest and `.current/.config.json` only through `conductor.mjs`. A file git does not track in this workspace — the manifest under `\"knowledge\": \"local\"`, `.current/.config.json` under `\"artifacts\": \"local\"` — is read from the primary checkout; any other is read from `origin/<target>` after a fetch, never from the working tree, since the integrator switches this checkout between branches. `<target>` is the run's target branch: `open --record <record> --target <branch>` when the human names one, else the origin's default branch, else `main`; `open` prints it and refuses when the fetch fails or the manifest is not there.";

test("E488 S9: content/skill-conductor.md reads sop.where-it-reads from **Where it reads**: on, once, and no longer says origin/main", () => {
  const raw = fs.readFileSync(SOP, "utf8");
  const marked = raw.split("\n").filter((l) => l.includes(MARK));
  assert.equal(marked.length, 1, "one SOP line holds **Where it reads**:");
  const line = marked[0];
  assert.ok(line.slice(line.indexOf(MARK)).startsWith(SOP_WHERE_IT_READS), "from **Where it reads**: on, the line reads sop.where-it-reads");
  assert.equal(raw.split(MARK).length - 1, 1, "**Where it reads**: appears once in the SOP");
  assert.ok(!raw.includes("fetches `origin/main` and reads both from there"), "the origin/main wording is gone");
  assert.ok(!BARE_TICKET_RE.test(SOP_WHERE_IT_READS), "no bare ticket id in served text");
});
