// Coded by @sr-engineer
// Registry pattern: one declarative registry per surface. index.ts iterates
// TOOL_REGISTRY / PROMPT_REGISTRY, so adding a tool or prompt is one entry
// here instead of a JSON Schema literal, zod const and dispatcher case.
// Placement is load-bearing: this file stays under tools/ so
// test/error-code-contract.test.mjs's CODE_SOURCE_FILES glob scans it.
import * as fs from "node:fs";
import * as path from "node:path";
import { z } from "zod";
import { handleDetectDrift } from "./drift.js";
import { isInsideWorkspace, DISPATCH_PIN_TIER_VALUES } from "./handoff-parse.js";
import { READ_VIEW_MARKER_PREFIX } from "./handoff-types.js";
import { handleSync } from "./sync.js";
import { handleSwitchRole } from "./role.js";
import { handleGetNextTask, handleCompleteTask, handleRollbackTask, handleVoidTask, handleAddTask, } from "./tasks.js";
import { handleUpdateState, handleGetState } from "./handoff-orchestrator.js";
import { handleIndexPrd, handleClearPrdChunks, DEFAULT_EMBEDDING_MODEL } from "./rag.js";
import { handleGateStats } from "./gate-stats.js";
import { emitGateTelemetry } from "./telemetry.js";
import { ALL_GATE_CODES } from "../gates/registry.js";
import { PASS_IDENTITY_REFINE_MESSAGE, QA_PASS_REFINE_MESSAGE } from "./transitions.js";
/** zod error for a resume_of value other than "code-reviewer". */
export const RESUME_OF_ENUM_MESSAGE = 'resume_of accepts only "code-reviewer"; pm:In_Progress → qa-engineer:In_Progress is an ordinary edge, so omit resume_of there.';
// ==========================================
// Telemetry for rejections raised by zod (E303)
// ==========================================
// A gate code raised inside a zod schema (today DISPATCH_PIN_TIER_REJECTED,
// producer "tool-boundary") rejects before any handler runs, so the handler-side
// emitGateTelemetry calls never see it. defineTool.run therefore emits for every
// zod issue whose message starts with a registered gate code, using the RAW
// arguments (they failed validation, so each field is read defensively).
const GATE_CODE_SET = new Set(ALL_GATE_CODES);
// The leading upper-snake token of an issue message, matched as a whole word so
// one code that is a prefix of a longer token is never mistaken for it.
const ISSUE_GATE_CODE_RE = /^([A-Z][A-Z0-9_]*)(?![A-Za-z0-9_])/;
function rawStringField(rawArgs, key) {
    if (!rawArgs || typeof rawArgs !== "object" || Array.isArray(rawArgs))
        return null;
    const value = rawArgs[key];
    return typeof value === "string" ? value : null;
}
// Best-effort and never throws: the caller always rethrows the original
// ZodError untouched. The sidecar lives under the workspace, so the emit is
// skipped unless workspace_path is an absolute path naming an existing
// directory that is not inside any `.current` dir: an unvalidated
// caller-supplied path must not cause directories to be created anywhere
// else on disk.
function emitZodGateTelemetry(rawArgs, err) {
    try {
        const rawPath = rawStringField(rawArgs, "workspace_path");
        if (rawPath === null || !path.isAbsolute(rawPath))
            return;
        // A path at or below a `.current` dir is never a workspace root: emitting
        // there would create a stray nested `.current/**` tree (E317, E324). The
        // test is on whole segments of the normalized path, so `<ws>/.current/..`
        // is judged after normalization and a dir merely named like
        // `my.current-ws` still emits.
        const workspacePath = path.resolve(rawPath);
        if (workspacePath.split(path.sep).includes(".current"))
            return;
        if (!fs.statSync(workspacePath).isDirectory())
            return;
        const agentId = rawStringField(rawArgs, "agent_id");
        const feature = rawStringField(rawArgs, "active_feature");
        for (const issue of err.issues) {
            const match = ISSUE_GATE_CODE_RE.exec(issue.message);
            if (match && GATE_CODE_SET.has(match[1])) {
                emitGateTelemetry(workspacePath, match[1], agentId, feature);
            }
        }
    }
    catch {
        // Observability only — a missing workspace, a hostile getter on the raw
        // args or a sidecar failure must never replace the validation error.
    }
}
export function defineTool(spec) {
    return {
        name: spec.name,
        description: spec.description,
        inputSchema: spec.inputSchema,
        // spec.zodSchema is the CONCRETE TSchema (not the erased z.ZodTypeAny),
        // so .parse() returns z.infer<TSchema> — NOT `any` — and feeds a handler
        // typed for exactly that. Erasure to (unknown)=>Promise happens at the
        // `run` boundary. No cast, no `any`, at any point.
        // A parse failure still throws SYNCHRONOUSLY, and the very same ZodError
        // instance is rethrown after the telemetry emit, so index.ts formats it
        // exactly as before. (E303)
        run: (rawArgs) => {
            let args;
            try {
                args = spec.zodSchema.parse(rawArgs);
            }
            catch (err) {
                if (err instanceof z.ZodError)
                    emitZodGateTelemetry(rawArgs, err);
                throw err;
            }
            return spec.handler(args);
        },
    };
}
// ==========================================
// Runtime validation schemas (zod)
// ==========================================
const absoluteWorkspacePath = z
    .string()
    .min(1)
    .refine((p) => path.isAbsolute(p), { message: "workspace_path must be an absolute path" });
