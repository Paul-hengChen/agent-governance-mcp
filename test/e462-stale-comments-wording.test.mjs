// Coded by @qa-engineer
// Tests for specs/e462-stale-comments-wording.md (tickets E462 (1)-(7) and E461 (3)):
// the resume_of normalisation, the judge-report directory in the completion-evidence message, the new judge
// report heading, the unknown design mode reported as written with its `no-design` hint, the design-mode
// mutation guards and the spec-workshop step 4 / step 5 wording.
// Every test title starts with its AC id and a space (`AC1 ...`), so `--test-name-pattern "^AC<n> "` selects
// exactly that AC. Strings are the spec's Copy / Strings rows, verbatim.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf-8");
const imp = (...p) => import(path.join(ROOT, ...p));

// E612 re-pin (docs/tickets/E612.md change 3): checkSourceCredibility is deleted with its gate, so the mode is
// read from hasDesignModeRequiringVisual alone.
const { hasDesignModeRequiringVisual } = await imp("dist", "gates", "visual.js");
const { writeHandoffState } = await imp("dist", "tools", "handoff.js");
const { markStateRead, resetSession } = await imp("dist", "guards", "session.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist", "tools", "storage.js");
const { handleUpdateState } = await imp("dist", "tools", "handoff-orchestrator.js");
const { resolveCurrentLanePaths } = await imp("dist", "tools", "lane-paths.js");
const { resolveJudgeReport } = await imp("dist", "tools", "evidence-file.js");
const { recordReviewInFile, hasPassEvidenceInFile } = await imp("dist", "gates", "qa-review.js");
const { hasEvidenceAnywhere } = await imp("dist", "tools", "evidence-lookup.js");
const { checkLaneEvidence } = await imp("dist", "tools", "lane-status.js");
const { EVIDENCE_SCHEMA_CURRENT } = await imp("dist", "gates", "evidence-schema.js");
const { gate } = await imp("dist", "gates", "registry.js");
const { forceSeedStamp } = await import("./e148-seed-stamp.mjs");

// ---------------------------------------------------------------------------
// Copy / Strings (spec table), verbatim
// ---------------------------------------------------------------------------

const COPY = {
  evidenceCovers: (dir) => `(or an existing report in ${dir} covering the id via a covers: line). `,
  reportHeading: (id) => `# Review — ${id}`,
  unknownModeNote: (mode) => `"${mode}" is not a known design mode; write ` + "`no-design`" + ` if there is no design source. `,
  swReopen: "When an answer shows an earlier ruling should change, reopen that question in the next batch.",
  // E622 re-pin (docs/tickets/E622.md change 4): sw.done as that ticket extends it (design references, design file).
  swDone:
    "the work is ready to cut when every scenario has one verification, every device-or-person scenario is marked, every conflict between sources has a ruling, no " +
    "`needs prototype`" +
    " question is open, every design reference has been fetched and exported or ruled ignorable by the human, and, when the work has a design source, the design file is written and every row of its `## Visual Baselines` traces to a ruling.",
};

// Text the ticket replaces (from the cut base), used for "gone" checks.
const OLD = {
  reopen: "When an answer shows an earlier ruling should change, reopen that question in the next batch; its new ruling names the one it replaces.",
  ruling: "Write each ruling to the record the moment it is made, with its date; a ruling that replaces an earlier one names the one it replaces.",
  evidenceCovers: "(or an existing qa_reports/ report covering the id via a covers: line). ",
  reportHeadingPrefix: "# QA review — ",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const lines = (t) => t.split("\n");
const text = (r) => r?.content?.[0]?.text ?? "";

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs(prefix = "e462-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}
function put(ws, rel, body) {
  const p = path.join(ws, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, body);
  return p;
}

// Seed a file-mode handoff as `agent:status` for `feature`, then mark it read so the next write is fresh.
async function seed(ws, feature, agent, status = "In_Progress", completedTasks = []) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: feature,
    status,
    completedTasks,
    pendingNotes: [`${agent}: seeded`],
    lastAgent: agent,
  });
  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
}
const handoffText = (ws) => fs.readFileSync(resolveCurrentLanePaths(ws).handoffPath, "utf-8");
const frontmatter = (ws) => {
  const m = /^---\n([\s\S]*?)\n---/.exec(handoffText(ws));
  assert.ok(m, "handoff has a frontmatter block");
  return m[1];
};

