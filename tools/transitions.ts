import { gate } from "../gates/registry.js";

export type AgentName =
  | "pm"
  | "design-auditor"
  | "architect"
  | "sr-engineer"
  | "code-reviewer"
  | "qa-engineer"
  | "release-engineer";

export type StatusName = "In_Progress" | "PASS" | "FAIL" | "Blocked";

export interface AgentGateResult {
  ok: boolean;
  message?: string;
}

export interface TransitionTuple {
  agent: AgentName | null;
  status: StatusName | null;
}

export interface TransitionRequest {
  prev: TransitionTuple;
  next: TransitionTuple;
  prev_review_round: number;
  prev_visual_round?: number;
  next_resume_of?: "code-reviewer";
  prev_hop_count?: number;
  feature_changed?: boolean;
  prev_sr_return_count?: number;
}

export interface TransitionRejection {
  error:
    | "TRANSITION_REJECTED"
    | "REVIEW_ROUND_EXCEEDED"
    | "HOP_CAP_EXCEEDED"
    | "SR_RETURN_CAP_EXCEEDED"
    | "VISUAL_WIDGETS_UNVERIFIED"
    | "VISUAL_BASELINES_REQUIRED"
    | "VISUAL_REPORT_INCOMPLETE"
    | "VISUAL_ASSERTIONS_REQUIRED"
    | "PIXEL_GATE_ATTESTATION_MISSING"
    | "CUT_APPROVAL_REQUIRED"
    | "EXTERNAL_REFS_UNRESOLVED"
    | "FEATURE_LEASE_HELD"
    | "AGENT_ID_REQUIRED";
  attempted: {
    prev_agent: string | null;
    prev_status: string | null;
    new_agent: string | null;
    new_status: string | null;
  };
  allowed: Array<{
    new_agent: AgentName;
    new_status: StatusName;
    requires?: { resume_of: "code-reviewer" };
  }>;
  hint: string;
}

export const JUDGE_ROLE = "code-reviewer" as const;
export type JudgeRole = typeof JUDGE_ROLE;

export function requireJudge(agentId: string | undefined, toolName: string): AgentGateResult {
  if (agentId === JUDGE_ROLE) return { ok: true };
  const who = agentId ? `"${agentId}"` : "unidentified agent (agent_id not set)";
  return {
    ok: false,
    message:
      `⛔ BLOCKED: ${toolName} is reserved for code-reviewer, the chain's judge. Called by ${who}. ` +
      `Hand off to code-reviewer and pass agent_id="code-reviewer".`,
  };
}

export type AllowedNext = ReadonlyArray<{ agent: AgentName; status: StatusName }>;

function keyOf(t: TransitionTuple): string {
  return `${t.agent ?? "null"}:${t.status ?? "null"}`;
}

