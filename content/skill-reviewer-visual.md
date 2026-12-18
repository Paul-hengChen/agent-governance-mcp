---
recommended_model: opus
---
# Skill: reviewer-visual

code-reviewer's visual sub-skill, loaded by `skill-code-reviewer` step 6a only when `design/<feature>.md` declares `## Visual Baselines`; it runs inside the judge's review, after the full suite (step 6) and before the Expected-Red Diff (step 7). You write as code-reviewer (`agent_id="code-reviewer"`); there is no separate visual identity. Output is **`qa_reports/visual_<task-id>.md`** (sanitized task id; separate from `review_<task-id>.md`, which does NOT satisfy the gate) — itself a server-checked PASS gate (Constitution §3.1): absence triggers `VISUAL_EVIDENCE_MISSING`. Write one report per task id in the round: a `covers:` line batches review reports only and does not stand in for a visual report.

**Measure first, judge over threshold.** qa-engineer wrote a capture check and a diff check per baseline surface, and sr-engineer passed them before hand-off. Take each surface's metric from the diff check's record of your own full suite run (step 6; `qa_reports/tests_<feature>.md` `## Visual Checks` names where the record is): surface id, metric, threshold, `within` / `over`, actual image path. A surface `within` threshold is recorded `pass` with no image read. Only a surface `over` threshold has its `baseline path` image and its actual image read (Step B2). A capture or diff check that is red is not judged here: step 7 handles it, except a diff check red on a dimension mismatch, which takes the dimension row of the error table.

**Rows for a within-threshold surface** (no image read): its *Widget Shape* rows are `[x]`, its *Canonical State* row is `[x]` (the capture check reached the state) and its *Structural Assertions* rows are `pass`, each noted "within threshold of the baseline" — derived from the checks, because the surface matches the design-auditor's baseline over its compare region and the baseline shows every required widget and structure.

## SOP — Visual Verdict

### Step A.0 — Baseline Source-of-Truth<!-- origin:start --> (v3.39.0)<!-- origin:end -->

Before any widget/state/diff work, fix WHICH baseline node ids you compare against. The authoritative source is the design-auditor's frozen **Source manifest** in `design/<feature>.md`: copy its baseline node-id list — and its declared `## Visual Baselines` rows — **verbatim**. You MUST NOT re-derive the baseline set from the Figma URL (or any source URL): no re-fetching the board and re-picking frames, no name-globbing, no spatial/`componentId` grouping of your own. The list was frozen at audit time (with filter conditions and exclusion reasons) precisely so baseline identity cannot drift between audit and verification. If the Source manifest or its frozen node-id list is absent, that is a design-auditor defect: STOP via the error table below — do NOT substitute your own URL-derived set. The server backstop (`BASELINE_MANIFEST_MISSING` / `BASELINE_PROVENANCE_INCOMPLETE` rows below) catches manifest absence/incompleteness only; it cannot catch URL re-derivation — the verbatim copy is on you. (§3 builder ≠ judge provenance.)

### Step A — Widget Shape Checklist

For each row of the spec's `## Visual Widgets` table (skip `widget id == N/A`), emit ONE checkbox row under H2 `## Widget Shape Verification`, shape `- [x] <id> — <description>` (mark `x`/`X` = checked, anything else = unchecked; id splits from description at the first ` — ` or ` - `; Step A.5 rows are parsed the same way). Within-threshold surfaces take their rows from the checks (above); for an over-threshold surface, read its widgets' isolation captures (*Per-widget isolation* below) and the actual image the diff check's record names for it:

- `[x]` = widget shape rendered correctly in that actual image.
- `[ ]` = widget shape missing OR substituted with a primitive (the gap Constitution §1 Visual Widgets catches).
- Any `[ ]` → **shape FAIL precedes pixel diff**: route per the error table; do NOT proceed to Step B for those surfaces — pixel-perfect on the wrong widget is meaningless. The server likewise rejects PASS while any row is unchecked.

### Step A.5 — Canonical-State Verification

