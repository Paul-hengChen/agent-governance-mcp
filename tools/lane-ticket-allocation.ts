import * as yaml from "js-yaml";

export interface PendingTicketEntry {
  laneLocalId: string;
  title: string;
  priority: string;
  dependsOn: string[];
  source?: string;
  targetRepo?: string;
  body: string;
  lane: string;
}

export interface ParsePendingTicketsOptions {
  appliedLaneLocalIds?: ReadonlySet<string>;
}

export interface ParsePendingTicketsResult {
  entries: PendingTicketEntry[];
  errors: string[];
}

export interface AllocatedTicket {
  id: string;
  laneLocalId: string;
  lane: string;
  title: string;
  priority: string;
  dependsOn: string[];
  source?: string;
  body: string;
  backlogRow: string;
}

export interface UnresolvedDependency {
  id: string;
  laneLocalId: string;
  lane: string;
  reference: string;
  reason: string;
}

export interface AllocationResult {
  allocated: AllocatedTicket[];
  unresolvedDependencies: UnresolvedDependency[];
  maxAllocatedId: number;
}

export interface AllocateTicketIdsInput {
  currentMaxId: number;
  batches: { lane: string; entries: PendingTicketEntry[] }[];
}

const PENDING_INFO = "pending-ticket";
const OPEN_FENCE_RE = /^ {0,3}(`{3,})(.*)$/;
const CLOSE_FENCE_RE = /^ {0,3}(`{3,})[ \t]*\r?$/;
const PENDING_OPENER_RE = /^ {0,3}(`{3,})[ \t]*pending-ticket(?:[ \t]|\r?$)/;
const SECTION_HEADING_RE = /^ {0,3}#{1,2}[ \t]/;
const APPLIED_HEADING_RE = /^ {0,3}##[ \t]+Applied[ \t]*\r?$/;
const BACKLOG_ID_RE = /^E\d+[A-Za-z]*$/;

interface ScannedBlock {
  ordinal: number;
  start: number;
  end: number;
  archived: boolean;
  payload: string;
}

interface AppliedSection {
  heading: number;
  end: number;
}

interface SwallowedOpener {
  fenceStart: number;
  line: number;
  runLen: number;
  fenceLen: number;
  reason: "unclosed-at-eof" | "closes-enclosing-fence";
}

interface ScanResult {
  lines: string[];
  blocks: ScannedBlock[];
  appliedSections: AppliedSection[];
  swallowed: SwallowedOpener[];
}

function scanPendingFile(fileText: string): ScanResult {
  const lines = fileText.split("\n");
  const blocks: ScannedBlock[] = [];
  const appliedSections: AppliedSection[] = [];

  const swallowed: SwallowedOpener[] = [];

  let fence: {
    len: number;
    pending: boolean;
    start: number;
    swallowed: { line: number; runLen: number }[];
  } | null = null;
  let inApplied = false;
  let ordinal = 0;

  const closeAppliedSection = (at: number): void => {
    const open = appliedSections[appliedSections.length - 1];
    if (inApplied && open && open.end === -1) open.end = at;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (fence) {
      const close = line.match(CLOSE_FENCE_RE);
      if (close && close[1].length >= fence.len) {
        if (fence.pending) {
          blocks.push({
            ordinal,
            start: fence.start,
            end: i,
            archived: inApplied,
            payload: lines.slice(fence.start + 1, i).join("\n"),
          });
        } else {
          for (const s of fence.swallowed) {
            if (s.runLen < fence.len) continue;
            swallowed.push({
              fenceStart: fence.start,
              line: s.line,
              runLen: s.runLen,
              fenceLen: fence.len,
              reason: "closes-enclosing-fence",
            });
          }
        }
        fence = null;
        continue;
      }
      if (!fence.pending) {
        const inner = line.match(PENDING_OPENER_RE);
        if (inner) fence.swallowed.push({ line: i, runLen: inner[1].length });
      }
      continue;
    }

    const open = line.match(OPEN_FENCE_RE);
    if (open) {
      const pending = open[2].trim().split(/\s+/)[0] === PENDING_INFO;
      if (pending) ordinal++;
      fence = { len: open[1].length, pending, start: i, swallowed: [] };
      continue;
    }

    if (SECTION_HEADING_RE.test(line)) {
      closeAppliedSection(i);
      inApplied = APPLIED_HEADING_RE.test(line);
      if (inApplied) appliedSections.push({ heading: i, end: -1 });
    }
  }

  if (fence && fence.pending) {
    blocks.push({
      ordinal,
      start: fence.start,
      end: -1,
      archived: inApplied,
      payload: lines.slice(fence.start + 1).join("\n"),
    });
  } else if (fence) {
    for (const s of fence.swallowed) {
      swallowed.push({
        fenceStart: fence.start,
        line: s.line,
        runLen: s.runLen,
        fenceLen: fence.len,
        reason: "unclosed-at-eof",
      });
    }
  }
  closeAppliedSection(lines.length);

  return { lines, blocks, appliedSections, swallowed };
}

function swallowedError(s: SwallowedOpener): string {
  if (s.reason === "unclosed-at-eof") {
    return (
      `fence opened at line ${s.fenceStart + 1} is never closed before end of file; ` +
      `a pending-ticket opener at line ${s.line + 1} inside it could not be parsed — block lost`
    );
  }
  return (
    `a pending-ticket opener at line ${s.line + 1} sits inside the fence opened at line ` +
    `${s.fenceStart + 1} and its own closing fence ends that outer fence instead — block lost; ` +
    `close the outer fence first`
  );
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function normalizeDependsOn(v: unknown): string[] | null {
  if (v === undefined || v === null) return [];
  let raw: unknown[];
  if (typeof v === "string") raw = [v];
  else if (Array.isArray(v)) raw = v;
  else return null;
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") return null;
    const ref = item.trim();
    if (ref.length === 0 || ref.toLowerCase() === "none") continue;
    out.push(ref);
  }
  return out;
}

function validateBlock(
  block: ScannedBlock,
  lane: string,
): { entry: PendingTicketEntry } | { error: string } {
  if (block.end === -1) return { error: "unclosed fence (no closing ``` before end of file)" };

  let raw: unknown;
  try {
    raw = yaml.load(block.payload, { schema: yaml.CORE_SCHEMA });
  } catch (err) {
    const msg = err instanceof Error ? err.message.split("\n")[0] : String(err);
    return { error: `YAML parse error: ${msg}` };
  }
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return { error: "content is not a YAML mapping" };
  }
  const rec = raw as Record<string, unknown>;

  const missing = (["lane_local_id", "title", "priority"] as const).filter(
    (k) => !isNonEmptyString(rec[k]),
  );
  if (missing.length > 0) {
    return { error: `missing, empty, or non-string required field(s): ${missing.join(", ")}` };
  }
  if (Object.prototype.hasOwnProperty.call(rec, "id")) {
    return { error: "carries an `id` field — real ids are assigned by the allocator, never by the lane" };
  }

  const laneLocalId = (rec.lane_local_id as string).trim();
  if (BACKLOG_ID_RE.test(laneLocalId)) {
    return { error: `lane_local_id "${laneLocalId}" is shaped like a real backlog id (E<n>)` };
  }
  const dependsOn = normalizeDependsOn(rec.depends_on);
  if (dependsOn === null) {
    return { error: "depends_on must be a list of strings, a string, or absent" };
  }
  if (rec.source !== undefined && rec.source !== null && typeof rec.source !== "string") {
    return { error: "source must be a string when present" };
  }
  if (rec.body !== undefined && rec.body !== null && typeof rec.body !== "string") {
    return { error: "body must be a string when present" };
  }
  if (Object.prototype.hasOwnProperty.call(rec, "target_repo") && !isNonEmptyString(rec.target_repo)) {
    return {
      error: "target_repo must be a non-empty string when present (omit it for a finding that belongs to this repo)",
    };
  }

  const entry: PendingTicketEntry = {
    laneLocalId,
    title: (rec.title as string).trim(),
    priority: (rec.priority as string).trim(),
    dependsOn,
    body: typeof rec.body === "string" ? rec.body : "",
    lane,
  };
  if (isNonEmptyString(rec.source)) entry.source = rec.source.trim();
  if (Object.prototype.hasOwnProperty.call(rec, "target_repo")) entry.targetRepo = (rec.target_repo as string).trim();
  return { entry };
}