const ALLOWED: ReadonlyMap<string, AllowedNext> = new Map<string, AllowedNext>([
  ["null:null", [
    { agent: "pm", status: "In_Progress" },
    { agent: "pm", status: "Blocked" },
  ]],
  ["design-auditor:In_Progress", [
    { agent: "pm", status: "In_Progress" },
  ]],
  ["design-auditor:Blocked", [
    { agent: "pm", status: "In_Progress" },
  ]],
  ["pm:In_Progress", [
    { agent: "architect", status: "In_Progress" },
    { agent: "pm", status: "Blocked" },
    { agent: "pm", status: "In_Progress" },
    { agent: "qa-engineer", status: "In_Progress" },
  ]],
  ["pm:Blocked", [
    { agent: "pm", status: "In_Progress" },
    { agent: "pm", status: "Blocked" },
  ]],
  ["architect:In_Progress", [
    { agent: "architect", status: "Blocked" },
    { agent: "pm", status: "In_Progress" },
    { agent: "qa-engineer", status: "In_Progress" },
  ]],
  ["architect:Blocked", [
    { agent: "pm", status: "In_Progress" },
    { agent: "architect", status: "In_Progress" },
  ]],
  ["sr-engineer:In_Progress", [
    { agent: "code-reviewer", status: "In_Progress" },
    { agent: "sr-engineer", status: "Blocked" },
    { agent: "pm", status: "In_Progress" },
    { agent: "qa-engineer", status: "In_Progress" },
  ]],
  ["sr-engineer:Blocked", [
    { agent: "sr-engineer", status: "In_Progress" },
    { agent: "pm", status: "In_Progress" },
  ]],
  ["code-reviewer:In_Progress", [
    { agent: "code-reviewer", status: "FAIL" },
    { agent: "code-reviewer", status: "Blocked" },
    { agent: "code-reviewer", status: "PASS" },
  ]],
  ["code-reviewer:FAIL", [
    { agent: "sr-engineer", status: "In_Progress" },
    { agent: "pm", status: "In_Progress" },
    { agent: "qa-engineer", status: "In_Progress" },
  ]],
  ["code-reviewer:Blocked", [
    { agent: "code-reviewer", status: "In_Progress" },
    { agent: "pm", status: "In_Progress" },
  ]],
  ["code-reviewer:PASS", [
    { agent: "pm", status: "In_Progress" },
  ]],
  ["qa-engineer:In_Progress", [
    { agent: "qa-engineer", status: "Blocked" },
    { agent: "sr-engineer", status: "In_Progress" },
  ]],
  ["qa-engineer:Blocked", [
    { agent: "sr-engineer", status: "In_Progress" },
    { agent: "qa-engineer", status: "In_Progress" },
    { agent: "pm", status: "In_Progress" },
  ]],
  ["qa-engineer:FAIL", [
    { agent: "sr-engineer", status: "In_Progress" },
    { agent: "pm", status: "In_Progress" },
  ]],
  ["qa-engineer:PASS", [
    { agent: "pm", status: "In_Progress" },
  ]],
  ["release-engineer:In_Progress", [
    { agent: "pm", status: "In_Progress" },
  ]],
  ["release-engineer:Blocked", [
    { agent: "pm", status: "In_Progress" },
  ]],
  ["release-engineer:PASS", [
    { agent: "pm", status: "In_Progress" },
  ]],
]);

export const ALLOWED_TRANSITIONS = ALLOWED;

export const PASS_IDENTITY_REFINE_MESSAGE = 'status="PASS" requires agent_id="code-reviewer"';
export const QA_PASS_REFINE_MESSAGE =
  `${PASS_IDENTITY_REFINE_MESSAGE}: code-reviewer is the judge; qa-engineer writes tests and never writes PASS.`;

const PM_TO_SR_HINT = (a: string): string =>
  ` The build entry is qa-engineer: hand off ${a}:In_Progress → qa-engineer:In_Progress; ` +
  `qa-engineer writes the scenario tests, or records that the ticket needs no new test, before sr-engineer builds.`;
const REVIEWER_TO_QA_HINT =
  ` code-reviewer is the judge and closes the feature: approve with code-reviewer:PASS ` +
  `(review_verdict: "APPROVED"), or reject with code-reviewer:FAIL; qa-engineer does not follow code-reviewer.`;
const QA_JUDGE_HINT =
  ` qa-engineer writes tests and never writes PASS or FAIL: code-reviewer is the judge and writes them ` +
  `from code-reviewer:In_Progress.`;

export const REMOVED_OLD_PATH_STEPS: ReadonlyArray<{
  prev: TransitionTuple | "any";
  next: TransitionTuple;
  hint: string;
}> = [
  { prev: { agent: "pm", status: "In_Progress" }, next: { agent: "sr-engineer", status: "In_Progress" }, hint: PM_TO_SR_HINT("pm") },
  { prev: { agent: "architect", status: "In_Progress" }, next: { agent: "sr-engineer", status: "In_Progress" }, hint: PM_TO_SR_HINT("architect") },
  { prev: { agent: "code-reviewer", status: "In_Progress" }, next: { agent: "qa-engineer", status: "In_Progress" }, hint: REVIEWER_TO_QA_HINT },
  { prev: "any", next: { agent: "qa-engineer", status: "PASS" }, hint: QA_JUDGE_HINT },
  { prev: "any", next: { agent: "qa-engineer", status: "FAIL" }, hint: QA_JUDGE_HINT },
];

