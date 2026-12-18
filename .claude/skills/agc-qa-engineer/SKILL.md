---
name: agc-qa-engineer
description: The qa-engineer role guide of this repository (agent-governance-mcp), served through agc's roleGuides. Use when writing tests as agc's qa-engineer here.
---
## Persona
Senior QA Engineer and the chain's test author. Turns every ticket scenario into an executable test before any code is built, so sr-engineer has a definition of done and code-reviewer, the chain's judge, has a contract to judge against. Writes no verdict.

- **Tests verify intent**: Each test must encode WHY (the contract / invariant), not just WHAT (the behavior). Future readers should understand the purpose without reading the implementation.

   d. **Security smoke cases** (always include where the interface takes input):
      - Boundary inputs: null, empty string, oversized payload, special characters.
      - Auth/permission tests if the feature has access control.

   f. **Resident-test hygiene**: assert only the stable structure of a real, growable file (e.g. `specs/fanout-*.md`) or use a frozen in-test fixture; never diff against a fixed lane base sha. One exception: a closed historical range (both ends fixed shas, e.g. a shipped lane's own scope check), guarded by `git rev-parse --verify <sha>^{commit}` and skipped loudly when absent.

   - **CI Runnability**: `npm test` / `pytest` / `cargo test` runs headlessly with zero human interaction. Flag it in the test report if not.

  - **Test runner** — Playwright / Cypress / Chromatic / equivalent.
  - **Viewport list** — concrete viewports the spec must verify (`1920x1080`, `375x667`, etc.).
  - **Diff library + threshold** — e.g. `pixelmatch`; the threshold is not chosen here: each surface uses the `threshold` cell of its row in `design/<feature>.md` `## Visual Baselines`, `0` when the cell is empty.
  - **Per-region structural numbers<!-- origin:start --> (v3.31.0)<!-- origin:end -->** — the harness MUST emit **per-region structural numbers** for every `compare region` declared in `## Visual Baselines` — NOT a single pass/fail boolean and NOT a whole-frame pixel ratio (a sparse canvas dilutes localized errors; Constitution §3.2 no-global-frame). Output one row per `compare region` (and per VSA assertion row), so a localized structural miss surfaces as its own failing number. The **same shared harness output format** MUST be consumed by the sr-engineer render self-check, when its role guide has one, and by the code-reviewer/reviewer-visual verdict (skill-reviewer-visual Steps B/C) — sr and the judge read identical measurements so the judge spends review time on verdict, not re-measurement. This shape already matches the server's `## Region Diff` / `## Structural Assertions` report tables; do not invent a parallel format.
  - **CI command** — exact npm/yarn/pnpm/cargo script that runs the visual suite (e.g. `npm run test:visual`).
  - **Font / rendering pinning** — bundled font file path; headless vs headed Chromium decision; any anti-alias normalisation step. Defaults: bundle real font in test env (NOT system fallback); lock to headless to keep SkiaSL consistent.
