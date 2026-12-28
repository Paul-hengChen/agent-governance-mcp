# The preparation of a release, three checks for CI, and the text of a thrown tool error

Spec-workshop run, 2026-12-28.

Source: the human's request in this session, which names two items of the tracker. Issue #535: give the
preparation of a release a place in the repository, and let CI check three rules that rest on memory. Issue #539:
a thrown tool error reaches the model with its stack trace and the path agc is installed in. Rulings Q5 and Q6 of
`docs/discussions/2026-12-28-open-items-after-the-tmux-run.md:124-125` opened both. Line numbers are those of
`main` @ `74d41fe0`.

Short names in this record: `release.mjs`, `verify-release.mjs` and `gh-compat.mjs` are the files of
`.claude/skills/agc-release-engineer/scripts/`; the release guide is
`.claude/skills/agc-release-engineer/references/release-cd.md`; the release skill is
`.claude/skills/agc-release-engineer/SKILL.md`.

## Survey

### What a release of this repository takes today

Three stages. The repository describes the second and the third.

1. **The preparation**, by a session, before the gate. For version 6.4.0 it is told in
   `docs/discussions/2026-12-28-open-items-after-the-tmux-run.md:147-198`: the checks of the last gate with the new
   numbers; the release script's dry run, which may stop at the missing entry and at nothing else; a rehearsal of
   the bump in a scratch clone, with the build and the whole suite, in three rounds; the entry of the change log,
   checked with the release script's own functions; an independent reading of the entry by a subagent; the brief
   for the gate. Nothing of it is in the repository, and its helper scripts were taken from the record of an
   earlier session (`:149-152`).
2. **The gate.** A `teamwork` session with a spec `specs/release-cd-v<version>.md`; its judge runs a proof for
   each criterion and writes PASS. One `docs/*` pull request carries that state, the entry under
   `## [Unreleased]` and the spec (release guide `:61`). The release removes the spec again
   (`release.mjs:346-372`), so the spec of the next gate is written from the last one as git keeps it
   (`git show 3684bbe4:specs/release-cd-v6.4.0.md` prints the one of 6.4.0).
3. **The workflow** `Release` (`.github/workflows/release.yml`): a dry run first (release guide `:25`, `:66`),
   then, on the human's word, the real run.

### What the dry run of the workflow covers

- The step `Start (dry run)` runs `release.mjs start … --dry-run` (`.github/workflows/release.yml:101-108`). The
  three steps that release, `Start`, `Prepare` and `Publish`, run only when `dry_run` is false (`:112`, `:123`,
  `:132`).
- Under `--dry-run` the script's runner records a command that changes something and does not run it
  (`release.mjs:141-147`), records a file it would write, make or remove and leaves it (`:137`, `:152-154`), and
  returns nothing for a deferred command (`:148-151`). The build, the two check scripts after it and the suite are
  deferred commands (`:1120-1126`, `:1127-1135`).
- So a dry run checks the gate's state, the entry, the pre-marks of the backlog, the tickets that wait for a
  person, the advisories, the CI of `main`, the new version and that no release branch exists. The release guide
  says the same and adds: "The bumped tree is never built or tested" (`:36`).
- A dry run can run only after the gate's pull request is merged: before it bumps anything, `start` stops
  unless it is on `main` (`release.mjs:892-896`), the state of the lane is `(code-reviewer, PASS)` (`:908-924`)
  and the change log has an entry under `## [Unreleased]` (`:1071-1072`). The rehearsal by hand is made before
  the gate.
- The dry run of 6.4.0 took 26 seconds as a job, 3 of them in the step (run 52231843501,
  `gh run view 52231843501 --json jobs`). The release guide says it "takes a few minutes" (`:25`).

### What the real run does, and where it first pushes

- The phases are `start`, `prepare` and `publish` (`release.mjs:1154-1159`).
- `start` changes only the runner's clone: it fetches (`:1085`), brings `main` up to date (`:1087`, `:806-814`),
  makes the branch `release/v<version>` (`:1102`), writes the version into four files and moves the entry of the
  change log (`:1107-1109`), writes the lockfile (`:1110`), builds and runs the two check scripts (`:1120-1126`), runs the
  suite and the audit (`:1127-1135`), marks the backlog rows (`:1136-1141`) and writes the commit message
  (`:1147-1152`). It pushes nothing.
