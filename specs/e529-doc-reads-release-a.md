# e529-doc-reads-release-a

## Problem Statement
Eight test files read `specs/release-sop-history.md`, the verbatim archive of the old release-engineer SOP text, and compare its wording, anchors, line structure or sha256 prefixes, so editing that document turns them red. The human rulings R11 and R12 (`docs/discussions/2026-12-07-install-pins-e521.md`) remove those reads with nothing in their place. This lane deletes the history-reading assertions (and the constants, helpers and imports only they used) in the eight owned test files, deletes the tests left with no assertion, drops the history from titles that name it, and leaves every assertion on `content/**`, `templates/**` or code byte-unchanged.

## User Stories
- As a maintainer editing `specs/release-sop-history.md`, I want no test to read it, so that a wording change never turns the suite red.
- As a reviewer, I want every assertion on the release-engineer SOP (`content/skill-release-engineer.md`), the release scripts and the rendered bundles to stay byte-unchanged, so that the change removes no coverage of served text or code.

## Acceptance Criteria
Ticket: docs/tickets/E529.md

- S1 — The owned test files read no document.
- S2 — Every assertion that read no document still runs and passes.

Each scenario carries its own verification line in the ticket; the judge runs them verbatim. S2's second half (assertions that read no document are unchanged) is confirmed by the code review of the diff against the Change List below.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | test-only change; no user-facing string added or changed |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Rewriting any document, `specs/release-sop-history.md` included (E532–E537).
- The test that runs `scripts/check-doc-reads.mjs` on all of `test/` (E538).
- Wording-lock tests on `content/**`, `templates/**` or code, and stale tests unrelated to documents (R15) — e.g. e130's `AC4: zero code changes…` and `AC14: every path changed since 121ddc8…`, which read git history, not a document, and stay.
- Comment and assertion-message text in surviving assertions that mentions the history (e.g. `render-structure` `"…(history only)"`, `verify-release` VR-9b `"…the history's citation now points at nothing"`, e394 AC-L1 `"…the history-anchor title carries…"`): those assertions read no document and stay byte-unchanged.
- Any file outside the owned set, including other tickets' files (see the R14 finding below).

## Dependencies / Prerequisites
- E521 and E522 are merged on this branch's base (`735d77ea`); `scripts/check-doc-reads.mjs` runs here.
- Baseline at `735d77ea`: `node scripts/check-doc-reads.mjs <the eight files>` exits 1 and names all eight files, each with `specs/release-sop-history.md` and nothing else. `node --test <the eight files>` reports 160 tests, 158 pass, 0 fail, 2 skipped (e130 `AC4: zero code changes…` and `AC14…`, the history-dependent git-range guards: `121ddc8` does not resolve here).
- Per-file baseline counts: e130 17, e164-e167 14, e166 3, e18 9, e297 9, e394 30, render-structure 15, verify-release 63.
- No external references (Resource Audit: the ticket cites only in-repo paths).
- No design file; mode = no-design. Visual Structural Assertions omitted.

## Change List (survey of the current files at `735d77ea`)

Script output at base: every one of the eight files → `specs/release-sop-history.md` only. No read the script reports is missing from the ticket's per-file list, so there is no survey finding beyond it. One reading note: for `test/e394-release-sop.test.mjs` the ticket lists "the L: history-narratives test"; that test has a history half (`… is cited in specs/release-sop-history.md`) and an SOP half (`… is not in the SOP (history only)`, reads `content/skill-release-engineer.md`). Under the ticket's general rule the SOP half stays, so the test survives with a renamed title. This also keeps `AC-L1 every cited ticket has an assertion` green, since its H-class loop requires a test title in this file carrying each `L:<H-id>`. No new behaviour is decided; no scenario is added.

### Tests to delete (2)
| file | test (title) | why |
|---|---|---|
| `test/e394-release-sop.test.mjs` | `AC-P10 history anchors` | every assertion reads `specs/release-sop-history.md` (header lines, 16 `## Base` headings, unit anchors, sha256 unit prefixes) |
| `test/e394-release-sop.test.mjs` | `AC-L1 the 69 ids are the ids the history file cites` | its one assertion reads the history |

