# Review — T-E611-01

covers: T-E611-01, T-E611-02, T-E611-03, T-E611-04, T-E611-05, T-E611-06, T-E611-07, T-E611-08, T-E611-09, T-E611-10, T-E611-11

## Round 1 — APPROVED — by code-reviewer

## Summary
E611 (base 3af4ad8d): new design format `docs/design-format.md`, ticket `design` field with its checker in `tools/ticket-file.ts` (+ dist), template and ticket-format rows, pm / sr-engineer / coord-01 / spec-workshop / reviewer-visual text changes 3-7, the `agc-design-extract` repository skill, agent-map citation moves, S1/S3/S4 tests with fixtures, the Test-impact re-pins, the S7-S9 re-baselines and the S10 harness fix (in scope per the human ruling "裁決 E611"); `fanout.mjs check` reports 51 files, 0 out of bounds.

## AC Completeness
AC S1 — implemented — tools/ticket-file.ts:222-223,231-232 (value check), :272-285 (design file and listed-file checks), :294-295 (runCheckTicketsCli hook); test/e611-design-file.test.mjs S1
AC S2 — implemented — docs/design-format.md (H3 order, both table headers, no `impl path`); S2 command exit 0
AC S3 — implemented — content/skill-pm.md VSA bullet, step 2, step 8, Bugfix mode; content/skill-sr-engineer.md row `visual structure unspecified` → human; content/coord-01-core-head.md:18 and the merged Design-source detection paragraph; content/skill-spec-workshop.md:32 Design file bullet
AC S4 — implemented — content/skill-reviewer-visual.md Step A.0 paragraph, byte-equal to change 7
AC S5 — implemented — .claude/skills/agc-design-extract/SKILL.md; fixture body independently rebuilt from content/skill-design-auditor.md :69-73, :77-88, :90, :92 with the two R91 rewrites, byte-equal; S5 command exit 0
AC S6 — implemented — full suite exit 0, 0 failed
AC S7 — implemented — test/e603-sr-engineer-core.test.mjs expected row only
AC S8 — implemented — test/e607-pm-core.test.mjs Bugfix string + test/fixtures/e607/expected-core.md equal to content/skill-pm.md
AC S9 — implemented — test/e178a-integrator-role.test.mjs AC16 expected list gains the design-extract skill
AC S10 — implemented — test/prompt-state-footer.test.mjs `p.stdout.setEncoding("utf8")`, `stdout += d`; title and assertions unchanged (not listed in the spec's AC list, which predates the ruling; the ticket carries it)

## Correctness
ok — design-field value check runs only on non-blank values (blank is skipped by the optional-field branch), an invalid value never reaches the file check (it is not stored in `fields`), `DESIGN_PATH_RE` rejects any `/` in `<name>`; listed-cell check reports empty cells as the ticket specifies. Tests: S1 asserts the exact problem lines per ticket and the summary count, S3/S4 compare the verbatim ticket text on the served/raw SOP; every re-pin changes only the expected value with titles kept.
optional — docs/tickets/E611.md S1 — the S1 test exercises five tickets in one run; a header-less or out-of-order table column (header-cell lookup) is not covered, but no scenario decides it.

## Quality
recommended — docs/design-format.md:52 — "Design-auditor is the upstream owner because the design source carries the component names." is kept verbatim from `content/skill-design-auditor.md:27`, as change 1 orders (it drops only the heuristics sentence); it is true while design-auditor exists (ticket Context: until E612) but contradicts the file's own "spec-workshop writes the design file", and E612's allowed paths do not list `docs/design-format.md`, so it would outlive design-auditor. Not a defect of this diff against its ticket; flagged for whoever cuts the E612/E622 follow-up.
optional — test/e611-design-file.test.mjs:1 — `agc check — comments` long-block (9 lines): kept, it is the suite's scenario map header in the convention the other ticket suites use.
optional — test/context-budget.test.mjs, test/qa-visual-skill-split.test.mjs — comment-ratio warnings pre-exist; the added lines follow the file's re-baseline ledger convention.

## Architecture
ok — helpers stay private (module exports unchanged, e424 export pin green); `scripts/check-tickets.mjs` unchanged; design-auditor, its SOP and gates untouched per the Context (pm Source-Credibility row kept per the ticket Decisions).

## Security
ok — the design path is constrained to `design/<name>.md`; listed paths are only `existsSync`-checked, never read or executed.

## Performance
ok — one read of the design file per ticket that names one; linear table scan.

## Verdict
APPROVED — every scenario S1-S10 passes, the suite is clean, the diff is within allowed paths plus the named re-baselines and the ruled S10 file, and no required finding remains.
