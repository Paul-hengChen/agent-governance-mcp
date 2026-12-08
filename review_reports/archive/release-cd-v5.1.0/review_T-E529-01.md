# Review — T-E529-01

## Round 1 — APPROVED — by code-reviewer

## Summary
- Test-only ticket E529: removes every read of `specs/release-sop-history.md` from the eight owned test files (qa-engineer commit df20ca73); no source change.
- Two history-only tests deleted in `test/e394-release-sop.test.mjs` (`AC-P10 history anchors`, `AC-L1 the 69 ids are the ids the history file cites`); history halves removed from 19 surviving tests; 11 titles drop the history name.
- `git diff --stat 735d77ea...HEAD` touches only the eight test files, `specs/e529-doc-reads-release-a.md`, `.current/e529/**` and `qa_reports/` — inside the allowed set.
- Verdict: APPROVED.

## AC Completeness
AC S1 — implemented — `scripts/check-doc-reads.mjs` over the eight files exits 0 (was 1, all eight naming the history, at base).
AC S2 — implemented — `node --test` over the eight files: 158 tests, 156 pass, 0 fail, 2 skipped (pre-existing e130 `AC4`/`AC14` history-dependent git-range guards; `121ddc8` does not resolve), exit 0. Diff review confirms the "unchanged" half (see Correctness).

## Correctness
No findings. Adversarial check of `git diff 735d77ea...HEAD -- test/` against the ticket rules:
- Every deleted assertion reads the history: each `-` assertion line operates on `HISTORY`, `STEP_8B`/`STEP_8C`/`STEP_9A` (extracts of `HISTORY`), `history`, `hist`, `read("specs", "release-sop-history.md")`, or the `UNITS`/`createHash` byte-identity loop over `HISTORY`. The deleted ordering assertions in e164 AC1 (`firstAttemptIdx`/`lowerAfterKillIdx`/`hungConsequenceIdx`) index into `STEP_8B` — history reads.
- Every assertion that reads no document is byte-unchanged: the only `+` lines are 11 retitles and two trimmed header comments (e164 lines 21-22, e394 header); every assertion on `RELEASE_ENGINEER`/`SOP`/`SKILL*` (content/**), `RELEASE_SCRIPT`/`scripts/*.mjs` (code), `TEMPLATE` and the rendered bundles survives as context lines. e394 H-class test keeps its SOP assertion and its message `(history only)` unchanged.
- Tests left with no assertion: only `AC-P10 history anchors` and `AC-L1 the 69 ids…`, both deleted. Every other edited test still holds at least one SOP/script assertion. No file left empty.
- Titles: every title that named the history dropped that name (e130 AC11, e164 x9, e166 T-E166-01c, e18 CONTENT-3, e394 H-class, render-structure T-E8795-02); titles that did not name it (e164 AC2 E297, e297 AC4, VR-9, VR-9b) are unchanged. All 16 `L:` tokens kept on the H-class title, so `AC-L1 every cited ticket has an assertion` stays green.
- Sole-use removals only: `HISTORY`, `extractStep`, `STEP_8B`, `STEP_8C`, `STEP_9A` (e164), `HISTORY`, `UNITS`, `createHash` import (e394). `grep` finds no remaining reference; `ALL_IDS`/`H_IDS`, `rd`, `REPO`, `titlesOf`, `carries` still used. In the other six files `fs`, `path`, `ROOT`, `read` keep other uses.
- R14: no ticket Verification line under `docs/tickets/` (other than E529) names any of the eight files or a deleted/renamed title (the only grep hits, in E530, name `test/e394-release-script.test.mjs`, a different file).

## Quality
No findings. Remaining mentions of the history are the spec's declared out-of-scope messages/comments on surviving assertions (e394 `AC-P8` reads the SOP's pointer line, which is `content/**`).

## Architecture
No architecture spec exists for this feature; no layering touched.

## Security
No findings. Test-only deletions; no new input, no secrets.

## Performance
No findings. Fewer file reads (the history is no longer read or hashed).

## Verdict
APPROVED — every deleted assertion read the history, every non-document assertion is byte-unchanged, S1/S2 pass verbatim, full suite 5364/5367 pass (0 fail, 3 skipped).
