# Tests: e722-lighter-requests

Placement: the dispatch brief names the three test files and authorizes creating the two new ones (Constitution §2, branch a). The tests are the approved test patch of ticket E722, applied once and unchanged; review round 1 then changed three of them and added one, see *Review round 1*.

## Scenario → Test Map

| scenario | test |
|---|---|
| S1 | test/e722-served-texts.test.mjs — E722 S1: the name, description and schema of tw_update_state, as the server sends them, are at most 13431 characters |
| S2 | test/e722-served-texts.test.mjs — E722 S2: every field description that named the code rejecting a wrong value still names it |
| S3 | test/e722-served-texts.test.mjs — E722 S3: no field description says what the server does with a field after the write is accepted, beyond whether the field is kept |
| S6 | test/e722-served-texts.test.mjs — E722 S6: each adapter template asks for the watermark once the session acts in an agc role and for none without a role |
| S7 | test/e722-served-texts.test.mjs — E722 S7: the SessionStart hook names the recommended model in the sentence of the role prompts, with no tier label, for each of the four model names |
| S9 | test/e722-launch-settings.test.mjs — E722 S9: a lane, an integrator and a fresh conductor each start with the settings keys that launchOptions names for that kind of window, beside the rules agc sets itself |
| S10 | test/e722-launch-settings.test.mjs — E722 S10: a kind without settings, and one whose settings are empty, start with the rules agc sets itself and nothing else |
| S11 | test/e722-launch-settings.test.mjs — E722 S11: a key that is not one of the four, permissions among them, is left out and named on standard error, the four still count, and the window refuses what it refused before |
| S12 | test/e722-launch-settings.test.mjs — E722 S12: settings that are not an object are left out and named on standard error, the model and the effort of that kind still count, and every window opens |
| S13 | test/e722-launch-settings.test.mjs — E722 S13: a value of one of the four keys that is not true or false is left out and named on standard error, and the other keys still count |
| S18 | test/e722-launch-settings.test.mjs — E722 S18: a left-out key of 64 characters is named with its text, and one of 65 characters without it |
| S16 | test/e617-hook-install-root.test.mjs — E617 S3: each adapter template has exactly one - Watermark: line, the one change 3 gives, and no (<model-tier>) or (<model>) |
| S4, S5, S8, S14, S15, S17 | command scenarios, no test of their own; the judge runs each scenario's command |

- S2 and S10 are green before the build. They hold what the change must keep: the rejection codes in the descriptions, and a window without `settings`.
- The verification lines of S1 to S17 already named these tests. The only edit of `docs/tickets/E722.md` is S18 under *Added during build*.

## Open Interface Details

None left open: the ticket fixes the field name `settings`, its four keys, their two values and the names on standard error.

## Red Reasons

- E722 S1: the name, description and schema are 16,717 characters as served.
- E722 S3: the description of `qa_suite_result` holds the line the server writes at the head of a judge report; it is the first field the test stops at.
- E722 S6, E617 S3: the templates still ask for the watermark on every reply and have no sentence for a session without a role.
- E722 S7: the hook prints `Recommended model: sonnet (tier medium)`.
- E722 S9, S11, S12, S13: `launchOptions` takes no `settings`, so the settings of each window hold only `permissions`.

## Review round 1

The review found no defect in the source and three in the tests (`review_reports/review_T-E722-01.md`). Changed:

- S18 is new, in the ticket under *Added during build* and as a test: a key of 64 allowed characters is named with its text, one of 65 as `a key of launchOptions.<kind>.settings`. The two keys hold every class of allowed character, and the test compares the whole of standard error, so the text of the longer key cannot appear on another line.
- S9 and S10 compare the whole standard error of each window with the empty list, not only the lines that hold `launchOptions`.
- The second loop of S7 passes `AGC_DEFAULT_SKILL=lite` to the hook. With `AGC_DEFAULT_SKILL=full` exported in the shell the test passes now.

The first two changes were tried in scratch copies of the build (`agc trial`), with the tests of `test/e722-launch-settings.test.mjs`:

| change to the copy | red tests |
|---|---|
| none | none |
| the 64-character limit removed | S18 |
| the limit set to 63 | S18 |
| the limit set to 65 | S18 |
| one more line on standard error when the conductor opens a window | S9, S10, S18 |
| one more line on standard error when the launcher opens a window | S9, S10, S18 |

S18 is green on the built code, so it is not in `qa_reports/expected-red_e722-lighter-requests.txt`; the nine entries there keep their titles and are green now.

The full suite runs without a person: `node scripts/test-lock.mjs -- npm test`. Its counts are in the hand-off note, because it runs on the commit that holds this report.
