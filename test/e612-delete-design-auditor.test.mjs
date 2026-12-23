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
const { GATE_REGISTRY, ALL_GATE_CODES } = await imp("dist/gates/registry.js");
const { UPDATE_STATE_GATE_PIPELINE } = await imp("dist/tools/handoff-orchestrator.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { writeHandoffState } = await imp("dist/tools/handoff.js");
const { markStateRead, resetSession } = await imp("dist/guards/session.js");

const ROLE = "design-auditor";
const DELETED_CODES = ["SOURCE_CREDIBILITY_UNVERIFIED", "BASELINE_MANIFEST_MISSING", "BASELINE_PROVENANCE_INCOMPLETE"];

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
const put = (ws, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(ws, rel)), { recursive: true });
  fs.writeFileSync(path.join(ws, rel), body);
};

const UPD = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const ADD = TOOL_REGISTRY.find((e) => e.name === "tw_add_task");
const text = (r) => r?.content?.[0]?.text ?? "";
const rejected = (r) => Boolean(r?.isError) || text(r).startsWith("⛔");
const state = (ws) => new FileHandoffStorage().parse(ws);

async function seed(ws, feature, agent, status, opts = {}) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: feature, status, completedTasks: [], pendingNotes: ["seed"],
    lastAgent: agent, ...opts,
  });
  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
}
async function upd(ws, args) {
  setActiveStorage(new FileHandoffStorage());
  forceSeedStampIfExists(ws);
  resetSession(ws);
  markStateRead(ws);
  try {
    return await UPD.run({ workspace_path: ws, completed_tasks: [], pending_notes: [], ...args });
  } catch (err) {
    return { isError: true, content: [{ type: "text", text: `⛔ ${err.message}` }] };
  }
}
async function addTask(ws, id) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  return ADD.run({ workspace_path: ws, task_id: id, description: `task ${id}` });
}
function envelope(r) {
  const t = text(r);
  const i = t.indexOf("{");
  assert.ok(i >= 0, `rejection carries a JSON envelope: ${t}`);
  return JSON.parse(t.slice(i));
}

function walk(rel) {
  const abs = path.join(ROOT, rel);
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((d) => {
    const child = path.posix.join(rel, d.name);
    return d.isDirectory() ? walk(child) : [child];
  });
}

test("S1 — design-auditor is gone from the served surface", async () => {
  const prompts = PROMPT_REGISTRY.map((p) => p.name);
  assert.ok(!prompts.includes(ROLE), `prompt list holds no ${ROLE}: ${prompts.join(", ")}`);
  assert.ok(!PROMPT_REGISTRY.some((p) => p.skillFile === "skill-design-auditor.md"), "no prompt loads the deleted SOP");

  const sw = TOOL_REGISTRY.find((e) => e.name === "tw_switch_role");
  const roleEnum = sw.inputSchema.properties.role.enum;
  assert.ok(!roleEnum.includes(ROLE), `tw_switch_role role enum holds no ${ROLE}: ${roleEnum.join(", ")}`);
  const ws = mkWs("e612-s1-");
  let swResult;
  try {
    swResult = await sw.run({ workspace_path: ws, role: ROLE });
  } catch (err) {
    swResult = { isError: true, content: [{ type: "text", text: err.message }] };
  }
  assert.ok(swResult.isError, `tw_switch_role(${ROLE}) is refused at the tool boundary: ${text(swResult)}`);

  const props = UPD.inputSchema.properties;
  assert.ok(!props.next_role.enum.includes(ROLE), `next_role enum holds no ${ROLE}`);
  assert.ok(!Object.keys(props.dispatch_pins.properties).includes(ROLE), `dispatch_pins properties hold no ${ROLE}`);
  const pinWs = mkWs("e612-s1-pins-");
  await seed(pinWs, "e612-s1-feat", "pm", "In_Progress");
  const pinned = await upd(pinWs, {
    active_feature: "e612-s1-feat", status: "In_Progress", agent_id: "pm", dispatch_pins: { [ROLE]: "opus" },
  });
  assert.ok(rejected(pinned), `a dispatch_pins key ${ROLE} is refused: ${text(pinned)}`);
  const routed = await upd(pinWs, { active_feature: "e612-s1-feat", status: "In_Progress", agent_id: "pm", next_role: ROLE });
  assert.ok(rejected(routed), `next_role ${ROLE} is refused: ${text(routed)}`);

  assert.ok(!PIN_ROLES.includes(ROLE), `PIN_ROLES holds no ${ROLE}: ${PIN_ROLES.join(", ")}`);

  const templates = walk("templates");
  for (const rel of templates) {
    assert.ok(!rel.includes(ROLE), `no template file named for ${ROLE}: ${rel}`);
    assert.ok(!fs.readFileSync(path.join(ROOT, rel), "utf-8").includes(ROLE), `${rel} does not name ${ROLE}`);
  }

  for (const rel of ["content/skill-design-auditor.md", "prompts/design-auditor.ts", "templates/claude-code-agents/design-auditor.md"]) {
    assert.ok(!fs.existsSync(path.join(ROOT, rel)), `${rel} does not exist`);
  }
});

