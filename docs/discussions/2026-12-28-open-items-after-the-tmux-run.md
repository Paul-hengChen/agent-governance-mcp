# Open items after the run of E727 and E728

Spec-workshop run, 2026-12-28.

Source: the human's request in this session. E727 and E728 are merged; what needs attention among the items that
the closing notes of the last fan-out plans left to the human? The human showed two of those lists. The newest one
is the hand-over part of `specs/fanout-e727-e728.md` (`:93-97`). Line numbers are those of `main` @ `097ffc4f`.

This run cuts no ticket. It records what the merge of E727 and E728 changed for those items, the rulings the human
made on them, and which of the points that earlier records listed under *Seen on the way* get a run of their own.

## Survey

### The items, and where each stands

| item of the lists | state on 2026-12-28, before the release gate began | ruling |
|---|---|---|
| when E727 and E728 run | done: both tickets are `done`, pull requests #532 to #534 | — |
| a trial of `conductor.mjs start` by hand | no longer listed: the run of E728's S16 began with it (`specs/fanout-e727-e728.md:96`) | — |
| when to release | E727 to E730 are `done` and not released (`docs/backlog.md:860-863`) | Q1 |
| issue #509, the pm step | the figures of five fan-outs exist, in six rows (*The figures of issue #509*) | Q2 |
| the first box of issue #511 | the rule stands in the sr-engineer guide (`.claude/skills/agc-sr-engineer/SKILL.md:17`) | Q3 |
| `conductorEvents` in this repository | not set (`.current/.config.json` has no such key) | Q4 |
| the nine points and the six points under *Seen on the way* | no ticket (`docs/discussions/2026-12-27-project-skills-cleanup.md:215-262`, `docs/discussions/2026-12-27-role-guides-of-this-repository.md:295-308`) | Q5, Q6 |

### What the merge of E727 and E728 changed

1. **The release.** The earlier lists said of E729 and E730 that an adopter gets no changed file, so that they could
   wait for the next release. E727 and E728 changed the product: three source files of the windows, the
   introduction, `README.md` and two user documents
   (`git diff --stat v6.3.0..097ffc4f -- tools content README.md docs/config.md docs/bridge-contract.md`).
   Version 6.3.0 always refuses on Linux (`git show v6.3.0:docs/config.md`, line 638), so a machine that installs
   by a tag has no tmux windows before the next release. The human's own projects use the agc of this
   repository's primary checkout and are not held up (`docs/tickets/E728.md:165-166`). No real run has been made
   on Linux, and the documents say so (`docs/config.md:677`).
2. **Two matters that waited for E727 are free.** E727 owned both workflow files.
   - The preparation of a release has no home in the repository (points 1 and 2 of
     `docs/discussions/2026-12-27-project-skills-cleanup.md:219-235`). Its helper scripts exist only in the session
     records of Claude Code on the human's machine. On 2026-12-28 the oldest of those records was of 2026-11-28
     and the user settings set no `cleanupPeriodDays`, so the records of 2026-12-27 are likely to be gone around
     2027-01-26; the 30 days are this session's inference, not a setting it read. A dry run never tests the tree
     with the new version: `npm test` is put off in a dry run
     (`.claude/skills/agc-release-engineer/scripts/release.mjs:150`, `:1128`).
   - Three rules that have to hold every time are checked by no step of CI: that `dist/` equals a build, that the
     tables of the documents are well-formed, and the dependency audit (`.github/workflows/ci.yml` has the steps
     build, tmux, test, scenario tests, agent map and comments, and no other; point 3 of
     `docs/discussions/2026-12-27-role-guides-of-this-repository.md:304-305`).
3. **`git rm` was used again, by the integrator.** It removed a closed plan with `git rm --cached` and wrote that it
   will not do so again (`specs/fanout-e727-e728.md:112`). Constitution §6 lists the git mutations of a role
   without it, and the rules that a window refuses do not name it (`tools/lane-launch.ts:697-708`). Eleven lanes had
   used `git rm` or `git mv` before (point 9, `docs/discussions/2026-12-27-project-skills-cleanup.md:253-262`).
4. **The rule that nothing checks at the cut had a cost.** A case that the Context of a ticket decides needs a
   scenario of its own, and no check of the cut looks for it (point 3,
   `docs/discussions/2026-12-27-project-skills-cleanup.md:236-239`). In this run pm added seven such scenarios at
   the two cuts (`specs/fanout-e727-e728.md:108`, `:114`), and the first review of E727 sent the work back for two
   decided behaviours that had no test (`:110`). After pm, the test author added nine more to E727 for the same
   reason: the ticket was approved with 20 scenarios (`git show 22845ba0:docs/tickets/E727.md`) and merged with
   34, and each of the fourteen carries a line `Added:` that names the decision of the Context which no scenario
   covered (`docs/tickets/E727.md:339-460`). E728 went from 17 to 19 (`docs/tickets/E728.md:345`, `:355`).