- `prepare` checks that the branch, the base and the versions agree and that no unrelated change lies in the tree
  (`:305-326`); removes the report files and the gate's spec (`:346-372`); checks the done-marks and runs
  `scripts/check-bookkeeping.mjs` (`:435-451`); writes the stamps of the three adapter files and runs
  `agc check` (`:470-485`); stages; checks the citations of the entry (`:596`) and the specs (`:668`). Its last
  step commits (`:698`), pushes the branch (`:705`) and opens the pull request (`:715`), one after the other in
  one function (`:694-720`).
- `publish` waits for the CI of the release's pull request, merges, tags and publishes (`:822`).
- Times of the real run of 6.4.0 (run 52232078131): `Start` 3 min 05 s, `Prepare` 6 s, `Publish` 11 min 56 s. The
  suite as CI runs it took 2 min 46 s on Node 22 and 3 min 59 s on Node 20 (run 52235694284, step `Test`).

### Where real runs failed

`gh issue list --search "Release failed in:title" --state all` lists seven issues, all closed.

| issue | date | stop | phase | would a dry run that carries out `start` and `prepare` have stopped there |
|---|---|---|---|---|
| #81 | 2026-11-04 | `PUSH_REJECTED`, the push of the tag | publish | no |
| #111 | 2026-11-10 | `CI_GATE_FAILED`, the CI of the release's pull request | publish | no: the CI run that the issue names (42778537312) shows `success` for both jobs today, so it was run again and the tree was not at fault |
| #141 | 2026-11-18 | `TEST_FAILED`, one test of the adapter stamps | start | yes |
| #151 | 2026-11-19 | `TEST_FAILED`, the same test | start | yes |
| #176 | 2026-11-24 | `TEST_FAILED`, two tests | start | yes |
| #190 | 2026-11-25 | `PR_CANNOT_MERGE` | publish | no |
| #311 | 2026-12-08 | `CHANGELOG_CITATION`, two paths the entry cites and the range did not change | prepare | yes |

- Before the real runs of #151, #176 and #311 a dry run with `Start (dry run)` at `success` had been made
  minutes earlier (runs 44499206449, 45429643162 and 47973685972; `gh run view <run> --json jobs`). The dry run
  passed and the real run failed, because the dry run carries out nothing.
- No issue is newer than 2026-12-08. Eight versions were released after it, v5.2.0 to v6.4.0
  (`git for-each-ref --sort=creatordate --format='%(creatordate:short) %(refname:short)' refs/tags`).
- What the preparation by hand found for 6.4.0: the suite passed in each of the three rounds, with 5,517 tests
  and no failure; the eleven findings were all in the entry of the change log, from the reading by a subagent
  (`docs/discussions/2026-12-28-open-items-after-the-tmux-run.md:162-190`). For 6.2.0 and 6.3.0 this session has
  only notes of its own, which are not in the repository: they say the same of the suite, and twelve findings in
  the entry of 6.3.0. That is unverified here.

### The release skill

- It names itself "the manual fallback for the GitHub Actions `Release` workflow" (release skill `:3`). Its first
  heading and its `## Persona` are those of a role that no longer exists (`:5`, `:7`); the rest is that role's
  procedure, a list numbered from 1 to 17 in which 2, 14, 15 and 16 are missing (`:33-49`).
- The release guide has 118 lines and no table of contents (`grep -c '^#' <release guide>` prints 7: the title
  and six sections).
- `grep -c 'agc-release-engineer\|release-cd' CLAUDE.md CONTRIBUTING.md README.md` prints 0 for each: a session
  learns that a release guide exists from the skill's line in its list of skills, and that line says "Use when
  releasing this repository by hand".
- No file says how the entry of the change log is written, what its citations must be, or that a second reader
  checks it against the code. The script checks the citations in `prepare` (`release.mjs:576-594`, `:596`), after
  the entry is on `main`.

### Three rules that rest on memory

Where each is written today, for a role to remember:

| rule | the builder's guide | the reviewer's guide |
|---|---|---|
| the built output equals a build of the sources | `.claude/skills/agc-sr-engineer/SKILL.md:43` | `.claude/skills/agc-code-reviewer/SKILL.md:26` |
| the tables of the documents are well-formed | `.claude/skills/agc-sr-engineer/SKILL.md:46` | `.claude/skills/agc-code-reviewer/SKILL.md:28` |
| the dependency audit | `.claude/skills/agc-sr-engineer/SKILL.md:45` | `.claude/skills/agc-code-reviewer/SKILL.md:29` |

