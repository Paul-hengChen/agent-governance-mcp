# Tests — e505-wave-done-prs (T-E505-01)

Ticket `docs/tickets/E505.md`; spec `specs/e505-wave-done-prs.md` (Design decisions 1–6, Constraints C1–C7).
Placement: the dispatch brief's `Test-file placement` line (new `test/e505-wave-done-prs.test.mjs`, creation
pre-authorized; no fixture under `test/fixtures/e505/` was needed) plus re-pins in the three owned test files.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e505-wave-done-prs.test.mjs | S1: a wave-done report listing #256, #257, both merged, asks the host about each once and closes the wave like one merged pull request |
| S2 | test/e505-wave-done-prs.test.mjs | S2: with #256 merged and #257 open under the default waveDoneAt, the reply names #257 alone and the window stays open |
| S3 | test/e505-wave-done-prs.test.mjs | S3: under waveDoneAt pr-open, a report listing #256, #257, both open, counts the wave as done |
| S4 | test/e505-wave-done-prs.test.mjs | S4: a report naming one pull request #42 asks the host about #42 only, with today's outcome merged and open |
| S5 | test/e505-wave-done-prs.test.mjs | S5: wave-done --pr-confirmed on a two-number report prints the confirmed line for #256 and for #257 and never queries the host |
| S6 | test/e505-wave-done-prs.test.mjs | S6: a first item listing #256 #257 without the comma separator is refused as an unreadable report, and other malformed lists too |
| S7 | test/e505-wave-done-prs.test.mjs | S7: the integrator SOP shows the first item as a list of pull requests, and the conductor SOP's step 3 and unverifiable bullet speak of every pull request of the wave |
| S8 | test/e505-wave-done-prs.test.mjs | S8: with #256 open and the host query for #257 failing, the reply names #256's fact, #257's unverifiable line is printed, and the window stays open |
| S9 | test/e505-wave-done-prs.test.mjs | S9: a report listing #256, #256, merged, asks the host about #256 once and counts the wave as done |

Re-pins (behaviour the SOP edit of T-E505-03 changes; titles byte-unchanged per C1, only literals move, each with a
`Re-pinned by E505` comment):
- `test/e466-integrator-sop.test.mjs` "S8: …" — the first-item literal, and its fixture
  `test/fixtures/e466/integrator-relaunch.expected.md` (first-item substring only).
- `test/e490-wave-done-host.test.mjs` "E490 S8: …" — `SOP_UNVERIFIABLE` ("which pull requests to check").
- `test/e443b-served-text.test.mjs` "A2-19: …" — `COPY.launcher` (first-item substring only).

All scenarios are automatable; no command or device-or-person scenario.

## Open Interface Details

- Three-wave environment: the e466 harness manifest has two waves and is not owned (C4). S1's "the next wave opens"
  needs a wave after 2, so the test rewrites the temp manifest to three waves with the e443b `manifestText` helper
  and pushes it to the temp origin; the wave-2 integrator is opened with `open --manifest <m> --wave 2`.
- Per-number host answers: `h.deps.prState` is replaced locally with a map keyed by number that records each call
  (C4); a number the report does not list throws, so a stray query fails the test.
- Output streams follow E490's choices: `prUnverifiable` and `unmet` lines on err, `prConfirmed` on out.
- S2/S8 reply: the full reply body is compared verbatim (S2's sentence from the ticket; S8 built from `factPr` /
  `replyUnmet`), so an unverifiable number never leaks into the reply.
- S6 asserts the fact as `factReport(2, <manifest key>, "<number>")` — the run records the manifest, so `<manifest>`
  renders as its key. Boundary forms added under S6 (security smoke): `#256,#257`, `#256, #`, `#256, `, `#, #257`,
  `#256, #99999999999999999999` (beyond `Number.isSafeInteger`, Design decision 1), `#256, #$(rm -rf ~)`.
- S5: the confirmed lines are checked in report order and exactly once each; the wave then closes (handoff fact met).
- S7 reads only the integrator `## Stage 3 — Dispatch` and conductor `## Loop` sections plus whole-file counts of
  the exact strings; the conductor `## Limits` section is never read or frozen (C5). Headings are matched exactly,
  full text (sr-engineer return 2026-12-06: the first pass looked up `## Stage 3`, which is not the heading).

## Red Reasons

- S1, S2, S3, S5, S8, S9 — `FIRST_ITEM_RE` reads one number only (T-E505-02 not built): the listed first item is
  refused with `the wave-done report does not read "wave 2 of …, pull request #<number>"`.
- S7 — the SOPs still carry the single-number first item, the "wave's pull request" step-3 fact and "which pull
  request to check" (T-E505-03 not built).
- e466-integrator-sop S8, e443b A2-19, E490 S8 — re-pinned to the new SOP text, which T-E505-03 has not written yet.
- Already green (behaviour exists, test kept): S4 (one number reads as today) and S6 (a non-`, #` separator is
  already unreadable today). They guard that T-E505-02 changes neither.

## Regression

Full suite via `node scripts/test-lock.mjs -- npm test`: 5254 tests, 5241 pass, 10 fail — exactly the 10 entries of
`qa_reports/expected-red_e505-wave-done-prs.txt`; no red off the manifest, no compose golden or context-budget test
moved. Build gate: zero compile errors (the tests run against the built `dist/tools/conductor.js`). CI runnability: headless, hermetic (temp git repos, stand-in seams; no iTerm2, gh or az).

After the sr-engineer return (S7 heading fix, 102e3ecd; T-E505-02/03 built at 743b8e0f, a49ad2c4), clean tree,
`node scripts/test-lock.mjs -- npm test`: 5254 tests, 5251 pass, 0 fail, 3 skipped (pre-existing skips) — every
manifest entry is now green.
