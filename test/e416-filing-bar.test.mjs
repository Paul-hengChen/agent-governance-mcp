// Coded by @qa-engineer
// E416 pins: the ticket filing bar is stated at the shipped sites. WHY: without a bar,
// finished tickets spawn follow-up tickets (a loop); these pins keep the bar's key
// clauses from being edited away. Regexes tolerate line wrapping and light rewording.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf-8").replace(/\s+/g, " ");

test("coord-03: Filing bar paragraph states both admit conditions, the same-ticket fix and report-only notes", () => {
  const s = read("content/coord-03-core-fallback.md");
  assert.match(s, /\*\*Filing bar\*\*/);
  assert.match(s, /confirmed defect that will make users go wrong/);
  assert.match(s, /human asks/);
  assert.match(s, /introduced.{0,60}fixed within the current ticket.{0,40}never filed/);
  assert.match(s, /`recommended` \/ `optional`.{0,80}not proposed as tickets/);
});

test("coord-03: E179 lane-findings paragraph files only findings that clear the bar", () => {
  const s = read("content/coord-03-core-fallback.md");
  assert.match(s, /Lane findings are numbered at finish time/);
  assert.match(s, /new finding that clears the filing bar/);
  assert.ok(s.indexOf("Filing bar") < s.indexOf("Lane findings are numbered"), "bar precedes the E179 paragraph");
});

test("code-reviewer: non-blocking tiers are report-only and a diff-introduced defect is required", () => {
  const s = read("content/skill-code-reviewer.md");
  assert.match(s, /defect this diff introduced is `required`/);
  assert.match(s, /`recommended` and `optional` findings are report-only, never proposed as tickets/);
});

test("integrator 5c-1: full bar inline, reviewer/QA notes listed not filed", () => {
  const s = read("content/skill-integrator.md");
  assert.match(s, /clear the filing bar/);
  assert.match(s, /confirmed defect that will make users go wrong, or one the human asks for/);
  assert.match(s, /introduces?d? goes back to that lane, never filed|introduced goes back to that lane, never filed/);
  // E620 re-pin (docs/tickets/E620.md change 7): code-reviewer's findings, not "a reviewer's or QA's items".
  assert.match(s, /code-reviewer's `recommended` \/ `optional` findings are listed in the wave report, not filed/);
});

test("integrator: a red / CHANGES_REQUESTED fix goes to the owning lane, never a new ticket (5b-5, 5b-8, stage 6)", () => {
  const s = read("content/skill-integrator.md");
  const hits = s.match(/owning lane, never a new ticket/g) ?? [];
  assert.ok(hits.length >= 3, `expected >= 3 owning-lane clauses, got ${hits.length}`);
  assert.match(s, /no single owner → report to the human/);
});

test("integrator: the old 'or a new ticket' escape is gone", () => {
  assert.doesNotMatch(read("content/skill-integrator.md"), /or a new ticket/);
});