### Assertions to delete inside surviving tests
| file | test (title prefix) | delete | new title |
|---|---|---|---|
| `test/e130-lane-default.test.mjs` | `AC11 [E394 re-pin AC-P7/AC-P10]: the SOP Artifact bullet names…` | the `history` read and its three assertions (`histBullet` lookup, `post-E125a`, `tw_complete_task` match) | `AC11 [E394 re-pin AC-P7/AC-P10]: the SOP Artifact bullet names .current/_primary/tasks.md (staged, never edited)` |
| `test/e164-e167-content.test.mjs` | `AC1 …: the first CI-gate attempt uses the normal budget…` | the two `STEP_8B` matches | drop `; the history keeps 8b's verbatim sequencing` |
| `test/e164-e167-content.test.mjs` | `AC1 …: AGC_VERIFY_CI_WAIT_SECONDS is lowered below the host timeout…` | the `STEP_8B` match, the ordering comment and the `firstAttemptIdx`/`lowerAfterKillIdx` ordering assertion | `(SOP Host kill rule; verbatim 8b sequencing in the history)` → `(SOP Host kill rule)` |
| `test/e164-e167-content.test.mjs` | `AC1 …: a hung run ends in a printed strict FAIL…` | the `STEP_8B` match and the `lowerAfterKillIdx`/`hungConsequenceIdx` ordering assertion | `(the script's bounded poll prints CI-CHECK FAILED; verbatim 8b text in the history)` → `(the script's bounded poll prints CI-CHECK FAILED)` |
| `test/e164-e167-content.test.mjs` | `AC2 …: consecutive silent-kill re-runs are bounded by the named fix_try cap…` | the `capSentenceMatch` block (lookup, Blocked/human match, comment, bare-number assertion) | `(SOP + history)` → `(SOP)` |
| `test/e164-e167-content.test.mjs` | `AC2 …: the Escalation Routes rows are consistent…` | the `rowMatch` (`HISTORY`) block and its three assertions | drop `; history keeps the verbatim 8b row` |
| `test/e164-e167-content.test.mjs` | `AC2 (E297 re-pin) [E394 re-pin AC-S7]: 8b STOPs carry no local-tag cleanup…` | the comment and the four `STEP_8B` assertions | unchanged (names no document) |
| `test/e164-e167-content.test.mjs` | `AC3 …: the sequenced budget note names DEFAULT_WAIT_SECONDS (history 9a) and the SOP shares one Host kill rule…` | the two `STEP_9A` matches | `AC3 [E394 re-pin AC-P10]: the SOP shares one Host kill rule across the CI poll and the merge wait` |
| `test/e164-e167-content.test.mjs` | `AC3 …: neither the 9a note (history) nor the SOP's budget text contains a bare '480' literal` | the `STEP_9A` assertion | `AC3 [E394 re-pin AC-P10]: the SOP's budget text contains no bare '480' literal` |
| `test/e164-e167-content.test.mjs` | `AC4 (E297 re-pin) …: the tag follows the merge on the pulled merge commit…` | the `tagCreateMatch` (`STEP_8C`) block and its five assertions | drop `; history keeps 8c's local/reversible tag-create bullet` |
| `test/e164-e167-content.test.mjs` | `AC4 …: the tag push is gated strictly on CI-CHECK PASSED…` | the `tagPushMatch` (`STEP_8C`) block and its two assertions | drop ` and is the irreversible act (history 8c)` |
| `test/e164-e167-content.test.mjs` | `AC4 …: the rewritten SOP has contiguous step labels 1..17…` | the `for` loop over the base labels in `HISTORY` | drop `; the base 8a/8b/8c/9/9a labels survive verbatim in the history` |
| `test/e166-template-defers-staging.test.mjs` | `T-E166-01c [E394 re-pin AC-S6/AC-P3]: the staging contract…` | the comment, the `history` read and its two assertions | drop `, and the history keeps the named anchors` |
| `test/e18-write-provenance.test.mjs` | `CONTENT-3 [E394 re-pin AC-P6/AC-P10]: the SOP carries the coordinator-relayed rule…` | the comment, the `history` read and its four assertions | drop `; the history keeps the E18 line naming the v3.85.0 incident` |
| `test/e297-main-protected-sop.test.mjs` | `AC4 [E394 re-pin AC-S7/AC-P4]: the host-kill budget advice survives…` | the comment `// The history keeps the verbatim budget sentence.` and the `read("specs", "release-sop-history.md")` assertion | unchanged (names no document) |
| `test/e394-release-sop.test.mjs` | `L:E104 … L:E67e H-class narratives live in the history file` | the `HISTORY` assertion inside the loop; the SOP assertion stays | `L:E104 L:E125b L:E15 L:E25 L:E27 L:E28 L:E29 L:E30 L:E32 L:E33 L:E34 L:E35 L:E645 L:E66 L:E67c L:E67e H-class narratives are not in the SOP` (every `L:` token kept: AC-L1 depends on them) |
| `test/render-structure.test.mjs` | `T-E8795-02 AC [E394 re-pin AC-P9/AC-P10]: … renders at fullDetail=true, no fence needed; the history keeps…` | the `history` read and its two assertions | drop `; the history keeps the E95 bullet and its worked example` |
| `test/verify-release.test.mjs` | `VR-9 [E394 re-pin AC-P4/AC-P5]: …` | the comment, the `hist` read and its two assertions | unchanged (names no document) |
| `test/verify-release.test.mjs` | `VR-9b [E394 re-pin AC-P4/AC-P10] (E82(ii) behavioral pin): …` | the comment, the `hist` read and its two assertions | unchanged (names no document) |

