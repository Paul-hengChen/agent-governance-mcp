# Tests — e486-e497-raw-text-tests (T-E497-01)

Ticket: `docs/tickets/E497.md` (S1–S4). Cut: `specs/e486-e497-raw-text-tests.md`. Author: qa-engineer.

Test-file placement: the dispatch brief's `Test-file placement` line (one new `test/e497-*.test.mjs`, creation
pre-authorized, for S1–S3; S4 re-pins in `test/context-budget.test.mjs`, `test/e428-tracker-mirror.test.mjs`,
`test/e462-stale-comments-wording.test.mjs`, `test/e481-ticket-reviewer.test.mjs`,
`test/e482-integrator-test-impact.test.mjs`). Branch acted on: new file `test/e497-raw-text-tests.test.mjs`; no
existing file covers S1–S3.

How the post-change values were computed: a scratch copy of the lane tree at `c3f8b3a7` (session scratch
directory, outside the repo, `node_modules` linked), with `sop.sw`, `sop.int` and `sop.tr` inserted exactly as the
ticket's Copy / Strings places them (each anchor found once; line counts 44 / 269 / 41 unchanged). The sha and
token values below are what the five re-pinned test files reported in that copy, not the spec's numbers; they
match the spec's probe. With the Copy and the re-pins applied, the five re-pinned files plus the new file run
110/110 green there. `content/` in the lane worktree is not touched.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e497-raw-text-tests.test.mjs | S1 — spec-workshop step 2 holds sop.sw once, right before the survey sentence, and still ends with its three prior sentences |
| S2 | test/e497-raw-text-tests.test.mjs | S2 — integrator Stage 1 step 1 holds sop.int once, right after the grep sentence, and the SOP keeps 269 lines |
| S3 | test/e497-raw-text-tests.test.mjs | S3 — ticket-reviewer check 3 ends with sop.tr |
| S4 | — (command `npm test`) | re-pins 1–7 below; the judge runs the suite |

## S4 re-pins (one-line history comment each, no assertion change)

1. `test/context-budget.test.mjs` AC21 (spec-workshop) cap: `2122` → `2172` (measured 2172 ~tok with `sop.sw`,
   +50, zero headroom). Title `≤ 2122 cap` → `≤ 2172 cap`; message `≤ 2122 (AC21, E481 re-baseline …)` →
   `≤ 2172 (AC21, E497 re-baseline …)`, as earlier re-baselines did. Comment `E497 re-baseline: …; was 2122`.
   Green before and after the content edit (the cap only rises).
2. `test/e428-tracker-mirror.test.mjs` `BASE[SW_FILE].sha`:
   `c56929550497864bd43d2ba789585e0307dab06405a29bce4ec0b19d2114d2d8` →
   `731d0f126d1fcd13c4fc246be348cc402771995f87cef5ab30a7df308d68807d` (the `actual` the test reported on the
   post-E497 scratch copy). Comment `Re-pinned by E497 …; was c5692955…d2d8`.
3. `test/e428-tracker-mirror.test.mjs` `BASE[IN_FILE].sha`:
   `9ec20c5c6789f26a3e140e55abd7a1a13da39054a5969b771d2943a655e3d45d` →
   `8b3964eb5b998f5e94c55169017cc92b928616d82541ee2da1c0cf61aefd6af1` (same method). Comment
   `Re-pinned by E497 …; was 9ec20c5c…d45d`.
4. `test/e462-stale-comments-wording.test.mjs` `FROZEN_SW_SOP` step 2 entry: gains `sop.sw` + one space right
   before `Keep this survey short`; no other array entry changes. Comment `E497 re-pin: …`.
5. `test/e481-ticket-reviewer.test.mjs` `SOP_COPY` check 3 entry: gains one space + `sop.tr` at its end. Comment
   line inside the array above the entry.
6. `test/e481-ticket-reviewer.test.mjs` `S4.checks[2]`: the same, one space + `sop.tr` at its end. Comment line
   inside the array above the entry.
7. `test/e482-integrator-test-impact.test.mjs` `STEP1_LINE`: `[ANCHOR, FIND, RUN, BACK]` →
   `[ANCHOR, FIND, <sop.int literal>, RUN, BACK]`. Comment `E497 re-pin: …; was [ANCHOR, FIND, RUN, BACK]`. The S1
   order and `includes` assertions are untouched.