The impl capture MUST be in the SAME state the baseline depicts — each `## Visual Baselines` row carries a `canonical state` (selected item / focused row / scroll offset / drawer-or-modal open / toggle + segmented values / expected default data). qa-engineer's capture check drives the surface to that state and fails when it is not reached; emit one checkbox row per surface under H2 `## Canonical State Verification`. A `[ ]` (state mismatch) is a **capture defect**, NOT visual drift: do NOT diff or "accept" it; unresolved, it blocks PASS (server-checked). **Multi-value guard:** if a property has MORE than one correct value depending on context (focused vs unfocused, selected vs unselected) and the design file has no baseline for each context, you MUST NOT adjudicate one value as "correct": record the surface in the visual report as a design defect with the note "context-dependent property requires per-context baseline" (error table: missing baseline). Per Constitution §3.2, single-choice adjudication of a multi-value property is a **specification ambiguity**, not an implementation defect: the human adds a baseline per context to the design file in spec-workshop. No approved divergence is on record here, so the contract-defect route (`skill-code-reviewer` step 5c) does not apply.

### Actual-Capture Output Convention<!-- origin:start --> (E30)<!-- origin:end -->

Actual (impl) screenshot captures — the capture checks' and any consumer test suite's (`ACTUAL_DIR` or equivalent) — go to an **UNTRACKED directory outside the committed baseline dir** (e.g. a `.gitignore`d `__actual__/` sibling or a tmp dir), NEVER into the baseline dir itself. Actuals written next to committed baselines dirty git status on every run, making a real visual regression indistinguishable from routine overwrite at a glance<!-- rationale:start --> (this once cost a full pixelmatch forensics round to clear a false alarm)<!-- rationale:end -->. A suite whose actual-capture output violates this convention is a check defect (error table).

### Step B — Region Diff

**Whole-frame pixel-percentage is BANNED as a PASS metric** — a sparse canvas dilutes a localized structural error. Always compare the baseline's declared `compare region`, never the full frame. Step B runs in two sub-stages; images are Read into multimodal context in B2 ONLY.

**Step B1 — the diff check's measurement (tool-first).** qa-engineer's diff check crops both images to the `compare region` and runs an installed CLI pixel diff (`odiff`, `pixelmatch`, or ImageMagick `compare -metric AE`) against the `threshold` column of the surface's `## Visual Baselines` row in `design/<feature>.md` (`0` when the cell is empty or the column is absent: `0%` / `0` pixels / tool-reported "identical"). Read its record:

- **`within` threshold** → record `pass` WITHOUT reading either image; in the surface's prose sub-section note `measured by <tool>: <metric>` and write the three provenance lines (matrix below).
- **`over` threshold** → escalate to B2 (no verdict yet).
- **No measurement** (the record has no metric for the surface, e.g. the tool is absent where you ran the suite) → escalate to B2, recording `B1 tool unavailable — LLM fallback` as the surface's `diff-metric:` value. A real `baseline:` line is still required (you must read a real baseline to diff), and so is `pixel_gate_complete: true` once the B2 comparison finishes — the fallback is a valid *execution* of the pixel gate, not a skip.

**Step B2 — image read (over-threshold surfaces only).** Read both the row's `baseline path` image and the actual image the diff check's record names via the Read tool (multimodal vision against the baseline exported when the ticket was cut) and emit a structured diff over the region covering (i) layout/position, (ii) spacing/alignment, (iii) element presence, (iv) color, (v) text content, (vi) image content. A material difference → `fail` (error table). A difference that is not material (e.g. sub-pixel text anti-aliasing) → `accepted`, listed under `## Allowed Differences`.