const WorkspaceOnly = z.object({
    workspace_path: absoluteWorkspacePath,
});
// Reject a free-text field whose TRIMMED TAIL is leftover tool-call tag markup
// bled in by a malformed multi-argument call (e.g. `</invoke>`). It needs BOTH
// tail position AND a tool-call signal (an attribute assignment `name="..."`
// or a close-tag slash), so prose ending on a bare `<placeholder>` or a TS
// generic like `Promise<void>` is accepted. (E86)
// Why: specs/e260b-rationale.md (tools/registry.ts)
const TRAILING_TAG_FRAGMENT_RE = /<\/?[A-Za-z_][\w.:-]*(?:\s+[A-Za-z_][\w.:-]*(?:\s*=\s*(?:"[^"]*"|"[^"\s]*$))?)*\s*\/?>?$/;
// A genuine tool-call signal: a close-tag slash, or an attribute assignment
// (`name="value"`, optionally with the closing quote truncated away).
function hasToolCallSignal(tagFragment) {
    return tagFragment.startsWith("</") || /=\s*"/.test(tagFragment);
}
function hasTrailingTagFragment(value) {
    // Trailing trim strips U+200B (zero width space, escaped rather than
    // embedded literally — an invisible literal in source is one silent
    // autofix/edit away from disappearing with no visible diff) alongside
    // ordinary whitespace: plain `trimEnd()` leaves a trailing ZWS in place,
    // which would otherwise let a tag fragment hide past the tail check.
    const trimmed = value.replace(/[\s\u200B]+$/, "");
    const lastLt = trimmed.lastIndexOf("<");
    if (lastLt === -1)
        return false;
    const tail = trimmed.slice(lastLt);
    if (!TRAILING_TAG_FRAGMENT_RE.test(tail))
        return false;
    return hasToolCallSignal(tail);
}
// Rejection message text, quoted verbatim from the spec's Copy/Strings table
// except for the "<field>" substitution the table declares.
// (specs/e92-e86-handoff-write-boundary.md)
function trailingTagFragmentMessage(field) {
    return `Field "${field}" appears to end with leftover tool-call markup (a trailing tag fragment) — this usually means a malformed multi-argument call bled into this field. Re-issue the call with each argument in its own tag.`;
}
// E181 — handoff.md stores each pending_notes entry as one `- <note>` line and
// each completed_tasks id as one `- [x] <id>` line, and reads them back with
// line-anchored regexes. Any value that cannot survive that round trip is
// rejected here, at the tool boundary, in both storage modes, before any gate.
// The line-break class is the four characters JS `.` and `^`/m treat as line
// ends (same class as tools/tasks-file.ts containsLineBreak), escaped rather
// than embedded literally. (specs/e135-handoff-notes-ledger.md AC2–AC5a)
const LINE_BREAK_RE = /[\r\n\u2028\u2029]/;
function hasLineBreak(value) {
    return LINE_BREAK_RE.test(value);
}
// Rejection message texts, quoted verbatim from the spec's Copy/Strings table
// except for the "{i}" index substitution the table declares.
function noteMultilineMessage(i) {
    return `pending_notes[${i}] contains a line break. handoff.md stores each note as one list line, so a multi-line note would be split or forged on read-back. Send each line as its own note.`;
}
function noteBracketLedMessage(i) {
    return `pending_notes[${i}] starts with "[". handoff.md skips a "[" -led list line on read-back (it reads as a checkbox), so the note would be lost. Reword it so it does not start with "[".`;
}
function noteEmptySentinelMessage(i) {
    return `pending_notes[${i}] is empty or an empty-section sentinel ("(none)", "無") and would be dropped on read-back. Remove it or reword it.`;
}
function ledgerEmptyMessage(i) {
    return `completed_tasks[${i}] is empty or whitespace-only. handoff.md would write it as a bare "- [x]" line and lose it on read-back.`;
}
function ledgerMultilineMessage(i) {
    return `completed_tasks[${i}] contains a line break. handoff.md stores each completed id as one "- [x]" line, so the id would be split, or forge another id, on read-back.`;
}
function noteReadViewMessage(i) {
    return `pending_notes[${i}] contains tw_get_state read-view display text (the "${READ_VIEW_MARKER_PREFIX}" marker or a legacy "…[truncated]" / "further note(s) omitted" marker), not an author's note. Drop it before writing; the omitted notes are still on disk.`;
}
// E135 — true when a note carries tw_get_state display text rather than an
// author's words: the shared read-view prefix anywhere in the note
// (containment, AC12), or one of the two shapes the pre-E138 reader emitted
// (a "…[truncated]" suffix; E92's whole-note omission marker). The legacy
// literals live only here — the reader no longer emits them.
const LEGACY_OMITTED_MARKER_RE = /^…\[\d+ further note\(s\) omitted — see pending_notes_truncated\]$/;
function isReadViewDisplayText(note) {
    return (note.includes(READ_VIEW_MARKER_PREFIX) ||
        note.trimEnd().endsWith("…[truncated]") ||
        LEGACY_OMITTED_MARKER_RE.test(note.trim()));
}
// First round-trip defect of one note, or null — at most ONE issue per note,
// in precedence order: multiline → read-view → bracket-led → empty-sentinel.
function pendingNoteRoundTripIssue(note, i) {
    if (hasLineBreak(note))
        return noteMultilineMessage(i);
    if (isReadViewDisplayText(note))
        return noteReadViewMessage(i);
    if (/^\s*\[/.test(note))
        return noteBracketLedMessage(i);
    const trimmed = note.trim();
    if (trimmed === "" || trimmed === "(none)" || trimmed === "無")
        return noteEmptySentinelMessage(i);
    return null;
}
// First round-trip defect of one completed_tasks id, or null (multiline →
// empty).
function completedTaskIdRoundTripIssue(id, i) {
    if (hasLineBreak(id))
        return ledgerMultilineMessage(i);
    if (id.trim() === "")
        return ledgerEmptyMessage(i);
    return null;
}
// E300 — fixed sentence of the dispatch_pins rejection; the value is the
// dynamic part. Built from the tier list (E308); it must render byte-for-byte
// as gates/registry.ts hintStatic, which stays a literal because that module
// is an import-free leaf.
const DISPATCH_PIN_TIER_HINT = `is not a model tier; allowed: ${DISPATCH_PIN_TIER_VALUES.join(", ")}`;
const DISPATCH_PIN_TIER_ECHO_MAX = 100;
// JSON Schema for one dispatch_pins value in the tw_update_state inputSchema.
// A fresh array per call so the eight role entries never share a mutable
// reference. (E308)
function dispatchPinTierJsonSchema() {
    return { type: "string", enum: [...DISPATCH_PIN_TIER_VALUES] };
}
// One dispatch_pins value: a closed enum whose rejection names the received
// value (echo bounded so an oversize input cannot bloat the envelope); the
// role is carried by the zod issue path.
const dispatchPinTier = z
    .enum(DISPATCH_PIN_TIER_VALUES, {
    error: (iss) => {
        const input = iss.input;
        const raw = typeof input === "string" ? input : String(JSON.stringify(input) ?? input);
        const clipped = raw.length > DISPATCH_PIN_TIER_ECHO_MAX ? `${raw.slice(0, DISPATCH_PIN_TIER_ECHO_MAX)}…` : raw;
        const echo = typeof input === "string" ? JSON.stringify(clipped) : clipped;
        return `DISPATCH_PIN_TIER_REJECTED: ${echo} ${DISPATCH_PIN_TIER_HINT}`;
    },
})
    .optional();
// C0 controls (includes \t \n \v \f \r), DEL, NEL, and the two JS regex line
// terminators that `^` in m-flag mode treats as a line start. (E161)
const QA_SUITE_COMMAND_FORBIDDEN_RE = /[\u0000-\u001F\u007F\u0085\u2028\u2029]/;
// One-line string for the judge-report fields: bounded, and refused when it
// holds a character QA_SUITE_COMMAND_FORBIDDEN_RE forbids, so no value can add
// a line or a row to a section the server writes. (E556)
function oneLineField(name, max) {
    return z
        .string()
        .max(max)
        .refine((s) => !QA_SUITE_COMMAND_FORBIDDEN_RE.test(s), {
        message: `${name} must be one line: no control characters, U+0085, U+2028 or U+2029`,
    });
}
// One row of expected_red_diff.still_red / red_off_manifest. (E556)
const expectedRedDiffRow = z
    .object({
    test: oneLineField("expected_red_diff test", 500),
    disposition: oneLineField("expected_red_diff disposition", 200),
})
    .strict();
// expected_red_diff: "skipped-no-manifest", or the diff's exceptions against
// the manifest (a manifest test now green is not listed). (E556)
export const EXPECTED_RED_DIFF_SKIPPED = "skipped-no-manifest";
const expectedRedDiff = z.union([
    z.literal(EXPECTED_RED_DIFF_SKIPPED),
    z
        .object({
        manifest_entries: z.number().int().min(0),
        still_red: z.array(expectedRedDiffRow).max(200),
        red_off_manifest: z.array(expectedRedDiffRow).max(200),
    })
        .strict(),
]);
// ac_execution_log: one entry per ticket scenario (or proof: AC); the server
// writes each as `- <scenario_id> — <ran> — <outcome> — <result>`. (E556)
const acExecutionLogEntry = z
    .object({
    scenario_id: oneLineField("ac_execution_log scenario_id", 64),
    ran: oneLineField("ac_execution_log ran", 300),
    outcome: oneLineField("ac_execution_log outcome", 200),
    result: z.enum(["pass", "fail", "manual"]),
})
    .strict();
const UpdateStateArgs = z
    .object({
    workspace_path: absoluteWorkspacePath,
    active_feature: z.string().min(1).max(500),
    status: z.enum(["In_Progress", "PASS", "FAIL", "Blocked"]),
    completed_tasks: z.array(z.string().max(500)).max(200).optional().default([]),
    pending_notes: z.array(z.string().max(1000)).max(50).optional().default([]),
    blocking_reason: z.string().max(2000).optional(),
    agent_id: z.string().max(200).optional(),
    // QA review notes attached when (status in {PASS, FAIL}) and
    // (agent_id is the judge, code-reviewer). Storage records the review to
    // qa_reports/review_<id>.md (file mode) or the reports table (SQLite).
    qa_review: z.string().max(10000).optional(),
    // qa_suite_result: the judge's structured suite figures. Shape-checked here;
    // recorded by QA_REVIEW_RECORD as one fixed server-formatted line at the
    // head of the judge-report section. Never persisted to the handoff. passed
    // < total is recorded as given, not rejected. (E161) exit_code and failed
    // (E556) are required on a code-reviewer PASS of a feature pinned at
    // evidence schema 4 in file mode, and checked there against a clean run.
    qa_suite_result: z
        .object({
        passed: z.number().int().min(0),
        total: z.number().int().min(1),
        failed: z.number().int().min(0).optional(),
        exit_code: z.number().int().min(0).max(255).optional(),
        command: z
            .string()
            .min(1)
            .max(200)
            .refine((s) => !QA_SUITE_COMMAND_FORBIDDEN_RE.test(s), {
            message: "qa_suite_result.command must be one line: no control characters, U+0085, U+2028 or U+2029",
        })
            .refine((s) => s.trim().length > 0, {
            message: "qa_suite_result.command must not be blank",
        })
            .optional(),
    })
        .strict()
        .refine((r) => r.passed <= r.total, {
        message: "qa_suite_result.passed must not exceed qa_suite_result.total",
        path: ["passed"],
    })
        .optional(),
    // Judge-report fields (E556): the server writes them into
    // qa_reports/review_<id>.md (file mode) after the qa_review text; under
    // evidence schema 4 a file-mode code-reviewer PASS is checked against them.
    // SQLite mode shape-checks them and records nothing new.
    expected_red_diff: expectedRedDiff.optional(),
    ac_execution_log: z.array(acExecutionLogEntry).max(200).optional(),
    // Optional absolute path to this workspace's PRD. PM typically sets it
    // once; downstream roles can omit it (storage preserves the prior value).
    // Consumed by the RAG lazy-reindex hook (prompts/build.ts:appendSpecContext).
    prd_path: z
        .string()
        .min(1)
        .refine((p) => path.isAbsolute(p), { message: "prd_path must be absolute" })
        .optional(),
    // v4 — scope-decision attestation (server-scope-decision-gate). The PM sets
    // scope_decision: "single-feature" on its pm:In_Progress write to record the
    // scope decision the CUT_APPROVAL_REQUIRED gate requires on a design-armed
    // build entry; scope_decision_why is optional free text.
    scope_decision: z.enum(["single-feature"]).optional(),
    scope_decision_why: z.string().max(2000).optional(),
    // v5 — cut-approval attestation (pm-cut-approval-gate). PM sets
    // cut_approved: true on its pm:In_Progress write AFTER inline cut draft +
    // human approval, to clear the CUT_APPROVAL_REQUIRED gate on the
    // pm:In_Progress → {architect,qa-engineer}:In_Progress build-entry edge.
    cut_approved: z.boolean().optional(),
    // v6 — external-reference ledger (b8-external-ref-ledger). PM records one
    // entry per external artifact its spec references during the Resource Audit
    // Gate. Passing the field REPLACES the whole array (wholesale, never
    // merged). Closed state enum (AC-9): an out-of-enum
    // state is rejected by zod before the gate runs, no server error code.
    external_refs: z
        .array(z.object({
        ref: z.string().min(1).max(1000),
        state: z.enum(["fetched", "indexed", "user-confirmed-ignorable", "unresolved"]),
    }))
        .max(200)
        .optional(),
    // v7 — protocol fields (c9-protocol-fields). Closed enums (AC-2): an
    // out-of-enum value is rejected here, at the tool boundary, before any
    // gate runs (mirrors external_refs.state). All three are TRANSIENT,
    // write-scoped (AC-3): storage emits them only when set on THIS write —
    // never preserved across omitting writes.
    // next_role: advisory single-hop routing directive; enum-shape validation
    // ONLY — deliberately NOT cross-checked against ALLOWED_TRANSITIONS (AC-6).
    next_role: z
        .enum([
        "pm",
        "researcher",
        "design-auditor",
        "architect",
        "sr-engineer",
        "code-reviewer",
        "qa-engineer",
        "release-engineer",
    ])
        .optional(),
    // resume_of: Amend-Resume target; consumed by validateTransition via
    // TransitionRequest.next_resume_of (AC-4). Only code-reviewer can be
    // resumed; pm -> qa-engineer is an ordinary edge.
    resume_of: z.enum(["code-reviewer"], { error: RESUME_OF_ENUM_MESSAGE }).optional(),
    // review_verdict: code-reviewer verdict; checked against status by the
    // REVIEW_VERDICT_STATUS_MISMATCH orchestrator gate (AC-5).
    review_verdict: z.enum(["APPROVED", "CHANGES_REQUESTED"]).optional(),
    // v8 dispatch_pins map: CLOSED KEYS (the 8 AgentName literals; `.strict()`
    // rejects an unknown key here), CLOSED VALUES (E300: one of the four tier
    // names in DISPATCH_PIN_TIER_VALUES; any other value is rejected here,
    // before the pipeline, with DISPATCH_PIN_TIER_REJECTED — the zod issue
    // path carries the role, so the formatted rejection reads
    // "dispatch_pins.<role>: DISPATCH_PIN_TIER_REJECTED: ..."). That value
    // check runs here at the tool boundary in file and SQLite mode alike.
    // Feature-scoped: REPLACES the whole map when provided, carried across
    // same-feature writes, dropped on active_feature change. The map itself
    // gates no transition and is persisted in file mode only.
    dispatch_pins: z
        .object({
        pm: dispatchPinTier,
        researcher: dispatchPinTier,
        "design-auditor": dispatchPinTier,
        architect: dispatchPinTier,
        "sr-engineer": dispatchPinTier,
        "code-reviewer": dispatchPinTier,
        "qa-engineer": dispatchPinTier,
        "release-engineer": dispatchPinTier,
    })
        .strict()
        .optional(),
    // dispatch_mode: closed two-value enum, rejected here before any gate.
    // Absence === "feature"; never seeded. Feature-scoped like dispatch_pins:
    // carried across same-feature writes, dropped on active_feature change,
    // NOT re-armed on PM re-entry. "bugfix" arms the file-mode repro-first
    // check (REPRO_MANIFEST_MISSING) on the sr-engineer -> code-reviewer
    // edge. File-mode only. (E2, v11)
    dispatch_mode: z.enum(["feature", "bugfix"]).optional(),
    // cut_approved_source: client-set free text, NOT validated here. The
    // server cannot verify a claim about another workspace, so
    // tools/handoff-parse.ts silently drops a value not shaped
    // "inherited:<parent-feature>" (contrast evidence_schema, which the server
    // stamps itself and so has no arg). Feature-scoped like dispatch_mode;
    // recording only, no gate reads it. File-mode only. (E114, v14)
    cut_approved_source: z.string().max(200).optional(),
    // Per-hop dispatch-mechanism attestation: dispatch_mechanism is a closed
    // three-value enum checked here; dispatch_mechanism_tier is bounded free
    // text (the model-tier vocabulary is not this server's). Attested, NOT
    // verified; this write only, never carried forward; no gate reads either.
    // File-mode only. (E99, v15)
    dispatch_mechanism: z.enum(["task", "switch_role", "inline"]).optional(),
    dispatch_mechanism_tier: z.string().max(40).optional(),
    // lease_override: human-attested FEATURE_LEASE_HELD bypass on any edge,
    // read only by the orchestrator lease gate; requires a pending_notes[0]
    // line matching /^lease-override:/ (gates/lease-override.ts). Attested,
    // NO schema bump (never in frontmatter): this write only, file-mode only.
    lease_override: z.boolean().optional(),
    // v9 review_task_ids: the task id(s) the qa_review evidence auto-record
    // targets. Transient, never persisted; read only by the orchestrator's id
    // resolution: review_task_ids if non-empty, else completed_tasks; both
    // empty on a qa_review-bearing write is rejected with
    // QA_REVIEW_TARGET_REQUIRED (no "every open task" fallback).
    review_task_ids: z.array(z.string().max(500)).max(200).optional(),
})
    // PASS identity: only code-reviewer, the judge, may write PASS. A
    // qa-engineer PASS gets the longer message naming the judge and the
    // migration doc. The object is not .strict(): an unknown key an old
    // client still sends is stripped, not rejected.
    .superRefine((d, ctx) => {
    if (d.status === "PASS" && d.agent_id !== "code-reviewer") {
        ctx.addIssue({
            code: "custom",
            path: ["agent_id"],
            message: d.agent_id === "qa-engineer" ? QA_PASS_REFINE_MESSAGE : PASS_IDENTITY_REFINE_MESSAGE,
        });
    }
})
    // Mirror tw_index_prd's path-traversal guard: if prd_path is given it MUST
    // resolve inside workspace_path.
    .refine((d) => {
    if (!d.prd_path)
        return true;
    return isInsideWorkspace(d.workspace_path, path.resolve(d.workspace_path, d.prd_path));
}, { message: "prd_path must be inside workspace_path (no traversal)", path: ["prd_path"] })
    // Reject a workspace_path that points at the .current state directory rather
    // than the workspace root. The server resolves every state file under this
    // path's .current/ tree (lane-scoped .current/<lane>/handoff.md, sidecars,
    // the flat legacy fallback, .current/history/); a basename of ".current"
    // would nest all of it under .current/.current/ instead of failing loud.
    .refine((d) => path.basename(d.workspace_path) !== ".current", {
    message: "workspace_path must be the workspace root, not the .current state directory",
    path: ["workspace_path"],
})
    // Reject the canonical JS object-stringification sentinel. When a caller
    // passes active_feature as an object, the MCP transport stringifies it to
    // "[object Object]" before Zod sees it; persisting that verbatim corrupts
    // the handoff. Exact-string equality is the only check possible here — the
    // object is already stringified before this layer runs.
    .refine((d) => d.active_feature !== "[object Object]", {
    message: "active_feature must be a plain string id, not a serialised object",
    path: ["active_feature"],
})
    // Trailing tag-fragment check — see hasTrailingTagFragment above. Applied
    // to every free-text field a malformed call has been seen to bleed into
    // (pending_notes, scope_decision_why, qa_review, blocking_reason).
    // Deliberately NOT a gate — this is a zod-level input-schema check, the
    // same layer as the "[object Object]" sentinel refine immediately above.
    // (E86)
    .superRefine((d, ctx) => {
    const scalarChecks = [
        { field: "scope_decision_why", value: d.scope_decision_why },
        { field: "qa_review", value: d.qa_review },
        { field: "blocking_reason", value: d.blocking_reason },
    ];
    for (const { field, value } of scalarChecks) {
        if (value !== undefined && hasTrailingTagFragment(value)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: trailingTagFragmentMessage(field),
                path: [field],
            });
        }
    }
    (d.pending_notes ?? []).forEach((note, i) => {
        if (hasTrailingTagFragment(note)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: trailingTagFragmentMessage(`pending_notes[${i}]`),
                path: ["pending_notes", i],
            });
        }
    });
})
    // Round-trip check — see pendingNoteRoundTripIssue above. A separate
    // superRefine appended AFTER the E86 one, so an E86 issue on the same note
    // keeps its place and its byte-identical message. (E181, E135)
    .superRefine((d, ctx) => {
    (d.pending_notes ?? []).forEach((note, i) => {
        const message = pendingNoteRoundTripIssue(note, i);
        if (message !== null) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: ["pending_notes", i] });
        }
    });
    (d.completed_tasks ?? []).forEach((id, i) => {
        const message = completedTaskIdRoundTripIssue(id, i);
        if (message !== null) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: ["completed_tasks", i] });
        }
    });
});
const CompleteTaskArgs = z.object({
    workspace_path: absoluteWorkspacePath,
    task_id: z.string().min(1),
    note: z.string().optional(),
    agent_id: z.string().max(200).optional(),
});
const RollbackTaskArgs = z.object({
    workspace_path: absoluteWorkspacePath,
    task_id: z.string().min(1),
    reason: z.string().min(1),
});
const VoidTaskArgs = z.object({
    workspace_path: absoluteWorkspacePath,
    task_id: z.string().min(1),
    reason: z.string().min(1),
});
const AddTaskArgs = z
    .object({
    workspace_path: absoluteWorkspacePath,
    task_id: z.string().min(1).max(200),
    description: z.string().min(1).max(2000),
    section: z.string().min(1).max(200).optional(),
})
    // Trailing tag-fragment check for tw_add_task's `description`, a free-text
    // field the same malformed-call class can bleed into (like
    // pending_notes/scope_decision_why/qa_review). (E86)
    .superRefine((d, ctx) => {
    if (hasTrailingTagFragment(d.description)) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: trailingTagFragmentMessage("description"),
            path: ["description"],
        });
    }
});
const SwitchRoleArgs = z.object({
    workspace_path: absoluteWorkspacePath,
    role: z.enum(["pm", "researcher", "design-auditor", "sr-engineer", "code-reviewer", "qa-engineer", "architect", "doc-writer", "release-engineer", "coordinator", "ticket-reviewer"]),
});
// Model name allowlist regex: HuggingFace-style "namespace/model-name" with
// alphanumerics, dot, underscore, dash, slash. Bounds user-supplied input
// before it reaches the dynamic loader.
const EMBEDDING_MODEL_RE = /^[A-Za-z0-9._\-]+\/[A-Za-z0-9._\-]+$/;
// Explicit allowlist on top of the format regex (v3.14.1): regex-only
// validation let any HF Hub repo through, and a crafted .onnx parsed by
// onnxruntime-web -> protobufjs is an RCE (CVE-2026-41242). Only
// Xenova-org-hosted models are trusted.
// Adding a model means a PR plus an .onnx provenance spot-check.
const ALLOWED_EMBEDDING_MODELS = new Set([
    "Xenova/all-MiniLM-L6-v2", // DEFAULT — small, English, 384-d
    "Xenova/bge-small-en-v1.5", // alternative — BGE small English
    "Xenova/multilingual-e5-small", // alternative — multilingual small
]);
const IndexPrdArgs = z
    .object({
    workspace_path: absoluteWorkspacePath,
    prd_path: z
        .string()
        .min(1)
        .refine((p) => path.isAbsolute(p), { message: "prd_path must be absolute" }),
    embedding_model: z
        .string()
        .max(200)
        .regex(EMBEDDING_MODEL_RE, { message: "embedding_model must match 'namespace/name' format" })
        .refine((m) => ALLOWED_EMBEDDING_MODELS.has(m), {
        message: "embedding_model must be one of: " +
            [...ALLOWED_EMBEDDING_MODELS].join(", ") +
            ". Open an issue to request additions (the allowlist guards against the protobufjs RCE chain).",
    })
        .optional(),
})
    // Path-traversal guard: prd_path MUST resolve inside workspace_path.
    // Without this, a remote HTTP caller could index /etc/passwd or ~/.ssh/config.
    .refine((d) => isInsideWorkspace(d.workspace_path, path.resolve(d.workspace_path, d.prd_path)), { message: "prd_path must be inside workspace_path (no traversal)", path: ["prd_path"] });
