// Coded by @qa-engineer
// Tests (T-E500-01) for docs/tickets/E500.md S1-S7 and S11 (specs/e500-rebaseline-unowned.md): `fanout.mjs check`
// lets a changed path through as a re-baseline when a scenario under `## Added during build` in the lane's OWN
// ticket file names it (a backtick span or a whitespace word equal to the path), no other lane of the same 波次
// owns it, and no token of the lane's forbidden cell equals it exactly (rulings R5, R11, R15, R3).
// WHY: rulings R1-R3 let a batch lane re-baseline a pinned test it does not own without stopping, recording it as
// an added scenario. If `check` still reports that path out of bounds, the merge-time check contradicts the rule
// and a person must accept a false alarm. But the exception must stay narrow: another lane's file, an exact
// forbidden token, a substring mention, a scenario outside the lane's own added scenarios, a ticket file or a
// manifest are never a re-baseline, or a lane could launder any edit through one sentence in its ticket.
// Public interface only: `node scripts/fanout.mjs check <manifest> <lane> --base <ref> --repo <dir>` against
// throwaway git repos under os.tmpdir() built with commit-tree (the test/e471-ticket-bookkeeping.test.mjs
// pattern). The working tree holds the lane-branch version of every file. Fixtures are inline (no test/fixtures).

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseTicketFile } from "../dist/tools/ticket-file.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e500-check-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;

const X = "test/x.test.mjs";
const FIXTURE_X = "test/fixtures/x.expected.md";
const TL_PATH = "docs/tickets/TL.md";
const TO_PATH = "docs/tickets/TO.md";
const MANIFEST_PATH = "specs/fanout-e500-fixture.md";
const LA_BRANCH = "feat/la-fixture";

// Copy / Strings out.rebaseline (docs/tickets/E500.md).
const REBASELINE = (p) => `re-baseline (named by an added scenario): ${p}`;

// ---------------------------------------------------------------------------------------------------------------
// Inline fixtures
// ---------------------------------------------------------------------------------------------------------------

/** Manifest: lane la owns src/a.ts and forbids only the glob test/**; lane lb owns src/b.ts; both in 波次 1. */
const MANIFEST = [
  "# Fan-out: e500 re-baseline fixture",
  "base: abc1234    integration branch: integ/e500-fixture",
  "mailbox: ../lanes/_mailbox",
  "",
  "Synthetic wave manifest for the e500 re-baseline tests. No 擁有 cell holds test/x.test.mjs.",
  "",
  "## Lanes",
  "| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 |",
  "|---|---|---|---|---|---|---|---|---|",
  "| la | TL | feat/la-fixture | ../lanes/la | `src/a.ts` | `test/**` | 做：a　不做：b | 無 | 1 |",
  "| lb | TO | feat/lb-fixture | ../lanes/lb | `src/b.ts` | `src/a.ts` | 做：b　不做：a | 無 | 1 |",
  "",
  "## Dispatch pins",
  "- la、lb：無 pin。",
  "",
  "## Decisions",
  "| 日期 | 裁決者 | 內容 | 出處 |",
  "|---|---|---|---|",
  "| 2026-12-06 | 人類 | fixture approval | test fixture |",
  "",
].join("\n");

const ticket = (id, title, scenarios, added = "") =>
  [
    "---",
    `id: ${id}`,
    `title: ${title}`,
    "priority: P2",
    "depends on: []",
    "allowed paths: [src/a.ts]",
    "needs device or person: no",
    "status: not started",
    "source:",
    "---",
    "",
    "## Context",
    "",
    "Synthetic ticket for the e500 re-baseline tests.",
    "",
    "## Scenarios",
    "",
    scenarios,
    added,
  ].join("\n");

const BASE_SCENARIO = ["### S1 — A works", "", "- Given the fixture", "- When A runs", "- Then A works", "- Verification: automated test", ""].join(
  "\n",
);
/** An `## Added during build` section with one scenario whose verification runs `command`; `extra` adds lines. */
const addedSection = (command, extra = []) =>
  [
    "",
    "## Added during build",
    "",
    "### S2 — the pinned count follows the new A output",
    "",
    "- Given the new A output",
    "- When the pinned test runs",
    "- Then it passes with the new count",
    ...extra,
    `- Verification: command ${command}`,
    "Added: the test author, 2026-12-06, the A change moves a pinned count",
    "",
  ].join("\n");

const TL_BASE = ticket("TL", "Fixture ticket owned by lane la", BASE_SCENARIO);
const TO_BASE = ticket("TO", "Fixture ticket owned by lane lb", BASE_SCENARIO);
/** S1's own ticket: the added scenario runs `node --test test/x.test.mjs`. */
const TL_S1 = ticket("TL", "Fixture ticket owned by lane la", BASE_SCENARIO, addedSection(`node --test ${X}`));

