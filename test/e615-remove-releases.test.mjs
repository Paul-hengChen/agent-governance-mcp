// Coded by @qa-engineer
// Tests for docs/tickets/E615.md (specs/e615-remove-releases.md): S1 to S6. S7 (the full suite) is a command; S8 to
// S15 are re-baselines of existing tests.
//
// WHY: agc governs only the development workflow; shipping a version is the user's own process (ruling R7). So the
// release-engineer role leaves agc entirely: nothing served may offer it (S1), no write may carry its agent id and no
// edge may reach it, while a handoff left there by an older server keeps one pm exit so the workspace is not stranded
// (S2, R10); its closing write no longer frees the feature lease (S3, R11); the metrics record moves to the judge's PASS
// under the field `version` (S4, R9); release-engineer rows are not exempt from the open-task check (S5, R11; E616
// removed the doc-writer exemption too); and the
// Constitution and the role SOPs stop talking about releasing (S6, R15, R17).

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { forceSeedStamp, forceSeedStampIfExists } from "./e148-seed-stamp.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { TOOL_REGISTRY, PROMPT_REGISTRY } = await imp("dist/tools/registry.js");
const { PIN_ROLES } = await imp("dist/tools/fanout-manifest.js");
const { ALLOWED_TRANSITIONS } = await imp("dist/tools/transitions.js");
const { composeConstitution } = await imp("dist/prompts/build.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { writeHandoffState } = await imp("dist/tools/handoff.js");
const { markStateRead, resetSession } = await imp("dist/guards/session.js");
const { resolveCurrentLanePaths } = await imp("dist/tools/lane-paths.js");

const ROLE = "release-engineer";

const tmpDirs = [];
after(() => {
  for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs(prefix) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tmpDirs.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

// ------------------------------------------------------------------ server harness (the real tool entries)

const UPD = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const text = (r) => r?.content?.[0]?.text ?? "";
const rejected = (r) => Boolean(r?.isError) || text(r).startsWith("⛔");
const state = (ws) => new FileHandoffStorage().parse(ws);

// Seed a handoff. `fresh: true` keeps the wall-clock stamp (the lease tests need an incumbent inside the TTL);
// otherwise the stamp is pinned (e148) so the seed is reproducible.
async function seed(ws, { feature, agent, status, nextRole, notes = ["seed"], fresh = false }) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: feature, status, completedTasks: [], pendingNotes: notes, lastAgent: agent,
    ...(nextRole ? { nextRole } : {}),
  });
  if (!fresh) forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
}
async function upd(ws, args, { fresh = false } = {}) {
  setActiveStorage(new FileHandoffStorage());
  if (!fresh) forceSeedStampIfExists(ws);
  resetSession(ws);
  markStateRead(ws);
  try {
    return await UPD.run({ workspace_path: ws, completed_tasks: [], pending_notes: [], ...args });
  } catch (err) {
    return { isError: true, content: [{ type: "text", text: `⛔ ${err.message}` }] };
  }
}

// The judge's evidence for a PASS on `ids`: a code-review report per id (E448).
function writeReviewReports(ws, ids) {
  fs.mkdirSync(path.join(ws, "review_reports"), { recursive: true });
  for (const id of ids) {
    fs.writeFileSync(path.join(ws, "review_reports", `review_${id}.md`), "# Code review\n\nVerdict: APPROVED\n");
  }
}

// Every file under a directory, relative to the repository root.
function walk(rel) {
  const abs = path.join(ROOT, rel);
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((d) => {
    const child = path.posix.join(rel, d.name);
    return d.isDirectory() ? walk(child) : [child];
  });
}

// ================================================================== S1

