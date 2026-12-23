import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as yaml from "js-yaml";
import { fileURLToPath } from "node:url";

import { parseHandoff, writeHandoffState } from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";
import { resolveCurrentLanePaths, resolveLaneLockPath, resolveCurrentLane } from "../dist/tools/lane-paths.js";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

function mkWs(prefix = "e116-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function handoffPath(ws) {
  return resolveCurrentLanePaths(ws).handoffPath;
}

function archiveDir(ws) {
  return path.join(ws, ".current", "archive");
}

function archiveFiles(ws) {
  const dir = archiveDir(ws);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir);
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(match, "archive file must have YAML frontmatter delimited by ---");
  return yaml.load(match[1]);
}

async function write(ws, opts) {
  resetSession();
  markStateRead(ws);
  return writeHandoffState({ workspacePath: ws, completedTasks: [], pendingNotes: [], ...opts });
}

test("AC1 (E591): archive captures the outgoing ledger verbatim on feature change (schema 18: no qa_round or visual_round line)", async () => {
  const ws = mkWs();

  await write(ws, {
    activeFeature: "e116-old",
    status: "In_Progress",
    lastAgent: "sr-engineer",
    completedTasks: ["T-1", "T-2"],
    pendingNotes: ["note-a", "note-b"],
    hopCount: 5,
    reviewRound: 1,
    visualRound: 3,
  });

  const preBytes = fs.readFileSync(handoffPath(ws));
  const preState = parseHandoff(ws);
  assert.equal(preState.active_feature, "e116-old", "sanity: pre-write state is on the old feature");
  assert.equal(preState.hop_count, 5, "sanity: hop_count was set to 5 before the feature change");

  await write(ws, {
    activeFeature: "e116-new",
    status: "In_Progress",
    lastAgent: "pm",
  });

  const files = archiveFiles(ws);
  assert.equal(files.length, 1, "exactly one archive file must be created on the feature-change write");
  const archiveFileName = files[0];
  assert.match(
    archiveFileName,
    /^e116-old\.\d+\.\d+\.md$/,
    "archive filename must be <sanitized-active-feature>.<pid>.<epochMillis>.md",
  );

  const archivePath = path.join(archiveDir(ws), archiveFileName);
  const archiveBytes = fs.readFileSync(archivePath);
  assert.deepEqual(
    archiveBytes,
    preBytes,
    "AC1 is a VERBATIM BYTE COPY — not a field-by-field reconstruction. Assert on bytes, not just parsed fields.",
  );

  const archivedText = archiveBytes.toString("utf-8");
  const archived = parseFrontmatter(archivedText);
  assert.equal(archived.active_feature, "e116-old");
  assert.equal(archived.hop_count, 5);
  assert.equal(archived.qa_round, undefined, "schema 17 writes no qa_round, so the verbatim archive carries none (E435 ruling (a))");
  assert.equal(archived.review_round, 1);
  assert.equal(archived.visual_round, undefined, "schema 18 writes no visual_round (the visualRound option is ignored), so the verbatim archive carries none (E591)");
  assert.equal(archived.last_updated, preState.last_updated, "archived last_updated must match the pre-overwrite value exactly");
  assert.deepEqual(preState.completed_tasks, ["T-1", "T-2"], "sanity: parseHandoff confirms the pre-write completed_tasks");
  assert.deepEqual(preState.pending_notes, ["note-a", "note-b"], "sanity: parseHandoff confirms the pre-write pending_notes");
  assert.match(archivedText, /##[^\n]*Completed[^\n]*\n- \[x\] T-1\n- \[x\] T-2/, "archived body's Completed section must list T-1 and T-2 verbatim");
  assert.match(archivedText, /##[^\n]*Pending & Handoff Notes[^\n]*\n- note-a\n- note-b/, "archived body's Pending & Handoff Notes section must list both notes verbatim");
});

test("AC2 (E435): live handoff still resets on feature change — six feature-scoped fields carry forward same-feature, drop on feature change", async () => {
  const ws = mkWs();

  await write(ws, {
    activeFeature: "e116-tension",
    status: "In_Progress",
    lastAgent: "sr-engineer",
    cutApproved: true,
    externalRefs: [{ ref: "https://example.com/spec", state: "fetched" }],
    dispatchPins: { "sr-engineer": "fable" },
    dispatchMode: "bugfix",
    evidenceSchema: 2,
    cutApprovedSource: "inherited:parent-x",
    hopCount: 5,
    reviewRound: 1,
    visualRound: 3,
  });

  await write(ws, {
    activeFeature: "e116-tension",
    status: "In_Progress",
    lastAgent: "sr-engineer",
  });
  const sameFeatureState = parseHandoff(ws);
  assert.equal(sameFeatureState.cut_approved, true, "same-feature write must carry cut_approved forward when omitted");
  assert.deepEqual(sameFeatureState.external_refs, [{ ref: "https://example.com/spec", state: "fetched" }], "same-feature write must carry external_refs forward when omitted");
  assert.deepEqual(sameFeatureState.dispatch_pins, { "sr-engineer": "fable" }, "same-feature write must carry dispatch_pins forward when omitted");
  assert.equal(sameFeatureState.dispatch_mode, "bugfix", "same-feature write must carry dispatch_mode forward when omitted");
  assert.equal(sameFeatureState.evidence_schema, 2, "same-feature write must carry evidence_schema forward when omitted");
  assert.equal(sameFeatureState.cut_approved_source, "inherited:parent-x", "same-feature write must carry cut_approved_source forward when omitted");
  assert.equal(sameFeatureState.hop_count, 0);
  assert.equal(sameFeatureState.qa_round, undefined, "schema 17 has no qa_round (E435 ruling (a))");
  assert.equal(sameFeatureState.review_round, 0);
  assert.equal(sameFeatureState.visual_round, undefined, "schema 18 has no visual_round (E591)");

  await write(ws, {
    activeFeature: "e116-tension",
    status: "In_Progress",
    lastAgent: "sr-engineer",
    cutApproved: true,
    externalRefs: [{ ref: "https://example.com/spec", state: "fetched" }],
    dispatchPins: { "sr-engineer": "fable" },
    dispatchMode: "bugfix",
    evidenceSchema: 2,
    cutApprovedSource: "inherited:parent-x",
    hopCount: 5,
    reviewRound: 1,
    visualRound: 3,
  });

  await write(ws, {
    activeFeature: "e116-tension-v2",
    status: "In_Progress",
    lastAgent: "sr-engineer",
  });

  const liveState = parseHandoff(ws);
  assert.equal(liveState.active_feature, "e116-tension-v2");
  assert.equal(liveState.hop_count, 0, "hop_count must reset to 0 on feature change");
  assert.equal(liveState.qa_round, undefined, "schema 17 has no qa_round on either side of a feature change (E435 ruling (a))");
  assert.equal(liveState.review_round, 0, "review_round must reset to 0 on feature change");
  assert.equal(liveState.visual_round, undefined, "schema 18 has no visual_round on either side of a feature change (E591)");
  assert.equal(liveState.cut_approved, undefined, "cut_approved must DROP on feature change — the archive is additive, it must not weaken this reset");
  assert.equal(liveState.external_refs, undefined, "external_refs must DROP on feature change");
  assert.equal(liveState.dispatch_pins, undefined, "dispatch_pins must DROP on feature change");
  assert.equal(liveState.dispatch_mode, undefined, "dispatch_mode must DROP on feature change");
  assert.equal(liveState.evidence_schema, undefined, "evidence_schema must DROP on feature change");
  assert.equal(liveState.cut_approved_source, undefined, "cut_approved_source must DROP on feature change");

  const files = archiveFiles(ws);
  assert.equal(files.length, 1, "exactly one archive file across the whole scenario — only the feature-change write (write 4) fires it");
  assert.match(files[0], /^e116-tension\.\d+\.\d+\.md$/);
});

test("AC3: no archive on a same-feature write", async () => {
  const ws = mkWs();
  await write(ws, { activeFeature: "e116-ac3", status: "In_Progress", lastAgent: "pm" });
  await write(ws, { activeFeature: "e116-ac3", status: "In_Progress", lastAgent: "sr-engineer", pendingNotes: ["implementing"] });
  await write(ws, { activeFeature: "e116-ac3", status: "In_Progress", lastAgent: "code-reviewer", pendingNotes: ["reviewing"] });

  assert.deepEqual(archiveFiles(ws), [], "a mechanism that fires only on active_feature change must create nothing under .current/archive/ across three same-feature hops");
});

test("AC4: no archive on the first-ever write to a fresh workspace", async () => {
  const ws = mkWs();
  assert.ok(!fs.existsSync(handoffPath(ws)), "sanity: no pre-existing handoff.md");

  await write(ws, { activeFeature: "e116-ac4-fresh", status: "In_Progress", lastAgent: "pm" });

  assert.ok(fs.existsSync(handoffPath(ws)), "the first-ever write must still succeed and create handoff.md");
  assert.deepEqual(archiveFiles(ws), [], "the null-existing path must not fire the archive — nothing to archive");
  const state = parseHandoff(ws);
  assert.equal(state.active_feature, "e116-ac4-fresh");
});

test("AC5-1: a '/'-and-'..'-bearing active_feature sanitizes to a plain filename that cannot escape .current/archive/", async () => {
  const ws = mkWs();
  const hostile = "../../etc/passwd";
  await write(ws, { activeFeature: hostile, status: "In_Progress", lastAgent: "pm" });
  await write(ws, { activeFeature: "e116-ac5-safe-landing", status: "In_Progress", lastAgent: "sr-engineer" });

  const files = archiveFiles(ws);
  assert.equal(files.length, 1);
  const [fileName] = files;
  assert.ok(!fileName.includes("/"), "sanitized filename must contain no path separator");
  const resolved = path.resolve(archiveDir(ws), fileName);
  assert.ok(
    resolved.startsWith(archiveDir(ws) + path.sep),
    "the resolved archive path must stay strictly inside .current/archive/ — no path traversal",
  );
  const stem = fileName.replace(/\.\d+\.\d+\.md$/, "");
  assert.match(stem, /^[A-Za-z0-9._-]+$/, "sanitized stem must contain only the allowed charset");
});

test("AC5-2: the C1 regression wedge threshold (233 ASCII chars) no longer throws ENAMETOOLONG", async () => {
  const ws = mkWs();
  const wedge = "a".repeat(233);
  await write(ws, { activeFeature: wedge, status: "In_Progress", lastAgent: "pm" });
  await assert.doesNotReject(
    write(ws, { activeFeature: "e116-ac5-past-wedge", status: "In_Progress", lastAgent: "sr-engineer" }),
    "a 233-char active_feature must no longer throw ENAMETOOLONG on the feature-change write (C1, fixed by .slice(0, 200))",
  );
  const files = archiveFiles(ws);
  assert.equal(files.length, 1);
  const stem = files[0].replace(/\.\d+\.\d+\.md$/, "");
  assert.ok(stem.length <= 200, "clamped stem must never exceed 200 chars even for the exact wedge-threshold input");
});

test("AC5-3: the registry's z.string().max(500) schema-maximum active_feature does not throw either", async () => {
  const ws = mkWs();
  const schemaMax = "b".repeat(500);
  await write(ws, { activeFeature: schemaMax, status: "In_Progress", lastAgent: "pm" });
  await assert.doesNotReject(
    write(ws, { activeFeature: "e116-ac5-past-schema-max", status: "In_Progress", lastAgent: "sr-engineer" }),
  );
  const files = archiveFiles(ws);
  const stem = files[0].replace(/\.\d+\.\d+\.md$/, "");
  assert.equal(stem.length, 200, "a 500-char input (well past the wedge threshold) must clamp to exactly 200 chars");
});

test("AC5-4: the clamp is UNCONDITIONAL — a 10000-char active_feature (beyond even the zod cap, reachable by any caller that bypasses tools/registry.ts) still does not throw", async () => {
  const ws = mkWs();
  const huge = "c".repeat(10000);
  await write(ws, { activeFeature: huge, status: "In_Progress", lastAgent: "pm" });
  await assert.doesNotReject(
    write(ws, { activeFeature: "e116-ac5-past-huge", status: "In_Progress", lastAgent: "sr-engineer" }),
  );
  const files = archiveFiles(ws);
  const stem = files[0].replace(/\.\d+\.\d+\.md$/, "");
  assert.equal(stem.length, 200, "the clamp must apply even to input far beyond any client-facing schema cap");
});

test("AC5-5: replace-before-slice ordering — multi-byte input (astral emoji, 3-byte CJK) yields a pure-ASCII, byte-safe stem", async () => {
  const ws = mkWs();
  const asciiPad = "d".repeat(190);
  const emoji = "\u{1F600}".repeat(5);
  const cjkTail = "中文".repeat(50);
  const mixed = "/" + asciiPad + emoji + cjkTail;

  await write(ws, { activeFeature: mixed, status: "In_Progress", lastAgent: "pm" });
  await assert.doesNotReject(
    write(ws, { activeFeature: "e116-ac5-past-multibyte", status: "In_Progress", lastAgent: "sr-engineer" }),
  );
  const files = archiveFiles(ws);
  assert.equal(files.length, 1);
  const stem = files[0].replace(/\.\d+\.\d+\.md$/, "");

  assert.equal(stem.length, 200, "the clamp is measured in code units post-replace, and the input is well past 200 — stem must be exactly 200");
  assert.match(stem, /^[A-Za-z0-9._-]+$/, "every code unit outside the allowed charset (each surrogate half, each CJK code point) must have become a single ASCII '-' BEFORE slicing");
  assert.equal(
    Buffer.byteLength(stem, "utf-8"),
    stem.length,
    "post-sanitization the stem must be pure single-byte ASCII — byte length must equal code-unit length, proving no multi-byte or lone-surrogate code unit survived into the filename",
  );
});

test("bonus: an archive-copy failure (ENOTDIR) aborts the whole write, leaves the live handoff.md byte-identical, and leaks no lock/tmp file", async () => {
  const ws = mkWs();
  await write(ws, { activeFeature: "e116-failclosed-old", status: "In_Progress", lastAgent: "pm", pendingNotes: ["pre-failure state"] });

  const preBytes = fs.readFileSync(handoffPath(ws));

  fs.writeFileSync(archiveDir(ws), "not a directory");

  await assert.rejects(
    write(ws, { activeFeature: "e116-failclosed-new", status: "In_Progress", lastAgent: "sr-engineer" }),
    "a copy-path failure must reject the whole write, not swallow it",
  );

  const postBytes = fs.readFileSync(handoffPath(ws));
  assert.deepEqual(postBytes, preBytes, "a failed write must leave the live handoff.md completely untouched (fail-closed, no partial overwrite)");

  assert.ok(
    !fs.existsSync(resolveLaneLockPath(ws, resolveCurrentLane(ws))),
    "the lock file must be released even though the write threw",
  );

  const leftovers = fs.readdirSync(path.dirname(handoffPath(ws))).filter((f) => f.endsWith(".tmp"));
  assert.deepEqual(leftovers, [], "no tmp file must be left behind — the failure happens before the tmp-write+rename publish step ever runs");
});