- **CI today.** One job, `test`, on Node 20 and 22 (`.github/workflows/ci.yml:10-14`). Its steps after the
  checkout: install, `Build`, `Install tmux`, `Test`, `Check ticket scenario tests`, `Check agent map`,
  `Check no comments` (`:27-49`). The ruleset of `main` requires the two checks `test (20)` and `test (22)`
  (`gh api repos/{owner}/{repo}/rulesets/25066643`), so only a step of that job can keep a pull request from
  merging.
- **The built output.** `dist/` holds 404 tracked files: 101 each of `.js`, `.js.map`, `.d.ts` and
  `.d.ts.map` (`git ls-files dist`). Nothing builds and compares: the release's own check reads only whether
  `dist/` has an uncommitted change (`verify-release.mjs:249-253`), and CI builds before it tests, so a stale
  `dist/` in a commit passes. The compiler never removes an output whose source is gone. Today the rule holds:
  see *Trial*.
- **The tables.** `npm run check:md-tables` (`package.json:15`) runs in no npm script and in no CI step
  (`docs/agent-map.md:187`). Today it prints `OK (1184 file(s) scanned, 0 malformed tables)` in 0.4 seconds.
- **The audit.** Every role that builds runs `npm audit --audit-level=high` and stops on a HIGH or CRITICAL
  finding that the advisory record does not hold (`content/const-15-core-tail.md:11`). The release script does the
  same by program: it reads the JSON report, keeps the HIGH and CRITICAL findings and looks for the id of each in
  `docs/dependency-advisories.md` (`release.mjs:1017-1049`); `start` runs it in a dry run too, because it is a
  reading command (`:1040`). Today the audit exits 0 with seven findings below HIGH.
- **An earlier ruling on the audit.** Q7 of `docs/discussions/2026-12-26-review-followups-run-2.md:661` ruled
  that the audit rule and the CI workflow stay as they are: a plain `npm audit` in CI cannot read the recorded
  dispositions, and the release script already checks them.
- **What pins the steps of CI.** `test/e427-ci-wiring.test.mjs:14-24` and `:48-62` compare every step before
  `Test` and the two after `Check ticket scenario tests` with exact lists; `test/e558-wiring.test.mjs:26-30` and
  `:42-46` pin `Check agent map` as the step after the scenario check and `Check no comments` as the last step,
  and the title of that test says "in its own last step" (`:33`). Three finished tickets name a test of the two
  files by its title: `docs/tickets/E646.md:147` and `docs/tickets/E647.md:163` the one of `:33`,
  `docs/tickets/E727.md:302` one of the other file. CI looks each title up (`.github/workflows/ci.yml:39-41`).
- **What describes the steps of CI.** `docs/agent-map.md:184` lists them and `:187` says that the table check
  runs nowhere; `CONTRIBUTING.md:24-27` says that `dist/` is committed and describes the comment check, the stamps
  and the audit.

### A thrown tool error

- The handler of a tool call answers a thrown error with its stack (`index.ts:135-136`). Arguments that the
  schema rejects and the name of an unknown tool get a text of their own (`index.ts:129-134`, `:121-126`).
- One server object serves both transports (`index.ts:81`, `:194`, `:227`), so a client over HTTP receives the
  same text.
- The refusal of a state write before the state was read is a thrown error (`guards/session.ts:83-86`), and so
  are the two refusals of a stale state (`:70-73`, `:101-105`). The served rules and the architecture guide
  describe their text as beginning with `⛔` (`content/const-05-core-standards.md:14`,
  `docs/architecture.md:58`); as the model receives it, it begins with `Error: `.
- The message of an error can have several lines: the one for a `handoff.md` whose front matter is not YAML
  carries the parser's own lines that show the place (`tools/handoff-parse.ts:268-269`).
- No throw in the server's sources has an empty message
  (`grep -rn "new Error()" index.ts tools guards gates lib schema prompts transport` prints nothing).
- The same repository answers with the message alone in two other places: the HTTP transport for its own
  failures (`transport/http.ts:110-115`) and the tool handler of the protocol library's server class
  (`node_modules/@modelcontextprotocol/sdk/dist/esm/server/mcp.js:181`, version 1.32.1).
- No test asserts on the `Error: ` prefix, on a stack line or on what the server writes to standard error during
  a tool call. Four calls of `test/handoff-write-arg-guard.test.mjs` reach the refusal and assert only what the
  text does not begin with or hold (`:141-143`, `:163-165`, `:228-230`, `:291-293`). No document quotes the old
  form (`git grep -n -i "stack trace" -- docs/architecture.md docs/http-mode.md docs/install.md README.md
  docs/config.md` prints nothing).