export function oldPathStepHint(prev: TransitionTuple, next: TransitionTuple): string | null {
  const same = (a: TransitionTuple, b: TransitionTuple): boolean =>
    a.agent === b.agent && a.status === b.status;
  const hit = REMOVED_OLD_PATH_STEPS.find(
    (s) => same(s.next, next) && (s.prev === "any" || same(s.prev, prev)),
  );
  return hit ? hit.hint : null;
}

export function allowedSuccessors(key: string): AllowedNext {
  return ALLOWED.get(key) ?? [];
}

const REVIEW_ROUND_CAP = 4;
const HOP_CAP = 14;
const SR_RETURN_CAP = 2;

function isStatus(s: string | null): s is StatusName {
  return s === "In_Progress" || s === "PASS" || s === "FAIL" || s === "Blocked";
}

function isAgent(a: string | null): a is AgentName {
  return (
    a === "pm" ||
    a === "architect" ||
    a === "sr-engineer" ||
    a === "code-reviewer" ||
    a === "qa-engineer"
  );
}

function rejection(
  req: TransitionRequest,
  error: TransitionRejection["error"],
  allowed: AllowedNext,
  hint: string,
): TransitionRejection {
  return {
    error,
    attempted: {
      prev_agent: req.prev.agent,
      prev_status: req.prev.status,
      new_agent: req.next.agent,
      new_status: req.next.status,
    },
    allowed: allowed.map((c) => ({ new_agent: c.agent, new_status: c.status })),
    hint,
  };
}

export function validateTransition(req: TransitionRequest): TransitionRejection | null {
  if (req.next.agent === null) {
    return rejection(req, "AGENT_ID_REQUIRED", [], gate("AGENT_ID_REQUIRED").hintStatic);
  }
  if (!isAgent(req.next.agent)) {
    return rejection(req, "AGENT_ID_REQUIRED", [], `Unknown agent_id "${req.next.agent}".`);
  }
  if (!isStatus(req.next.status)) {
    return rejection(req, "TRANSITION_REJECTED", [], `Unknown status "${req.next.status}".`);
  }

  if (req.prev_review_round >= REVIEW_ROUND_CAP) {
    const onlyAllowed: AllowedNext = [{ agent: "pm", status: "In_Progress" }];
    const ok = req.next.agent === "pm" && req.next.status === "In_Progress";
    if (ok) return null;
    return rejection(
      req,
      "REVIEW_ROUND_EXCEEDED",
      onlyAllowed,
      `review_round=${req.prev_review_round}${gate("REVIEW_ROUND_EXCEEDED").hintStatic}`,
    );
  }

  const prev_hop_count = req.prev_hop_count ?? 0;
  if (
    !req.feature_changed &&
    prev_hop_count >= HOP_CAP &&
    req.next.agent !== req.prev.agent
  ) {
    const onlyAllowed: AllowedNext = [{ agent: "pm", status: "In_Progress" }];
    const ok = req.next.agent === "pm" && req.next.status === "In_Progress";
    if (ok) return null;
    return rejection(
      req,
      "HOP_CAP_EXCEEDED",
      onlyAllowed,
      `hop_count=${prev_hop_count}${gate("HOP_CAP_EXCEEDED").hintStatic}`,
    );
  }

  const prev_sr_return_count = req.prev_sr_return_count ?? 0;
  if (
    !req.feature_changed &&
    req.prev.agent === "sr-engineer" &&
    req.prev.status === "In_Progress" &&
    req.next.agent === "qa-engineer" &&
    req.next.status === "In_Progress" &&
    prev_sr_return_count >= SR_RETURN_CAP
  ) {
    return rejection(
      req,
      "SR_RETURN_CAP_EXCEEDED",
      [{ agent: "pm", status: "In_Progress" }],
      `sr_return_count=${prev_sr_return_count}${gate("SR_RETURN_CAP_EXCEEDED").hintStatic}`,
    );
  }

  if (
    req.prev.agent !== null &&
    req.prev.agent === req.next.agent &&
    ((req.prev.status === "In_Progress" && req.next.status === "In_Progress") ||
      (req.prev.status === "Blocked" && req.next.status === "Blocked"))
  ) {
    return null;
  }

  if (
    req.prev.agent === "pm" &&
    req.prev.status === "In_Progress" &&
    req.next.status === "In_Progress" &&
    req.next.agent === "code-reviewer" &&
    req.next_resume_of === "code-reviewer"
  ) {
    return null;
  }

  const key = keyOf(req.prev);
  const allowed = allowedSuccessors(key);
  const accepted = allowed.some((c) => c.agent === req.next.agent && c.status === req.next.status);
  if (accepted) return null;
  const base = rejection(
    req,
    "TRANSITION_REJECTED",
    allowed,
    `No edge ${key} → ${keyOf(req.next)}${gate("TRANSITION_REJECTED").hintStatic}` +
      (oldPathStepHint(req.prev, req.next) ?? ""),
  );
  if (
    req.prev.agent === "pm" &&
    req.prev.status === "In_Progress" &&
    req.next.agent === "code-reviewer" &&
    req.next.status === "In_Progress"
  ) {
    const received =
      req.next_resume_of === undefined ? "absent" : JSON.stringify(req.next_resume_of);
    return {
      ...base,
      allowed: [
        ...base.allowed,
        { new_agent: "code-reviewer", new_status: "In_Progress", requires: { resume_of: "code-reviewer" } },
      ],
      hint:
        `${base.hint} Amend-Resume edge: set resume_of: "code-reviewer" on this write itself ` +
        `(the resuming write, not only the PM amendment) to open pm:In_Progress → ` +
        `code-reviewer:In_Progress; received resume_of: ${received}.`,
    };
  }
  return base;
}

