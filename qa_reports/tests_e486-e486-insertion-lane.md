# Tests — e486-e486-insertion-lane (T-E486-01)

Test-file placement: the dispatch brief's `Test-file placement` line pre-authorized a new `test/e486-*.test.mjs`
plus the two S4 re-pins; acted on that branch (no existing file covers the insertion-lane rule).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e486-insertion-lane.test.mjs | S1: the integrator prompt serves sop.insertion-lane on the first line of Mid-wave base fix, right after the human-decision sentence, and the SOP keeps 269 lines |
| S2 | test/e486-insertion-lane.test.mjs | S2: the rest of the Mid-wave base fix first line, its five conditions, Stage 6 step 7 and the Decision rights insertion-lane row are byte-identical to before the change |
| S3 | test/e486-insertion-lane.test.mjs | S3: Stage 6 step 1 Close the manifest starts with sop.close-manifest after its three-space indent, and the rest of the line after its status line reads is unchanged |
| S4 | — (command `npm test`; the judge runs it) | re-pins: test/e428-tracker-mirror.test.mjs `BASE[IN_FILE].sha` → 4b9d28b8defa06c2ed16911306253a3546759ca59783c2eff50ed23da8dc4ecd; test/e329-integrator-sop-followups.test.mjs `STAGE6_CLOSE` → the post-change Stage 6 step 1 close line; each with a one-line history comment, no assertion change |

## Open Interface Details

- File name: `test/e486-insertion-lane.test.mjs`.
- S1 reads both the composed `integrator` prompt (built through `PROMPT_REGISTRY` + `buildPromptForRole`, as test/e472-integrator-merge.test.mjs does) and the content file; the line count is a content-file property.
- S2 and S3 read the content file only: lines 132, 135, 208 and 215 are rewritten on the way into the prompt (`<agc install>`), so "byte-identical to before" is checked where it is a byte property.
- S2 "before" bytes: frozen literals copied from content/skill-integrator.md at the lane base (a8863f8f), not a pinned sha — no history read. The first line is checked by removing ` <sop.insertion-lane>` and comparing with the frozen old line (covers the text before and after the insert). Stage 6 step 7 is pinned as its numbered line only (not the *Batch summary* sub-bullet).
- S4 re-pin values were computed by applying both Copy edits to a scratch copy of the file (outside the repo) and running the two re-pinned files against it: 23/23 green. The e428 sha equals the PM probe's.

## Red Reasons

- S1 — content/skill-integrator.md does not hold sop.insertion-lane yet.
- S2 — green now (guard): the surrounding rules are unchanged today; it turns red only if the build edits them.
- S3 — the close sub-bullet still opens with the unconditional `…commit): its status line reads`.
- e428 AC6, AC12 — re-pinned base sha is the post-change base; the unchanged file hashes to the old one.
- e329 AC-E329-1, AC-E334-3 — re-pinned `STAGE6_CLOSE` is the post-change line; absent from the unchanged file.

Against a scratch copy with both edits applied, all 26 tests in the three files pass. CI runnability: headless, no human input.
