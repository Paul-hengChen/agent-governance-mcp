# Design file format

The format of a design file, `design/<name>.md`.

## Who writes it and where it goes

spec-workshop writes the design file with the human when the work has a design source, after the human has ruled
which surfaces are baselines. When the work has no design source, or the human ruled the design source ignorable, no
design file is written.

The design file, its baseline images and its assets are committed as spec-workshop's last Outputs bullet says
(`<agc install>/content/skill-spec-workshop.md`, *Outputs*). The ticket's `design` field names the file
(`docs/ticket-format.md`), and the lane's `active_feature` is `<name>`.

Exported files go beside the design file: each baseline image in `design/<name>/`, each asset in
`design/<name>/assets/`. spec-workshop's pull request holds no product code — sr-engineer copies the assets a task
uses from `design/<name>/assets/` into the product's asset directory and commits them with the implementation.

## Sections

The design file holds the sections below as H2 headings (`## Mode` … `## Asset manifest`), in this order. It holds no
`## Source` manifest, no `## Baseline Selection Provenance` and no `## Out of Scope`.

### Mode

One of `figma`, `sketch`, `xd`, `penpot`, `pdf`, `image`, `paper`, `prototype`, `no-design`. One line. No file is
written when there is no design source, or when the human ruled it ignorable (`design: ignored` in the ticket).
`image` or `pdf` is also the mode when the design source cannot be fetched (no matching tool or no access) and the
human exported it as images or a PDF.

### Layout / Canvas

MANDATORY unless mode is `no-design`. Describe stage type (fixed `W×H` vs fluid/responsive), root canvas dimensions,
fixed container widths, outer margins, column/grid structure, and persistent chrome (sidebar/header) structure.
**Structured, not prose:** for every container and interactive component, record the source's actual layout metadata —
direction, alignment on each axis, item spacing, padding, sizing (fixed / fill / hug, and grow), and fills — as
key:value, NOT paraphrased ("centered, 24px gap"). Group containers (rounded bordered setting-group boxes) MUST be
recorded as such. Transcribing layout to loose prose is the documented root cause; pass the structure through.

### Copy / Strings

Same 3-column table the PM spec schema demands. PM copies this verbatim into `specs/<feature>.md`.

### Visual Tokens

Same 4-column table the PM spec schema demands. PM copies this verbatim into `specs/<feature>.md`.

### Visual Widgets

Same 3-column table the PM spec schema demands (`widget id | description | source-node`). PM copies this verbatim
into `specs/<feature>.md`. If none found, write the literal row
`N/A | — | no non-primitive widgets in audited surfaces`. spec-workshop's design file is the upstream owner because the design
source carries the component names. **Interactive-states inventory:** for every widget row, the `description` MUST
enumerate the per-state visual deltas present in the source — `default / focused / selected / disabled` (and
`drawer-open` / `modal-open` / `error` where applicable), naming the token each state uses (e.g. "selected row →
full-width `#3C5AAA` bar"). A missing focus/selection bar is the kind of un-inventoried state; an audit lacking the
state inventory is **incomplete**, not done. **Context-dependent multi-value guard:** before recording any token or
property value as "the" canonical value, verify whether the property has more than one visual appearance depending on
contextual state (e.g. a toggle ON that renders differently when the row is focused vs. unfocused). If multiple values
exist, enumerate EACH separately with its governing context/state — do NOT collapse them into a single canonical
entry. Collapsing a context-dependent property into one answer bakes a wrong spec.

### Visual Baselines

*(MANDATORY when mode ≠ no-design)* — table
`surface id | source node | baseline path | viewport | route | canonical state | compare region | threshold | notes`.
`surface id` is unique within the table. `source node` is the node, board, artboard or page id of the surface in its
medium, or the file name for `image`, `pdf` and `paper`, and never a design-tool file key or link (Constitution §6
information hygiene). `baseline path` is the exported image `design/<name>/<file>`, relative to the repository root,
exported at the scale the row's `viewport` states; a PDF page is converted to one PNG per page. `canonical state`
records the exact state the baseline depicts so QA can drive the impl to it before diffing — `selected` item,
`focused` row/card, `scroll` offset (top/mid/bottom), `drawer/modal` open, toggle/segmented values, expected default
data, and the interaction path to reach it. `compare region` is the content/component bbox QA must diff (NOT the whole
frame). `threshold` is the diff check's limit for the row's `compare region` in the diff tool's unit (pixels or
percent), ruled by the human in spec-workshop; an empty cell means `0`. Absence of this section is legitimate ONLY
when `mode = no-design`; otherwise the server blocks PASS with `VISUAL_BASELINES_REQUIRED`.

### Visual Structural Assertions

*(MANDATORY when mode ≠ no-design)* — table `assertion id | surface | required element/state | source node/token`. PM
copies it into the spec; reviewer-visual Step C marks each pass/fail. Emit a row for every design-required structure a
"looks similar" glance would miss — at minimum: primary-action button uses the accent token; focused-row/selected bar
renders; setting-group bordered container present; selected-card expansion/description; drawer nesting; modal real
(non-placeholder) copy; each declared state token actually renders in its state. These are the machine-checkable
structures whose absence shipped a structurally-wrong UI.

### Asset manifest

Table `source node | exported file path | usage/widget`, one paper-verifiable row per asset (icons, logos,
illustrations). `exported file path` is `design/<name>/assets/<file>`, relative to the repository root; for `image`,
`pdf` and `paper` it is the human-supplied file placed there. `no-design`: no manifest.