R37 re-pins: none. No frozen before-change literal in `test/e486-*`, `test/e494-*`, `test/e495-*`, `test/e491-*` or
`test/e496-*` (no `test/e492-*` exists) holds spec-workshop step 2, integrator Stage 1 step 1 or ticket-reviewer
check 3: a grep of `Full file surface`, `Check what exists`, `Redo the test-impact`, `survey short`,
`alone does not complete`, `compare the result with`, `skill-spec-workshop`, `skill-ticket-reviewer` over those
files prints nothing (exit 1). No file under those globs is changed.

## Open Interface Details

- Test file name: `test/e497-raw-text-tests.test.mjs` (the lane's `e<id>-<slug>` convention, slug from the feature).
- Served text: each test builds the registered prompt (`PROMPT_REGISTRY` entry `spec-workshop`, `integrator`,
  `ticket-reviewer`) through `buildPromptForRole(entry.skillFile, entry.description, ws)`, as e482 does. The step
  line is found as the one served line starting with its number and heading (`2. **Check what exists first**`,
  `1. **Full file surface per ticket**`, `3. Redo the test-impact check`); exactly one must exist. None of the three
  lines holds `<agc install>`, so no install-root stand-in is needed.
- Frozen before-lines: `SW_STEP2_BEFORE`, `IN_STEP1_BEFORE`, `TR_CHECK3_BEFORE` are the lines at base `521b4567`
  byte for byte (checked equal to `git show 521b4567:content/…` line 18 / 89 / 20). Each is split at its anchor
  into a head and a tail (a frozen guard asserts head + " " + tail = before); the served line must equal
  head + " " + Copy + " " + tail (S3: before + " " + Copy). So current = before + the Copy only.
- S1 "still ends with the three sentences it ended with before": the step 2 line `endsWith` the lookup, callers
  and ready-diff sentences joined by one space; "right before `Keep this survey short`": `sop.sw` + " " + lookup
  sentence is a substring.
- S2 "right after the grep sentence": `a grep for the changed string alone does not complete this check.` + " " +
  `sop.int` is a substring. Line count: `raw.split("\n").length - 1` = 269 on `content/skill-integrator.md`, the
  e482 convention. No line-count pin added for the other two SOPs (not in the scenarios).
- "Once": each Copy sentence occurs exactly once in the whole served prompt.
- Test titles hold no `"` and no `&` (ticket Verification line); `node scripts/check-tickets.mjs docs/tickets/E497.md`
  exits 0 after the Verification edits.

## Red Reasons

- `test/e497-raw-text-tests.test.mjs` S1 — served spec-workshop step 2 does not yet hold `sop.sw` (T-E497-02).
- `test/e497-raw-text-tests.test.mjs` S2 — served integrator Stage 1 step 1 does not yet hold `sop.int` (T-E497-02).
- `test/e497-raw-text-tests.test.mjs` S3 — served ticket-reviewer check 3 does not yet end with `sop.tr` (T-E497-02).
- `test/e428-tracker-mirror.test.mjs` AC1, AC12 — `baseOf(SW_FILE)` expects the post-E497 sha; the file still
  hashes to `c5692955…d2d8`.
- `test/e428-tracker-mirror.test.mjs` AC6, AC12 — `baseOf(IN_FILE)` expects the post-E497 sha; the file still
  hashes to `9ec20c5c…d45d`.
- `test/e462-stale-comments-wording.test.mjs` AC6 — `FROZEN_SW_SOP` step 2 carries `sop.sw`; the SOP does not yet.
- `test/e481-ticket-reviewer.test.mjs` S4 — `SOP_COPY` / `S4.checks[2]` check 3 end with `sop.tr`; the SOP does not yet.
- `test/e482-integrator-test-impact.test.mjs` S1 — `STEP1_LINE` carries `sop.int`; the raw and served step 1 do not yet.

Not red: `test/context-budget.test.mjs` AC21 (the cap rose to 2172; the pre-E497 body measures 2122).

## Manifest

`qa_reports/expected-red_e486-e497-raw-text-tests.txt`: 9 entries (3 new S1–S3 tests, 3 e428, 1 e462, 1 e481,
1 e482).

## CI Runnability

Headless: the new file uses only `node:test`, `dist/` imports and a temp workspace removed in `after`.
