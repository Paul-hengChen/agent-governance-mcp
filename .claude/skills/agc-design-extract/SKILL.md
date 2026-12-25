---
name: agc-design-extract
description: This repository's design-extraction method (agent-governance-mcp), used by spec-workshop's extraction subagents when they extract a design source into design/<name>.md.
---

   - `figma`: use the `figma` MCP tool (`get_figma_data` + `download_figma_images`).
   - `sketch` / `xd` / `penpot`: use the corresponding MCP tool.
   - When no tool can fetch the source, stop and report it: spec-workshop asks the human to export it as images or a PDF, and the mode becomes `image` or `pdf`.
   - `pdf` / `image` / `paper`: OCR is brittle. The human confirms every value before it is recorded; its source is the file name, which is the `source node` of these media, never `authored-here`.
   - `prototype`: open the exported page or run the demo app locally; capture each state as a screenshot for *Visual Baselines*; record each state's behaviour (transitions, inputs) from the prototype's own logic.
   **Node-scoped fetch**: scope every fetch to the specific node/frame id(s) you are auditing this pass — pass node ids to `get_figma_data` (and `download_figma_images` per node), never pull the whole document when a frame-scoped id is available. This keeps each fetch small.

   **Widget-shape heuristics<!-- origin:start --> (v3.14.0)<!-- origin:end -->** — for the *Visual Widgets* table, emit a row whenever any of the following match on a layer / component / frame:
   | Match pattern (component name OR layer name, case-insensitive) | Likely widget shape | Primitive that must NOT be substituted |
   |---|---|---|
   | `Picker`, `Wheel`, `ColumnScroller`, `DateTimePicker`, `TimeWheel` | column-scroller picker | `<input type="date">`, `<input type="time">`, `<select>` |
   | `Keyboard`, `Virtual Keyboard`, `OnScreen Keyboard`, `OSK` | virtual on-screen keyboard | hardware keyboard reliance, plain `<input>` |
   | `Segmented`, `SegmentedControl`, `TabSwitch` | custom segmented control | `<select>`, `<input type="radio">` group with default styling |
   | `Scrollbar`, `CustomScroll`, `ScrollIndicator` | custom scrollbar | browser default scrollbar |
   | `Stepper`, `WizardStepper`, `Progress` (animated) | animated stepper | `<progress>`, static dots |
   | `Accordion`, `Collapsible`, `ExpansionPanel` | accordion card | `<details>` |
   | `Slider` (custom track), `RangeBar`, `RotaryDial` | custom slider / dial | `<input type="range">` |
   | `Toggle` (custom shape), `SwitchPill` | custom toggle | `<input type="checkbox">` |
   For uncertain matches, list the widget and tag the description `verify with the human`: spec-workshop asks the human whether it stays, because pm copies the table verbatim. Out-of-scope: pure primitives with restyled CSS (a `<button>` with brand color is NOT a widget — it's a Visual Token).

   **Asset export + manifest<!-- origin:start --> (v3.28.0)<!-- origin:end -->** — for fetch-based modes (`figma`/`sketch`/`xd`/`penpot`), during extraction you MUST export the design's raster/vector assets (icons, logos, illustrations) via the export MCP call (Figma: `download_figma_images`, scoped per asset node id), saving each file into `design/<name>/assets/`. Record an **asset manifest** table in `design/<feature>.md` mapping `source node | exported file path | usage/widget` — one paper-verifiable row per asset. `image`/`pdf`/`paper`: record the human-supplied file path; `no-design`: no manifest. Upstream half of source-don't-redraw (Constitution §1 *Design-sourced assets*); sr-engineer imports from this manifest instead of hand-authoring SVG.

   **Geometric-density flag (<!-- origin:start -->v3.31.0, <!-- origin:end -->awareness-only)** — while auditing a surface's `## Layout / Canvas` structure, count its **independently-constrained geometry layers** (stacked container constraints, asymmetric padding, nested components with independent fill/sizing rules) — distinct from canonical state-count. When a single surface has **≥ 3 independently-constrained geometry layers**, note it in that surface's *Visual Baselines* row, in its `notes` cell, or, for a surface with no *Visual Baselines* row, in `## Layout / Canvas`, and flag it so PM can apply the authoritative **Geometric-Density Split Gate** (`skill-pm` Gate Summary). The extraction only **flags**; PM owns the split decision (`skill-pm` Geometric-Density Split Gate). This does not change the 8–10 state-count threshold.