const BASE_FILES = {
  "README.md": "x\n",
  "src/a.ts": "a\n",
  "src/b.ts": "b\n",
  [X]: "// pinned count: 3\n",
  [FIXTURE_X]: "old text\n",
  [TL_PATH]: TL_BASE,
  [TO_PATH]: TO_BASE,
  [MANIFEST_PATH]: MANIFEST,
};

// ---------------------------------------------------------------------------------------------------------------
// Repo helpers (commit-tree, never checkout)
// ---------------------------------------------------------------------------------------------------------------

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function mkRepo() {
  const root = path.join(TMP, `repo-${seq++}`);
  fs.mkdirSync(root);
  execFileSync("git", ["-c", "init.defaultBranch=main", "init", "-q"], { cwd: root });
  git(["config", "user.email", "a@b.c"], root);
  git(["config", "user.name", "t"], root);
  git(["config", "commit.gpgsign", "false"], root);
  return root;
}

/** Wipe the tree, write exactly `files`, return a commit with `parents`. */
function commitTree(root, files, parents, message) {
  if (parents.length > 0) git(["rm", "-rq", "--ignore-unmatch", "-f", "."], root);
  for (const [p, content] of Object.entries(files)) {
    const full = path.join(root, p);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
  git(["add", "-A"], root);
  const tree = git(["write-tree"], root);
  return git(["commit-tree", tree, ...parents.flatMap((p) => ["-p", p]), "-m", message], root);
}

/**
 * `main` holds BASE_FILES with `baseOverrides`; the lane-la branch holds that plus a src/a.ts change, a change to
 * test/x.test.mjs and `overrides` (null deletes). The working tree ends on the branch version.
 */
function laneRepo(overrides, baseOverrides = {}) {
  const root = mkRepo();
  const baseFiles = { ...BASE_FILES, ...baseOverrides };
  const base = commitTree(root, baseFiles, [], "base");
  git(["update-ref", "refs/heads/main", base], root);
  const files = { ...baseFiles, "src/a.ts": "a changed\n", [X]: "// pinned count: 4\n" };
  for (const [p, v] of Object.entries(overrides)) {
    if (v === null) delete files[p];
    else files[p] = v;
  }
  const tip = commitTree(root, files, [base], "branch");
  git(["update-ref", `refs/heads/${LA_BRANCH}`, tip], root);
  return root;
}

/** Run check against a manifest written outside the repo (default), or against the repo's own manifest file. */
function check(root, { manifestText = MANIFEST, manifestInRepo = false } = {}) {
  let manifest = path.join(root, MANIFEST_PATH);
  if (!manifestInRepo) {
    manifest = path.join(TMP, `manifest-${seq++}.md`);
    fs.writeFileSync(manifest, manifestText);
  }
  const r = spawnSync(process.execPath, [FANOUT, "check", manifest, "la", "--base", "main", "--repo", root], {
    cwd: ROOT,
    encoding: "utf8",
  });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, lines: r.stdout.split("\n") };
}

const show = (r) => `\n--- stdout ---\n${r.stdout}--- stderr ---\n${r.stderr}`;
const outLines = (r) => r.lines.filter((l) => l.startsWith("OUT  "));
const outFor = (r, p) => outLines(r).filter((l) => l === `OUT  ${p}` || l.startsWith(`OUT  ${p}  `));
const rebaselineLines = (r) => r.lines.filter((l) => l.startsWith("re-baseline"));
const summary = (r) => r.lines.find((l) => l.startsWith("fanout check: la — "));