export function parsePendingTickets(
  fileText: string,
  lane: string,
  opts?: ParsePendingTicketsOptions,
): ParsePendingTicketsResult {
  const entries: PendingTicketEntry[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  const applied = opts?.appliedLaneLocalIds;
  const scan = scanPendingFile(fileText);

  for (const block of scan.blocks) {
    const where = `pending-ticket block #${block.ordinal} (line ${block.start + 1})`;
    if (block.archived) {
      if (applied === undefined) continue;
      const v = validateBlock(block, lane);
      if ("entry" in v && v.entry.targetRepo === undefined && !applied.has(v.entry.laneLocalId)) {
        errors.push(
          `${where}: sits under "## Applied" but docs/backlog.md records no row for lane ` +
            `\`${lane}\` as \`${v.entry.laneLocalId}\` — it will never be allocated; ` +
            `move it above "## Applied"`,
        );
      }
      continue;
    }

    const v = validateBlock(block, lane);
    if ("error" in v) {
      errors.push(`${where}: ${v.error} — block skipped`);
      continue;
    }
    if (seen.has(v.entry.laneLocalId)) {
      errors.push(
        `${where}: duplicate lane_local_id "${v.entry.laneLocalId}" (already used by an earlier block) — block skipped`,
      );
      continue;
    }
    seen.add(v.entry.laneLocalId);
    entries.push(v.entry);
  }

  for (const s of scan.swallowed) errors.push(swallowedError(s));

  return { entries, errors };
}

function tableCell(text: string): string {
  return text.replace(/\s+/g, " ").trim().replace(/\|/g, "\\|");
}

function provenancePrefix(lane: string, laneLocalId: string): string {
  return `(filed by lane \`${lane}\` as \`${laneLocalId}\``;
}

function formatBacklogRow(t: Omit<AllocatedTicket, "backlogRow">): string {
  const provenance =
    provenancePrefix(t.lane, t.laneLocalId) +
    (t.source !== undefined ? `; source: ${t.source}` : "") +
    ")";
  const desc = [`**${t.title}**`, t.body, provenance]
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(" ");
  const deps = t.dependsOn.length > 0 ? t.dependsOn.join(", ") : "none";
  return `| ${tableCell(t.id)} | ${tableCell(desc)} | ${tableCell(t.priority)} | ${tableCell(deps)} | — | — |`;
}

export function allocateTicketIds(input: AllocateTicketIdsInput): AllocationResult {
  const { currentMaxId, batches } = input;
  if (!Number.isSafeInteger(currentMaxId) || currentMaxId < 0) {
    throw new RangeError(
      `allocateTicketIds: currentMaxId must be a non-negative safe integer, got ${String(currentMaxId)}`,
    );
  }

  const numbered: { batch: number; entry: PendingTicketEntry; lane: string; id: string }[] = [];
  const external = new Map<string, { batch: number; targetRepo: string }[]>();
  let next = currentMaxId;
  batches.forEach((batch, b) => {
    for (const entry of batch.entries) {
      if (entry.targetRepo !== undefined) {
        const list = external.get(entry.laneLocalId) ?? [];
        list.push({ batch: b, targetRepo: entry.targetRepo });
        external.set(entry.laneLocalId, list);
        continue;
      }
      next += 1;
      numbered.push({ batch: b, entry, lane: batch.lane, id: `E${next}` });
    }
  });

  const byLocalId = new Map<string, number[]>();
  numbered.forEach((n, idx) => {
    const list = byLocalId.get(n.entry.laneLocalId) ?? [];
    list.push(idx);
    byLocalId.set(n.entry.laneLocalId, list);
  });

  const allocated: AllocatedTicket[] = [];
  const unresolvedDependencies: UnresolvedDependency[] = [];
  numbered.forEach((n, idx) => {
    const resolved: string[] = [];
    const unresolved = (reference: string, reason: string): void => {
      unresolvedDependencies.push({
        id: n.id,
        laneLocalId: n.entry.laneLocalId,
        lane: n.lane,
        reference,
        reason,
      });
    };

    for (const rawRef of n.entry.dependsOn) {
      const ref = rawRef.trim();
      if (BACKLOG_ID_RE.test(ref)) {
        if (!resolved.includes(ref)) resolved.push(ref);
        continue;
      }
      const candidates = byLocalId.get(ref) ?? [];
      const sameBatch = candidates.filter((c) => numbered[c].batch === n.batch);
      const pool = sameBatch.length > 0 ? sameBatch : candidates;
      if (pool.length === 0) {
        const ext = external.get(ref) ?? [];
        const hit = ext.find((e) => e.batch === n.batch) ?? ext[0];
        if (hit !== undefined) {
          const repo = hit.targetRepo.replace(/\s+/g, " ").trim();
          unresolved(
            rawRef,
            `depends on a target_repo finding (target_repo: ${repo}), which gets no id in this repo — rewrite the reference as prose in body`,
          );
        } else {
          unresolved(rawRef, "not an E<n> id and no entry with that lane_local_id is part of this allocation");
        }
      } else if (pool.length > 1) {
        const where = sameBatch.length > 0 ? `lane "${n.lane}"` : "this allocation";
        unresolved(rawRef, `ambiguous: ${pool.length} entries in ${where} share that lane_local_id`);
      } else if (pool[0] === idx) {
        unresolved(rawRef, "self-reference: a ticket cannot depend on itself");
      } else {
        const target = numbered[pool[0]].id;
        if (!resolved.includes(target)) resolved.push(target);
      }
    }

    const ticket: Omit<AllocatedTicket, "backlogRow"> = {
      id: n.id,
      laneLocalId: n.entry.laneLocalId,
      lane: n.lane,
      title: n.entry.title,
      priority: n.entry.priority,
      dependsOn: resolved,
      body: n.entry.body,
      ...(n.entry.source !== undefined && { source: n.entry.source }),
    };
    allocated.push({ ...ticket, backlogRow: formatBacklogRow(ticket) });
  });

  return { allocated, unresolvedDependencies, maxAllocatedId: next };
}

const BACKLOG_ROW_ID_RE = /^[ \t]*\|[ \t]*E(\d+)[A-Za-z]*[ \t]*\|/;

export function extractMaxBacklogId(backlogText: string): number {
  let max = 0;
  for (const line of backlogText.split("\n")) {
    const m = line.match(BACKLOG_ROW_ID_RE);
    if (!m) continue;
    const n = Number(m[1]);
    if (n > max) max = n;
  }
  return max;
}

const BACKLOG_ROW_FULL_ID_RE = /^[ \t]*\|[ \t]*(E\d+[A-Za-z]*)[ \t]*\|/;

export function findAppliedProvenance(backlogText: string, lane: string): Map<string, string> {
  const out = new Map<string, string>();
  const head = provenancePrefix(tableCell(lane), "").slice(0, -1);
  for (const line of backlogText.split("\n")) {
    const row = line.match(BACKLOG_ROW_FULL_ID_RE);
    if (!row) continue;
    let from = 0;
    for (;;) {
      const at = line.indexOf(head, from);
      if (at === -1) break;
      const idStart = at + head.length;
      const idEnd = line.indexOf("`", idStart);
      if (idEnd === -1) break;
      from = idStart;
      const delim = line[idEnd + 1];
      if (delim !== ")" && delim !== ";") continue;
      const laneLocalId = line.slice(idStart, idEnd).replace(/\\\|/g, "|");
      if (laneLocalId.length > 0 && !out.has(laneLocalId)) out.set(laneLocalId, row[1]);
    }
  }
  return out;
}

const TICKET_TABLE_HEADER_RE = /^\|\s*id\s*\|\s*desc\s*\|\s*priority\s*\|/;

export function appendBacklogRows(backlogText: string, rows: string[]): string {
  if (rows.length === 0) return backlogText;
  const hadTrailingNewline = backlogText.endsWith("\n");
  const lines = (hadTrailingNewline ? backlogText.slice(0, -1) : backlogText).split("\n");
  const header = lines.findIndex((l) => TICKET_TABLE_HEADER_RE.test(l));
  if (header === -1) {
    throw new Error("docs/backlog.md: ticket table header `| id | desc | priority | ...` not found");
  }
  let last = header;
  while (last + 1 < lines.length && lines[last + 1].startsWith("|")) last++;
  lines.splice(last + 1, 0, ...rows);
  return lines.join("\n") + (hadTrailingNewline ? "\n" : "");
}

export function detectOrphanLanes(
  branches: { branch: string; hasUnappliedPendingTickets: boolean }[],
  liveWorktreeBranches: string[],
): { orphans: string[] } {
  const live = new Set(liveWorktreeBranches);
  const orphans: string[] = [];
  const seen = new Set<string>();
  for (const { branch, hasUnappliedPendingTickets } of branches) {
    if (hasUnappliedPendingTickets !== true || live.has(branch) || seen.has(branch)) continue;
    seen.add(branch);
    orphans.push(branch);
  }
  return { orphans };
}

export function markApplied(fileText: string, appliedLaneLocalIds: string[]): string {
  const wanted = new Set(appliedLaneLocalIds.map((id) => id.trim()));
  if (wanted.size === 0) return fileText;

  const { lines, blocks, appliedSections } = scanPendingFile(fileText);

  const toMove: ScannedBlock[] = [];
  const taken = new Set<string>();
  for (const block of blocks) {
    if (block.archived || block.end === -1) continue;
    const blockText = lines.slice(block.start, block.end + 1).join("\n");
    const parsed = parsePendingTickets(blockText, "");
    const entry = parsed.entries[0];
    if (!entry || !wanted.has(entry.laneLocalId) || taken.has(entry.laneLocalId)) continue;
    taken.add(entry.laneLocalId);
    toMove.push(block);
  }
  if (toMove.length === 0) return fileText;

  const isBlank = (s: string | undefined): boolean => s !== undefined && s.trim().length === 0;

  const drop = new Set<number>();
  const moved: string[][] = [];
  for (const block of toMove) {
    for (let i = block.start; i <= block.end; i++) drop.add(i);
    if (isBlank(lines[block.end + 1]) && block.end + 1 < lines.length - 1) drop.add(block.end + 1);
    moved.push(lines.slice(block.start, block.end + 1));
  }

  const archivedLines: string[] = [];
  for (const blockLines of moved) {
    archivedLines.push("", ...blockLines);
  }

  const out: string[] = [];
  const target = appliedSections[0];
  if (target) {
    let insertAt = target.end;
    while (insertAt - 1 > target.heading && isBlank(lines[insertAt - 1])) insertAt--;
    for (let i = 0; i < lines.length; i++) {
      if (i === insertAt) out.push(...archivedLines);
      if (!drop.has(i)) out.push(lines[i]);
    }
    if (insertAt >= lines.length) out.push(...archivedLines);
    return out.join("\n");
  }

  for (let i = 0; i < lines.length; i++) {
    if (!drop.has(i)) out.push(lines[i]);
  }
  const hadTrailingNewline = fileText.endsWith("\n");
  while (out.length > 0 && isBlank(out[out.length - 1])) out.pop();
  if (out.length > 0) out.push("");
  out.push("## Applied", ...archivedLines);
  return out.join("\n") + (hadTrailingNewline ? "\n" : "");
}
