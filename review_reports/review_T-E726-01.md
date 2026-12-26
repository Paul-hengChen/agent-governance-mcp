# Review — T-E726-01

covers: T-E726-01, T-E726-02, T-E726-03, T-E726-04, T-E726-05, T-E726-06, T-E726-07, T-E726-08, T-E726-09, T-E726-10, T-E726-11, T-E726-12, T-E726-13, T-E726-14

## Summary
`conductor.mjs start` opens the first conductor of an approved record for a program outside agc; scope is the tests and their fixture, `tools/conductor.ts`, `tools/conductor-events.ts` with their build, and three documents (base `94055644`). No defect was found in the code or the documents; six cases that the ticket, the spec or existing code decides are held by no test.

## AC Completeness
S1 — implemented — tools/conductor.ts:853-888
S2 — implemented — tools/conductor.ts:582-585, tools/conductor.ts:633-639
S3 — implemented — tools/conductor.ts:633-639
S4 — implemented — tools/conductor.ts:704-708, tools/conductor.ts:754-757
S5 — implemented — tools/conductor.ts:710-722, tools/conductor.ts:864-872
S6 — implemented — tools/conductor.ts:728-752
S7 — implemented — tools/conductor.ts:777-789, tools/conductor.ts:801-818
S8 — implemented — tools/conductor.ts:768-773, tools/conductor.ts:803
S9 — implemented — tools/conductor.ts:1329-1350, tools/conductor.ts:1380-1397
S10 — implemented — tools/conductor.ts:820-849
S11 — implemented — tools/conductor-events.ts:51-53, tools/conductor.ts:876
S12 — implemented — tools/conductor.ts:1393, tools/conductor.ts:1398-1399
S13 — implemented — docs/bridge-contract.md:8-111; the ticket's command exits 0
S14 — implemented — docs/bridge-contract.md:113-133; the ticket's command exits 0
S15 — implemented — docs/config.md:626; the ticket's command exits 0
S16 — implemented — docs/agent-map.md:157; the ticket's command exits 0, and each of the three moved citations was compared with the code it names
S17 — implemented — tools/conductor.ts:746-751
S18 — implemented — tools/conductor.ts:758
S19 — implemented — tools/conductor.ts:640-642
S20 — implemented — tools/conductor.ts:832, tools/conductor.ts:1119-1126
S21 — implemented — tools/conductor.ts:736, tools/conductor.ts:811-813
S22 — implemented — tools/conductor.ts:804-805
S23 — implemented — tools/conductor.ts:713-716
S24 — implemented — tools/conductor.ts:759-765

