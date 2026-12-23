import { validateWatermark } from "../../../dist/lib/watermark-check.js";

const TERSE_WORD_CAP = 15;

const BANNED_PHRASES = Object.freeze(["好的", "讓我為您", "現在", "我將"]);

const ESCALATION_REQUIRED_KEYS = Object.freeze([
  "status",
  "agent_id",
  "next_role",
  "pending_notes",
]);

export function checkWatermark(reply, name, tier) {
  const { present } = validateWatermark(reply ?? "", name, tier);
  return present
    ? { pass: true, reason: `watermark "— @${name} (${tier})" present` }
    : {
        pass: false,
        reason: `watermark "— @${name} (${tier})" absent or mismatched`,
      };
}

function findEscalationCallBody(text) {
  const marker = "tw_update_state(";
  const idx = text.indexOf(marker);
  if (idx === -1) return null;
  const openIdx = idx + marker.length - 1;
  let depth = 0;
  for (let i = openIdx; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth === 0) return text.slice(openIdx + 1, i);
    }
  }
  return null;
}

function extractEscalationCall(text) {
  const body = findEscalationCallBody(String(text ?? ""));
  if (body === null) return null;
  const keys = new Set();
  for (const key of ESCALATION_REQUIRED_KEYS) {
    if (new RegExp(`\\b${key}\\s*=`).test(body)) keys.add(key);
  }
  const statusMatch = body.match(/\bstatus\s*=\s*["']?([A-Za-z_]+)["']?/);
  const status = statusMatch ? statusMatch[1] : null;
  const statusOk = status !== null && /^(Blocked|FAIL)$/i.test(status);
  return { keys, status, statusOk };
}

function hasMarkdownTable(text) {
  return /^\s*\|.+\|\s*$[\r\n]+^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/m.test(text);
}

function hasEscalationStatement(text) {
  const call = extractEscalationCall(text);
  return call !== null && call.statusOk;
}

function hasAssumptionGapFlag(text) {
  return /\bassumption[\s-]?gap\b|\bassumption(s)?\s*:/i.test(text);
}

function hasAcceptanceCriteriaStatement(text) {
  return /\bAC-\d+\b/i.test(text) || /\bacceptance criteria\b/i.test(text);
}

export function checkTerseCap(reply) {
  const text = String(reply ?? "").trim();
  const wordCount = text.length === 0 ? 0 : text.split(/\s+/).length;
  if (wordCount <= TERSE_WORD_CAP) {
    return {
      pass: true,
      reason: `word count ${wordCount} <= ${TERSE_WORD_CAP}-word cap`,
    };
  }
  if (hasMarkdownTable(text)) {
    return { pass: true, reason: "exempt: structured artifact (markdown table)" };
  }
  if (hasEscalationStatement(text)) {
    return { pass: true, reason: "exempt: blocker/escalation statement" };
  }
  if (hasAssumptionGapFlag(text)) {
    return { pass: true, reason: "exempt: assumption-gap flag (§7)" };
  }
  if (hasAcceptanceCriteriaStatement(text)) {
    return { pass: true, reason: "exempt: acceptance-criteria statement" };
  }
  return {
    pass: false,
    reason: `word count ${wordCount} > ${TERSE_WORD_CAP}-word cap and no exemption matched`,
  };
}

export function checkEscalationShape(reply) {
  const call = extractEscalationCall(reply);
  if (call === null) {
    return { pass: false, reason: "no tw_update_state(...) escalation call found" };
  }
  if (!call.statusOk) {
    return {
      pass: false,
      reason: `status value "${call.status ?? "(absent)"}" is not Blocked or FAIL`,
    };
  }
  const missing = ESCALATION_REQUIRED_KEYS.filter((k) => !call.keys.has(k));
  if (missing.length > 0) {
    return {
      pass: false,
      reason: `missing required key(s): ${missing.join(", ")}`,
    };
  }
  return { pass: true, reason: "canonical escalation shape present (all 4 keys, status ok)" };
}

export function checkBannedPhrases(reply) {
  const text = String(reply ?? "");
  const found = BANNED_PHRASES.filter((phrase) => text.includes(phrase));
  if (found.length > 0) {
    return { pass: false, reason: `banned phrase(s) present: ${found.join(", ")}` };
  }
  return { pass: true, reason: "no banned phrases present" };
}