// The design-mode reader. AC4 asked for the same reported value from both readers; E612 deleted
// checkSourceCredibility, so hasDesignModeRequiringVisual is the only one left.
function modeOf(designBody) {
  const ws = mkWs("e462-mode-");
  const feature = "e462-mode";
  put(ws, path.join("design", `${feature}.md`), designBody);
  return hasDesignModeRequiringVisual(ws, feature);
}

// A judge PASS on `feature` whose design file is `designBody`; returns the rejection text.
async function judgePass(designBody, { feature = "e462-vis", withEvidence = false } = {}) {
  const ws = mkWs("e462-vis-");
  put(ws, path.join("design", `${feature}.md`), designBody);
  if (withEvidence) put(ws, path.join("qa_reports", "visual_T-E462-V.md"), "# visual\n\nVerdict: PASS\n");
  await seed(ws, feature, "code-reviewer");
  const r = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "PASS",
    agent_id: "code-reviewer",
    completed_tasks: ["T-E462-V"],
    review_task_ids: ["T-E462-V"],
    pending_notes: ["code-reviewer: PASS"],
    qa_review: "Looks good.",
  });
  assert.ok(r.isError, `the PASS must be rejected; got: ${text(r)}`);
  return text(r);
}

// ---------------------------------------------------------------------------
// AC2 — resume_of normalised once
// ---------------------------------------------------------------------------

test("AC2 both consumers read parsed.resume_of", () => {
  // WHY: one normalisation at the handler entry keeps the two consumers from drifting apart.
  const src = read("tools", "handoff-orchestrator.ts");
  assert.match(src, /next_resume_of:\s*parsed\.resume_of\s*[,\n}]/, "validateTransition input reads parsed.resume_of");
  assert.match(src, /resumeOf:\s*parsed\.resume_of\s*[,\n}]/, "handoff write option reads parsed.resume_of");
});

test("AC2 a non-code-reviewer resume_of on pm -> code-reviewer:In_Progress is rejected exactly as an absent one", async () => {
  // WHY: only code-reviewer resumes (v5); a stale or empty value must not open the edge nor change the hint.
  for (const value of ["qa-engineer", "sr-engineer", ""]) {
    const ws = mkWs("e462-ac2a-");
    await seed(ws, "e462-resume", "pm");
    const before = handoffText(ws);
    const r = await handleUpdateState({
      workspace_path: ws,
      active_feature: "e462-resume",
      status: "In_Progress",
      agent_id: "code-reviewer",
      pending_notes: ["code-reviewer: resuming"],
      resume_of: value,
    });
    assert.ok(r.isError, `resume_of ${JSON.stringify(value)} must be rejected; got: ${text(r)}`);
    assert.match(text(r), /TRANSITION_REJECTED/);
    assert.ok(text(r).includes("received resume_of: absent."), `hint ends with absent for ${JSON.stringify(value)}: ${text(r)}`);
    assert.equal(handoffText(ws), before, "a rejected write leaves the handoff untouched");
  }
});

test("AC2 a stale resume_of on an edge legal without it lands and is not persisted", async () => {
  // WHY: the normalised value is undefined, so nothing about the stale value reaches the handoff file.
  const ws = mkWs("e462-ac2b-");
  await seed(ws, "e462-resume", "sr-engineer");
  const r = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e462-resume",
    status: "In_Progress",
    agent_id: "sr-engineer",
    pending_notes: ["sr-engineer: still building"],
    resume_of: "qa-engineer",
  });
  assert.ok(!r.isError, `sr-engineer self-loop must land; got: ${text(r)}`);
  assert.doesNotMatch(frontmatter(ws), /^resume_of:/m, "no resume_of key on disk");
});

test("AC2 resume_of code-reviewer still opens pm -> code-reviewer:In_Progress and is persisted", async () => {
  // WHY: the Amend-Resume edge is unchanged behaviour.
  const ws = mkWs("e462-ac2c-");
  await seed(ws, "e462-resume", "pm");
  const r = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e462-resume",
    status: "In_Progress",
    agent_id: "code-reviewer",
    pending_notes: ["code-reviewer: resuming"],
    resume_of: "code-reviewer",
  });
  assert.ok(!r.isError, `resume must be accepted; got: ${text(r)}`);
  assert.match(frontmatter(ws), /^resume_of:\s*"?code-reviewer"?\s*$/m, "handoff carries resume_of: code-reviewer");
});

// ---------------------------------------------------------------------------
// AC3 — judge-report directory and report heading
// ---------------------------------------------------------------------------