- `docs/agent-map.md:221` cites `index.ts:70-84` and `index.ts:92-97`, both above the handler.

## Trial

All on `main` @ `74d41fe0`, 2026-12-28. The scripts are in the session's scratch directory, outside the
repository.

- **A thrown error, as a client receives it.** The built server was started over stdio and called twice.

  | call | lines of the answer | of them stack lines | characters |
  |---|---|---|---|
  | `tw_update_state` for a scratch workspace before any `tw_get_state` | 10 | 9 | 1,238 |
  | `tw_get_state` for a scratch workspace whose `.current/_primary/handoff.md` has the front matter lines `active_feature: x` and `  status: [unclosed` | 15 | 10 | 1,278 |

  Each stack line but the last holds the absolute path of the checkout the server ran from; the last is a line
  of Node itself. The message of the second error
  is the first five lines of its answer. The server wrote one line to standard error, the one it writes on
  start.
- **The built output against a build.** `npx tsc` in the primary checkout, then
  `git status --porcelain -- dist`: no line. A build into another folder (`--outDir`) differs from `dist/` in
  202 files, every `.map`, and in no `.js` or `.d.ts`: a map holds the path from itself to its source. So a
  check has to build in place. No `.js` under `dist/` lacks its `.ts` source today.
- **Not tried: the release script on a copy of this repository.** A real `start` makes a branch `release/v…` and
  needs the remote, the tags and `gh`; none of them is this role's to make or to stand in for. What `start` and
  `prepare` do is taken from the code and from the logs of real runs, as cited above. The tests of the script
  drive it on fixture repositories (`test/e614-release-skill.test.mjs:39-121`), and so will the tests of E732.
- **A runner's build against the tracked output.** The release commits of 6.1.0 to 6.4.0 were built on a runner of
  GitHub, and each changed one file under `dist/`, by one line, the version
  (`git show --stat --format= 41dc9aa1 e4b2b5fa cb70f174 db36dccd -- dist` prints `dist/index.js | 2 +-` four times).
  So a build on Linux gives the files that a developer's machine committed.
- **The suite with this record, and with a prototype of the three tickets (added while cutting).** Three runs,
  each in a scratch copy of the commit (`agc trial`) that a script of this session made a git repository of its
  own, so that the tests which ask git for the tracked files run there. Each run ran the whole suite (486 files,
  5,517 tests) with the two reporters of CI, then the scenario check of CI, `check:agent-map`, `check:no-comments`,
  `check:md-tables`, `check:tickets`, `check:bookkeeping`, `npm run agent-map` and `agc check`.

  | run | what the copy holds | suite | scenario check |
  |---|---|---|---|
  | 1 | the commit as it is | no failure | passes |
  | 2 | run 1 and this record, the folder of texts, the three tickets, the new lines of the backlog and of the map | no failure | passes |
  | 3 | run 2 and a prototype of the three tickets | 5 failures | 10 scenarios of done tickets |

  In every run one test is skipped, because a commit of the real history is not in such a copy; every checker
  exits 0, and `npm run agent-map` changes nothing. So the pull request of this record turns nothing red.

  The prototype of run 3: the steps of the two workflows as E732 and E733 describe them, `check:dist` in
  `package.json`, `[--no-push]` in the usage line of `release.mjs`, the five texts in the release skill, the section
  of `CLAUDE.md`, the two lines of the map, the two items of `CONTRIBUTING.md`, the sentence of
  `docs/architecture.md`, and the handler of E731 in `index.ts` and `dist/index.js`. The two new scripts were empty
  stand-ins, and `--no-push` did nothing: what they do is new and no existing test reaches it.

  The five failures are the pins the tickets name: `AC-W3 …`, `AC-W5 …` and `AC-W6 …` of
  `test/e405-release-workflow.test.mjs` and `AC16 …` of `test/e178a-integrator-role.test.mjs` (E732), and `AC14 …`
  of `test/e427-ci-wiring.test.mjs` (E733). No test fails for the prototype of E731. The ten scenarios of the
  scenario check are those of done tickets that name `AC16` (eight tickets), `AC14` and `AC-W3` (E727): the titles
  of these three tests have to stay, as the tickets say.

  In run 3 the step `Test the release commit` ran plain `npm test`; its command with `env -u` came with the ticket
  review. With that command and the final texts, the thirteen test files that read a workflow, drive the release
  script or list the paths under `.claude/` were run once more in such a copy: 246 tests, the same five failures.
