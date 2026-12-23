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

const REBASELINE = (p) => `re-baseline (named by an added scenario): ${p}`;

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

function edit(text, from, to) {
  const i = text.indexOf(from);
  assert.ok(i >= 0 && text.indexOf(from, i + 1) < 0, `fixture holds exactly one ${JSON.stringify(from)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}

function assertOutNotRebaseline(r, p, label) {
  assert.equal(r.status, 1, `${label}: exit 1${show(r)}`);
  assert.equal(outFor(r, p).length, 1, `${label}: ${p} on an OUT line${show(r)}`);
  assert.ok(!r.lines.includes(REBASELINE(p)), `${label}: no re-baseline line for ${p}${show(r)}`);
  assert.ok(r.lines.some((l) => l.startsWith(`implicit ticket-file bookkeeping: ${TL_PATH} `)), `${label}: own ticket found${show(r)}`);
}

test("S1 — check lets a named, unowned test through", () => {
  const r = check(laneRepo({ [TL_PATH]: TL_S1 }));
  assert.equal(r.status, 0, `exit 0${show(r)}`);
  assert.deepEqual(outLines(r), [], `no OUT line${show(r)}`);
  assert.deepEqual(rebaselineLines(r), [REBASELINE(X)], `exactly one out.rebaseline line${show(r)}`);
  const t = r.lines.findIndex((l) => l.startsWith("implicit ticket-file bookkeeping: "));
  assert.ok(t >= 0, `ticket-file bookkeeping line printed${show(r)}`);
  assert.equal(r.lines[t + 1], REBASELINE(X), `re-baseline line right after the ticket-bookkeeping line${show(r)}`);
  assert.match(summary(r) ?? "", /^fanout check: la — \d+ file\(s\) changed, 0 out of bounds$/, `summary${show(r)}`);
});

test("S2 — check lets a fixture named in a Then line through too", () => {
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
  const t = r.lines.findIndex((l) => l.startsWith("implicit ticket-file bookkeeping: "));
  assert.deepEqual([...r.lines.slice(t + 1, t + 3)].sort(), [REBASELINE(X), REBASELINE(FIXTURE_X)].sort(), `block placement${show(r)}`);
  assert.match(summary(r) ?? "", /, 0 out of bounds$/, `summary${show(r)}`);
});

test("S3 — check reports the test out of bounds when another lane of the same wave owns it", () => {
  const m = edit(MANIFEST, "| `src/b.ts` | `src/a.ts` |", `| \`src/b.ts\`、\`${X}\` | \`src/a.ts\` |`);
  assertOutNotRebaseline(check(laneRepo({ [TL_PATH]: TL_S1 }), { manifestText: m }), X, "same-wave owner");
});

test("S4 — check reports the test out of bounds when the manifest has no wave column and another lane owns it", () => {
  let m = edit(MANIFEST, "| 相依 | 波次 |", "| 相依 |");
  m = edit(m, "|---|---|---|---|---|---|---|---|---|", "|---|---|---|---|---|---|---|---|");
  m = edit(m, "| 做：a　不做：b | 無 | 1 |", "| 做：a　不做：b | 無 |");
  m = edit(m, "| 做：b　不做：a | 無 | 1 |", "| 做：b　不做：a | 無 |");
  m = edit(m, "| `src/b.ts` | `src/a.ts` |", `| \`src/b.ts\`、\`${X}\` | \`src/a.ts\` |`);
  assertOutNotRebaseline(check(laneRepo({ [TL_PATH]: TL_S1 }), { manifestText: m }), X, "no-wave owner");
});

test("S5 — check reports the test out of bounds when the forbidden cell names it exactly", () => {
  const m = edit(MANIFEST, "| `src/a.ts` | `test/**` |", `| \`src/a.ts\` | \`test/**\`、\`${X}\` |`);
  assertOutNotRebaseline(check(laneRepo({ [TL_PATH]: TL_S1 }), { manifestText: m }), X, "exact forbidden token");
});

test("S6 — check reports the test out of bounds with no added scenario or only a partial match", async (t) => {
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

test("S7 — check reports the test out of bounds when it is named only outside this lane's added scenarios", async (t) => {
  await t.test("named only in a scenario under ## Scenarios of the lane's own ticket", () => {
    const scen = ["### S1 — A works", "", "- Given the fixture", "- When A runs", "- Then A works", `- Verification: command node --test ${X}`, ""].join("\n");
    const tl = ticket("TL", "Fixture ticket owned by lane la", scen);
    assertOutNotRebaseline(check(laneRepo({}, { [TL_PATH]: tl })), X, "## Scenarios only");
  });
  await t.test("named only in an added scenario of another lane's ticket file", () => {
    const to = ticket("TO", "Fixture ticket owned by lane lb", BASE_SCENARIO, addedSection(`node --test ${X}`));
    assert.deepEqual(parseTicketFile(to).problems, [], "TO fixture parses");
    assertOutNotRebaseline(check(laneRepo({}, { [TO_PATH]: to })), X, "other lane's ticket");
  });
});

test("S11 — check never treats a ticket file or a manifest as a re-baseline", () => {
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