5. **Version 1 of the MCP SDK is promised fixes until 2027-01-27 at the least.** The SDK's README says that the
   `v1.x` branch "continues to receive bug fixes and security updates for at least six months after the v2 release
   (2026-07-27)" (`gh api repos/modelcontextprotocol/typescript-sdk/contents/README.md`, line 7, read on
   2026-12-28). That is a lower bound, not an end date: 1.32.3 came out on 2026-12-17, and this repository runs
   1.32.1 (`npm view @modelcontextprotocol/sdk version`; `node_modules`). Version 2 is other packages
   (`@modelcontextprotocol/server`, 2.6.0), so no version range of `package.json` ever brings it in
   (points 6 and 7 of the nine, point 2 of the six).

### What the run of E727 and E728 left, beside those lists

- On tmux 3.2a, the version of Ubuntu 22.04, a window that nobody is attached to opens 80 by 23 and two tests of
  the driver fail, by the integrator's note (`specs/fanout-e727-e728.md:92`). The note goes back to the test report
  of the lane of E727: tmux 3.2a was built from source on the human's Mac, `new-session -d -x 200 -y 50` made a
  window of 80 by 23 there, and the tests of S1 and S29 were red and the others green
  (`git show 1a78105e:qa_reports/tests_e727-tmux-driver.md`, line 83; that commit is in the history of `main`). This
  session did not repeat it. No document names a lowest version of tmux (`docs/tickets/E728.md:175`;
  `docs/discussions/2026-12-27-tmux-window-driver.md:489`). CI runs the tests with the tmux 3.6a of the image
  `ubuntu-26.04` (`gh run view 52218673615 --log`), and the human's Mac has 3.8a (`tmux -V`).
- Four decisions that sr-engineer made during the work stand in the ticket and are not rulings of the human
  (`docs/tickets/E728.md:180-183`).
- `start` has not opened iTerm2 windows in a real run: S16 was made in tmux windows
  (`docs/tickets/E728.md:319-326`). The evidence of that run is the human's reply alone
  (`specs/fanout-e727-e728.md:84`).

### A trial: the switch in the global git config

E728 made git's config an input of the product (`tools/lane-launch.ts:1663-1670`), and few test files take a
person's git settings out of a child's environment (point 6 of the six). The suite was run once on `main` with a
global git config that held `agc.windowDriver = bogus` beside the person's own values:
`GIT_CONFIG_GLOBAL=<scratch file> node scripts/test-lock.mjs -- node --test --test-reporter=tap test/*.test.mjs`
printed `# tests 5517`, `# pass 5517`, `# fail 0`. A switch in the global config does not change the suite.

### The figures of issue #509

Since ruling Q1 of `docs/discussions/2026-12-26-review-followups-run-2.md:655` pm runs on `sonnet`, and each
fan-out plan recorded three things when it closed. Five plans have closed since; the last had two waves, E727 and
E728, and has a row for each. Each row is read from the plan's hand-over part at the commit named.

| tickets of the fan-out or wave | ticket came with a ready patch | cuts closed at the first pre-review | scenarios pm added | pm's share of the lanes' cache-read tokens | read from |
|---|---|---|---|---|---|
| E722 | yes | 1 of 1 | 0 | 1.7 of 22.9 million, 7.4% | `git show 2f791597^:specs/fanout-e722.md`, line 96 |
| E723–E726 | no | 4 of 4 | 4 (E724 one, E726 three) | 10.1 of 98.7 million, 10.2% | `git show 1abcdd51^:specs/fanout-e723-e726.md`, line 108 |
| E729 | no | 1 of 1 | 0 | 1.5 of 8.6 million, 18% | `git show 02ec5652^:specs/fanout-e729.md`, line 93 |
| E730 | no | 1 of 1 | 0 | 0.6 of 6.2 million, 10% | `git show b7c12399^:specs/fanout-e730.md`, line 86 |
| E727 | no | 1 of 1 | 5 | 1.2 of 19.5 million, 6% | `git show d028b68c:specs/fanout-e727-e728.md`, line 91 |
| E728 | no | 1 of 1 | 2 | 1.3 of 20.0 million, 7% | `specs/fanout-e727-e728.md:91` |
| all six rows | | 9 of 9 | 11 | 16.4 of 175.9 million, 9.3% | the sum of the rows |

