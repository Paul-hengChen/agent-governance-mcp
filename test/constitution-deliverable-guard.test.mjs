import { describe, test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

const { composeConstitution } = await import(
  path.join(ROOT, "dist", "prompts", "build.js")
);
const CONSTITUTION = composeConstitution({ chain: true, design: true });

const { REQUIRED_VISUAL_SECTIONS_EXPORT } = await (async () => {
  const src = fs.readFileSync(
    path.join(ROOT, "gates", "visual.ts"),
    "utf-8",
  );
  const m = src.match(
    /const REQUIRED_VISUAL_SECTIONS\s*=\s*\[([\s\S]*?)\]\s*as const/,
  );
  assert.ok(
    m,
    "REQUIRED_VISUAL_SECTIONS array not found in tools/evidence-file.ts — sync check failed",
  );
  const names = [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  assert.ok(
    names.length >= 6,
    `Expected ≥6 required sections, got ${names.length}`,
  );
  return { REQUIRED_VISUAL_SECTIONS_EXPORT: names };
})();

describe("constitution-deliverable-guard (v3.27.0)", () => {
  test("A3 (t-a3-version-header): header is exactly '# Constitution' (no version, no comment) in all four compositions", () => {
    const firstLine = CONSTITUTION.split("\n")[0];
    assert.equal(firstLine, "# Constitution", "First line must be exactly '# Constitution'");
    for (const chain of [true, false]) {
      for (const design of [true, false]) {
        const composed = composeConstitution({ chain, design });
        assert.ok(
          composed.startsWith("# Constitution\n"),
          `composition chain=${chain} design=${design} must start with '# Constitution\\n'`,
        );
        assert.doesNotMatch(composed.split("\n")[0], /v\d|<!--/, "header carries no version or HTML comment");
      }
    }
  });

  test("A1 (t-a1-tw-sync-preflight): tw_sync is listed in the §3 pre-flight bullet", () => {
    const preflightIdx = CONSTITUTION.indexOf("**Pre-flight read**");
    assert.ok(
      preflightIdx !== -1,
      "§3 Pre-flight read bullet not found in constitution",
    );
    const bulletEnd = CONSTITUTION.indexOf("\n", preflightIdx);
    const bulletLine =
      bulletEnd === -1
        ? CONSTITUTION.slice(preflightIdx)
        : CONSTITUTION.slice(preflightIdx, bulletEnd);
    assert.ok(
      bulletLine.includes("tw_sync"),
      "The pre-flight bullet must include `tw_sync` — deliverable A1 not landed",
    );
  });

  test("A2 (t-a2-visual-report-incomplete): VISUAL_REPORT_INCOMPLETE error code present", () => {
    assert.ok(
      CONSTITUTION.includes("VISUAL_REPORT_INCOMPLETE"),
      "VISUAL_REPORT_INCOMPLETE error code must be in the constitution — deliverable A2 not landed",
    );
  });

  test("A2 (t-a2-visual-assertions-required): VISUAL_ASSERTIONS_REQUIRED error code present", () => {
    assert.ok(
      CONSTITUTION.includes("VISUAL_ASSERTIONS_REQUIRED"),
      "VISUAL_ASSERTIONS_REQUIRED error code must be in the constitution — deliverable A2 not landed",
    );
  });

  test("A2 (t-a2-required-sections): all REQUIRED_VISUAL_SECTIONS names appear verbatim in constitution", () => {
    for (const name of REQUIRED_VISUAL_SECTIONS_EXPORT) {
      assert.ok(
        CONSTITUTION.includes(name),
        `Required visual section name "${name}" (from gates/visual.ts) not found in constitution — A2 sync gap`,
      );
    }
  });

  test("A4 (t-a4-new-wording-present): §3.2 enforcement says the visual report is accepted at the judge's (code-reviewer) PASS, not by the qa chain", () => {
    const s32 = CONSTITUTION.slice(CONSTITUTION.indexOf("### 3.2"));
    const at = s32.indexOf("**Enforcement:**");
    assert.ok(at > 0, "§3.2 keeps its **Enforcement:** clause");
    const enforcement = s32.slice(at, s32.indexOf("\n- **", at) > 0 ? s32.indexOf("\n- **", at) : undefined);
    assert.match(enforcement, /code-reviewer/, "the enforcement clause names the judge, code-reviewer");
    assert.match(enforcement, /PASS/, "ownership is fixed at PASS time");
    assert.ok(!CONSTITUTION.includes("owned by the qa chain at PASS time"), "the qa-chain ownership wording is gone");
    assert.ok(!/qa-engineer|qa chain/.test(enforcement), "the enforcement clause gives the report to no qa role");
  });

  test("A4 (E435): §3.2 enforcement restricts status=PASS to code-reviewer with no test-first chain condition", () => {
    const s32 = CONSTITUTION.slice(CONSTITUTION.indexOf("### 3.2"));
    const at = s32.indexOf("**Enforcement:**");
    const enforcement = s32.slice(at, s32.indexOf("\n- **", at) > 0 ? s32.indexOf("\n- **", at) : undefined);
    assert.ok(enforcement.includes("the judge's PASS, and `status=PASS` is server-restricted to"), "Copy text present");
    assert.ok(!/test-first/.test(enforcement), "no test-first chain condition");
  });

  test("B1 (t-b1-assumption-gap): terse carve-out 'assumption gap' is present", () => {
    assert.ok(
      CONSTITUTION.includes("assumption gap"),
      "'assumption gap' carve-out must appear in §1 Terse rule — deliverable B1 not landed",
    );
  });

  test("B1 (t-b1-acceptance-criteria): terse carve-out 'acceptance criteria' is present", () => {
    assert.ok(
      CONSTITUTION.includes("acceptance criteria"),
      "'acceptance criteria' carve-out must appear in §1 Terse rule — deliverable B1 not landed",
    );
  });

  test("B2 (t-b2-scope-baseline): 'scope baseline' phrase is present", () => {
    assert.ok(
      CONSTITUTION.includes("scope baseline"),
      "'scope baseline' must appear in the §1 design-baseline exception — deliverable B2 not landed",
    );
  });

  test("B2 (t-b2-fidelity-defect): 'fidelity defect' phrase is present", () => {
    assert.ok(
      CONSTITUTION.includes("fidelity defect"),
      "'fidelity defect' must appear in the §1 design-baseline exception — deliverable B2 not landed",
    );
  });

  test("B3 (t-b3-override-markers): intra-constitution override line mentions safety/correctness sections overriding efficiency/style", () => {
    assert.ok(
      CONSTITUTION.includes("safety/correctness rules"),
      "'safety/correctness rules' override phrase must be in constitution — deliverable B3 not landed",
    );
    assert.ok(
      CONSTITUTION.includes("efficiency/style rules"),
      "'efficiency/style rules' phrase must be in constitution — deliverable B3 not landed",
    );
  });

  test("B3 (t-b3-circuit-breaker): §5 circuit-breaker phrase is present under Document Priority", () => {
    assert.ok(
      CONSTITUTION.includes("anti-loop trips"),
      "'anti-loop trips' circuit-breaker phrase must be in constitution — deliverable B3 not landed",
    );
  });

  test("B3 (t-b3-inter-document-priority): inter-document priority line is preserved", () => {
    assert.ok(
      CONSTITUTION.includes("Document Priority"),
      "'Document Priority' section must still exist — B3 must not have removed it",
    );
    assert.ok(
      CONSTITUTION.includes(".antigravityrules"),
      "Inter-document priority line referencing .antigravityrules must be preserved",
    );
    assert.ok(
      CONSTITUTION.includes("Higher-priority document wins on conflict"),
      "Inter-document priority tie-breaker sentence must be preserved",
    );
  });
});
