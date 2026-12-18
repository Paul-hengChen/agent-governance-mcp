# Tests — e611-design-file (qa-engineer, 2026-12-19)

Test-file placement: dispatch brief branch (tasks T-E611-01..07 name the files; new `test/e611-*.test.mjs` and
`test/fixtures/e611/**` pre-authorized).

## Scenario → Test Map

| scenario | verification | test |
|---|---|---|
| S1 | automated | `test/e611-design-file.test.mjs` — `S1 — check-tickets checks the design field and the files the design file lists` (fixture root `test/fixtures/e611/repo/`) |
| S2 | command (judge runs) | ticket S2 command over `docs/design-format.md` (no test may read it) |
| S3 | automated | `test/e611-design-file.test.mjs` — `S3 — Design gaps stop to the human and the design file is named by the ticket` |
| S4 | automated | `test/e611-design-file.test.mjs` — `S4 — reviewer-visual takes its baselines from Visual Baselines` |
| S5 | command (judge runs) | ticket S5 command; fixture `test/fixtures/e611/design-extract-body.txt` = design-auditor `:69-73`, `:77-88`, `:90`, `:92`, one blank line between groups, R91 rewrites in `:90` |
| S6 | command (judge runs) | `node scripts/test-lock.mjs -- npm test` |
| S7 | automated (re-baseline) | `test/e603-sr-engineer-core.test.mjs` — E603 S1 (row next_role `human`) |
| S8 | automated (re-baseline) | `test/e607-pm-core.test.mjs` — E607 S1 (fixture `test/fixtures/e607/expected-core.md`) and E607 S7 (Bugfix string) |
| S9 | automated (re-baseline) | `test/e178a-integrator-role.test.mjs` — AC16 |
| S10 (added) | automated (harness fix) | `test/prompt-state-footer.test.mjs` — D1/AC-4 |

Other re-baselines (Test impact): e422-ticket-file AC1, e422-ticket-format-doc AC8, e423 AC13, e426 AC5, e428 AC1/AC9
(AC12 follows), e445 AC10, e462 AC6, e516 S3, e562 S6, qa-visual-skill-split AC-2, repro-first-gate S1,
skill-manifest golden (`scripts/capture-constitution-golden.mjs`), context-budget pm/spec-workshop/bundle caps.
Self-measuring, no edit: e516 S5, e517 S3, e573 S1.

## Open Interface Details

- S1 problem lines: the exact message texts of ticket change 2; the fixture's broken design file lists
  `design/broken/home.png` and `design/broken/assets/logo.svg`; order of the two problem lines for one file is not
  pinned. Summary `5 file(s), 5 scenario(s), 4 problem(s)`, exit 1. The checker is run as
  `node scripts/check-tickets.mjs tickets/<five files>` from the fixture root.
- S1 fixture design file: `baseline path` cell back-quoted (`` `design/demo/home.png` ``) to exercise "one pair of
  backticks removed"; asset cell bare.
- S3 reads the served texts (`buildPromptForRole`), locates pm sites by line prefix, the coord row by exact line,
  and the coord paragraph as one exact line of the Design-source detection section.
- S4 compares the Step A.0 section body with change 7's paragraph byte for byte.
- Measured values (scratch copy of content with changes 3–7 applied verbatim from the ticket): pm 5236 ~tok (+95),
  spec-workshop 2526 (+97), teamwork bundle 20235 (+13); sr 1849, already far under its 3409 cap (not re-set: the
  cap had headroom before this ticket). e428 hashes: spec-workshop `59d94562…`, coord-01 `b23ec913…`.
- Context-budget cap test titles carry the cap number and E517 S3 requires title cap = assertion cap, so those three
  titles change with the cap (the convention of every earlier re-baseline); every other existing title is unchanged.

## Red Reasons

- e611 S1: `design` is an unknown field until change 2 (`tools/ticket-file.ts`) is built.
- e611 S3: pm, sr, coord-01 and spec-workshop lack changes 3–6.
- e611 S4: Step A.0 still names the Source manifest and Figma URL (change 7).
- e178a AC16: `.claude/skills/agc-design-extract/SKILL.md` not yet tracked (change 8).
- e603 S1, e426 AC5: sr row still names design-auditor (change 4).
- e607 S1/S7, repro-first-gate S1: pm lacks change 3.
- e422-ticket-file AC1, e422-ticket-format-doc AC8: no design field / template line (change 2).
- e423 AC13, skill-manifest golden, e573 S1, e517 S3, e428 AC9: coord-01 lacks change 5.
- e428 AC1/AC12, e445 AC10, e462 AC6, e516 S3, e562 S6: spec-workshop lacks change 6.
- e516 S5: caps set to the post-change measured size.
- qa-visual-skill-split AC-2: Step A.0 lacks change 7.

## Notes

- S10 (added under `## Added during build`): with changes 3–7 applied, the served teamwork text moves the `📍` of
  the state heading across a 64 KiB stdout chunk boundary and the harness's per-chunk `d.toString()` splits it; the
  harness now decodes stdout as one UTF-8 stream. Green before and after the change.
- Full run at the qa commit (content unchanged): 24 red, all on the manifest; every other test as before.