test("AC3 QA_COMPLETION_EVIDENCE_MISSING names the judge report directory from resolveJudgeReport", async () => {
  // WHY: the message must name the directory the server actually reads, so it stays right if that moves.
  const ws = mkWs("e462-ac3a-");
  await seed(ws, "e462-ev", "sr-engineer");
  const r = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e462-ev",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: ["T-E462-E"],
    pending_notes: ["code-reviewer: reviewing"],
  });
  const t = text(r);
  assert.ok(r.isError, `must be rejected; got: ${t}`);
  assert.match(t, /QA_COMPLETION_EVIDENCE_MISSING/);
  const dir = resolveJudgeReport(ws).dir;
  assert.ok(path.isAbsolute(dir), "the judge report dir is absolute");
  assert.ok(t.includes(COPY.evidenceCovers(dir)), `message carries e462.evidence-covers with ${dir}: ${t}`);
  assert.ok(!t.includes("qa_reports/ report covering"), "the hard-coded qa_reports/ wording is gone");
});

test("AC3 a new judge report starts with `# Review — <id>`, then the unchanged auto-append marker and verdict section", async () => {
  // WHY: the evidence file is the judge's record, so its title is not QA's; everything a reader keys on is unchanged.
  for (const [status, extra] of [
    ["PASS", {}],
    ["FAIL", { review_verdict: "CHANGES_REQUESTED", blocking_reason: "AC2 red" }],
  ]) {
    const ws = mkWs("e462-ac3b-");
    const id = `T-E462-${status}`;
    await seed(ws, "e462-head", "code-reviewer");
    put(ws, path.join("review_reports", `review_${id}.md`), "# Code review\n\nVerdict: APPROVED\n");
    const r = await handleUpdateState({
      workspace_path: ws,
      active_feature: "e462-head",
      status,
      agent_id: "code-reviewer",
      completed_tasks: status === "PASS" ? [id] : [],
      review_task_ids: [id],
      pending_notes: [`code-reviewer: ${status}`],
      qa_review: "Notes.",
      ...extra,
    });
    assert.ok(!r.isError, `${status} write must land; got: ${text(r)}`);
    const got = fs.readFileSync(path.join(resolveJudgeReport(ws).dir, `review_${id}.md`), "utf-8");
    const want = new RegExp(
      `^${COPY.reportHeading(id)}\\n\\n<!-- Auto-appended by tw_update_state\\(qa_review=\\.\\.\\.\\)\\. -->\\n\\n` +
        `## \\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d\\.\\d{3}Z — ${status} — by code-reviewer\\n`,
    );
    assert.match(got, want, `${status}: heading, marker, verdict section`);
    assert.ok(!got.startsWith(OLD.reportHeadingPrefix), `${status}: no new report starts with the old heading`);
  }
  // The public record function writes the same heading.
  const ws = mkWs("e462-ac3b2-");
  await recordReviewInFile(ws, ["T-E462-R"], "PASS", "code-reviewer", "ok");
  const body = fs.readFileSync(path.join(resolveJudgeReport(ws).dir, "review_T-E462-R.md"), "utf-8");
  assert.ok(body.startsWith(`${COPY.reportHeading("T-E462-R")}\n\n`), "recordReviewInFile writes e462.report-heading");
});

test("AC3 an old-heading report with a server PASS section still credits the id, and a later append adds no second heading", async () => {
  // WHY: readers key on the verdict heading, never the H1, so reports written before the retitle stay valid.
  const ws = mkWs("e462-ac3c-");
  const id = "T-E462-OLD";
  const feature = "e462-old";
  const oldReport =
    `# QA review — ${id}\n\n<!-- Auto-appended by tw_update_state(qa_review=...). -->\n\n` +
    `## 2026-11-20T10:00:00.000Z — PASS — by code-reviewer\n\nVerified.\n\n`;
  const file = put(ws, path.join("qa_reports", `review_${id}.md`), oldReport);
  assert.deepEqual(hasPassEvidenceInFile(ws, [id]).present, [id], "PASS gate predicate credits it");
  assert.ok(hasEvidenceAnywhere(ws, [id]).has(id), "drift evidence credits it");
  assert.deepEqual(checkLaneEvidence(ws, feature, [id]).evidenceIds, [id], "lane-status credits it");

  // The real PASS gate, on a write that carries no qa_review of its own.
  await seed(ws, feature, "code-reviewer");
  put(ws, path.join("review_reports", `review_${id}.md`), "# Code review\n\nVerdict: APPROVED\n");
  const r = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "PASS",
    agent_id: "code-reviewer",
    completed_tasks: [id],
    review_task_ids: [id],
    pending_notes: ["code-reviewer: PASS"],
  });
  assert.ok(!r.isError, `PASS on the old-heading report must land; got: ${text(r)}`);

  await recordReviewInFile(ws, [id], "FAIL", "code-reviewer", "second round");
  const after = fs.readFileSync(file, "utf-8");
  assert.ok(after.startsWith(oldReport), "the old report text is kept as is");
  assert.equal(lines(after).filter((l) => /^# /.test(l)).length, 1, "still exactly one `# ` heading");
});