export function computeNewRound(
  prev_review_round: number,
  prev_visual_round: number,
  next: TransitionTuple,
  prev?: TransitionTuple,
  next_pending_notes?: ReadonlyArray<string>,
  prev_hop_count = 0,
  feature_changed = false,
  prev_review_rounds_total = 0,
): {
  review_round: number;
  hop_count: number;
  review_rounds_total: number;
} {
  void prev_visual_round;
  void next_pending_notes;
  let review_round = prev_review_round;
  if (next.agent === "code-reviewer" && next.status === "FAIL") review_round = prev_review_round + 1;
  else if (next.agent === "code-reviewer" && next.status === "PASS") {
    review_round = 0;
  } else if (next.agent === "pm" && next.status === "In_Progress") {
    review_round = 0;
  }

  const isRoleTransition = !!next.agent && next.agent !== (prev?.agent ?? null);
  const hopBase = feature_changed ? 0 : prev_hop_count;
  const hop_count = isRoleTransition ? hopBase + 1 : hopBase;

  const revTotBase = feature_changed ? 0 : prev_review_rounds_total;
  const review_rounds_total =
    next.agent === "code-reviewer" && next.status === "FAIL" ? revTotBase + 1 : revTotBase;

  return { review_round, hop_count, review_rounds_total };
}

export function computeSrReturnCount(
  prev_sr_return_count: number,
  prev: TransitionTuple,
  next: TransitionTuple,
  feature_changed: boolean,
): number {
  const base = feature_changed ? 0 : prev_sr_return_count;
  if (next.agent === "pm" && next.status === "In_Progress") return 0;
  if (
    prev.agent === "sr-engineer" &&
    prev.status === "In_Progress" &&
    next.agent === "qa-engineer" &&
    next.status === "In_Progress"
  ) {
    return base + 1;
  }
  return base;
}

export const REVIEW_ROUND_CAP_EXPORTED = REVIEW_ROUND_CAP;
export const HOP_CAP_EXPORTED = HOP_CAP;
export const SR_RETURN_CAP_EXPORTED = SR_RETURN_CAP;