On `opus` the share was 13.2% in the run of E710–E717 (the text of issue #509). The four tickets to which pm added
scenarios all add code and came without a ready patch.

## Rulings

Q-numbered rows are rulings made in this session. Each was put with a recommendation; the human answered
"Q1-Q4 都照建議" to the first batch and "Q5-Q7 都照建議" to the second. "The nine" are the points under *Seen on
the way* of `docs/discussions/2026-12-27-project-skills-cleanup.md:215-262`, "the six" those of
`docs/discussions/2026-12-27-role-guides-of-this-repository.md:295-308`.

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-28 | Is version 6.4.0 released now, as a MINOR with E727 to E730, prepared in the way 6.3.0 was? | Yes. This session makes the checks, the rehearsal of the bump and the draft of the change log entry and writes the brief; the gate runs in a `teamwork` session that the human starts; the real run waits for the human's word. A run on where the preparation of a release lives, if one is opened, comes after this release. | — |
| Q2 | 2026-12-28 | Does the pm step stay for a ticket that has a ticket file, with pm on `sonnet`, and is issue #509 closed with the figures? | Yes. The table of *The figures of issue #509* was posted on the issue and the issue was closed on 2026-12-28. The question can be asked again with new figures once something checks at the cut that each case which a ticket's Context decides has a scenario. | settles what Q1 of `docs/discussions/2026-12-26-review-followups-run-2.md` left to issue #509 |
| Q3 | 2026-12-28 | Is the first box of issue #511 ticked, with the two other boxes left open? | Yes. The rule that `package-lock.json` is written with npm 10 only stands where the role that writes the file reads it. The box was ticked on 2026-12-28 and the issue stays open. No program checks the rule, and no ticket has changed a dependency since the guide was merged (`git log v6.3.0..097ffc4f -- package.json package-lock.json` prints nothing). | — |
| Q4 | 2026-12-28 | Is `conductorEvents` switched on in this repository? | Yes. From then on each run writes its notices to the event file (`docs/config.md:548-569`), so that the contract of `docs/bridge-contract.md` is met by real runs before a program is written against it. Who writes the line is Q7. | — |
| Q5 | 2026-12-28 | Do four matters among the fifteen points get a discussion run of their own, each held by an issue until then? | Yes. Issue #535: the preparation of a release and the three checks CI lacks (points 1 and 2 of the nine, point 3 of the six). Issue #536: `git rm` and `git mv` (point 9 of the nine). Issue #537: the checks before the approval of a cut (point 3 of the nine, with both of its rules; the question named the one about the cases that a ticket's Context decides). Issue #538: version 2 of the MCP SDK and Node.js 20 (points 6 and 7 of the nine, point 2 of the six). The human decides when each run opens. Recommended with the question: #535 as the first run after the release of 6.4.0, #536 without hurry, #537 before the next large cut, #538 in January 2027 and beginning with a survey. | — |
| Q6 | 2026-12-28 | What becomes of the seven other points? | Issue #539 holds point 1 of the six, the thrown error that reaches the model with its stack, with the figures of point 2 of *Seen on the way* below; it needs no discussion run. The six others get no ticket and no issue: points 4, 5 and 8 of the nine (tests that start `node` from the `PATH`, dates typed by hand in the guides, the model ids of the eval script) and points 4, 5 and 6 of the six (a tool for mutation testing, the shell string of the version check, the person's git settings in the tests). | — |
| Q7 | 2026-12-28 | Does this session write the line that Q4 calls for? | Yes, on the human's word: `"conductorEvents": true` goes into `.current/.config.json` in the pull request of this record. Without that word this role writes no file under `.current/`. | — |

Two more rulings of the human belong to Q1. This session put them with the brief on 2026-12-28, as rulings that
count once the brief is pasted into the gate session. The release goes out although no real run has been made where
the machine chooses tmux by itself. And it stays a MINOR although, on a Mac without iTerm2 and on Linux, an
integrator started by hand now opens tmux windows itself. The human started the gate with that brief the same day
(`tw_get_state`: `release-cd-v6.4.0`, the cut approved), and the gate's spec lists both among the human's rulings
(`git show 3684bbe4:specs/release-cd-v6.4.0.md`, lines 52 and 61-62). That commit reached `main` with the gate's
pull request #540. The release removed the file again, as its line 67 says it would
(`git show --stat db36dccd -- specs/release-cd-v6.4.0.md`).

## Done on the human's word

- Issue #509: one comment with the table and the ruling, then closed as completed (Q2).
- Issue #511: the first box ticked in the issue's text; nothing else changed there (Q3).
- Issues #535 to #538 opened, one for each matter of Q5, each with the state of 2026-12-28 and its sources.
- Issue #539 opened for the thrown error (Q6).
- After the approval, on 2026-12-28: the comment on issue #509 says five fan-outs in six rows, with the figures
  and the sum as they were, and issue #535 gives the time of its run as the question put it (points A2 and A4 of
  *Review*).

