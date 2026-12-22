import * as fs from "fs";
import * as path from "path";
import {
  sliceH2Section,
  sliceH2SectionAt,
  findH2LineAt,
  parseUncheckedLabels,
  parseAssertionFailures,
  parseRegionDiffFailures,
  parseRegionDiffRows,
  encodeEvidenceId,
} from "../tools/evidence-file.js";
import { EVIDENCE_SCHEMA_ACCEPTED_LISTING } from "./evidence-schema.js";

export function visualEvidencePath(workspacePath: string, taskId: string): string {
  return path.join(workspacePath, "qa_reports", `visual_${encodeEvidenceId(taskId)}.md`);
}

function designFilePath(workspacePath: string, activeFeature: string): string {
  const safe = activeFeature
    .replace(/[^A-Za-z0-9._-]/g, "_")
    .replace(/\.\.+/g, "_");
  return path.join(workspacePath, "design", `${safe}.md`);
}

export function hasVisualBaselinesInDesign(
  workspacePath: string,
  activeFeature: string,
): { present: boolean; designPath: string } {
  const designPath = designFilePath(workspacePath, activeFeature);
  if (!activeFeature || !fs.existsSync(designPath)) {
    return { present: false, designPath };
  }
  try {
    const content = fs.readFileSync(designPath, "utf-8");
    const hasBaselines = /^##\s+Visual\s+Baselines\b/im.test(content);
    return { present: hasBaselines, designPath };
  } catch {
    return { present: false, designPath };
  }
}

export function hasDesignModeRequiringVisual(
  workspacePath: string,
  activeFeature: string,
): { required: boolean; mode: string | null; designPath: string } {
  const designPath = designFilePath(workspacePath, activeFeature);
  if (!activeFeature || !fs.existsSync(designPath)) {
    return { required: false, mode: null, designPath };
  }
  try {
    const content = fs.readFileSync(designPath, "utf-8");
    const mode = parseDesignMode(content);
    const required = mode !== null && mode !== "no-design";
    return { required, mode, designPath };
  } catch {
    return { required: false, mode: null, designPath };
  }
}

const KNOWN_MODES = ["figma", "sketch", "xd", "penpot", "pdf", "image", "paper", "prototype", "no-design"] as const;
const UNKNOWN_MODE_MAX = 40;

