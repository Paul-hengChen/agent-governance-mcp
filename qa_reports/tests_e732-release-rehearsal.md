# Test report: e732-release-rehearsal

Test-file placement: the dispatch brief names the two files to re-pin and pre-authorizes `test/e732-*.test.mjs`. No fixture file was needed.

## Scenario → Test Map

| scenario | file | test |
|---|---|---|
| S1 | `test/e405-release-workflow.test.mjs` | AC-W3 [E614 re-pin] step names and order are the architecture's |
| S2 | `test/e405-release-workflow.test.mjs` | AC-W6 [E732 S2] a dry run reaches the release commit, and no step of it can push |
| S3 | `test/e732-prepare-no-push.test.mjs` | S3 — prepare --no-push makes the release commit and stops before the push |
| S4 | `test/e732-prepare-no-push.test.mjs` | S4 — A stop of prepare is the same stop with the switch |
| S5 | `test/e732-prepare-no-push.test.mjs` | S5 — prepare without the switch goes on from the commit of a rehearsal |
| S6 | `test/e732-prepare-no-push.test.mjs` | S6 — The switch belongs to prepare, and not to a dry run of the script |
| S7 | `test/e732-check-entry.test.mjs` | S7 — check-entry.mjs passes an entry that is in order |
| S8 | `test/e732-check-entry.test.mjs` | S8 — It names every fault and exits 1 |
| S9 | `test/e732-check-entry.test.mjs` | S9 — A draft outside the change log, and a path that does not exist yet |
| S10 | `test/e732-check-entry.test.mjs` | S10 — With none the ids are not checked, and a wrong command line exits 2 |
| S11 | none: `command` scenario, the judge runs the command of the ticket | — |
| S12 | none: `command` scenario, the judge runs the command of the ticket | — |
| S13 | `test/e178a-integrator-role.test.mjs` | AC16: the paths tracked under .claude/ are exactly this repository's skills |
| S14 | `test/e732-prepare-no-push.test.mjs` | S14 — A second rehearsal in the same checkout ends at the same line |
| S15 | `test/e732-check-entry.test.mjs` | S15 — Which words of an entry count as ticket ids |
| S16 | `test/e732-check-entry.test.mjs` | S16 — No tag, a missing context file, and a run from a subdirectory |
| S17 | `test/e732-check-entry.test.mjs` | S17 — An option without its value is a wrong command line |
| S18 | `test/e405-release-workflow.test.mjs` | S18 — The input dry_run says what a dry run does |
| S19 | `test/e732-check-entry.test.mjs` | S19 — Words that only look like a ticket id are not one |
| S20 | `test/e732-check-entry.test.mjs` | S20 — --has and --also count each time, a text is no pattern, and both names of a renamed file are changed files |
| S21 | `test/e732-check-entry.test.mjs` | S21 — A draft is read whole, and a blank draft or a missing change log is one fault |
| S22 | `test/e732-check-entry.test.mjs` | S22 — A context citation that points out of the repository is a fault |
| S23 | `test/e732-check-entry.test.mjs` | S23 — --tickets or --file given twice is a wrong command line |
| S24 | `test/e732-check-entry.test.mjs` | S24 — An option followed by another option has no value |
| S25 | `test/e732-check-entry.test.mjs` | S25 — Outside a git repository there is nothing to check |
| S26 | `test/e732-prepare-no-push.test.mjs` | S26 — --no-push given twice is a wrong command line |
| S27 | `test/e732-check-entry.test.mjs` | S27 — Two ids name a range only when neither has a letter and the second is the greater |
| S28 | `test/e732-check-entry.test.mjs` | S28 — A run from a subdirectory reads the files from the root of the repository |
| S29 | `test/e732-check-entry.test.mjs` | S29 — A lightweight tag counts, and a change that is not committed does not |

S18 to S21 are added by the test author: the Context of the ticket decides these cases and no scenario stated them.