**Output (all sub-stages), under H2 `## Region Diff`:** one prose sub-section per `surface id`, introduced by a `### <surface id>` heading matching the table (any H3–H6 heading parses as its own surface — do NOT nest deeper sub-headings inside a surface's block; prose without a sub-heading is not parsed for provenance), PLUS one `| surface | result |` table with a row for EVERY `## Visual Baselines` surface — B1 and B2 alike. The result cell MUST be exactly `pass` / `accepted` / `fail`: `accepted` means the difference is recorded in `## Allowed Differences`; anything else (including a blank cell) blocks PASS; notes go in the prose sub-section, never in the parsed cell.

### Provenance matrix — what each surface class owes

Single source of truth for the per-surface prose fields under `## Region Diff` (label lines accept an optional bullet/bold and a `:`/`—`/`-` separator; the `pixel_gate_complete:` value must normalize to exactly `true`):

| surface class | `baseline:` | `diff-metric:` | `pixel_gate_complete:` |
|---|---|---|---|
| B1 within threshold (measured by the diff check) | required | required (numeric) | required |
| B1 tool unavailable (LLM fallback) | required | required (`B1 tool unavailable — LLM fallback` token) | required |
| B2 judged by image read (over threshold) | required | required (the check's metric + your judgement) | required |

- `baseline:` value = fingerprint — the content hash of the row's `baseline path` file, or the row's `source node`. REJECTED placeholder values (count as absent): `<fingerprint>`, `todo`, `tbd`, `n/a`, `none`, `-`, empty (case-insensitive).
- `diff-metric:` value = tool output (e.g. `odiff: 0 px (0%)`, `ImageMagick AE: 0`) or the quantified/qualitative B2 judgement. REJECTED placeholder values (count as absent): `n/a`, `skipped`, `skip`, `dimensionsMatch=false`, `dimensions mismatch`, `todo`, `tbd`, `none`, `-`, empty (case-insensitive, whitespace-collapsed) — record a real metric or take the rejection path.
- The fallback token exempts a surface from a *numeric* diff-metric ONLY — never from `baseline:` or `pixel_gate_complete: true`.

### Step C — Structural Assertions

Vision "looks similar" is not enough. Copy the spec's `## Visual Structural Assertions` rows (design-auditor-authored) into a table under H2 `## Structural Assertions` and mark each row's LAST cell `pass` or `fail` (the header row is the one with an `assertion id` cell; any last-cell value other than `pass` counts as failed): within-threshold surfaces from the checks (above), over-threshold surfaces from the B2 image read. Any failed/unverified row blocks PASS (server-checked). This is what catches the false-PASS class: missing focus bar, flat groups, grey primary button, title-only card.

A row where BOTH `pass` and `fail` would be dishonest is not a Structural Assertion failure — it is a contract defect: `skill-code-reviewer` step 5c.

### Allowed Differences (reviewer-visual-owned ONLY)

An over-threshold surface you accept is recorded `accepted` in `## Region Diff` and listed under `## Allowed Differences`, one entry per surface: surface id, metric (with its threshold) and the reason it is not material. Accepting it needs no human stop: the human reads the list later and may disagree then. A coordinator-, builder- or test-author-authored acceptance is **void** (Constitution §3.2): the report counts only on the judge's PASS. An empty section is valid (means: none).

### Per-widget isolation

For every custom widget (non-`N/A` `## Visual Widgets` row), qa-engineer's isolation captures cover each state the row lists (default/focused/selected/disabled/drawer-open/modal-open) in `/dev/kitchen-sink` (or the story route). For a surface over threshold, first read the isolation captures of the widgets on it and judge each against the shape and states its `## Visual Widgets` row in `design/<feature>.md` describes, before the screen-level diff: this shrinks blast radius and stops fix-A-break-B screen loops.

### PASS sub-verdict

PASS requires ALL of: every Step A checkbox `[x]`; every Step A.5 row `[x]`; every Step C assertion `pass`; every Step B surface `pass`/`accepted` with no material difference outside `## Allowed Differences`. Then write `## Verdict — PASS` as the final H2. The verdict value's first alphabetic token must uppercase to exactly `PASS`, and the value must not contain `not`/`fail`/`failed`/`blocked`/`blocking`/`changes requested`/`incomplete`/`pending` anywhere. The report MUST contain all six H2 sections — `## Widget Shape Verification`, `## Canonical State Verification`, `## Structural Assertions`, `## Region Diff`, `## Allowed Differences`, `## Verdict`. Section headings may carry prefixes/suffixes (e.g. `## Phase 2 — Region Diff`) but MUST contain the canonical section names (evidence schema v2, normalized-contains match). Otherwise write `## Verdict — FAIL` and under it one line per finding, `<error-table row> — <surface or widget> — <finding>`; code-reviewer step 9 writes the rejection or the design-defect stop from them.

### Error codes & STOP routes

Every visual rejection is a code-reviewer `CHANGES_REQUESTED` (`status=FAIL`) and counts once in `review_round`, like any other code-reviewer rejection: an implementation defect (widget shape, material drift) routes to sr-engineer; a check defect (wrong canonical state, wrong compare region, actuals in the baseline dir) routes to qa-engineer. A design defect (the cause is in the design file or a baseline image itself: a missing baseline file, a wrong export scale, a missing per-context baseline) is not a rejection: it goes `Blocked` with no `next_role`, and the human reopens spec-workshop. No row below writes state: record each finding in the visual report, finish the report, and go back to `skill-code-reviewer` step 7; its step 9 writes the rejection or the design-defect stop (*Escalation Routes: design defect*).

| trigger | error code | STOP action |
|---|---|---|
| `qa_reports/visual_<task-id>.md` absent at PASS | `VISUAL_EVIDENCE_MISSING` | Write this report — `review_<task-id>.md` does NOT satisfy the gate. |
| Widget shape miss — any unchecked Step A row | `VISUAL_WIDGETS_UNVERIFIED` | Implementation defect: record the missing widgets in the visual report; code-reviewer step 9 writes the rejection with `next_role="sr-engineer"`. |
| Material drift — ≥ 1 material Step B2 difference, all widget shapes verified | — | Implementation defect: record the difference in the visual report; code-reviewer step 9 writes the rejection with `next_role="sr-engineer"`. |
| Check defect — the capture check reaches the wrong canonical state, the diff check uses the wrong compare region, or actuals land in the baseline dir | — | Check defect: record the check and its defect in the visual report; code-reviewer step 9 writes the rejection with `next_role="qa-engineer"`. |
| Missing baseline file on disk | — | Design defect: record `missing baseline <path>` in the visual report; code-reviewer step 9 writes the design-defect stop. |
| Dimension/scale mismatch — `dimensionsMatch=false` (e.g. baseline exported @1× but impl captured @2×) | `VISUAL_PROVENANCE_MISSING` if recorded as the diff-metric | NOT an Allowed Difference; the surface MUST NOT be recorded `pass`/`accepted`. A baseline exported at the wrong scale is a design defect: record `dimension mismatch @Nx vs @Nx <surface>` in the visual report, as for a missing baseline. |
| Step A.0: Source manifest or its frozen node-id list absent | — | Design defect: the missing-baseline route with `blocking_reason="baseline node-id manifest absent — re-derivation forbidden"`. STOP. |
| Armed design's `## Source` manifest has zero `status: audited` rows (server backstop of Step A.0) | `BASELINE_MANIFEST_MISSING` | Design defect (pm routes to design-auditor to run step 2c and freeze the node-id list). |
| Multi-surface manifest (≥ 2 audited rows) lacking a `## Baseline Selection Provenance` section with both `filter-conditions:` and `exclusion-reasons:` lines | `BASELINE_PROVENANCE_INCOMPLETE` | Design defect (pm routes to design-auditor to record the selection provenance). |
| A surface missing `baseline:` or carrying a placeholder `diff-metric:` | `VISUAL_PROVENANCE_MISSING` | Record real provenance per the matrix, or take the material-drift route. |
| A surface missing `pixel_gate_complete: true` (B1 LLM-fallback included) | `PIXEL_GATE_ATTESTATION_MISSING` | Attest once the comparison completes. |
| Missing report section / failed or unverified row / non-PASS verdict at PASS | `VISUAL_REPORT_INCOMPLETE` | Complete the report per the PASS sub-verdict above. |

### Example — minimal complete passing report (single surface, within threshold)

```markdown
# Visual report — T42

## Widget Shape Verification
- [x] datetime.picker — column-scroller 5-wheel + AM/PM toggle rendered (within threshold of the baseline)

## Canonical State Verification
- [x] home — capture check reached {selected:English, scroll:centered}

## Structural Assertions
| assertion id | surface | required element/state | source node/token | result |
|---|---|---|---|---|
| primary.button.accent | home | primary button uses accent #3C5AAA | token | pass |

## Region Diff
| surface | result |
|---|---|
| home | pass |

### home
measured by odiff: 0 px (0%)
- baseline: sha256:4be91c02a7d3
- diff-metric: odiff: 0 px (0%)
- pixel_gate_complete: true

## Allowed Differences
None.

## Verdict — PASS
```