/** Replace exactly one occurrence of `from` (fails loudly when the fixture drifted). */
function edit(text, from, to) {
  const i = text.indexOf(from);
  assert.ok(i >= 0 && text.indexOf(from, i + 1) < 0, `fixture holds exactly one ${JSON.stringify(from)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}

/** The negative shape every out-of-bounds scenario shares: exit 1, `p` on an OUT line, no re-baseline line for it. */
function assertOutNotRebaseline(r, p, label) {
  assert.equal(r.status, 1, `${label}: exit 1${show(r)}`);
  assert.equal(outFor(r, p).length, 1, `${label}: ${p} on an OUT line${show(r)}`);
  assert.ok(!r.lines.includes(REBASELINE(p)), `${label}: no re-baseline line for ${p}${show(r)}`);
  // Fixture sanity: the lane's ticket file parsed and was found, so the negative result is not a parse failure.
  assert.ok(r.lines.some((l) => l.startsWith(`implicit ticket-file bookkeeping: ${TL_PATH} `)), `${label}: own ticket found${show(r)}`);
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — `check` lets a named, unowned test through
// ---------------------------------------------------------------------------------------------------------------

test("S1 — check lets a named, unowned test through", () => {
  // WHY: the lane's own added scenario runs test/x.test.mjs, no lane owns it, and the only forbidden token is a
  // glob that merely matches it (R3), so this is the re-baseline the rulings allow; it must not stop the lane.
  const r = check(laneRepo({ [TL_PATH]: TL_S1 }));
  assert.equal(r.status, 0, `exit 0${show(r)}`);
  assert.deepEqual(outLines(r), [], `no OUT line${show(r)}`);
  assert.deepEqual(rebaselineLines(r), [REBASELINE(X)], `exactly one out.rebaseline line${show(r)}`);
  // Placement: directly after the ticket-bookkeeping line (Copy / Strings out.rebaseline).
  const t = r.lines.findIndex((l) => l.startsWith("implicit ticket-file bookkeeping: "));
  assert.ok(t >= 0, `ticket-file bookkeeping line printed${show(r)}`);
  assert.equal(r.lines[t + 1], REBASELINE(X), `re-baseline line right after the ticket-bookkeeping line${show(r)}`);
  // The summary still counts every changed file, but none of them out of bounds.
  assert.match(summary(r) ?? "", /^fanout check: la — \d+ file\(s\) changed, 0 out of bounds$/, `summary${show(r)}`);
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — A fixture named in a Then line counts too
// ---------------------------------------------------------------------------------------------------------------

test("S2 — check lets a fixture named in a Then line through too", () => {
  // WHY: R15 — any scenario line naming the path in backticks counts, not only the verification command; a golden
  // regenerated by the re-baseline is named in a Then line.
  const tl = ticket(
    "TL",
    "Fixture ticket owned by lane la",
    BASE_SCENARIO,
    addedSection(`node --test ${X}`, [`- Then \`${FIXTURE_X}\` is regenerated from the new text`]),
  );
  const r = check(laneRepo({ [TL_PATH]: tl, [FIXTURE_X]: "new text\n" }));
  assert.equal(r.status, 0, `exit 0${show(r)}`);
  assert.deepEqual(outLines(r), [], `no OUT line${show(r)}`);
  assert.deepEqual(
    [...rebaselineLines(r)].sort(),
    [REBASELINE(X), REBASELINE(FIXTURE_X)].sort(),
    `out.rebaseline for both paths${show(r)}`,
  );
  // Both lines form one block right after the ticket-bookkeeping line.
  const t = r.lines.findIndex((l) => l.startsWith("implicit ticket-file bookkeeping: "));
  assert.deepEqual([...r.lines.slice(t + 1, t + 3)].sort(), [REBASELINE(X), REBASELINE(FIXTURE_X)].sort(), `block placement${show(r)}`);
  assert.match(summary(r) ?? "", /, 0 out of bounds$/, `summary${show(r)}`);
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — Another lane of the same wave owns the test
// ---------------------------------------------------------------------------------------------------------------

