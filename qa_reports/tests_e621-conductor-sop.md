# Tests — e621-conductor-sop

Placement: brief's `Test-file placement` line (new file `test/e621-conductor-sop.test.mjs`, creation pre-authorized).

## Scenario → Test Map
| scenario | test file | test name |
|---|---|---|
| S1 | test/e621-conductor-sop.test.mjs | S1 — The Tool calls line gives one call form |
| S2 | test/e621-conductor-sop.test.mjs | S2 — Loop step 3 lists every fact wave-done checks |
| S3 | test/e621-conductor-sop.test.mjs | S3 — The hand-over line is explained |
| S4 | — (command) | judge runs `node scripts/test-lock.mjs -- npm test` |

## Open Interface Details
- Each test asserts both the scenario's properties and the exact ticket Context text (line prefix for S1/S3, full sentence for S2), raw SOP and served `conductor` prompt alike; the served text is compared after mapping the filled install path back to `<agc install>`.
- S3 ties the quoted line to the script: `conductorTakeoverLine("<manifest>", "<n>")` from `dist/tools/conductor.js` must equal the quoted form.

## Red Reasons
- S1: the Tool calls line still holds "; when `.current/.config.json` sets `laneProtocolAddendum`, the addendum may give the repo's own call form".
- S2: Loop step 3 still names only the `waveDoneAt` fact and the handoff check; the first-item and `target:` facts are absent.
- S3: no `## Hand-over` line quotes `接手調節 <manifest>，第 <n> 波次已關閉`.

Regression: full suite (`node scripts/test-lock.mjs -- npm test`) 5236 tests, 5231 pass, 3 fail (exactly the three above), 2 skipped.
Green check: with ticket Context 1–3 applied to a temporary copy of the SOP (reverted), all three tests pass.