function declaredWord(raw: string): string {
  const word = /^[^\s`*_"'()[\]<>]*/.exec(raw.replace(/^[\s`*_"'([]+/, ""))?.[0] ?? "";
  const trimmed = word.replace(/[.,;:]+$/, "");
  return trimmed.length > UNKNOWN_MODE_MAX ? `${trimmed.slice(0, UNKNOWN_MODE_MAX)}\u2026` : trimmed;
}

export function unknownDesignModeNote(mode: string | null): string {
  if (mode === null || (KNOWN_MODES as readonly string[]).includes(mode)) return "";
  return `"${mode}" is not a known design mode; write \`no-design\` if there is no design source. `;
}

function parseDesignMode(content: string): string | null {
  const lineRe = /^\s*(?:[-*]\s*)?(?:\*\*\s*mode\s*\*\*|mode)\s*(?:[—:-])\s*(.+)$/im;
  const h2Re = /^##\s+Mode\b[^\n]*\n+\s*(?:[-*]\s*)?(.+)$/im;

  const candidates: string[] = [];
  const mInline = lineRe.exec(content);
  if (mInline) candidates.push(mInline[1]);
  const mH2 = h2Re.exec(content);
  if (mH2) candidates.push(mH2[1]);

  const prefixOrder = ["no-design", ...KNOWN_MODES.filter((m) => m !== "no-design")];

  let firstUnknown: string | null = null;
  for (const raw of candidates) {
    const lc = raw.toLowerCase();
    const declared = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*/.exec(lc.replace(/^[\s`*_"'([]+/, ""));
    if (declared) {
      const token = declared[0];
      if ((KNOWN_MODES as readonly string[]).includes(token)) return token;
      const prefixed = prefixOrder.find((mode) => token.startsWith(`${mode}-`));
      if (prefixed !== undefined) return prefixed;
      if (firstUnknown === null) firstUnknown = declaredWord(raw);
      continue;
    }
    let best: { mode: string; index: number } | null = null;
    for (const mode of KNOWN_MODES) {
      const m = new RegExp(`\\b${mode.replace(/[-]/g, "\\-")}\\b`).exec(lc);
      if (m && (best === null || m.index < best.index)) {
        best = { mode, index: m.index };
      }
    }
    if (best !== null) return best.mode;
  }
  return firstUnknown;
}

export function hasVisualEvidenceInFile(
  workspacePath: string,
  taskIds: string[],
): { present: string[]; missing: string[] } {
  const present: string[] = [];
  const missing: string[] = [];
  for (const id of taskIds) {
    if (fs.existsSync(visualEvidencePath(workspacePath, id))) {
      present.push(id);
    } else {
      missing.push(id);
    }
  }
  return { present, missing };
}

export interface VisualWidgetRow {
  widgetId: string;
  checked: boolean;
  rawLine: string;
}

export function parseVisualWidgetsChecklist(
  visualReportContent: string,
): VisualWidgetRow[] {
  if (!visualReportContent) return [];
  const headRe = /^##\s+Widget\s+Shape\s+Verification\b[^\n]*/im;
  const headMatch = headRe.exec(visualReportContent);
  if (!headMatch || headMatch.index === undefined) return [];
  const startIdx = headMatch.index + headMatch[0].length;
  const restAfter = visualReportContent.slice(startIdx);
  const nextHeadingIdx = restAfter.search(/\n##\s/);
  const sectionBody = nextHeadingIdx === -1 ? restAfter : restAfter.slice(0, nextHeadingIdx);

  const lineRe = /^-\s+\[(.)\]\s+(.+)$/gm;
  const rows: VisualWidgetRow[] = [];
  let m: RegExpExecArray | null;
  while ((m = lineRe.exec(sectionBody)) !== null) {
    const mark = m[1];
    const rest = m[2];
    const checked = mark === "x" || mark === "X";
    const splitIdx = rest.search(/\s+—\s+|\s+-\s+/);
    const widgetId = (splitIdx === -1 ? rest : rest.slice(0, splitIdx)).trim();
    rows.push({ widgetId, checked, rawLine: m[0] });
  }
  return rows;
}

export interface UncheckedWidgetsCheck {
  ok: boolean;
  uncheckedByTaskId: Record<string, string[]>;
}

export function hasUncheckedWidgets(
  workspacePath: string,
  taskIds: string[],
): UncheckedWidgetsCheck {
  const uncheckedByTaskId: Record<string, string[]> = {};
  for (const id of taskIds) {
    const filePath = visualEvidencePath(workspacePath, id);
    if (!fs.existsSync(filePath)) continue;
    let content: string;
    try {
      content = fs.readFileSync(filePath, "utf-8");
    } catch {
      continue;
    }
    const rows = parseVisualWidgetsChecklist(content);
    const unchecked = rows.filter((r) => !r.checked).map((r) => r.widgetId);
    if (unchecked.length > 0) {
      uncheckedByTaskId[id] = unchecked;
    }
  }
  return {
    ok: Object.keys(uncheckedByTaskId).length === 0,
    uncheckedByTaskId,
  };
}

const REQUIRED_VISUAL_SECTIONS = [
  "Widget Shape Verification",
  "Canonical State Verification",
  "Structural Assertions",
  "Region Diff",
  "Allowed Differences",
  "Verdict",
] as const;

function verdictIsPass(content: string, evidenceSchema?: number): boolean {
  const headLine = findH2LineAt(content, "Verdict", evidenceSchema);
  const body = sliceH2SectionAt(content, "Verdict", evidenceSchema);
  let text = "";
  if (headLine !== null) {
    const m = /verdict/i.exec(headLine);
    const after = m ? headLine.slice(m.index + m[0].length) : "";
    text = after.replace(/^[\s—:–-]+/, "").trim();
  }
  if (!text && body !== null) {
    const firstLine = body.split("\n").map((s) => s.trim()).find((s) => s.length > 0) ?? "";
    text = firstLine.replace(/^[-*]\s*/, "").replace(/^[\s—:–-]+/, "").trim();
  }
  if (!text) return false;
  if (/\b(not|fail|failed|blocked?|changes?\s*requested|incomplete|pending)\b/i.test(text)) {
    return false;
  }
  const firstToken = (text.match(/[A-Za-z]+/)?.[0] ?? "").toUpperCase();
  return firstToken === "PASS";
}

export interface VisualReportValidation {
  ok: boolean;
  missingSections: string[];
  failedCanonicalStates: string[];
  failedStructuralAssertions: string[];
  failedRegionDiffs: string[];
  unlistedAcceptedDiffs: string[];
  verdictPass: boolean;
}

function findUnlistedAcceptedDiffs(
  region: string | null,
  allowed: string | null,
): string[] {
  if (region === null || allowed === null) return [];
  const allowedLc = allowed.toLowerCase();
  return parseRegionDiffRows(region)
    .filter((r) => r.result === "accepted")
    .map((r) => r.id)
    .filter((id) => !allowedLc.includes(id.toLowerCase()));
}

export function validateVisualReport(
  content: string,
  evidenceSchema?: number,
): VisualReportValidation {
  const missingSections: string[] = [];
  for (const sec of REQUIRED_VISUAL_SECTIONS) {
    if (sliceH2SectionAt(content, sec, evidenceSchema) === null) missingSections.push(sec);
  }
  const canonical = sliceH2SectionAt(content, "Canonical State Verification", evidenceSchema);
  const failedCanonicalStates = canonical ? parseUncheckedLabels(canonical) : [];
  const structural = sliceH2SectionAt(content, "Structural Assertions", evidenceSchema);
  const failedStructuralAssertions = structural ? parseAssertionFailures(structural) : [];
  const region = sliceH2SectionAt(content, "Region Diff", evidenceSchema);
  const failedRegionDiffs = region ? parseRegionDiffFailures(region) : [];
  const unlistedAcceptedDiffs =
    evidenceSchema !== undefined && evidenceSchema >= EVIDENCE_SCHEMA_ACCEPTED_LISTING
      ? findUnlistedAcceptedDiffs(region, sliceH2SectionAt(content, "Allowed Differences", evidenceSchema))
      : [];
  const verdictPass = verdictIsPass(content, evidenceSchema);
  const ok =
    missingSections.length === 0 &&
    failedCanonicalStates.length === 0 &&
    failedStructuralAssertions.length === 0 &&
    failedRegionDiffs.length === 0 &&
    unlistedAcceptedDiffs.length === 0 &&
    verdictPass;
  return {
    ok,
    missingSections,
    failedCanonicalStates,
    failedStructuralAssertions,
    failedRegionDiffs,
    unlistedAcceptedDiffs,
    verdictPass,
  };
}

export function designDeclaresStructuralAssertions(
  workspacePath: string,
  activeFeature: string,
): boolean {
  const designPath = designFilePath(workspacePath, activeFeature);
  if (!activeFeature || !fs.existsSync(designPath)) return false;
  try {
    const content = fs.readFileSync(designPath, "utf-8");
    return /^##\s+Visual\s+Structural\s+Assertions\b/im.test(content);
  } catch {
    return false;
  }
}

export interface VisualReportsCheck {
  ok: boolean;
  byTaskId: Record<string, VisualReportValidation>;
}

export function validateVisualReports(
  workspacePath: string,
  taskIds: string[],
  evidenceSchema?: number,
): VisualReportsCheck {
  const byTaskId: Record<string, VisualReportValidation> = {};
  for (const id of taskIds) {
    const filePath = visualEvidencePath(workspacePath, id);
    if (!fs.existsSync(filePath)) continue;
    let content: string;
    try {
      content = fs.readFileSync(filePath, "utf-8");
    } catch {
      continue;
    }
    const v = validateVisualReport(content, evidenceSchema);
    if (!v.ok) byTaskId[id] = v;
  }
  return { ok: Object.keys(byTaskId).length === 0, byTaskId };
}

export interface VisualProvenanceRow {
  surfaceId: string;
  fingerprint: string | null;
  diffMetric: string | null;
  isCarryForward: boolean;
  isFallback: boolean;
  pixelGateComplete: boolean;
}

export interface VisualProvenanceCheck {
  ok: boolean;
  offendingByTaskId: Record<string, string[]>;
}

const CARRY_FORWARD_TOKEN = "pass (carried forward — git diff confirms source untouched)";
const B1_UNAVAILABLE_TOKEN = "B1 tool unavailable — LLM fallback";
const FINGERPRINT_PLACEHOLDERS = new Set(["<fingerprint>", "todo", "tbd", "n/a", "none", "-", ""]);

const DIFF_METRIC_PLACEHOLDERS: ReadonlySet<string> = new Set([
  "n/a",
  "skipped",
  "skip",
  "dimensionsmatch=false",
  "dimensions mismatch",
  "todo",
  "tbd",
  "none",
  "-",
  "",
]);

const BASELINE_LINE_RE = /^[^\S\n]*(?:[-*][^\S\n]*)?(?:\*\*[^\S\n]*)?baseline(?:[^\S\n]*\*\*)?[^\S\n]*[:—-][^\S\n]*([^\n]+?)[^\S\n]*$/im;
const DIFF_METRIC_LINE_RE = /^[^\S\n]*(?:[-*][^\S\n]*)?(?:\*\*[^\S\n]*)?diff-metric(?:[^\S\n]*\*\*)?[^\S\n]*[:—-][^\S\n]*([^\n]+?)[^\S\n]*$/im;
const PIXEL_GATE_COMPLETE_LINE_RE = /^[^\S\n]*(?:[-*][^\S\n]*)?(?:\*\*[^\S\n]*)?pixel_gate_complete(?:[^\S\n]*\*\*)?[^\S\n]*[:—-][^\S\n]*([^\n]+?)[^\S\n]*$/im;

export function isPlaceholderDiffMetric(value: string | null): boolean {
  if (value === null) return true;
  const s = value.trim().toLowerCase().replace(/\s+/g, " ");
  return DIFF_METRIC_PLACEHOLDERS.has(s);
}

export function parsePixelGateAttestation(body: string): boolean {
  if (!body) return false;
  const m = PIXEL_GATE_COMPLETE_LINE_RE.exec(body);
  if (!m) return false;
  const value = m[1].replace(/^[*_]+|[*_]+$/g, "").trim().toLowerCase();
  return value === "true";
}

export function parseVisualProvenanceRows(content: string): VisualProvenanceRow[] {
  if (!content) return [];
  const section = sliceH2Section(content, "Region Diff");
  if (section === null) return [];

  const headRe = /^(#{3,6})\s+(.+?)\s*$/gm;
  const heads: { surfaceId: string; bodyStart: number }[] = [];
  let hm: RegExpExecArray | null;
  while ((hm = headRe.exec(section)) !== null) {
    const surfaceId = hm[2].replace(/`/g, "").trim();
    heads.push({ surfaceId, bodyStart: hm.index + hm[0].length });
  }

  const rows: VisualProvenanceRow[] = [];
  for (let i = 0; i < heads.length; i++) {
    const start = heads[i].bodyStart;
    const end = i + 1 < heads.length
      ? section.slice(start).search(/^#{3,6}\s+/m)
      : -1;
    const body = end === -1 ? section.slice(start) : section.slice(start, start + end);

    const isCarryForward = body.includes(CARRY_FORWARD_TOKEN);
    const isFallback = body.includes(B1_UNAVAILABLE_TOKEN);

    let fingerprint: string | null = null;
    const bm = BASELINE_LINE_RE.exec(body);
    if (bm) {
      const raw = bm[1].replace(/`/g, "").replace(/^[*_]+|[*_]+$/g, "").trim();
      if (raw && !FINGERPRINT_PLACEHOLDERS.has(raw.toLowerCase())) {
        fingerprint = raw;
      }
    }

    let diffMetric: string | null = null;
    const dm = DIFF_METRIC_LINE_RE.exec(body);
    if (dm) {
      const raw = dm[1].replace(/^[*_]+|[*_]+$/g, "").trim();
      if (raw) diffMetric = raw;
    }

    const pixelGateComplete = parsePixelGateAttestation(body);

    rows.push({ surfaceId: heads[i].surfaceId, fingerprint, diffMetric, isCarryForward, isFallback, pixelGateComplete });
  }
  return rows;
}

export function checkVisualProvenance(
  workspacePath: string,
  taskIds: string[],
): VisualProvenanceCheck {
  const offendingByTaskId: Record<string, string[]> = {};
  for (const id of taskIds) {
    const filePath = visualEvidencePath(workspacePath, id);
    if (!fs.existsSync(filePath)) continue;
    let content: string;
    try {
      content = fs.readFileSync(filePath, "utf-8");
    } catch {
      continue;
    }
    const rows = parseVisualProvenanceRows(content);
    if (!rows.some((r) => r.fingerprint !== null)) continue;

    const offenses: string[] = [];
    for (const row of rows) {
      if (row.isCarryForward) continue;
      if (row.fingerprint === null) {
        offenses.push(`${row.surfaceId}: no baseline:`);
        continue;
      }
      if (!row.isFallback && isPlaceholderDiffMetric(row.diffMetric)) {
        offenses.push(`${row.surfaceId}: invalid diff-metric value "${row.diffMetric ?? ""}"`);
      }
    }
    if (offenses.length > 0) offendingByTaskId[id] = offenses;
  }
  return { ok: Object.keys(offendingByTaskId).length === 0, offendingByTaskId };
}

export interface PixelGateAttestationCheck {
  ok: boolean;
  offendingByTaskId: Record<string, string[]>;
}

export function checkPixelGateAttestation(
  workspacePath: string,
  taskIds: string[],
): PixelGateAttestationCheck {
  const offendingByTaskId: Record<string, string[]> = {};
  for (const id of taskIds) {
    const filePath = visualEvidencePath(workspacePath, id);
    if (!fs.existsSync(filePath)) continue;
    let content: string;
    try {
      content = fs.readFileSync(filePath, "utf-8");
    } catch {
      continue;
    }
    const rows = parseVisualProvenanceRows(content);
    if (!rows.some((r) => r.fingerprint !== null)) continue;

    const offenses: string[] = [];
    for (const row of rows) {
      if (row.isCarryForward) continue;
      if (!row.pixelGateComplete) offenses.push(`missing-attestation:${row.surfaceId}`);
    }
    if (offenses.length > 0) offendingByTaskId[id] = offenses;
  }
  return { ok: Object.keys(offendingByTaskId).length === 0, offendingByTaskId };
}
