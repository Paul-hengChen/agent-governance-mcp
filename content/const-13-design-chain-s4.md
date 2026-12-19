<!-- design-only:start -->
Visual checks arm only when the workspace has a
`design/<active_feature>.md` whose `## Mode` is ≠ `no-design` (the<!-- origin:start --> v3.16.0<!-- origin:end -->
self-arming signal), and a visual rejection counts in `review_round` (§3.1). An armed workspace missing the `## Visual Baselines`
section is blocked at PASS with `VISUAL_BASELINES_REQUIRED` rather than
silently passing through. Beyond `VISUAL_BASELINES_REQUIRED`, an armed
workspace also rejects PASS with `VISUAL_ASSERTIONS_REQUIRED` (design omits
`## Visual Structural Assertions`) or `VISUAL_REPORT_INCOMPLETE` (the report
fails the required-section / row / verdict schema) — see §3.1.

spec-workshop writes `design/<name>.md` in the design format with the
human, and the ticket's `design` field names it; PM then copies its tables
verbatim into the spec. Work with no design file skips the design chain
entirely.
<!-- design-only:end -->