test("S2 — An old handoff left by design-auditor can still move on", async () => {
  const F = "e612-s2-feat";
  for (const status of ["In_Progress", "Blocked"]) {
    const pmWs = mkWs("e612-s2-pm-");
    await seed(pmWs, F, ROLE, status, status === "Blocked" ? { blockingReason: "old design-auditor stop" } : {});
    const pm = await upd(pmWs, { active_feature: F, status: "In_Progress", agent_id: "pm", pending_notes: ["pm: taking over"] });
    assert.ok(!rejected(pm), `pm write from ${ROLE}:${status} is accepted: ${text(pm)}`);
    assert.equal(state(pmWs).last_agent, "pm");
    assert.equal(state(pmWs).status, "In_Progress");

    const qaWs = mkWs("e612-s2-qa-");
    await seed(qaWs, F, ROLE, status, status === "Blocked" ? { blockingReason: "old design-auditor stop" } : {});
    const qa = await upd(qaWs, { active_feature: F, status: "In_Progress", agent_id: "qa-engineer" });
    assert.ok(rejected(qa), `qa-engineer write from ${ROLE}:${status} is rejected: ${text(qa)}`);
    assert.match(text(qa), /TRANSITION_REJECTED/);
    assert.deepEqual(envelope(qa).allowed, [{ new_agent: "pm", new_status: "In_Progress" }],
      `${ROLE}:${status} allows only (pm, In_Progress): ${text(qa)}`);
    assert.equal(state(qaWs).last_agent, ROLE, "no state written");

    const selfWs = mkWs("e612-s2-self-");
    await seed(selfWs, F, ROLE, status, status === "Blocked" ? { blockingReason: "old design-auditor stop" } : {});
    const self = await upd(selfWs, {
      active_feature: F, status: status === "Blocked" ? "In_Progress" : "Blocked", agent_id: ROLE,
      ...(status === "Blocked" ? {} : { blocking_reason: "x" }),
    });
    assert.ok(rejected(self), `agent_id ${ROLE} from its own key is rejected: ${text(self)}`);
    assert.match(text(self), /AGENT_ID_REQUIRED/);
  }

  for (const [agent, status] of [[null, null], ["pm", "In_Progress"], ["code-reviewer", "PASS"]]) {
    const ws = mkWs("e612-s2-id-");
    if (agent !== null) await seed(ws, F, agent, status);
    const r = await upd(ws, { active_feature: F, status: "In_Progress", agent_id: ROLE });
    assert.ok(rejected(r), `agent_id ${ROLE} from ${agent}:${status} is rejected: ${text(r)}`);
    assert.match(text(r), /AGENT_ID_REQUIRED/, `from ${agent}:${status}`);
  }
});

const S3_DESIGN = (feature) => `# design/${feature}

## Mode

figma

## Visual Baselines

| surface id | source node | baseline path | impl path | viewport | route | canonical state | compare region | notes |
|---|---|---|---|---|---|---|---|---|
| settings.language | node:1:100 | design/baselines/language.png | screenshots/language.png | 1920x1080 | /settings/language | selected: English | 0,0,400,300 | threshold 0.5% |

## Visual Structural Assertions

| assertion id | surface | required element/state | source node/token |
|---|---|---|---|
| focus.bar | settings.language | selected row shows the #3C5AAA bar | node:1:101 |
`;