- **The proofs of the gate's template (added while cutting).** The commands that the template gives for AC1 to AC4
  were run with the numbers of the gate of 6.4.0. The selector of AC1, on `docs/backlog.md` of the gate's commit
  (`git show 9f3008f8:docs/backlog.md`), prints `E727,E728,E729,E730`; the command of AC2 prints `4`, `[]`, `ok`;
  the loop of AC3 prints `checked=4` and nothing else; the schema command of AC4 prints the same object twice and
  `same`.
- **The tickets an entry names (added while cutting).** A script of this session read the ids in the entries of
  `CHANGELOG.md` with the rule of E732 (a word of `E`, digits and at most one lower-case letter; a range names every
  number in it). The entries of 6.2.0, 6.3.0 and 6.4.0 name their tickets and no other (E718 to E722, E723 to E726,
  E727 to E730); the entry of 6.1.0 names 43 ids, the same 43 as the rows of the backlog that begin
  `**DONE — shipped v6.1.0`.
- **The script's own dry run, as the preparation uses it (added while cutting).** In the primary checkout, whose
  state is the judge's PASS of the gate of 6.4.0 and whose change log has nothing under `## [Unreleased]`,
  `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump minor --tickets E731 --work-dir <a scratch directory> --dry-run`
  exits 70 and its last line begins `RELEASE_STOP CHANGELOG_ENTRY_MISSING:`. It wrote one file, a copy of the state,
  into the scratch directory.
- **The rule of the new check on the tree of today (added while cutting).** A script of this session applied the
  fourth rule of E733 to `git ls-files`: of the 404 files that git tracks under `dist/`, none lacks a tracked `.ts`
  source, and none has another ending than the four. `git status --porcelain --untracked-files=all -- dist` prints
  nothing, and git ignores nothing under `dist/`.
- **The suite with the variables of the release workflow set (added after the ticket review).** Six test files of
  the release scripts (`test/e394-release-script.test.mjs`, `test/e405-release-runner.test.mjs`,
  `test/e432-judge-report-checks.test.mjs`, `test/e614-release-skill.test.mjs`, `test/e696-release-unchecked.test.mjs`,
  `test/verify-release.test.mjs`) were run with `AGC_RELEASE_STOP_FILE` naming an empty scratch file and with the
  three `AGC_` values of the job (`.github/workflows/release.yml:57-59`): 179 tests, no failure, and afterwards the
  scratch file holds one line, `RELEASE_STOP USAGE: …`, which a test's own call of the script wrote. The reviewer
  ran the 134 test files that mention `release` the same way: no failure, and the same line.
