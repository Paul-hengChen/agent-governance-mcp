# Tests — e486-e494-launcher-refusal (T-E494-01)

Test-file placement: the dispatch brief's `Test-file placement` line pre-authorized a new `test/e494-*.test.mjs`
plus the three S2 re-pins; acted on that branch (no existing file covers the conductor refusal rule).
`test/fixtures/e466/integrator-relaunch.expected.md` is left untouched (cut Finding 1, accepted by the integrator):
it freezes the `integrator.relaunch` sentence, which precedes the replaced one and stays byte-identical.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e494-launcher-refusal.test.mjs | S1: the integrator prompt serves sop.refusal at the end of the Stage 3 launcher paragraph, the text before it is byte-identical to before the change, and the SOP keeps 269 lines |
| S2 | — (command `npm test`; the judge runs it) | re-pins: test/e428-tracker-mirror.test.mjs `BASE[IN_FILE].sha` → 65beb859a1d622fe637ba462fa383bfef09822eda537a76e37201c7cf2660733; test/e443b-served-text.test.mjs `COPY.launcher` tail → sop.refusal; test/e466-integrator-sop.test.mjs `AFTER` → `" " + sop.refusal`; each with a one-line history comment, no assertion change |

## Open Interface Details

- File name: `test/e494-launcher-refusal.test.mjs`.
- S1 reads both the composed `integrator` prompt (built through `PROMPT_REGISTRY` + `buildPromptForRole`, as test/e486-insertion-lane.test.mjs does) and the content file. Served text: the launcher line ends with ` ` + sop.refusal, sop.refusal occurs once, the old capitalised sentence occurs zero times. Content file: the line equals the frozen prefix + sop.refusal, sop.refusal once, old sentence zero, 269 lines.
- "Text before that sentence … before the change": a frozen literal of the Stage 3 `**Render**` line of content/skill-integrator.md at lane base 5cf8ff8c, from `**Render**:` through `those waiting lanes finish. ` (2918 characters, origin tag included), generated from the unchanged file — not a pinned sha, no history read. Checked on the content file only, because the prompt build strips the line's origin tag.
- The launcher line is located as the one Stage 3 line starting `**Render**:` that holds `**Lane launcher**:` (no line number pinned).
- S2 re-pin values were computed by applying sop.refusal to a scratch copy of the file (outside the repo; the content file was not edited). The e428 sha method was checked first: the unchanged file reproduces the old pin 4b9d28b8…; the post-edit base is 65beb859…, equal to the PM probe's. A scratch clone with the edit applied and the four test files copied in ran 19/19 green.
- S1 `Verification:` line in docs/tickets/E494.md set to the test path and title (the cut's *Test titles* note says qa replaces it); title holds no `"` or `&`. S2 keeps `Verification: command npm test`.

## Red Reasons

- S1 — the launcher paragraph still ends with `A wave it refuses stays hand-started: render and hand out the prompts as above.`, not sop.refusal (fails first on the served-text endsWith).
- e428 AC6, AC12 — re-pinned base sha is the post-change base; the unchanged file hashes to the old one.
- e443b A2-19 — re-pinned `COPY.launcher` ends with sop.refusal; the unchanged Render line does not.
- e466 S8 — re-pinned `AFTER` is ` ` + sop.refusal; the unchanged line has the old sentence after integrator.relaunch.

CI runnability: headless, no human input.