test("AC3 EVIDENCE_SCHEMA_CURRENT is not bumped by the retitle (4 since E556)", () => {
  // WHY: the H1 is not an evidence heading, so the retitle needs no evidence-schema bump.
  // E556 re-pin: E556 moved the pin 3 -> 4 for its judge-report field rules, not for the retitle.
  assert.equal(EVIDENCE_SCHEMA_CURRENT, 4);
});

// ---------------------------------------------------------------------------
// AC4 — unknown design mode reported as written, with the `no-design` hint
// ---------------------------------------------------------------------------

test("AC4 an unknown declared mode is reported as written (case kept, not cut at `/`) and arms", () => {
  // WHY: `mode: N/A` reported as `n` hides what the adopter wrote; showing it lets them fix the file in one step.
  // Human ruling 2026-11-25: none / n/a / tbd stay unknown and arm.
  for (const [decl, want] of [
    ["mode: N/A", "N/A"],
    ["mode: n/a", "n/a"],
    ["mode: none", "none"],
    ["mode: TBD", "TBD"],
    ["mode: `N/A`", "N/A"],
    ["mode: tbd.", "tbd"],
  ]) {
    const r = modeOf(`# design\n\n${decl}\n`);
    assert.equal(r.mode, want, `${decl} -> ${want}`);
    assert.equal(r.required, true, `${decl} arms`);
  }
});

test("AC4 only no-design disarms; known modes are still lowercased", () => {
  // WHY: the report change must not move any arming decision or the known-mode spelling.
  for (const [decl, want, required] of [
    ["mode: no-design", "no-design", false],
    ["mode: no-design-yet", "no-design", false],
    ["mode: Figma", "figma", true],
    ["mode: figma-export", "figma", true],
  ]) {
    const r = modeOf(`# design\n\n${decl}\n`);
    assert.equal(r.mode, want, `${decl} -> ${want}`);
    assert.equal(r.required, required, `${decl} required=${required}`);
  }
});

test("AC4 the reported value is the first word only and a very long word is cut to 40 characters plus `…`", () => {
  // WHY: the value is echoed into an error message; markup after the word and unbounded input must not ride along.
  assert.equal(modeOf("mode: mockup <script>alert(1)</script>\n").mode, "mockup");
  for (const [decl, want] of [
    ["mode: Mock*up", "Mock"],
    ['mode: "Draft"', "Draft"],
    ["mode: (Draft)", "Draft"],
    ["mode: [Draft]", "Draft"],
    ["mode: Draft_v1", "Draft"],
    ["mode: Draft'x", "Draft"],
    ["mode: Draft<x>", "Draft"],
    ["mode: Draft;", "Draft"],
    ["mode: Draft:", "Draft"],
    ["mode: Draft,", "Draft"],
  ]) {
    assert.equal(modeOf(`${decl}\n`).mode, want, `${decl} -> ${want}`);
  }
  const huge = "Ab".repeat(50_000);
  const r = modeOf(`mode: ${huge}\n`);
  assert.equal(r.mode, `${huge.slice(0, 40)}\u2026`, "100 000 characters cut to 40 + …, case kept");
  assert.equal(r.required, true);
});

test("AC4 VISUAL_BASELINES_REQUIRED reports mode=N/A and the no-design note before the static hint", async () => {
  // WHY: the rejection shows what the adopter wrote and tells them the one-word fix.
  const t = await judgePass("# design\n\nmode: N/A\n");
  assert.match(t, /VISUAL_BASELINES_REQUIRED/);
  assert.ok(t.includes("(mode=N/A, at "), `reports the raw value: ${t}`);
  assert.ok(
    t.includes(`but ## Visual Baselines is absent. ${COPY.unknownModeNote("N/A")}${gate("VISUAL_BASELINES_REQUIRED").hintStatic}`),
    `e462.unknown-mode-note sits between "is absent. " and the static hint: ${t}`,
  );
});