- **The commands of the document scenarios (added while cutting).** The command of E732 S12 and the commands of
  E733 S7 (without its last part, the map's own check) and S8 were run on drafted copies of the three documents in
  the scratch directory: each exits 0 with the new text and 1 on the file of today.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-28 | Does the dry run of the release workflow carry out everything up to the first push, so that the rehearsal by hand is not kept? | Yes. With `dry_run` true the workflow runs the real `start`, then `prepare` up to and including its commit, then the suite on that commit; it pushes nothing, opens no pull request and files no issue. The script's own `--dry-run` keeps its meaning. The helper scripts of the rehearsal by hand get no place in the repository. The human answered after reading that such a dry run comes after the gate's pull request, where the rehearsal by hand came before the gate. | — |
| Q2 | 2026-12-28 | Does the release skill become the entry to how this repository releases, with the rest of the preparation in it? | Yes. The skill keeps its name. Its `SKILL.md` names the three stages (preparation, gate, workflow) and the file for each; one new reference holds the preparation, one a template of the gate's spec, one the procedure by hand, moved there word for word; the release guide stays and changes only where Q1 changes the dry run; `CLAUDE.md` gets one line that points to the skill. This session writes the final texts and puts them before the human whole, before the approval. Before the answer this session had said, with the supplement to Q1, that it would make the check of the entry's citations a command that can run before the draft is on `main`. | — |
| Q3 | 2026-12-28 | Does CI get two checks, the built output against a build and the tables of the documents, while the dependency audit stays out of CI? | Yes. Both are steps of the job `test`, which the ruleset of `main` requires. The check of the built output fails on a file that is missing, left over or different. The audit stays as Q7 of `docs/discussions/2026-12-26-review-followups-run-2.md` ruled it: no step of CI; the roles and the release script keep running it. | — |

## Open questions

None.

## Not to do

- A dependency audit as a step of CI (Q3, and Q7 of `docs/discussions/2026-12-26-review-followups-run-2.md`).
- A rehearsal of `publish`: it needs a real pull request, and a dry run pushes nothing (Q1).
- A place in the repository for the helper scripts of the rehearsal by hand (Q1).
- A change of any role guide, of `pretest`, or of the ruleset of `main`.
- A test of the new error text over HTTP: one handler serves both transports (E731).
- A change in the wording of any message of the server (E731).
- A pointer to the release skill in `AGENTS.md`: Q2 names `CLAUDE.md`.
- A write to the tracker. The human asked for none; the two issues stay as they are.

## Seen on the way

Not part of the cut; each is the human's to take up or to leave.

1. A dry run could be made unable to push at all: its checkout could take the job's own token, which may only
   read the contents of the repository (`.github/workflows/release.yml:44-46`), in place of the release token
   (`:84`). Today, and after E732, that a dry run pushes nothing rests on the script and on the test of the
   workflow. Not cut: Q1 did not ask for it, and the guide's sentence on a missing secret would change with it
   (release guide `:55`).
2. The procedure by hand is numbered 1, 3 to 13 and 17 (release skill `:33-49`). It is moved as it is, numbers
   included, because the release guide and the table of stops refer to them.
3. `tw_detect_drift` names six tasks that the task list holds as complete and the handoff does not: T-REL4-02,
   T-E421-01, T-E421-02 and T-RELCD8-01 to T-RELCD8-03. Earlier records name the same six; nothing here touches
   them.
4. The copies of the helper files of the rehearsal of 6.4.0 lie in the primary checkout, outside git. Once E732 is
   merged nothing needs them; removing them is the human's.
5. The line of the release skill in a session's list of skills changes with its description: it no longer says
   "Use when releasing this repository by hand".

## Settled while cutting

Decided by spec-workshop while the tickets and the texts were written, inside the rulings above. None of them was
a question of its own; the human sees this list, and the five texts whole, before the approval.

The cut:

1. Three tickets in one wave. Q1 and Q2 go into one ticket, E732: four of the five texts of Q2 describe the dry
   run of Q1. Cut in two, either the release guide is wrong between the two merges, or
   the first ticket rewrites by hand five passages of a file that the second then replaces whole. The three
   tickets share no file.
2. E731 is the ticket for issue #539. It needed no ruling: the handler answers with the message, as two other
   places of the same code do (*Survey*, *A thrown tool error*).

The dry run (E732, Q1):

3. `release.mjs` gets one switch, `--no-push`, for `prepare` alone: everything up to and including the release
   commit, then the end. The suite on the release commit is a step of the workflow, `npm test`, not a step of the
   script. So no exit class is added and none changes its phases: `TEST_FAILED` stays a class of `start` alone,
   which a test pins (`test/e405-release-docs.test.mjs:10-14`). The step unsets the four `AGC_` variables of the run
   before `npm test`, so that the suite runs as it does inside `start`, which takes them out
   (`release.mjs:110-117`), and as CI runs it; and it has no `env` key, so no token reaches it. (Changed after the
   ticket review, A2: the first cut ran plain `npm test`, with which a test writes into the stop file of the
   run.)
4. The step `Start (dry run)` goes. A dry run runs the real `start`, which makes the same checks before it changes
   anything (`release.mjs:1154-1159`), so a second step for them would run them twice.
5. `--no-push` together with `--dry-run` is refused: the first carries out, the second does not.
6. `prepare` without the switch, after a rehearsal in the same checkout, pushes the commit the rehearsal made. That
   is what `prepare` does today when it finds the release commit (`release.mjs:543`, `:696`); a runner never does
   it, because the two `Prepare` steps exclude each other.
7. A dry run now takes about seven minutes, an estimate from the steps of the real run of 6.4.0 (`Start` 3 min
   05 s, `Prepare` 6 s) and the suite once more; and it waits for the CI run of the newest commit of `main` as a
   real run does, at most 900 seconds (`.github/workflows/release.yml:57`).

The check of the entry (E732, Q2):

8. A new script, `check-entry.mjs`, beside `release.mjs`, with four options: `--tickets`, `--file` for a draft,
   `--also` for a path that no commit holds yet, `--has` for a text the entry has to hold. It uses the release
   script's own three functions, so a draft is judged as `prepare` will judge the entry.
9. The files a citation may name are those of the range since the last tag, and the paths given with `--also`.
   Files with an uncommitted change do not count: an untracked draft would then pass as a cited path, and the
   release, on a runner, would stop at it. What the release itself changes (the version files, the stamps) does not
   count either, so the check is the stricter of the two.
10. The entry names its tickets and no other. The gate of 6.4.0 asked for it, and the entries of the last four
    releases hold it (*Trial*).

The texts (E732, Q2). Where they go beyond the wording of Q2:

11. The release guide changes in three more ways than Q1 asks: where it named the release skill as the procedure
    by hand it names the new file (eight lines), its first paragraph names the two new guides, and it gets one
    line of contents, because it has more than 100 lines. Its heading `## Manual fallback` stays: a stop line of
    `gh-compat.mjs` names it (`:27`).
12. The procedure by hand is lines 7 to 91 of today's release skill, unchanged, under a new title and one paragraph
    that says what the file is and why its numbers have gaps. With this the form of the skill is settled, which Q5
    of `docs/discussions/2026-12-27-project-skills-cleanup.md` left to this run: the first heading, that of a role
    which no longer exists, goes; `## Persona` stays, inside the procedure by hand, because Q2 moves that text word
    for word; and the skill gets no `disable-model-invocation`, because a session has to see it in its list of
    skills.
13. The pointer in `CLAUDE.md` is a section of its own, a heading and one line, between *Architecture map* and
    *Pre-Flight Protocol*. There it moves no line that the architecture map cites (`docs/agent-map.md:178`, `:220`,
    `:221`); a line under *Dev workflow* would move all three, and E733 owns the map in the same wave.
14. The template of the gate's spec is the spec of 6.4.0 with placeholders, with four changes: AC1 selects the
    rows that begin with the pre-mark, so that it needs no list of rows to leave out; AC2 also proves that no
    ticket waits at `stopped — awaiting manual verification`; AC7 asks of the dry run what Q1 makes of it; AC8 is
    one call of `check-entry.mjs`. (The proof in AC2 was added after the ticket review, A3: the preparation of
    6.4.0 looked for such a ticket by hand, and the script's own dry run stops at the missing entry before it
    looks, `release.mjs:1072`, `:1075`.)
15. The preparation has no rehearsal by hand (Q1). It keeps the reading of the entry against the code by a
    subagent, which found eleven points for 6.4.0, each of them right, and which no command replaces.
16. The new texts say "the human", the word of the two files that stay.
17. The form of the skill is the one that `docs/discussions/2026-12-27-role-guides-of-this-repository.md` took from
    the format documents on 2026-12-27 (`:150-168`); they were not fetched again. No guidance from outside went
    into the texts: every rule in them is this repository's own procedure, taken from the release script, the
    workflow and the gates of the last releases.

The checks of CI (E733, Q3):

18. The check of the built output is a script of its own, `scripts/check-dist.mjs`, run as `npm run check:dist`. It
    builds nothing: CI has built by then (`.github/workflows/ci.yml:30-31`). A built file whose source is gone is
    found by its name, since the build never removes one.
19. The two steps stand between `Check agent map` and `Check no comments`, with the condition of the checks around
    them. Two tests pin the first as the step after the scenario check and the second as the last step
    (`test/e558-wiring.test.mjs:26-30`, `:42-46`), and finished tickets name those tests by their titles.
20. `check:dist` is the last entry of the scripts in `package.json`, and the two lines of the architecture map are
    reworded without a line more or less and with the same citations of `package.json` and the CI workflow: so no
    cited line moves and the citation check of the builder's guide passes.

## The final texts

The folder `docs/discussions/2026-12-28-release-preparation-ci-checks-and-tool-error-text/` holds the five texts
of Q2. E732 copies them byte for byte.

| file in the folder | becomes, under `.claude/skills/agc-release-engineer/` |
|---|---|
| `agc-release-engineer.md` | `SKILL.md` |
| `preparing-a-release.md` | `references/preparing-a-release.md` |
| `release-gate-spec.md` | `references/release-gate-spec.md` |
| `manual-fallback.md` | `references/manual-fallback.md` |
| `release-cd.md` | `references/release-cd.md` |

## Tickets

- E731 — A tool call that ends in a thrown error is answered with the message of the error alone, and the server
  writes the stack to its standard error (`docs/tickets/E731.md`; 4 scenarios). Issue #539.
- E732 — The dry run of the release workflow rehearses the release up to its push, and the release skill tells how
  this repository releases, from the preparation on (`docs/tickets/E732.md`; 13 scenarios). Issue #535; rulings Q1
  and Q2.
- E733 — CI fails when the built output that git tracks is not the output of a build, and when a table in a
  tracked document is malformed (`docs/tickets/E733.md`; 8 scenarios). Issue #535; ruling Q3.

## Waves

The three tickets share no file and none uses what another adds, so they run in one wave. Run time: about an hour
and a half, an estimate from the runs before, in which a ticket that ran alone took about 75 minutes from its
dispatch to its merge; it was not measured for these tickets.

| wave | ticket | depends on |
|---|---|---|
| 1 | E731 | — |
| 1 | E732 | — |
| 1 | E733 | — |

## Review

2026-12-28, ticket-reviewer as a subagent, in the full steps, 2 rounds, 7 challenges (none blocking, 7 advice).
Both rounds replied `close`; E731, E732 and three of the texts changed after the first reply, so they were sent
again. None was a challenge to a ruling, and no ruling changed; spec-workshop checked each point by a run of its
own before the change.

- A1, advice, closed by a change: not every stack line holds the path of the install directory; the last is a
  line of Node itself. The record and E731 now say so.
- A2, advice, closed by a change of the design, further than advised: the step `Test the release commit` would have
  run the suite with the `AGC_` variables of the run, which `start` takes out for its own suite, and a test then
  writes into the stop file of the run. The reviewer advised a sentence for qa-engineer; the step now unsets the
  four variables (E732 section 1 and S2; the release guide; point 3).
- A3, advice, closed by a change: nothing before the gate looked for a ticket at
  `stopped — awaiting manual verification`, which the preparation of 6.4.0 did by hand. AC2 of the template now
  proves it, and the preparation says where the check is (point 14).
- A4 and A5, advice, closed by changes to E732: the title of `AC-W6` may change with its rule, and the sentence
  on the thirteen step names is reworded.
- A6, advice, left as it is: the new proof of AC2 reads the line of the status as it is written, and the script
  the parsed value. They differ for a status in quotes, which the proof misses, and for a status with more text
  after it, which the proof names and the script lets pass. None of the 218 ticket files has either form, and
  the dry run of the workflow still stops on the first.
- A7, advice, closed in the record: the third full run had the step without `env -u`; *Trial* says so and gives
  the run with the final command.
- The reviewer read both issues, the record, the tickets and the texts, ran the two checkers and the table check,
  built the workflow of E732 in a scratch clone and ran its four test files (the three failures the ticket names),
  ran six release test files with and without the `env -u` prefix (179 pass each way; the stop file stays empty
  only with it), tried the proof of AC2 on five forms of the status, ran the proofs of AC1 to AC4 with the numbers
  of 6.4.0, and compared the procedure by hand with lines 7 to 91 of today's skill. It did not run the whole
  suite, ran nothing on Linux or on a runner of GitHub, and judged `--no-push`, `check-entry.mjs` and
  `check-dist.mjs`, which do not exist yet, by their descriptions and the code they build on.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-28 | human | The ticket files E731, E732 and E733; the wave table (wave 1: E731, E732 and E733, no dependency); the rulings Q1–Q3, each taken as recommended, which the request for approval said and which the human confirmed as their own with this approval; the five texts in the folder beside this record; and the 20 points of *Settled while cutting*. The request showed three of the texts whole (the entry of the skill, the preparation, the template of the gate's spec), the three new lines of the procedure by hand with the statement that its other 85 lines are lines 7 to 91 of today's skill, and every changed line of the release guide. It pointed to the list of points in the record and named by themselves those that go beyond the wording of the rulings: `prepare --no-push` (point 3); a dry run of about seven minutes, an estimate (point 7), that comes after the gate's pull request (Q1); `check-entry.mjs` (points 8 to 10); the four `AGC_` variables that the last step of a dry run unsets, added after the review (point 3); the four changes of the template (point 14); the section of `CLAUDE.md` (point 13); the further changes of the release guide (point 11); the procedure by hand moved with its `## Persona` (point 12); the place of the two CI steps and `scripts/check-dist.mjs` (points 18 and 19); and the form of the skill, with no outside guidance brought in (point 17). The request also gave the cut (three tickets in one wave, about an hour and a half, and the cut in two waves that was not taken), the result of the review (*Review*), the three full runs of the suite (*Trial*), and what was not tried: `--no-push`, `check-entry.mjs` and `check-dist.mjs` do not exist yet, and the new dry run has not run on a runner of GitHub. | the human's reply "核准, 都是我裁定的" to the request for approval in this session |