test("S1 — release-engineer is gone from the served surface", async () => {
  // The prompt list: 11 prompts (E616 re-pin: doc-writer left too), none of them release-engineer, none loading the
  // deleted SOP.
  const prompts = PROMPT_REGISTRY.map((p) => p.name);
  assert.ok(!prompts.includes(ROLE), `prompt list holds no ${ROLE}: ${prompts.join(", ")}`);
  assert.equal(prompts.length, 11, `11 prompts: ${prompts.join(", ")}`);
  assert.ok(!PROMPT_REGISTRY.some((p) => p.skillFile === "skill-release-engineer.md"), "no prompt loads the deleted SOP");

  // tw_switch_role: the JSON schema enum, and the zod boundary refuses the role.
  const sw = TOOL_REGISTRY.find((e) => e.name === "tw_switch_role");
  const roleEnum = sw.inputSchema.properties.role.enum;
  assert.ok(!roleEnum.includes(ROLE), `tw_switch_role role enum holds no ${ROLE}: ${roleEnum.join(", ")}`);
  let swResult;
  try {
    swResult = await sw.run({ workspace_path: mkWs("e615-s1-sw-"), role: ROLE });
  } catch (err) {
    swResult = { isError: true, content: [{ type: "text", text: err.message }] };
  }
  assert.ok(swResult.isError, `tw_switch_role(${ROLE}) is refused at the tool boundary: ${text(swResult)}`);

  // tw_update_state: the next_role enum and the dispatch_pins keys, in the schema and at the boundary.
  const props = UPD.inputSchema.properties;
  assert.ok(!props.next_role.enum.includes(ROLE), `next_role enum holds no ${ROLE}`);
  assert.ok(!Object.keys(props.dispatch_pins.properties).includes(ROLE), `dispatch_pins properties hold no ${ROLE}`);
  const F = "e615-s1-feat";
  const pinWs = mkWs("e615-s1-pins-");
  await seed(pinWs, { feature: F, agent: "pm", status: "In_Progress" });
  const pinned = await upd(pinWs, { active_feature: F, status: "In_Progress", agent_id: "pm", dispatch_pins: { [ROLE]: "opus" } });
  assert.ok(rejected(pinned), `a dispatch_pins key ${ROLE} is refused: ${text(pinned)}`);
  const routed = await upd(pinWs, { active_feature: F, status: "In_Progress", agent_id: "pm", next_role: ROLE });
  assert.ok(rejected(routed), `next_role ${ROLE} is refused: ${text(routed)}`);

  // PIN_ROLES (the fan-out manifest's dispatch-pins line).
  assert.ok(!PIN_ROLES.includes(ROLE), `PIN_ROLES holds no ${ROLE}: ${PIN_ROLES.join(", ")}`);

  // The shipped templates: no file named for the role, no text naming it.
  for (const rel of walk("templates")) {
    assert.ok(!rel.includes(ROLE), `no template file named for ${ROLE}: ${rel}`);
    assert.ok(!fs.readFileSync(path.join(ROOT, rel), "utf-8").includes(ROLE), `${rel} does not name ${ROLE}`);
  }

  // The three deleted files.
  for (const rel of [
    "content/skill-release-engineer.md",
    "prompts/release-engineer.ts",
    "templates/claude-code-agents/release-engineer.md",
  ]) {
    assert.ok(!fs.existsSync(path.join(ROOT, rel)), `${rel} does not exist`);
  }
});

// ================================================================== S2

test("S2 — An old handoff left at release-engineer can still move on, and nothing new reaches it", async () => {
  const F = "e615-s2-feat";

  // A handoff left at release-engineer:In_Progress: pm's take-over is accepted (the pre-6.0.0 exit).
  const oldWs = mkWs("e615-s2-old-");
  await seed(oldWs, { feature: F, agent: ROLE, status: "In_Progress" });
  const pm = await upd(oldWs, { active_feature: F, status: "In_Progress", agent_id: "pm", pending_notes: ["pm: taking over"] });
  assert.ok(!rejected(pm), `pm write from ${ROLE}:In_Progress is accepted: ${text(pm)}`);
  assert.equal(state(oldWs).last_agent, "pm", "pm's write landed");

  // The judge's PASS: a write with agent_id release-engineer is rejected AGENT_ID_REQUIRED, nothing written.
  const passWs = mkWs("e615-s2-pass-");
  await seed(passWs, { feature: F, agent: "code-reviewer", status: "PASS" });
  const re = await upd(passWs, { active_feature: F, status: "In_Progress", agent_id: ROLE });
  assert.ok(rejected(re), `agent_id ${ROLE} after (code-reviewer, PASS) is rejected: ${text(re)}`);
  assert.match(text(re), /AGENT_ID_REQUIRED/, text(re));
  assert.equal(state(passWs).last_agent, "code-reviewer", "no state written");
  assert.equal(state(passWs).status, "PASS", "no state written");

  // The table: each release-engineer:* key leads only to pm:In_Progress; no other key names release-engineer.
  for (const [k, targets] of ALLOWED_TRANSITIONS.entries()) {
    if (k.startsWith(`${ROLE}:`)) {
      assert.deepEqual(
        targets.map((t) => `${t.agent}:${t.status}`),
        ["pm:In_Progress"],
        `${k} leads only to pm:In_Progress`,
      );
    } else {
      assert.ok(!targets.some((t) => t.agent === ROLE), `${k} lists no ${ROLE} destination`);
    }
  }
  const reKeys = [...ALLOWED_TRANSITIONS.keys()].filter((k) => k.startsWith(`${ROLE}:`));
  assert.ok(reKeys.length > 0, `the ${ROLE}:* exit keys stay: ${reKeys.join(", ")}`);
});