const JUDGE_REPORT =
  "# QA review — T-1\n\n## Expected-Red Diff\n\nclean (1/1 manifest entries confirmed red, now green — built)\n\n" +
  "## AC Execution Log\n\nAC1: `node --test x` exit 0 pass\n\n" +
  "## 2026-11-20T00:00:00.000Z — PASS — by code-reviewer\n\nvisual verdict recorded; every AC green\n";

test("S3 — The baseline-selection gates are gone and the visual gates still fire", async () => {
  const F = "e612-s3-feat";

  const hopWs = mkWs("e612-s3-hop-");
  put(hopWs, `design/${F}.md`, S3_DESIGN(F));
  await seed(hopWs, F, "pm", "In_Progress", { cutApproved: true, scopeDecision: "single-feature" });
  const hop = await upd(hopWs, {
    active_feature: F, status: "In_Progress", agent_id: "qa-engineer", pending_notes: ["qa-engineer: writing tests"],
  });
  assert.ok(!text(hop).includes("SOURCE_CREDIBILITY_UNVERIFIED"), `build hop names no source-credibility code: ${text(hop)}`);
  assert.ok(!rejected(hop), `build hop is accepted: ${text(hop)}`);
  assert.equal(state(hopWs).last_agent, "qa-engineer");

  const passWs = mkWs("e612-s3-pass-");
  await seed(passWs, F, "code-reviewer", "In_Progress", { cutApproved: true });
  await addTask(passWs, "T-1");
  put(passWs, `design/${F}.md`, S3_DESIGN(F));
  put(passWs, `qa_reports/expected-red_${F}.txt`, "# scenario test\ntest/x.test.mjs | AC1: red\n");
  put(passWs, `specs/${F}.md`, "# spec\n\n## Acceptance Criteria\n\n- **AC1** thing\n  proof: `node --test x`\n");
  put(passWs, "qa_reports/review_T-1.md", JUDGE_REPORT);
  put(passWs, "review_reports/review_T-1.md", "# Code review — T-1\n\nVerdict: APPROVED\n");
  const pass = await upd(passWs, {
    active_feature: F, status: "PASS", agent_id: "code-reviewer", completed_tasks: ["T-1"], review_verdict: "APPROVED",
  });
  assert.ok(rejected(pass), `PASS without the visual report is rejected: ${text(pass)}`);
  assert.match(text(pass), /VISUAL_EVIDENCE_MISSING/);
  assert.ok(text(pass).includes(path.join(passWs, "qa_reports", "visual_T-1.md")), `names the expected file: ${text(pass)}`);
  assert.equal(state(passWs).status, "In_Progress", "no state written");

  const codes = GATE_REGISTRY.map((g) => g.errorCode);
  for (const c of DELETED_CODES) {
    assert.ok(!codes.includes(c), `GATE_REGISTRY holds no ${c}`);
    assert.ok(!ALL_GATE_CODES.includes(c), `ALL_GATE_CODES holds no ${c}`);
    assert.ok(!UPDATE_STATE_GATE_PIPELINE.some((s) => s.name === c || s.codes.includes(c)), `no pipeline step emits ${c}`);
  }
});

test("S4 — Content and templates no longer name the role", () => {
  const hits = [];
  for (const rel of [...walk("content"), ...walk("templates")]) {
    const lines = fs.readFileSync(path.join(ROOT, rel), "utf-8").split("\n");
    lines.forEach((line, i) => {
      if (/design-auditor|pass_budget/i.test(line)) hits.push({ rel, line });
    });
  }
  assert.equal(hits.length, 2, `exactly two hits:\n${hits.map((h) => `${h.rel}: ${h.line}`).join("\n")}`);
  for (const h of hits) assert.equal(h.rel, "content/constitution-rationale.md", `${h.rel}: ${h.line}`);
  assert.ok(hits.some((h) => h.line.includes("the coordinator absorbed the design-auditor, sr-engineer, and qa roles inline")),
    "the inline-absorption story stays");
  assert.ok(hits.some((h) => h.line.includes("but the design-auditor hit limits and")), "the Figma-source story stays");
});