// ==========================================
// TOOL_REGISTRY (T-REG-05) — one defineTool(...) per tool, pairing the
// verbatim-moved hand-written JSON Schema (NOT regenerated from zod —
// Decision 7, AC-1 byte-identical tools/list) with the tool's zod schema
// and its relocated handler. Array order is FROZEN to the pre-refactor
// ListToolsRequestSchema output order (AC-1).
// ==========================================
export const TOOL_REGISTRY = [
    defineTool({
        name: "tw_get_state",
        description: "Read the workspace's handoff state: JSON { exists: true, ...state }, or { exists: false, message } " +
            "when no state exists; either may add advisory keys. File mode fails on an unparseable handoff file " +
            "or one a newer server wrote. Until it has run for the same workspace_path in this server process, " +
            "tw_update_state, tw_complete_task, tw_rollback_task, tw_void_task, tw_add_task and tw_sync fail " +
            "with ⛔ BLOCKED.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
            },
            required: ["workspace_path"],
        },
        zodSchema: WorkspaceOnly,
        handler: handleGetState,
    }),
    defineTool({
        name: "tw_update_state",
        description: "Atomically write the workspace's handoff state at the end of a role step. Returns JSON " +
            "{ success: true, updated_at, ... }, with warnings when an advisory applies. Each write is checked " +
            "against the role-transition matrix (ALLOWED_TRANSITIONS) and the gate pipeline; a rejection writes " +
            "no state and returns text starting with ⛔ and the error code, plus a hint. Also fails with " +
            "⛔ BLOCKED before tw_get_state, or ⛔ STATE DRIFT if the state changed since that read.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
                active_feature: {
                    type: "string",
                    description: "Current ticket/feature",
                },
                status: {
                    type: "string",
                    enum: ["In_Progress", "PASS", "FAIL", "Blocked"],
                    description: 'Execution status. status="PASS" requires agent_id="code-reviewer", the chain\'s judge; any other agent_id is rejected at the tool boundary.',
                },
                completed_tasks: {
                    type: "array",
                    items: { type: "string" },
                    description: 'Task ids the judge has completed for this feature. Only agent_id "code-reviewer" may grow it; a non-empty list from any other agent_id is rejected (NON_JUDGE_COMPLETED_TASKS_REJECTED). File mode: a code-reviewer list is added to the ids already recorded; kept across same-feature writes that omit it or pass []; the code-reviewer\'s FAIL write removes its review_task_ids; cleared when active_feature changes. SQLite: stored as given.',
                },
                pending_notes: {
                    type: "array",
                    items: { type: "string" },
                    description: "Notes for next agent",
                },
                blocking_reason: {
                    type: "string",
                    description: "Required when status=Blocked/FAIL",
                },
                agent_id: {
                    type: "string",
                    description: 'Agent name. Validated against ALLOWED_TRANSITIONS. PASS reserved for "code-reviewer".',
                },
                qa_review: {
                    type: "string",
                    description: "Review notes. Recorded as evidence when agent_id is \"code-reviewer\" (the judge) and status in {PASS, FAIL}.",
                },
                qa_suite_result: {
                    type: "object",
                    properties: {
                        passed: { type: "integer", minimum: 0, description: "Tests that passed." },
                        total: { type: "integer", minimum: 1, description: "Tests run; passed must not exceed it." },
                        failed: { type: "integer", minimum: 0, description: "Tests that failed." },
                        exit_code: { type: "integer", minimum: 0, maximum: 255, description: "The suite command's exit code." },
                        command: {
                            type: "string",
                            minLength: 1,
                            maxLength: 200,
                            description: "Optional exact suite command, one line (no control characters, U+0085, U+2028 or U+2029).",
                        },
                    },
                    required: ["passed", "total"],
                    additionalProperties: false,
                    description: "Structured suite result for a PASS/FAIL write by the judge (code-reviewer): {passed, total, failed?, exit_code?, command?}, integers with 0 ≤ passed ≤ total, total ≥ 1, failed ≥ 0, exit_code 0-255. Attested, not verified. When the server records the judge report (agent_id code-reviewer, status PASS or FAIL, with qa_review or, in file mode, any of qa_suite_result.exit_code, qa_suite_result.failed, expected_red_diff, ac_execution_log), it writes one fixed line at the head of the new section — `suite-result: <passed>/<total> passed, <failed> failed, exit code <exit_code> (server-recorded from qa_suite_result)`, or `…; command: <command>)` when command is given; the failed and exit-code parts only when given — followed by the qa_review text (file mode: qa_reports/review_<id>.md; SQLite: each reports row's notes, where failed and exit_code are not recorded). Ignored on any other write. Not persisted to the handoff. Transient: applies to THIS write only. File mode, feature pinned at evidence schema 4: a code-reviewer PASS without exit_code and failed is rejected MISSING_EVIDENCE, and one whose run is not clean (exit_code 0 and failed 0) or whose failed differs from the expected_red_diff.red_off_manifest rows is rejected REVIEW_VERDICT_STATUS_MISMATCH; passed < total is allowed (skipped tests).",
                },
                expected_red_diff: {
                    oneOf: [
                        { type: "string", const: "skipped-no-manifest" },
                        {
                            type: "object",
                            properties: {
                                manifest_entries: { type: "integer", minimum: 0, description: "Entry count of qa_reports/expected-red_<feature>.txt (non-blank lines not starting with #)." },
                                still_red: {
                                    type: "array",
                                    maxItems: 200,
                                    items: {
                                        type: "object",
                                        properties: {
                                            test: { type: "string", maxLength: 500 },
                                            disposition: { type: "string", maxLength: 200 },
                                        },
                                        required: ["test", "disposition"],
                                        additionalProperties: false,
                                    },
                                    description: "Manifest tests still red.",
                                },
                                red_off_manifest: {
                                    type: "array",
                                    maxItems: 200,
                                    items: {
                                        type: "object",
                                        properties: {
                                            test: { type: "string", maxLength: 500 },
                                            disposition: { type: "string", maxLength: 200 },
                                        },
                                        required: ["test", "disposition"],
                                        additionalProperties: false,
                                    },
                                    description: "Red tests not on the manifest.",
                                },
                            },
                            required: ["manifest_entries", "still_red", "red_off_manifest"],
                            additionalProperties: false,
                        },
                    ],
                    description: 'Judge-report field expected_red_diff (code-reviewer PASS/FAIL): the suite\'s reds diffed against qa_reports/expected-red_<feature>.txt — "skipped-no-manifest" with no manifest, else {manifest_entries, still_red: [{test, disposition}], red_off_manifest: [{test, disposition}]}, exceptions only (a manifest test now green is not listed). Every string one line; test ≤ 500, disposition ≤ 200 characters, each list ≤ 200 rows. File mode: the server writes it as the ## Expected-Red Diff section of each id\'s judge report, after the qa_review text. Feature pinned at evidence schema 4: a code-reviewer PASS is rejected EXPECTED_RED_DIFF_MISSING while the manifest exists and the field is missing, "skipped-no-manifest", or its manifest_entries differs from the manifest\'s entry count (or is above 0 with no manifest), and REVIEW_VERDICT_STATUS_MISMATCH while still_red is non-empty. SQLite: shape-checked only. Transient: this write only.',
                },
                ac_execution_log: {
                    type: "array",
                    maxItems: 200,
                    items: {
                        type: "object",
                        properties: {
                            scenario_id: { type: "string", maxLength: 64 },
                            ran: { type: "string", maxLength: 300 },
                            outcome: { type: "string", maxLength: 200 },
                            result: { type: "string", enum: ["pass", "fail", "manual"] },
                        },
                        required: ["scenario_id", "ran", "outcome", "result"],
                        additionalProperties: false,
                    },
                    description: "Judge-report field ac_execution_log (code-reviewer PASS/FAIL): one {scenario_id, ran, outcome, result} per ticket scenario (or per proof: AC with no ticket file); result is pass, fail or manual. Every string one line; scenario_id ≤ 64, ran ≤ 300, outcome ≤ 200 characters; ≤ 200 entries. File mode: the server writes each entry as `- <scenario_id> — <ran> — <outcome> — <result>` under ## AC Execution Log in each id's judge report, after the qa_review text, and the per-scenario check reads that section. Feature pinned at evidence schema 4: a code-reviewer PASS whose spec arms the AC Execution Log check (a proof: line or a Ticket: line) is rejected AC_EXECUTION_LOG_MISSING without it (an empty list counts as missing). SQLite: shape-checked only. Transient: this write only.",
                },
                review_task_ids: {
                    type: "array",
                    items: { type: "string" },
                    description: "Task id(s) under review — the target(s) the qa_review evidence auto-record stamps (file mode: qa_reports/review_<id>.md; SQLite: reports rows). Resolution: review_task_ids if non-empty, else completed_tasks; a qa_review-bearing PASS/FAIL write with both empty is rejected with QA_REVIEW_TARGET_REQUIRED — the server never falls back to \"every open task\". Transient: applies to THIS write only, never persisted (c9-protocol-fields convention). Required in practice on FAIL writes, where completed_tasks is legitimately empty.",
                },
                prd_path: {
                    type: "string",
                    description: "Optional absolute path to the workspace's PRD/spec file. Consumed by the RAG lazy-reindex hook.",
                },
                scope_decision: {
                    type: "string",
                    enum: ["single-feature"],
                    description: 'Scope attestation. PM sets "single-feature" on its pm:In_Progress write to record the scope decision that CUT_APPROVAL_REQUIRED also requires on a design-armed build entry, when the feature is appropriately scoped as-is (vs creating .current/feature-split.md for a multi-feature split).',
                },
                scope_decision_why: {
                    type: "string",
                    description: "Optional free-text rationale for scope_decision. Recorded for the audit trail; not validated by the server.",
                },
                cut_approved: {
                    type: "boolean",
                    description: "Ticket-cut approval attestation. PM sets cut_approved: true on its pm:In_Progress write AFTER presenting the ticket cut inline in chat and obtaining human approval, to clear the CUT_APPROVAL_REQUIRED gate before routing to architect/qa-engineer. Feature-scoped: re-armed on every PM In_Progress re-entry and on any active_feature change.",
                },
                external_refs: {
                    type: "array",
                    items: {
                        type: "object",
                        properties: {
                            ref: { type: "string" },
                            state: {
                                type: "string",
                                enum: ["fetched", "indexed", "user-confirmed-ignorable", "unresolved"],
                            },
                        },
                        required: ["ref", "state"],
                    },
                    description: "External-reference ledger (file-mode only). Array of {ref, state} entries; state ∈ {fetched, indexed, user-confirmed-ignorable, unresolved}. PM populates this during the Resource Audit Gate — one entry per external artifact the spec references. Passing it REPLACES the array wholesale (not merged). Any entry left unresolved blocks the pm:In_Progress → {architect,qa-engineer}:In_Progress build-entry hop (EXTERNAL_REFS_UNRESOLVED). Absence/empty = zero external refs found = non-blocking. Feature-scoped: preserved across same-feature writes, dropped on active_feature change.",
                },
                next_role: {
                    type: "string",
                    enum: [
                        "pm",
                        "researcher",
                        "design-auditor",
                        "architect",
                        "sr-engineer",
                        "code-reviewer",
                        "qa-engineer",
                        "release-engineer",
                    ],
                    description: "Single-hop routing directive: which role should act next. Advisory metadata only — enum-validated but NOT cross-checked against ALLOWED_TRANSITIONS. Transient: applies to THIS write only, never carried forward across writes that omit it. Replaces the legacy 'next_role: <role>' pending_notes line (handoff schema v7).",
                },
                resume_of: {
                    type: "string",
                    enum: ["code-reviewer"],
                    description: "Amend-Resume declaration: a PM mid-chain amendment resumes a stranded code-reviewer. The pm:In_Progress → code-reviewer:In_Progress resume edge is accepted ONLY when this field is \"code-reviewer\"; pm:In_Progress → qa-engineer:In_Progress is an ordinary edge and needs no resume_of. Transient: applies to THIS write only. Replaces the legacy 'resume_of: <role>' pending_notes line (handoff schema v7).",
                },
                review_verdict: {
                    type: "string",
                    enum: ["APPROVED", "CHANGES_REQUESTED"],
                    description: "Code-reviewer verdict. Server-checked for consistency against status (REVIEW_VERDICT_STATUS_MISMATCH): APPROVED requires status=PASS or In_Progress; CHANGES_REQUESTED requires status=FAIL. Optional even on code-reviewer writes — absence never fires the gate. Transient: applies to THIS write only. Replaces the legacy 'review: APPROVED|CHANGES_REQUESTED' pending_notes line (handoff schema v7).",
                },
                dispatch_pins: {
                    type: "object",
                    properties: {
                        pm: dispatchPinTierJsonSchema(),
                        researcher: dispatchPinTierJsonSchema(),
                        "design-auditor": dispatchPinTierJsonSchema(),
                        architect: dispatchPinTierJsonSchema(),
                        "sr-engineer": dispatchPinTierJsonSchema(),
                        "code-reviewer": dispatchPinTierJsonSchema(),
                        "qa-engineer": dispatchPinTierJsonSchema(),
                        "release-engineer": dispatchPinTierJsonSchema(),
                    },
                    additionalProperties: false,
                    description: "Human model-tier pins per role (file-mode only). Object whose keys are the 8 role names (unknown keys rejected) and whose values are one of the four tier names \"opus\", \"sonnet\", \"haiku\", \"fable\" — a tier name always resolves to the latest model of that tier; a fully-qualified or dated model id is NOT accepted. Any other value is rejected at the tool boundary (before any gate) with DISPATCH_PIN_TIER_REJECTED naming the role and the received value; an on-disk pin outside the four (written before this rule or by hand) is reported by tw_get_state as dispatch_pins_advisory, not rejected on read. Passing it REPLACES the map wholesale (not merged) — read the existing pins first and include every still-wanted entry. Feature-scoped: preserved across same-feature writes that omit it, dropped on active_feature change, NOT re-armed on PM re-entry. The value enum is enforced at the tool boundary in file and SQLite mode alike (DISPATCH_PIN_TIER_REJECTED); the map itself gates no transition and is persisted in file mode only. Replaces the legacy 'dispatch_pins: <role>=<model>' pending_notes convention (handoff schema v8).",
                },
                dispatch_mode: {
                    type: "string",
                    enum: ["feature", "bugfix"],
                    description: "Ticket dispatch-mode classification (file-mode only). PM sets \"bugfix\" at cut time to mark a repro-first bug-fix ticket: the server then BLOCKS the sr-engineer:In_Progress → code-reviewer:In_Progress fix-phase handoff with REPRO_MANIFEST_MISSING until qa_reports/expected-red_<feature>.txt records the failing reproduction test(s), and code-reviewer's Expected-Red Diff becomes load-bearing for PASS (every manifest entry green, no red off the manifest). Absence === \"feature\" (the default) — feature-mode chains are unaffected. Feature-scoped: preserved across same-feature writes that omit it, dropped on active_feature change, NOT re-armed on PM re-entry; opt back into the full chain by explicitly setting \"feature\". Never gates a transition edge itself (handoff schema v11).",
                },
                cut_approved_source: {
                    type: "string",
                    description: "Cut-approval inheritance attestation (handoff schema v14, e114-cut-approval-inheritance). Client-settable: the writer's own honest claim that this workspace's cut_approved: true was NOT witnessed in this workspace's own conversation turn but inherited from a parent feature's human approval. Shape: inherited:<parent-feature> — malformed values (missing prefix, empty feature name) are dropped defensively at parse time, never rejected at the boundary. Does NOT satisfy CUT_APPROVAL_REQUIRED or any other gate by itself — recording-only (see spec Out of Scope). Feature-scoped: preserved across same-feature writes that omit it (the dispatch_mode scalar algorithm), dropped on active_feature change, NOT re-armed on PM re-entry. Absence === non-inherited (the safe direction).",
                },
                dispatch_mechanism: {
                    type: "string",
                    enum: ["task", "switch_role", "inline"],
                    description: "Per-hop dispatch-mechanism self-attestation (handoff schema v15, file-mode only): which mechanism carried THIS hop — \"task\" (Task-spawned subagent), \"switch_role\" (in-context tw_switch_role), or \"inline\". Attested, not verified. Transient: applies to THIS write only, never carried forward. Recording-only — gates nothing.",
                },
                dispatch_mechanism_tier: {
                    type: "string",
                    description: "Self-reported model tier for THIS hop (handoff schema v15, file-mode only; free text ≤40 chars, e.g. \"fable\", \"opus\" — not validated against a model vocabulary). Companion to dispatch_mechanism; makes a pin-vs-actual mismatch against dispatch_pins visible in the record. Transient: applies to THIS write only. Recording-only — gates nothing.",
                },
                lease_override: {
                    type: "boolean",
                    description: "Human-attested FEATURE_LEASE_HELD bypass (file-mode only, e10-lease-override). Set true ONLY by the context that directly witnessed the human's chat-turn attestation that the incumbent lease is dead (same-context dispatch: the acting role; Task-subagent dispatch: the coordinator — the cut_approved §3.1 trust mechanics, but usable on ANY edge, not build-entry-pinned). The write MUST also carry pending_notes[0] matching /^lease-override:/ with a human-readable reason; without it the override is ignored and the write gets the ordinary FEATURE_LEASE_HELD rejection, whose hint names the missing note. Transient: applies to THIS write only, never persisted, never carried forward — a later write omitting it is evaluated by the normal lease predicate. Ignored in SQLite/HTTP mode.",
                },
            },
            required: ["workspace_path", "active_feature", "status"],
        },
        zodSchema: UpdateStateArgs,
        handler: handleUpdateState,
    }),
    defineTool({
        name: "tw_get_next_task",
        description: "Return the first unchecked, non-voided task as JSON { next: { id, description, section, " +
            "completed }, isCheckpoint, progress: { completed, total } }; isCheckpoint is true when the task " +
            "before it is in another section. Returns { allComplete: true, totalTasks } when none is left, " +
            "or { error } when there is no task list.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
            },
            required: ["workspace_path"],
        },
        zodSchema: WorkspaceOnly,
        handler: handleGetNextTask,
    }),
    defineTool({
        name: "tw_complete_task",
        description: 'Mark task completed [x]. Reserved for code-reviewer, the chain\'s judge — pass agent_id="code-reviewer".',
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
                task_id: {
                    type: "string",
                    description: "Task ID",
                },
                note: {
                    type: "string",
                    description: "Optional note",
                },
                agent_id: {
                    type: "string",
                    description: 'Must be "code-reviewer". Other values rejected.',
                },
            },
            required: ["workspace_path", "task_id"],
        },
        zodSchema: CompleteTaskArgs,
        handler: handleCompleteTask,
    }),
    defineTool({
        name: "tw_add_task",
        description: "Append a task to the active task list. Works in both stdio (markdown) and HTTP/SQLite modes.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
                task_id: {
                    type: "string",
                    description: "Unique task ID (e.g. T01, JIRA-42)",
                },
                description: {
                    type: "string",
                    description: "Task description",
                },
                section: {
                    type: "string",
                    description: "Optional section heading (defaults to 'Active')",
                },
            },
            required: ["workspace_path", "task_id", "description"],
        },
        zodSchema: AddTaskArgs,
        handler: handleAddTask,
    }),
    defineTool({
        name: "tw_rollback_task",
        description: "Turn a checked task back to unchecked and record `(reverted: <reason>)` on it. Returns JSON " +
            "{ success: true, taskId, marked: \"reverted\", reason }, or { error } when there is no task list, " +
            "the task is unknown or unchecked, or (file mode) task_id or reason has a line break. Touches the " +
            "task list only, not the handoff state or its completed_tasks. ⛔ BLOCKED before tw_get_state.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
                task_id: {
                    type: "string",
                    description: "Task ID",
                },
                reason: {
                    type: "string",
                    description: "Rollback reason",
                },
            },
            required: ["workspace_path", "task_id", "reason"],
        },
        zodSchema: RollbackTaskArgs,
        handler: handleRollbackTask,
    }),
    defineTool({
        name: "tw_void_task",
        description: "Void an unchecked task that should never have existed (not one done and then undone). Returns " +
            "JSON { success: true, taskId, marked: \"voided\", reason }, or { error } when the task is checked " +
            "or in the handoff's completed_tasks (the message names the fix), unknown, already voided " +
            "(alreadyVoided: true), or (file mode) task_id or reason has a line break. A voided task drops out " +
            "of tw_get_next_task, tw_detect_drift and tw_sync, and tw_add_task refuses its id. ⛔ BLOCKED " +
            "before tw_get_state.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
                task_id: {
                    type: "string",
                    description: "Task ID",
                },
                reason: {
                    type: "string",
                    description: "Why this row should never have existed",
                },
            },
            required: ["workspace_path", "task_id", "reason"],
        },
        zodSchema: VoidTaskArgs,
        handler: handleVoidTask,
    }),
    defineTool({
        name: "tw_detect_drift",
        description: "Compare the handoff state with the task list. Returns JSON { driftDetected, details, " +
            "handoffLastTask, tasksCompleted, tasksIncomplete, fanoutAdvisory, " +
            "evidenceBackedIds }; details has one line per finding, and fanoutAdvisory is null or a note " +
            "that never sets driftDetected. State written by a newer server is reported as drift. Repairs " +
            "nothing (tw_sync copies handoff completions to the task list). Run it after tw_get_state.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
            },
            required: ["workspace_path"],
        },
        zodSchema: WorkspaceOnly,
        handler: handleDetectDrift,
    }),
    defineTool({
        name: "tw_sync",
        description: "Reconcile tasks.md checkboxes to the authoritative handoff.completed_tasks " +
            "(handoff → tasks only). Use after background/parallel subagents or inline-coordinator " +
            "execution leaves drift (run tw_detect_drift first). NEVER promotes a tasks.md-only " +
            "completion into handoff (that needs a code-reviewer PASS); vibe-drift is reported, not synced.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
            },
            required: ["workspace_path"],
        },
        zodSchema: WorkspaceOnly,
        handler: handleSync,
    }),
    defineTool({
        name: "tw_switch_role",
        description: "Return the named role's SOP text for the agent to read. " +
            "CONTEXT LOADING ONLY — the server does NOT enforce a role swap or block other tools; " +
            "the agent must voluntarily follow the returned SOP. Coordinator calls this to route complex tasks.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
                role: {
                    type: "string",
                    enum: ["pm", "researcher", "design-auditor", "sr-engineer", "code-reviewer", "qa-engineer", "architect", "doc-writer", "release-engineer", "coordinator", "ticket-reviewer"],
                    description: "Target role to switch into",
                },
            },
            required: ["workspace_path", "role"],
        },
        zodSchema: SwitchRoleArgs,
        handler: handleSwitchRole,
    }),
    defineTool({
        name: "tw_index_prd",
        description: "Chunk and embed a PRD file into the SQLite RAG index. SQLite mode only.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: { type: "string", description: "Absolute workspace path" },
                prd_path: { type: "string", description: "Absolute path to the PRD/spec file to index" },
                embedding_model: { type: "string", description: `Embedding model name (default: ${DEFAULT_EMBEDDING_MODEL})` },
            },
            required: ["workspace_path", "prd_path"],
        },
        zodSchema: IndexPrdArgs,
        handler: handleIndexPrd,
    }),
    defineTool({
        name: "tw_clear_prd_chunks",
        description: "Drop all RAG chunks for a workspace. Ops escape hatch for manual GC. SQLite mode only; no-op (informational) in file mode.",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: { type: "string", description: "Absolute workspace path" },
            },
            required: ["workspace_path"],
        },
        zodSchema: WorkspaceOnly,
        handler: handleClearPrdChunks,
    }),
    defineTool({
        name: "tw_gate_stats",
        description: "Aggregate telemetry.jsonl (gate fires) + metrics.jsonl (per-feature outcomes) across every copy in the " +
            "workspace's .current/ tree (live lanes, closed history lanes, legacy flat; content-duplicate copies skipped, disclosed in caveats) " +
            "into per-gate/per-error-code counts for the E6 rule-retirement retro (docs/gate-retro-procedure.md). " +
            "Read-only; full GATE_REGISTRY coverage (fired + zero-fire). Counts prove GATE-BACKED rules only — " +
            "prose-behavioral rules (§5 read cap, §1 terse cap, dispatch_pins, token brake) are listed separately " +
            "with fires=null: zero fires here NEVER means a prose rule is dead (transcript sampling required).",
        inputSchema: {
            type: "object",
            properties: {
                workspace_path: {
                    type: "string",
                    description: "Absolute workspace path",
                },
            },
            required: ["workspace_path"],
        },
        zodSchema: WorkspaceOnly,
        handler: handleGateStats,
    }),
];
// ==========================================
// PROMPT_REGISTRY: one entry per prompt id, feeding both prompts/list and
// prompts/get in index.ts. Order and descriptions are FROZEN to the
// pre-refactor list output, including the `teamwork` / `teamwork-lite`
// backwards-compat ids. `skillFile` names the content/skill-*.md file the
// handler feeds to buildPromptForRole.
// ==========================================
const PROMPT_WORKSPACE_ARG = {
    name: "workspace_path",
    description: "Absolute workspace path (optional — defaults to current project dir)",
    required: false,
};
export const PROMPT_REGISTRY = [
    {
        name: "sr-engineer",
        description: "Load constitution, skill, state. Run first.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-sr-engineer.md",
    },
    {
        name: "researcher",
        description: "Deep research. Load constitution, skill, state.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-researcher.md",
    },
    {
        name: "pm",
        description: "PM role. Write specs, break down tasks, sync state.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-pm.md",
    },
    {
        name: "qa-engineer",
        description: "QA role. Write each ticket scenario as a test before the build; no verdict.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-qa-engineer.md",
    },
    {
        name: "teamwork",
        description: "Agent Governance Coordinator. Route tasks or execute them.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-coordinator.md",
    },
    {
        name: "teamwork-lite",
        description: "Coordinator (lite). Solo-dev mode: direct execution, no chain, no state writes.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-coordinator-lite.md",
    },
    {
        name: "architect",
        description: "Architect role. Write system design, interface contracts.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-architect.md",
    },
    {
        name: "design-auditor",
        description: "Design audit. Extract Copy / Visual tokens from any design source.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-design-auditor.md",
    },
    {
        name: "code-reviewer",
        description: "Code review role — the chain's judge: reviews tests and implementation, writes PASS.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-code-reviewer.md",
    },
    {
        name: "doc-writer",
        description: "Documentation maintainer — keeps README / CHANGELOG / docs in sync after PASS.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-doc-writer.md",
    },
    {
        name: "release-engineer",
        description: "Release engineer — owns version bumps, CHANGELOG, git tag, and gh release after PASS.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-release-engineer.md",
    },
    {
        name: "integrator",
        description: "Integrator — plan parallel lanes, pre-review cuts, verify lane reports, merge, tear down. Cross-lane; writes no handoff state.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-integrator.md",
    },
    {
        name: "spec-workshop",
        description: "Spec workshop — turn specs, design sources, issue-tracker items or an idea into dated rulings, ticket files and a wave table, in rounds with the human. Human-started; writes no handoff state.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-spec-workshop.md",
    },
    {
        name: "conductor",
        description: "Conductor — open a fresh integrator session for each wave of an approved fan-out manifest, check its wave-done report, close it. Human-started; writes no handoff state.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-conductor.md",
    },
    {
        name: "ticket-reviewer",
        description: "Ticket reviewer — challenge a spec-workshop run's ticket files and discussion record until each challenge is closed, before the human approves. Never approves; writes no file and no handoff state.",
        arguments: [PROMPT_WORKSPACE_ARG],
        skillFile: "skill-ticket-reviewer.md",
    },
];
//# sourceMappingURL=registry.js.map