// ================================================================== S3

test("S3 — A former release closing state no longer frees the lease", async () => {
  const A = "e615-s3-a";
  const B = "e615-s3-b";

  // Feature A left in the former release closing state, fresh: the lease is held.
  const closeWs = mkWs("e615-s3-close-");
  await seed(closeWs, { feature: A, agent: ROLE, status: "In_Progress", nextRole: "pm", notes: ["Released v1.2.3"], fresh: true });
  const r1 = await upd(closeWs, { active_feature: B, status: "In_Progress", agent_id: "pm", pending_notes: ["pm: feature B"] }, { fresh: true });
  assert.ok(rejected(r1), `pm's write for ${B} over a fresh release closing state is rejected: ${text(r1)}`);
  assert.match(text(r1), /FEATURE_LEASE_HELD/, text(r1));
  assert.equal(state(closeWs).active_feature, A, "no state written");

  // Feature A at the judge's PASS, fresh: PASS still releases the lease.
  const passWs = mkWs("e615-s3-pass-");
  await seed(passWs, { feature: A, agent: "code-reviewer", status: "PASS", fresh: true });
  const r2 = await upd(passWs, { active_feature: B, status: "In_Progress", agent_id: "pm", pending_notes: ["pm: feature B"] }, { fresh: true });
  assert.ok(!rejected(r2), `pm's write for ${B} after the judge's PASS is accepted: ${text(r2)}`);
  assert.equal(state(passWs).active_feature, B, "feature B started");
});

// ================================================================== S4

test("S4 — The metrics record is written at the judge's PASS", async () => {
  const F = "e615s4-feat";
  const ID = "T-E615S4-01";
  const ws = mkWs("e615-s4-");
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ name: "x", version: "9.9.1" }));
  fs.writeFileSync(path.join(ws, "tasks.md"), `- [x] ${ID} qa (done)\n`);
  await seed(ws, { feature: F, agent: "code-reviewer", status: "In_Progress", notes: ["code-reviewer: claiming review"] });
  writeReviewReports(ws, [ID]);

  const metricsFile = resolveCurrentLanePaths(ws).metricsPath;
  const read = () =>
    fs.existsSync(metricsFile)
      ? fs.readFileSync(metricsFile, "utf-8").split("\n").filter((l) => l.trim() !== "").map((l) => JSON.parse(l))
      : [];
  assert.deepEqual(read(), [], "no metrics line before the PASS");

  const r = await upd(ws, {
    active_feature: F, status: "PASS", agent_id: "code-reviewer", completed_tasks: [ID],
    qa_review: "ok", pending_notes: ["code-reviewer: PASS"],
  });
  assert.ok(!rejected(r), `the judge's PASS is accepted: ${text(r)}`);

  const lines = read().filter((l) => l.feature === F);
  assert.equal(lines.length, 1, `one metrics line for ${F}: ${JSON.stringify(read())}`);
  assert.equal(lines[0].version, "9.9.1", "version is the package.json version at emit time");
  assert.ok(!("released_version" in lines[0]), `no released_version key: ${JSON.stringify(lines[0])}`);

  // tw_gate_stats over that line and an older line carrying released_version.
  fs.appendFileSync(
    metricsFile,
    JSON.stringify({ ts: "2026-01-01T00:00:00.000Z", feature: "e615s4-old", tickets: 1, review_rounds: 0, hops: 3, one_pass: true, released_version: "1.0.0" }) + "\n",
  );
  const gs = TOOL_REGISTRY.find((e) => e.name === "tw_gate_stats");
  const out = await gs.run({ workspace_path: ws });
  assert.ok(!out.isError, text(out));
  const report = JSON.parse(text(out));
  const byFeature = Object.fromEntries(report.metrics.per_feature.map((p) => [p.feature, p]));
  assert.equal(byFeature[F]?.version, "9.9.1", `the new line is listed with version 9.9.1: ${JSON.stringify(report.metrics.per_feature)}`);
  assert.equal(byFeature["e615s4-old"]?.version, "1.0.0", "the older line's released_version is read as its version");
});

// ================================================================== S5