Also changed in `test/e405-release-workflow.test.mjs`: AC-W5 follows the new step ids, the message in AC-W4 names the new steps (its count stays four, so it is green before and after). The title of AC-W6 changed with its rule, as the ticket allows; no finished ticket names the old one. The titles of AC-W3 and AC16 stay.

## Open Interface Details

- The fault lines of `check-entry.mjs` for a ticket, a text and a missing entry are asserted in the wording of *Copy / Strings* in `specs/e732-release-rehearsal.md`; the ticket itself asks only that the line names the id or holds the text.
- `--no-push` and `--dry-run` together are refused in either order.
- S20 and S21 pin what the Context says of repeated options, `--no-renames`, plain-text comparison, the whole text of a draft, and a blank or missing entry.

## Red Reasons

- `test/e405-release-workflow.test.mjs` | AC-W5 [E614 re-pin] phase order and state continuity across the run: release.yml still has the step Start (dry run) and neither Prepare (rehearsal) nor Test the release commit, and the old description of dry_run
- `test/e405-release-workflow.test.mjs` | AC-W6 [E732 S2] a dry run reaches the release commit, and no step of it can push: release.yml still has the step Start (dry run) and neither Prepare (rehearsal) nor Test the release commit, and the old description of dry_run
- `test/e405-release-workflow.test.mjs` | S18 — The input dry_run says what a dry run does: release.yml still has the step Start (dry run) and neither Prepare (rehearsal) nor Test the release commit, and the old description of dry_run
- `test/e405-release-workflow.test.mjs` | AC-W3 [E614 re-pin] step names and order are the architecture's: release.yml still has the step Start (dry run) and neither Prepare (rehearsal) nor Test the release commit, and the old description of dry_run
- `test/e178a-integrator-role.test.mjs` | AC16: the paths tracked under .claude/ are exactly this repository's skills: the four new files of the release skill are not tracked yet
- `test/e732-prepare-no-push.test.mjs` | S3 — prepare --no-push makes the release commit and stops before the push: release.mjs does not know --no-push yet: it stops with USAGE, and its usage text does not name the switch
- `test/e732-prepare-no-push.test.mjs` | S4 — A stop of prepare is the same stop with the switch: release.mjs does not know --no-push yet: it stops with USAGE, and its usage text does not name the switch
- `test/e732-prepare-no-push.test.mjs` | S5 — prepare without the switch goes on from the commit of a rehearsal: release.mjs does not know --no-push yet: it stops with USAGE, and its usage text does not name the switch
- `test/e732-prepare-no-push.test.mjs` | S6 — The switch belongs to prepare, and not to a dry run of the script: release.mjs does not know --no-push yet: it stops with USAGE, and its usage text does not name the switch
- `test/e732-prepare-no-push.test.mjs` | S14 — A second rehearsal in the same checkout ends at the same line: release.mjs does not know --no-push yet: it stops with USAGE, and its usage text does not name the switch
- `test/e732-check-entry.test.mjs` | S7 — check-entry.mjs passes an entry that is in order: module not found: check-entry.mjs is not built yet
- `test/e732-check-entry.test.mjs` | S8 — It names every fault and exits 1: module not found: check-entry.mjs is not built yet
- `test/e732-check-entry.test.mjs` | S9 — A draft outside the change log, and a path that does not exist yet: module not found: check-entry.mjs is not built yet
- `test/e732-check-entry.test.mjs` | S10 — With none the ids are not checked, and a wrong command line exits 2: module not found: check-entry.mjs is not built yet
- `test/e732-check-entry.test.mjs` | S15 — Which words of an entry count as ticket ids: module not found: check-entry.mjs is not built yet
- `test/e732-check-entry.test.mjs` | S16 — No tag, a missing context file, and a run from a subdirectory: module not found: check-entry.mjs is not built yet
- `test/e732-check-entry.test.mjs` | S17 — An option without its value is a wrong command line: module not found: check-entry.mjs is not built yet
- `test/e732-check-entry.test.mjs` | S19 — Words that only look like a ticket id are not one: module not found: check-entry.mjs is not built yet
- `test/e732-check-entry.test.mjs` | S20 — --has and --also count each time, a text is no pattern, and both names of a renamed file are changed files: module not found: check-entry.mjs is not built yet
- `test/e732-check-entry.test.mjs` | S21 — A draft is read whole, and a blank draft or a missing change log is one fault: module not found: check-entry.mjs is not built yet