test("S3 — check reports the test out of bounds when another lane of the same wave owns it", () => {
  // WHY: R11 — a re-baseline must never edit a file a concurrently running lane owns; the two edits would collide
  // at merge.
  const m = edit(MANIFEST, "| `src/b.ts` | `src/a.ts` |", `| \`src/b.ts\`、\`${X}\` | \`src/a.ts\` |`);
  assertOutNotRebaseline(check(laneRepo({ [TL_PATH]: TL_S1 }), { manifestText: m }), X, "same-wave owner");
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — With no wave column, any other owner counts
// ---------------------------------------------------------------------------------------------------------------

test("S4 — check reports the test out of bounds when the manifest has no wave column and another lane owns it", () => {
  // WHY: R11 — without a 波次 value the tool cannot tell the other lane runs at another time, so it must assume
  // it may run concurrently.
  let m = edit(MANIFEST, "| 相依 | 波次 |", "| 相依 |");
  m = edit(m, "|---|---|---|---|---|---|---|---|---|", "|---|---|---|---|---|---|---|---|");
  m = edit(m, "| 做：a　不做：b | 無 | 1 |", "| 做：a　不做：b | 無 |");
  m = edit(m, "| 做：b　不做：a | 無 | 1 |", "| 做：b　不做：a | 無 |");
  m = edit(m, "| `src/b.ts` | `src/a.ts` |", `| \`src/b.ts\`、\`${X}\` | \`src/a.ts\` |`);
  assertOutNotRebaseline(check(laneRepo({ [TL_PATH]: TL_S1 }), { manifestText: m }), X, "no-wave owner");
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — The forbidden cell names the test exactly
// ---------------------------------------------------------------------------------------------------------------

test("S5 — check reports the test out of bounds when the forbidden cell names it exactly", () => {
  // WHY: R3 — an exact forbidden token is a deliberate "not this file"; only a glob that merely matches is
  // overridden by an added scenario.
  const m = edit(MANIFEST, "| `src/a.ts` | `test/**` |", `| \`src/a.ts\` | \`test/**\`、\`${X}\` |`);
  assertOutNotRebaseline(check(laneRepo({ [TL_PATH]: TL_S1 }), { manifestText: m }), X, "exact forbidden token");
});

// ---------------------------------------------------------------------------------------------------------------
// S6 — No added scenario, or only a partial match
// ---------------------------------------------------------------------------------------------------------------

test("S6 — check reports the test out of bounds with no added scenario or only a partial match", async (t) => {
  // WHY: R15 — a path is named only by an equal backtick span or an equal word; a substring (a longer word, or a
  // prefix) must not open the boundary, and with no added scenario there is nothing that names it.
  await t.test("added scenario runs `node --test test/x.test.mjs.bak` (a longer word)", () => {
    const tl = ticket("TL", "Fixture ticket owned by lane la", BASE_SCENARIO, addedSection(`node --test ${X}.bak`));
    assertOutNotRebaseline(check(laneRepo({ [TL_PATH]: tl })), X, ".bak");
  });
  await t.test("added scenario runs `node --test test/x` (a prefix)", () => {
    const tl = ticket("TL", "Fixture ticket owned by lane la", BASE_SCENARIO, addedSection("node --test test/x"));
    assertOutNotRebaseline(check(laneRepo({ [TL_PATH]: tl })), X, "prefix");
  });
  await t.test("no ## Added during build section", () => {
    assertOutNotRebaseline(check(laneRepo({})), X, "no added section");
  });
});

// ---------------------------------------------------------------------------------------------------------------
// S7 — Named only outside this lane's added scenarios
// ---------------------------------------------------------------------------------------------------------------

test("S7 — check reports the test out of bounds when it is named only outside this lane's added scenarios", async (t) => {
  // WHY: only the lane's own added scenarios record a re-baseline (R1); a `## Scenarios` line is the agreed
  // contract, not a build-time record, and another lane's ticket speaks for that lane only.
  await t.test("named only in a scenario under ## Scenarios of the lane's own ticket", () => {
    const scen = ["### S1 — A works", "", "- Given the fixture", "- When A runs", "- Then A works", `- Verification: command node --test ${X}`, ""].join("\n");
    const tl = ticket("TL", "Fixture ticket owned by lane la", scen);
    // The ticket is the same on main and the branch, so only test/x.test.mjs is in question.
    assertOutNotRebaseline(check(laneRepo({}, { [TL_PATH]: tl })), X, "## Scenarios only");
  });
  await t.test("named only in an added scenario of another lane's ticket file", () => {
    const to = ticket("TO", "Fixture ticket owned by lane lb", BASE_SCENARIO, addedSection(`node --test ${X}`));
    // Fixture sanity: the other lane's ticket is valid, so only its owner decides it does not count.
    assert.deepEqual(parseTicketFile(to).problems, [], "TO fixture parses");
    assertOutNotRebaseline(check(laneRepo({}, { [TO_PATH]: to })), X, "other lane's ticket");
  });
});

// ---------------------------------------------------------------------------------------------------------------
// S11 — Ticket files and manifests are never a re-baseline
// ---------------------------------------------------------------------------------------------------------------

test("S11 — check never treats a ticket file or a manifest as a re-baseline", () => {
  // WHY: the ticket's contract lines and the manifest are the boundary itself; letting an added scenario name
  // them would let a lane rewrite its own scope.
  const tl = edit(
    ticket(
      "TL",
      "Fixture ticket owned by lane la",
      BASE_SCENARIO,
      addedSection(`node --test ${X}`, [`- And \`${TL_PATH}\` and \`${MANIFEST_PATH}\` are updated to match`]),
    ),
    "Synthetic ticket for the e500 re-baseline tests.",
    "Synthetic ticket (context edited) for the e500 re-baseline tests.",
  );
  const manifestBranch = MANIFEST + "| 2026-12-07 | 人類 | lane edit | test fixture |\n";
  const r = check(laneRepo({ [TL_PATH]: tl, [MANIFEST_PATH]: manifestBranch }), { manifestInRepo: true });
  assert.equal(r.status, 1, `exit 1${show(r)}`);
  assert.ok(r.lines.some((l) => l.startsWith(`implicit ticket-file bookkeeping: ${TL_PATH} `)), `own ticket found${show(r)}`);
  for (const p of [TL_PATH, MANIFEST_PATH]) {
    assert.equal(outFor(r, p).length, 1, `${p} on an OUT line${show(r)}`);
    assert.ok(!r.lines.includes(REBASELINE(p)), `no re-baseline line for ${p}${show(r)}`);
  }
});