// E616 re-pin (docs/tickets/E616.md S2, R3): the doc-writer exemption is gone too, so no row is exempt.
test("S5 — No role row is exempt from the open-task check", async () => {
  const F = "e900-x";
  const ws = mkWs("e615-s5-");
  // A feature lane: branch feat/e900-x, lane ledger .current/e900/tasks.md (the open-task gate is armed).
  fs.mkdirSync(path.join(ws, ".git"));
  fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/e900-x\n");
  const ledger = path.join(ws, ".current", "e900", "tasks.md");
  fs.mkdirSync(path.dirname(ledger), { recursive: true });
  fs.writeFileSync(
    ledger,
    [
      "<!-- schema_version: 2 -->",
      "# Tasks",
      "",
      "## Active",
      "",
      "- [ ] T-1 [P0] qa (first)",
      "- [ ] T-2 [P2] release-engineer: bump the version",
      "- [ ] T-3 [P2] doc-writer: update the README",
      "",
    ].join("\n"),
  );
  await seed(ws, { feature: F, agent: "code-reviewer", status: "In_Progress", notes: ["code-reviewer: claiming review"] });
  writeReviewReports(ws, ["T-1"]);
  const r = await upd(ws, {
    active_feature: F, status: "PASS", agent_id: "code-reviewer", completed_tasks: ["T-1"],
    qa_review: "ok", pending_notes: ["code-reviewer: PASS"],
  });
  assert.ok(rejected(r), `the PASS is rejected: ${text(r)}`);
  assert.ok(text(r).includes("PASS_TASKS_INCOMPLETE: T-2, T-3."), `the open-task check names the release-engineer and doc-writer rows: ${text(r)}`);
  assert.notEqual(state(ws).status, "PASS", "no state written");
});

// ================================================================== S6

// The only senses of "release" a role SOP or coordinator fragment may still use: a lock or lease being released.
// Each is removed from a line before the line is checked for the word.
const UNRELATED_RELEASE_SENSES = [
  /\b(?:lease|lock)s?\b[^.;]{0,40}\breleas(?:e|ed|es|ing)\b/gi,
  /\breleas(?:e|ed|es|ing)\b[^.;]{0,20}\b(?:lease|lock)s?\b/gi,
];

const SCOPE_SENTENCE =
  "This list governs the git operations an agc role performs. A skill or procedure the human defines, run in a " +
  "session that is not acting as an agc role, follows its own rules for git.";

test("S6 — The Constitution and the content no longer mention releasing", () => {
  // content/ and templates/: no release-engineer, git tag or release/*.
  const hits = [];
  for (const rel of [...walk("content"), ...walk("templates")]) {
    fs.readFileSync(path.join(ROOT, rel), "utf-8").split("\n").forEach((line, i) => {
      for (const token of [ROLE, "git tag", "release/*"]) {
        if (line.includes(token)) hits.push(`${rel}:${i + 1}: [${token}] ${line.slice(0, 160)}`);
      }
    });
  }
  assert.deepEqual(hits, [], `no release-engineer / git tag / release/* in content or templates:\n${hits.join("\n")}`);

  // Role SOPs and coordinator fragments: the word "release" only in the unrelated senses listed above.
  const sopHits = [];
  for (const rel of walk("content").filter((f) => /^content\/(?:skill|coord)-[^/]+\.md$/.test(f))) {
    fs.readFileSync(path.join(ROOT, rel), "utf-8").split("\n").forEach((line, i) => {
      let rest = line;
      for (const re of UNRELATED_RELEASE_SENSES) rest = rest.replace(re, "");
      if (/releas/i.test(rest)) sopHits.push(`${rel}:${i + 1}: ${line.slice(0, 160)}`);
    });
  }
  assert.deepEqual(sopHits, [], `no role SOP or coordinator fragment mentions releasing:\n${sopHits.join("\n")}`);

  // The composed constitution, every arm: no release tokens, and §6 Sanctioned git operations opens with the scope sentence.
  for (const chain of [false, true]) {
    for (const design of [false, true]) {
      const composed = composeConstitution({ chain, design });
      for (const token of [ROLE, "git tag", "release/*"]) {
        assert.ok(!composed.includes(token), `chain=${chain} design=${design}: the composed constitution holds no ${token}`);
      }
      const line = composed.split("\n").find((l) => l.startsWith("- **Sanctioned git operations (ALL roles)**:"));
      assert.ok(line, `chain=${chain} design=${design}: the Sanctioned git operations bullet is composed`);
      assert.ok(
        line.startsWith(`- **Sanctioned git operations (ALL roles)**: ${SCOPE_SENTENCE} `),
        `chain=${chain} design=${design}: §6 opens with the scope sentence: ${line.slice(0, 300)}`,
      );
      assert.ok(
        composed.includes("One namespace sits beside it: the coordinator, limited to `docs/*`, shares"),
        `chain=${chain} design=${design}: the namespace sentence names only the coordinator`,
      );
    }
  }
});