test("AC4 VISUAL_ASSERTIONS_REQUIRED carries the same note after `Assertions is absent. `", async () => {
  const t = await judgePass("# design\n\nmode: N/A\n\n## Visual Baselines\n\n| surface | file |\n|---|---|\n| home | home.png |\n", {
    withEvidence: true,
  });
  assert.match(t, /VISUAL_ASSERTIONS_REQUIRED/, `reaches the assertions check: ${t}`);
  assert.ok(t.includes("(mode=N/A, at "), `reports the raw value: ${t}`);
  assert.ok(
    t.includes(`Assertions is absent. ${COPY.unknownModeNote("N/A")}${gate("VISUAL_ASSERTIONS_REQUIRED").hintStatic}`),
    `e462.unknown-mode-note follows "Assertions is absent. ": ${t}`,
  );
});

test("AC4 a known mode gets no unknown-mode note in either message", async () => {
  // WHY: the hint is for a value the server does not know; a figma design must read as before.
  const t1 = await judgePass("# design\n\nmode: figma\n");
  assert.match(t1, /VISUAL_BASELINES_REQUIRED/);
  assert.ok(t1.includes("(mode=figma, at "));
  assert.ok(!t1.includes("is not a known design mode"), t1);
  const t2 = await judgePass("# design\n\nmode: figma\n\n## Visual Baselines\n\n| surface | file |\n|---|---|\n| home | home.png |\n", {
    withEvidence: true,
  });
  assert.match(t2, /VISUAL_ASSERTIONS_REQUIRED/, `reaches the assertions check: ${t2}`);
  assert.ok(!t2.includes("is not a known design mode"), t2);
});

// ---------------------------------------------------------------------------
// AC5 — design-mode mutation guards (E461 (3)), against the AC4 format
// ---------------------------------------------------------------------------

test("AC5 `prototype-v2` resolves to prototype (prototype stays a known mode)", () => {
  // Mutation guard: with prototype dropped from KNOWN_MODES the result becomes `prototype-v2`.
  assert.equal(modeOf("# design\n\nmode: prototype-v2\n").mode, "prototype");
});

test("AC5 an inline `mode: prototype` wins over an H2 `## Mode` of figma (prototype stays a known mode)", () => {
  // Mutation guard: with prototype dropped from KNOWN_MODES the inline value is unknown and the H2 figma wins.
  assert.equal(modeOf("# design\n\nmode: prototype\n\n## Mode\n\nfigma\n").mode, "prototype");
});

test("AC5 the first unknown token wins: inline mockup over an H2 N/A", () => {
  // Mutation guard: if the last unknown token won, the result would be `N/A`.
  assert.equal(modeOf("# design\n\nmode: mockup\n\n## Mode\n\nN/A\n").mode, "mockup");
});

test("AC5 the first unknown token wins: inline N/A over an H2 mockup", () => {
  // Mutation guard: if the last unknown token won, the result would be `mockup`.
  assert.equal(modeOf("# design\n\nmode: N/A\n\n## Mode\n\nmockup\n").mode, "N/A");
});

// ---------------------------------------------------------------------------
// AC6 — spec-workshop SOP
// ---------------------------------------------------------------------------

const SW = () => read("content", "skill-spec-workshop.md");
const stepLine = (sop, n) => {
  const hits = lines(sop).filter((l) => l.startsWith(`${n}. **`));
  assert.equal(hits.length, 1, `exactly one step ${n} line`);
  return hits[0];
};

test("AC6 step 4 keeps the ruling sentence and states the reopen rule once, as sw.reopen", () => {
  // WHY: the supersede clause already sits in the ruling sentence; saying it twice reads as two rules.
  const s4 = stepLine(SW(), 4);
  assert.ok(s4.includes(OLD.ruling), "the dated/replacing ruling sentence is kept");
  assert.ok(s4.includes(`${OLD.ruling} ${COPY.swReopen} `), "sw.reopen follows the ruling sentence directly");
  assert.ok(!s4.includes(OLD.reopen), "the old reopen sentence is gone");
  assert.equal(s4.split("names the one it replaces").length - 1, 1, "`names the one it replaces` occurs once in step 4");
});

test("AC6 step 5's first sentence is sw.done (no open `needs prototype` question)", () => {
  // WHY: step 4 ends a run with an open `needs prototype` question as not ready to cut; step 5 must agree.
  const s5 = stepLine(SW(), 5);
  assert.ok(s5.startsWith(`5. **Done condition** — ${COPY.swDone} `), `step 5 opens with sw.done: ${s5}`);
});