20 red tests. S11 and S12 are not automated tests.

## Review round 1

The review named five refusals that no scenario states and no test holds. S22 to S26 are added by the test author under *Added during build*, one test each, in the two existing files (the dispatch brief names them). No existing scenario or test changed.

These five tests are green at once, because the built code already behaves so. They are not on the red list, which stays as the record of the first round.

Each was seen red with its refusal taken out, in a scratch copy of the commit (`agc trial`) in which both `test/e732-*.test.mjs` files ran. In every run the named test was the only red one (19 passed, 1 failed).

| taken out | red test |
|---|---|
| `check-entry.mjs`: a citation that resolves to the directory above the repository | S22 |
| `check-entry.mjs`: a citation that resolves to a file outside the repository | S22 |
| `check-entry.mjs`: an option given twice, for both options, for `--file` alone and for `--tickets` alone (three runs) | S23 |
| `check-entry.mjs`: a value that begins with `--` | S24 |
| `check-entry.mjs`: the stop when `git rev-parse --show-toplevel` fails (the current directory taken as the root) | S25 |
| `release.mjs`: `--no-push` given twice | S26 |

Open interface details decided here: a wrong command line, and a run outside a git repository, print nothing to standard output; S25 compares with the error git itself prints in that directory, so it does not depend on the language of git.

To take the refusals out, the test author read `check-entry.mjs` and `parseArgs` of `release.mjs`. The scenarios rest on the Context of the ticket and the findings of the review.

Not covered, and not named by the review: an option whose value is the empty string (`--has ""`). The ticket does not say whether that counts as a value.

## Review round 2

The review named three gaps, all in `test/e732-check-entry.test.mjs`. Each is closed, and no source file changed:

- S10, an unknown option: the test now gives the unknown option a value (`--nonsense x`), so the refusal of a missing value cannot answer in its place. The scenario is unchanged.
- A range whose second id has a letter: S27, new.
- A context citation of a file that exists, run from a subdirectory: S28, new.

The check of both `test/e732-*.test.mjs` files for the same pattern (a test that passes because something else answers in place of what it names) found:

- S15, `E9–E8`: no number lies between the two, so a script that read a range in either order passed as well. S27 holds it with `E12–E9`.
- Two cases the Context decides and no scenario stated: a lightweight tag counts (`git describe --tags`), and a change that is not committed does not (`<tag>..HEAD`). S29, new; its change is staged, so neither the working tree nor the index can stand in for the commits.

S6 was read for the same pattern: each of its command lines has every argument its phase needs, so no other refusal can answer for the switch.

### How it was checked

A script took out or changed one condition at a time in a scratch copy of the commit (`agc trial`) and ran the test file of that source: 45 changes of `check-entry.mjs` and 9 of the `--no-push` lines of `release.mjs`. With the tests as the second review found them, these stayed green; now:

| changed in `check-entry.mjs` | red test |
|---|---|
| the refusal of an unknown option taken out | S10 |
| the check of a letter on the second id taken out | S27 |
| a range read in either order | S27 |
| context citations resolved from the current directory | S28 |
| `--tags` taken out of `git describe` | S29 |
| the working tree compared in place of `HEAD` | S29 |
| the index compared in place of `HEAD` | S29 |

One of the 54 changes still turns no test red: the early return for a repository without a tag. It changes nothing a run can show, because git then compares `HEAD` with `HEAD` and lists no file. Each of the other 53 turns at least one test red.

S27, S28 and S29 are green at once, because the built code already behaves so. They are not on the red list, which stays as the record of the first round.

Not tried: changes to `release.yml` and to the functions of `release.mjs` that this ticket did not change. An empty option value (`--has ""`) stays as round 1 says.