## Prepared for the release (Q1)

All of it was done on 2026-12-28 before the gate session began, on `main` @ `097ffc4f` or in a scratch clone of
that commit; nothing of it is in the repository.
The helper scripts were taken from the session record of the release before and changed to 6.4.0, the base tag
`v6.3.0` and the four ticket ids.

- **The checks of the last gate, with the numbers of 6.4.0.** Six rows of the backlog carry `not yet released`;
  four are released (E727 to E730), and E71 and E299 are left out as before. The four tickets are on `main` and not
  in `v6.3.0`. `check:version — OK (6.3.0)`; there is no branch `release/v6.4.0` and no tag `v6.4.0`, here or on
  `origin`; the schema versions are those of `v6.3.0`. The newest CI run of `main` succeeded (run 52218673615, on
  the commit that is `HEAD` and `origin/main`). `npm audit --audit-level=high` exits 0. No ticket waits at
  `stopped — awaiting manual verification`.
- **The release script.** `release.mjs start --bump minor --tickets E727,E728,E729,E730 --dry-run` stops at
  `RELEASE_STOP CHANGELOG_ENTRY_MISSING` and at nothing else.
- **Rehearsal, round 1.** The clone with the version set to 6.4.0: the lockfile written with npm 10 differs in
  the version alone, the build passes, `check:version — OK (6.4.0)`, the suite prints `# tests 5517`,
  `# pass 5517`, `# fail 0`, and the audit exits 0.
- **Rehearsal, round 2.** With the done-marks, the stamps of the three adapter files and the drafted entry on top,
  the state that the release's pull request has: the suite prints the same three lines, and
  `node bin/agc-init.mjs check`, `check:bookkeeping` (781 ticket rows, 15 decision rows) and `check:md-tables`
  exit 0.
- **The entry of the change log.** It was checked with the release script's own functions (`unreleasedEntry`,
  `extractCitations`, `checkChangelogCitations`): it names E727 to E730 and no other ticket, it holds the four
  strings the gate asks for, and every path it cites is a file changed in `v6.3.0..HEAD` or the gate's spec, but
  for one that it marks as context and that did not change, `docs/install.md`.
- **An independent reading of the entry.** A read-only subagent compared the draft with the diff of the range and
  with the documents. It had eleven findings; this session checked each against its source, found each right and
  changed the draft. The one with a consequence for an adopter: the draft said that the way by hand works as
  before. It does not on a Mac without iTerm2 and on Linux. An integrator that a person starts runs the lane
  launcher (`content/skill-integrator.md:92`); version 6.3.0 always refused there, so the integrator handed out
  one prompt per lane. From this release on, where tmux is installed and the launcher's other conditions hold
  (`tools/lane-launch.ts:405-413`, `:1606-1623`), it opens the lanes in tmux windows itself, in bypass permission
  mode (`docs/config.md:393`). The entry says so now, in its first paragraph and under *Upgrading*. The other ten:
  what was tried and where (the person's run was on a Mac with iTerm2 and the switch set,
  `docs/tickets/E728.md:321-322`; where the machine chooses tmux by itself, no real run was made), the note on
  tmux 3.2a, four conditions that agc does not check, a reason whose text did not change, and six sentences that
  said more than the code does.
- **Rehearsal, round 3.** The suite and the three checkers of round 2 again, with the corrected entry in place:
  `# tests 5517`, `# pass 5517`, `# fail 0`, and the three checkers exit 0.
- **The suite in the primary checkout.** The gate runs `npm test` there, where the draft and this record lay
  untracked. With both in place it prints `# tests 5517`, `# pass 5517`, `# fail 0`, and `git status --short` is
  the same before and after.
- **The draft** was an untracked file. It was put before the human to read and went to the gate session with the
  brief; no tracked file names its path.
- **What became of it (added on 2026-12-28, after the approval).** The gate session's pull request #540 was
  merged, the dry run and the real run of the release workflow each succeeded at the first try, the release's
  pull request #541 was merged, and `origin` has the tag `v6.4.0` (`gh run list --workflow release.yml --limit 2`;
  `git ls-remote --tags origin v6.4.0`). The entry of 6.4.0 in `CHANGELOG.md` is the draft, word for word; this
  session compared the two. The step that installs tmux ran in both runs and passed (point 3 of *Seen on the
  way*).