## Correctness
required — test/e726-conductor-start.test.mjs:343-355 — test defect, S20: the assertion "one line" counts calls, not lines, and the stand-in's error has no line break. When `osascript` prints an error, the message of the real window driver has one, between the command and what it printed. With the joining of lines removed (tools/conductor.ts:886) all 20 tests stay green, and an error of that form prints two lines. Give one driver of S20 an error of several lines and check that stderr holds no line break.
required — test/e726-conductor-start.test.mjs:400-402 — test defect, S6: the ticket says that `git ls-remote` exits 2 for a branch that origin does not have and 128 when origin cannot be reached, and that any other failure stays a reason. The test lets `ls-remote` succeed, so it does not tell 128 from 2. With every failure of `ls-remote` taken for a deleted branch (tools/conductor.ts:729) all tests stay green, and a start whose fetch of the other branch and whose `ls-remote` both fail with 128 opens a window and exits 0 although the run before was never read. Add that case.
required — test/e726-conductor-start.test.mjs:560-568 — test defect, S8: "nothing is changed" when git refuses is not checked for a user whose git has `merge.autoStash` on. Without `--no-autostash` (tools/conductor.ts:770) all tests stay green, and with that setting the same start moves the branch, leaves `src/keep.ts` in conflict, leaves a stash behind and exits 0. Run the case of the edited file with the setting on as well.
required — test/e726-conductor-start.test.mjs:732-737 — test defect, S12: the spec's constraint "No exception leaves `start`" has no test. The case named `unexpected` throws from the window driver, which is caught earlier (tools/conductor.ts:1123). With the last catch (tools/conductor.ts:883-885) rethrowing, all tests stay green and an error of the launcher's checks leaves the command with the unmarked path of the checkout in it. Add an error from a dependency other than the driver, with a path in its text.
required — test/e726-conductor-start.test.mjs:227-246 — test defect, S4 and S5: no test has a run open after the checks have read the state file and before the note is claimed. Without the second look (tools/conductor.ts:865) all tests stay green, and a start then opens a window while a run is under way, which the ticket excludes. Write a state file at step `opening` during the last git call before the note, as S5 does with another start, and expect the `a run is under way` reason and no window.
required — test/e726-conductor-start.test.mjs:265-278 — test defect, S5: no test asks for a second start while the window of the first cannot be asked (the driver's `exists` throws, as at a time-out). `precheck` already takes that for a reason (tools/conductor.ts:656-663), and docs/bridge-contract.md:109 promises it for `start`. With that error taken for "gone" (tools/conductor.ts:719-721) all tests stay green, and a second conductor window opens beside the first. Add the case; it needs an entry of its own under `## Added during build`, like every case here that no scenario names.
recommended — tools/conductor.ts:844 — the second line `not closed conductor — window <id>; close it by hand`, for a window that stays open after a failed start, is in docs/bridge-contract.md:111 and in no test. Tried with a stand-in window that does not close: both lines come out, exit 1, no note.
recommended — tools/conductor.ts:832 — when `osascript` fails, `<why>` is its whole command: the AppleScript, the `claude` command line and every deny rule, some 900 characters, with the actual reason at the very end. It is one line and its paths are marked, and the hand-over prints the same text, so nothing of the ticket is broken; for a chat program the end of it would be enough.
optional — tools/conductor.ts:759 — of several starts at the same moment, those that fetch while origin has moved are refused with git's `cannot lock ref`, not with the earlier-start sentence. In 25 rounds of four starts exactly one window opened every time.
optional — tools/conductor.ts:816 — a wave table with a header and no row is refused with `every ticket of <record> is done`.
optional — tools/conductor.ts:761 — reading the config can bring an old config file of the checkout to the present schema version. When origin has changed that file too, the fast-forward is then refused because of the script's own edit. Every command of the conductor reads the config this way, and the spec names it.

## Quality
recommended — specs/e726-conductor-start.md:47 — the table of strings has no row for `conductor window not opened: <why>`. It is not counted as an unsourced string: S20 sets the line's form and leaves the words after it open. `the note of this start is gone` is a value of `<why>` in the listed `conductor window <id>: <why>`.
optional — docs/bridge-contract.md:109 — the advice for `conductor window <id>: <why>` does not fit that value: there another start has taken over after five minutes, and nothing is wrong with the session.
optional — — — test author, builder and judge run on the same model tier, so they can share blind spots.

## Architecture
ok

## Security
ok

## Performance
optional — tools/conductor.ts:793-796 — one git process for each ticket file. With this repository's 211 files a start took 2.2 s before its window opened, and `lane-launch` reads tickets the same way.

## Verdict
CHANGES_REQUESTED — the command and its documents do what the ticket says, but six decided cases can break without a test turning red, four of them so that a start passes or a window opens that must not.

## Round 2 — APPROVED — by code-reviewer

### Summary
Since round 1 only tests, the ticket's `## Added during build`, the spec's list of scenarios and the test report changed (commits `b1967acd`, `ea949a0b`, `602f764d`); no source, build output or document of the command changed. The whole diff against `94055644` was judged again.

### AC Completeness
S1 to S24 — implemented — as in round 1, the code is the same; S20 and S6 now hold the two cases that were missing
S25 — implemented — tools/conductor.ts:768-773
S26 — implemented — tools/conductor.ts:883-886
S27 — implemented — tools/conductor.ts:864-868
S28 — implemented — tools/conductor.ts:717-721

### Correctness
The six `required` findings of round 1 are closed. Each broken variant was built again in a scratch copy outside the worktree; the unchanged copy was green, and each variant turned exactly one test red:

| finding of round 1 | variant | test that turns red |
|---|---|---|
| an error of several lines | the lines of a reason are not joined | S20 |
| `git ls-remote` with 128 | every failure counts as a deleted branch | S6 |
| `merge.autoStash` | the merge runs without `--no-autostash` | S25 |
| an unexpected error | the last catch throws on | S26 |
| a run recorded before the note | no second look at the state file | S27 |
| an earlier window that cannot be asked | the failure counts as "gone" | S28 |

No line that stood in the ticket before was changed or removed, and no test title of round 1 changed. The assertions of S5, S8 and S12 are the same; their shared parts moved into helpers. S25 to S28 extend what the ticket or existing code decides, and each has its verification and `Added:` line. The test author read the named lines of the code only after the tests were written and green, and says so; the assertions follow the scenarios, not the code.

Thirteen more variants were tried; eleven turn a test red, the other two are these:

recommended — tools/conductor.ts:824 — no test has a run recorded while the start waits for its session and the note still there, as after an `open --manifest` by hand. The code refuses the start and closes its window; without that look the start would be reported as started. The ticket describes only the `open --record` that removes the note, which S10 holds.
recommended — tools/conductor.ts:584 — no test has an `open --record` that cannot ask whether the start's window exists. The code takes the window as there. The ticket does not say which way this goes, and the integrator's window was opened through the same driver a moment before.

### Quality
ok

### Architecture
ok

### Security
ok

### Performance
ok

### Verdict
APPROVED — the six cases are each held by a test that fails when the case breaks, all 28 scenarios are met, and no finding blocks.
