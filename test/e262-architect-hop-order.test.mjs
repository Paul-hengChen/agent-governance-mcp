// Coded by @qa-engineer: pins for specs/e262-sop-text-fixes.md AC-E262-1..3 (T-E262-02).
// WHY: the pm -> architect hop is refused (CUT_APPROVAL_REQUIRED) until the human approves the cut,
// so an SOP that says "hold the cut until the architect's Open Questions are pre-reviewed too"
// deadlocks. Both sites must state the runnable order: cut approval, architect, second pre-review.
// Reads only content/skill-integrator.md; no fanout manifest, no fixed base sha.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rd = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf-8");
const count = (text, needle) => text.split(needle).length - 1;
const SOP = rd("content/skill-integrator.md");

// E625 S7 re-pin: architect hands off to qa-engineer (tools/transitions.ts architect row,
// content/skill-architect.md), so the line names qa-engineer, never sr-engineer, as the role
// that starts after the second pre-review. The unchanged clauses are pinned verbatim; the
// exact qa-engineer phrasing is left to the builder.
const W1_PREFIX = "  - **Architect-hop tickets pre-review twice**";
const W1_ORDER =
  "in this order: (1) the PM cut converges here, then the lane presents it and the human approves it — the pm → architect hop is refused until that approval is recorded; (2) the architect runs; (3) its Open Questions (`specs/<feature>-architecture.md`) come back for a second pre-review and converge before the lane presents them for the human's ruling";
const W1_TIER = "Under the manifest tier, (1)'s approval is the auto-approval, and your `close` in (3) with no `needs human ruling` item";
const W1_LINES = SOP.split("\n").filter((l) => l.startsWith(W1_PREFIX));
const W1 = W1_LINES[0] ?? "";
const W2 =
  "   - **有 architect hop 的票，預審兩次**，照這個順序：(1) PM 的 cut 送信箱預審、談定後呈給人類核准 —— 核准記錄之前，server 拒絕 pm → architect 的 hop；(2) architect 執行；(3) architect 的 Open Questions（`specs/<feature>-architecture.md`）出來後，**再送信箱預審一次**，談定後才呈給人類裁決，sr-engineer 也在這之後才開始。manifest tier 下，(1) 的核准就是上一條的自動核准；(3) 的第二次預審也要 `close` 且沒有留下 `needs human ruling` 項，才派 sr-engineer；否則把 Open Questions 呈給人類。";

test("AC-E262-1: SOP Stage 4 architect-hop bullet states the runnable order; the deadlocking sentence is gone", () => {
  assert.equal(W1_LINES.length, 1, "the architect-hop bullet occurs exactly once");
  assert.equal(count(SOP, W1_ORDER), 1, "the (1)-(2)-(3) order clause occurs exactly once");
  assert.ok(W1.includes(W1_ORDER), "the order clause is in the architect-hop bullet");
  assert.equal(count(SOP, "Both must converge before the lane presents to the human"), 0);
  assert.ok(W1.indexOf("(1)") < W1.indexOf("(2)") && W1.indexOf("(2)") < W1.indexOf("(3)"));
  assert.ok(SOP.includes("refused until that approval is recorded"));
});

test("E625 S7: after the second pre-review qa-engineer starts, not sr-engineer", () => {
  assert.equal(W1.includes("sr-engineer"), false, "the architect-hop bullet must not name sr-engineer");
  const step3 = W1.slice(W1.indexOf("(3)"), W1.indexOf("Under the manifest tier"));
  assert.ok(step3.includes("qa-engineer"), "step (3) names qa-engineer as the role that starts after the second pre-review");
  const tier = W1.slice(W1.indexOf("Under the manifest tier"));
  assert.ok(tier.includes("qa-engineer"), "the manifest-tier sentence lets qa-engineer start");
  assert.ok(tier.includes("without presenting the Open Questions"));
});

test("AC-E262-3: manifest-tier clause at both sites; the manifest-tier close sentence is unchanged", () => {
  assert.ok(W1.includes("Under the manifest tier, (1)'s approval is the auto-approval"));
  assert.ok(W1.includes(W1_TIER));
  assert.ok(W2.includes("manifest tier 下，(1) 的核准就是上一條的自動核准"));
  assert.ok(W2.includes("否則把 Open Questions 呈給人類"));
  assert.ok(SOP.split("\n").some((l) => l.includes("your `close` on the final cut is a condition of that lane's auto-approval")));
});