Every `[E394 re-pin …]` / `[E297 re-pin]` tag in a title is a ticket id, not a document name, and stays.

### Constants / helpers / imports used only by deleted reads (delete with them)
- e164-e167: `HISTORY`, `extractStep`, `STEP_8B`, `STEP_8C`, `STEP_9A`; the header comment lines 21–23 (`// E394 re-pin: … history extracts.`) may be trimmed to describe only the SOP and script. `RELEASE_SCRIPT`, `HOST_KILL`, `PUBLISH_STEP` and the module-level `HOST_KILL`/`PUBLISH_STEP` assertion stay.
- e394: `HISTORY`, `UNITS`, the `createHash` import (used only by AC-P10); the header comment's sentence about the history being checked byte-for-byte may be trimmed. `rd`, `REPO`, `titlesOf`, `carries`, the id lists stay.
- e130, e166, e18, e297, render-structure, verify-release: no constant or helper loses its last use (`fs`, `path`, `read`, `ROOT` have other uses); qa-engineer confirms.
- Comments that describe only a deleted read may be trimmed; no surviving assertion changes.

### Stays unchanged
- Every other test and assertion in the eight files, byte-unchanged, including: e394 `AC-P8 no sha, no version, one history pointer` (reads the SOP, `content/**`) and `AC-L1 every cited ticket has an assertion` (reads test titles, which are code); e164 AC6 and AC7; e130's other 16 tests; e297's other 8; render-structure's other 14 and `T-E8795-02 … fullDetail=false, worked example absent…`; verify-release's other 61.

### Expected counts after the change
`node --test <the eight files>`: 158 tests (160 − 2), 0 fail (156 pass + the same 2 history-guard skips in e130 where `121ddc8` does not resolve). Per file: e130 17, e164-e167 14, e166 3, e18 9, e297 9, e394 28, render-structure 15, verify-release 63. No file is deleted. `node scripts/check-doc-reads.mjs <the eight files>` exits 0.

## R14 finding
No done ticket's Verification line names a test this lane deletes or renames. `grep -rn` over `docs/tickets/` (excluding E529) for the eight file names and the deleted/renamed titles, Verification lines only: no hit. The tickets that mention the files (`E521.md`, `E491.md`, `E516.md`, all done) name them only in `allowed paths` or Context prose: `E521.md:20` cites `test/e394-release-sop.test.mjs:261-265` and `:46,75`, and `E516.md:46` cites `test/e297-main-protected-sop.test.mjs:105-106`; these line references may shift after the change. They are prose, not Verification lines, so R14 does not apply; all are outside the owned set and left untouched, flagged here for the integrator only. No needs-human-ruling item.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E529 | T-E529-01: delete the two history-only e394 tests and the history halves of 19 surviving tests, rename the titles that name the history, remove sole-use constants/helpers/imports, in the eight owned test files | — | 8 | `test/e130-lane-default.test.mjs`, `test/e164-e167-content.test.mjs`, `test/e166-template-defers-staging.test.mjs`, `test/e18-write-provenance.test.mjs`, `test/e297-main-protected-sop.test.mjs`, `test/e394-release-sop.test.mjs`, `test/render-structure.test.mjs`, `test/verify-release.test.mjs` | — |
