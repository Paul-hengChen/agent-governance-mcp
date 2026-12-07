# Tests — e529-doc-reads-release-a (T-E529-01)

Test-only ticket (E529, S1/S2): remove every read of `specs/release-sop-history.md` from the eight owned test files, per the Change List in `specs/e529-doc-reads-release-a.md`. Nothing to build; no red test expected (`qa_reports/expected-red_e529-doc-reads-release-a.txt` is empty).

## Test-file placement
Branch acted on: dispatch brief `Test-file placement` line — the eight owned test files only, no new test file. No new test written: S1 and S2 are `command` scenarios the judge runs verbatim.

## Scenario → Test Map
| scenario | verification |
|---|---|
| S1 — the owned test files read no document | command (ticket Verification line): `scripts/check-doc-reads.mjs` over the eight files → exit 0 |
| S2 — every assertion that read no document still runs and passes | command (ticket Verification line): `node --test` over the eight files → all pass; the "unchanged" half is the judge's diff review |

## Changes per file
- `test/e130-lane-default.test.mjs`: AC11 SOP-Artifact test — deleted the `history` read and its three assertions; title drops `and the history keeps the post-E125a ownership explanation`.
- `test/e164-e167-content.test.mjs`: deleted `HISTORY`, `extractStep`, `STEP_8B`, `STEP_8C`, `STEP_9A`; trimmed the E394 header comment to the SOP + script. History halves removed from the 11 tests listed in the spec (AC1 x3, AC2 x3, AC3 x2, AC4 x3), including the ordering assertions and their comments; titles renamed exactly per the Change List (AC2 E297-re-pin title unchanged). `RELEASE_SCRIPT`, `HOST_KILL`, `PUBLISH_STEP` and the module-level assertion kept. AC6/AC7 untouched.
- `test/e166-template-defers-staging.test.mjs`: T-E166-01c — deleted the comment, `history` read and two assertions; title drops `, and the history keeps the named anchors`.
- `test/e18-write-provenance.test.mjs`: CONTENT-3 — deleted the comment, `history` read and four assertions; title drops `; the history keeps the E18 line naming the v3.85.0 incident`.
- `test/e297-main-protected-sop.test.mjs`: AC4 — deleted the comment and the `read("specs", "release-sop-history.md")` assertion; title unchanged.
- `test/e394-release-sop.test.mjs`: deleted tests `AC-P10 history anchors` (with `UNITS`, its section divider and the `createHash` import) and `AC-L1 the 69 ids are the ids the history file cites`; deleted `HISTORY`; trimmed the header-comment sentence on the byte-for-byte history check. The H-class test keeps its SOP assertion, drops the HISTORY assertion, and is retitled `… L:E67e H-class narratives are not in the SOP` (all 16 `L:` tokens kept, so `AC-L1 every cited ticket has an assertion` stays green). `AC-P8` untouched.
- `test/render-structure.test.mjs`: T-E8795-02 fullDetail=true — deleted the `history` read and two assertions; title drops `; the history keeps the E95 bullet and its worked example`.
- `test/verify-release.test.mjs`: VR-9 and VR-9b — deleted each comment, `hist` read and two assertions; titles unchanged.

Sole-use check (e130, e166, e18, e297, render-structure, verify-release): `fs`, `path`, `ROOT`, `read` all keep other uses; nothing else removed.

Every `+` line in the diff is a retitle or a trimmed comment; all other changes are deletions. Out-of-scope comments/messages naming the history in surviving assertions (render-structure "(history only)", VR-9b "…the history's citation now points at nothing", e394 AC-L1 "…the history-anchor title carries…", e130 AC11 section comment) are byte-unchanged.

## Counts
| file | tests before | tests after |
|---|---|---|
| e130-lane-default | 17 | 17 |
| e164-e167-content | 14 | 14 |
| e166-template-defers-staging | 3 | 3 |
| e18-write-provenance | 9 | 9 |
| e297-main-protected-sop | 9 | 9 |
| e394-release-sop | 30 | 28 |
| render-structure | 15 | 15 |
| verify-release | 63 | 63 |
| total | 160 (158 pass, 2 skip) | 158 (156 pass, 2 skip, 0 fail) |

The 2 skips are the pre-existing e130 history-dependent git-range guards (`AC4: zero code changes…`, `AC14: every path changed since 121ddc8…`; `121ddc8` does not resolve here).

## Command outputs
Baseline (735d77ea / 2ddde1c7, before the change):
```
$ node scripts/check-doc-reads.mjs <eight files>
test/e130-lane-default.test.mjs: specs/release-sop-history.md
test/e164-e167-content.test.mjs: specs/release-sop-history.md
test/e166-template-defers-staging.test.mjs: specs/release-sop-history.md
test/e18-write-provenance.test.mjs: specs/release-sop-history.md
test/e297-main-protected-sop.test.mjs: specs/release-sop-history.md
test/e394-release-sop.test.mjs: specs/release-sop-history.md
test/render-structure.test.mjs: specs/release-sop-history.md
test/verify-release.test.mjs: specs/release-sop-history.md
exit=1
$ node --test <eight files>
# tests 160  # pass 158  # fail 0  # skipped 2
```
After:
```
$ node scripts/check-doc-reads.mjs <eight files>
exit=0   (no output)
$ node --test <eight files>
# tests 158  # pass 156  # fail 0  # cancelled 0  # skipped 2
```

## Open Interface Details
None (no interface touched).

## Red Reasons
None — test-only removal; nothing is red.

## CI Runnability
`npm test` runs headlessly; unchanged by this ticket.