## Seen on the way

Not ruled, not ticketed.

1. Four sentences of `docs/config.md` say less or more than the code, and the entry of 6.4.0 was written from the
   code. `:660`: no environment variable sets the switch; git's own variables do, because agc asks
   `git config --get` (`tools/lane-launch.ts:1668`;
   `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=agc.windowDriver GIT_CONFIG_VALUE_0=tmux git config --get agc.windowDriver`
   prints `tmux`). `:675`: a window gets ten variables and no other; it gets each of the ten only when the caller
   has it, and the shell's start files add and change variables (`tools/window-tmux.ts:52`,
   `docs/tickets/E727.md:84-88`). `:674`: Ctrl+Z does nothing; tmux shows a line instead
   (`tools/window-tmux.ts:17`, `:70`). `:677`: "tested with a stand-in program only" does not say that tmux was
   real and that the program stood in for Claude Code (`docs/tickets/E727.md:128-129`).
2. A figure for point 1 of the six of `docs/discussions/2026-12-27-role-guides-of-this-repository.md:295-308`. A
   client that calls `tw_update_state` before `tw_get_state` in a scratch workspace gets 10 lines and 1,239
   characters back: the one sentence of the refusal, then nine lines of the stack, eight of them with the absolute
   path of the folder agc is installed in (`index.ts:135`, `guards/session.ts:83`; measured with the MCP SDK's
   client against `dist/index.js`).
3. When the brief was given, the step that installs tmux in the release workflow had not run in any release. The
   last two runs of that workflow were on the commit `9689ace4`, on 2026-12-27
   (`gh run list --workflow release.yml --limit 2`), and the workflow of that commit has no such step
   (`git show 9689ace4:.github/workflows/release.yml`). The step has no condition, so a dry run passes it too
   (`.github/workflows/release.yml:98-103`).

## Open questions

None.

## Review

2026-12-28, ticket-reviewer as a subagent, in the full steps as far as they apply to a record without a ticket,
3 rounds, 8 challenges (none blocking, 8 advice), all closed. Each round replied `close`. The record changed after
the first and the second reply, so it was sent again; of its eighth point the reviewer said that it needs no
further round. None of the eight was a challenge to a ruling, and no ruling changed. Each point was checked by
spec-workshop against its source before the change.

- A1, closed by a change: the note on tmux 3.2a cited a session record of one machine. It cites the lane's
  committed test report now.
- A2, closed by a change: the record spoke of six fan-outs. They are five, in six rows. The comment on issue #509
  has the same count; whether it is corrected was put to the human with the approval.
- A3, closed by a change: the bullet on the change log entry names the one path that the entry cites as context.
- A4, closed by a change: the row of Q5 gives the four times as the question recommended them and says that issue
  #537 holds both rules of point 3. Issue #535 gives the time of its matter in weaker words; whether it is
  corrected was put to the human with the approval.
- A5, closed by a change: the two rulings that count from the pasting of the brief stand after the table.
- A6, closed by a change: four statements that the release makes untrue carry their time.
- A7 and A8, closed by a change: the paragraph on those two rulings says that the release removes the gate's spec
  and how the file is found afterwards.
- The reviewer opened the cited lines of the code, the documents, the tickets, the plans and the workflows, read
  the issues and the gate's spec, and ran again the commands of the record, the checker of the entry and the probe
  of the thrown error. It did not run the suite or the rehearsals and read their logs instead, and it did not
  repeat the trial with tmux 3.2a. The checks of its SOP that need a ticket or a wave table had nothing to work
  on.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-28 | human | The rulings Q1–Q7, each taken as recommended, which the request for approval said and which the human confirmed as their own with this approval, and with them the two rulings given with the brief (the paragraph after the table of *Rulings*). One commit that holds this record and the line `"conductorEvents": true` in `.current/.config.json`, on the branch `docs/2026-12-28-open-items-after-the-tmux-run`, with a pull request that merges by itself; that line is the one exception in this run to the rule that spec-workshop writes no `.current/` file. Two corrections on the tracker: the count of fan-outs in the comment on issue #509, and the time in issue #535. The request named the review (3 rounds, 8 points of advice, none blocking, each checked and closed by a change), said that the gate of the release was running in the same checkout, and said that the pull request is opened only when that session has ended. This run cut no ticket and has no wave table. | the human's reply "核准" to the request for approval, in this session |
