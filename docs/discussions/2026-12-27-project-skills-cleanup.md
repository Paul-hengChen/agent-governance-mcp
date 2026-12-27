# The skills of this repository: two leftovers and five sentences

Spec-workshop run, 2026-12-27.

Source: the human's request in this session. Check the skills that this repository uses for its own development
(`.claude/skills/agc-*`): whether they need improvement, whether they fit the work of developing agc, and whether
each is written in the standard form of a skill; propose improvements with a look at what the industry publishes,
with `https://github.com/GoogleChrome/modern-web-guidance` as the example. The session reported its findings in
chat first; the human then started this run and asked for the session's view of them. Line numbers are those of
`main` @ `2da6af57`.

The text proposed for `agc-research` stands in the folder beside this record,
`docs/discussions/2026-12-27-project-skills-cleanup/`. It is the text put before the human; the ticket copies it.

## Survey

### The eight skills and their use

`git ls-files .claude` lists eight skills: the five role guides that `roleGuides` in `.current/.config.json` names
(`agc-sr-engineer`, `agc-qa-engineer`, `agc-code-reviewer`, `agc-pm`, `agc-architect`), rewritten by E729 on
2026-12-27, and three that E729 left as they were (`agc-design-extract`, `agc-research`, `agc-release-engineer`;
ruling Q4 of `docs/discussions/2026-12-27-role-guides-of-this-repository.md`).

Use since 2026-12-19, counted on 2026-12-27 in the session records that Claude Code keeps on this machine for
this checkout and its lane worktrees (794 `.jsonl` files changed since that day): the number of records of a
`Skill` tool call that names the skill, found by
`grep -hoE '"name":"Skill","input":\{"skill":"agc-[a-z-]+"'` over those files, then `sort | uniq -c`. One call can
be recorded more than once, so the figures give the order of size, not a count of calls, and they cannot be
counted again on another machine. The eight of `agc-research` include the loads by research subagents of this
session.

| skill | lines (`wc -l`) | records of a call |
|---|---|---|
| `agc-code-reviewer` | 48 | 199 |
| `agc-sr-engineer` | 48 | 198 |
| `agc-qa-engineer` | 51 | 173 |
| `agc-pm` | 39 | 145 |
| `agc-research` | 34 | 8 |
| `agc-architect` | 44 | 2, both of one lane |
| `agc-design-extract` | 28 | 0 |
| `agc-release-engineer` | 91, and a reference file of 118 | 0 |

### The form of the eight against the standard

Read against the Agent Skills specification (`https://agentskills.io/specification`), the Claude Code skills page
(`https://code.claude.com/docs/en/skills`) and Anthropic's best practices for skills
(`https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices`), all fetched by subagents of
this session on 2026-12-27; this session did not open the pages itself and checked single quotations in the saved
copies.

- All eight have a front matter of `name` and `description` only, a `name` equal to the folder name and a
  description within the limit of 1,024 characters.
- The five role guides have a heading, sections and no leftover of an older text. Nothing in their form is to
  change.
- `agc-design-extract` has no heading; its body begins with an indented list item
  (`.claude/skills/agc-design-extract/SKILL.md:6`). Three `origin` markers with the version of a release stand in
  the body (`:13`, `:26`, `:28`); the server strips such markers from the texts it serves
  (`stripOriginTags`, `prompts/text-transforms.ts:8`), and the host that loads a skill does not. The description says nothing on when to use the skill and holds `<name>` (`:3`); Anthropic's
  best practices say of a description "Cannot contain XML tags".
- `agc-research` has no first-level heading and opens with `## Persona` (`.claude/skills/agc-research/SKILL.md:5`).
  Its numbered list begins at 2 (`:33`). The description holds `<topic>` (`:3`). Eight lines stress a word in
  capitals (`:9`, `:11`, `:14`, `:22`, `:27`, `:30`, `:31`, `:33`). Two time limits that nothing enforces stand at
  `:9` and `:10`.
- `agc-release-engineer` is taken up under *Seen on the way*.

### The two skills left from deleted roles

- `agc-design-extract` holds a part of the SOP of the deleted design-auditor role. The human kept it on 2026-12-17
  as a craft text of their own (`docs/discussions/2026-12-17-role-guide-design-auditor.md:155`, R11). It is in no
  record of a call since 2026-12-19, and this repository tracks no file under `design/`
  (`git ls-files design` prints nothing).
- `agc-research` holds parts of the SOP of the deleted researcher role, kept the same way
  (`docs/discussions/2026-12-17-role-guide-researcher.md:41`, R2). It tells its reader to write
  `research/<topic>.md` (`.claude/skills/agc-research/SKILL.md:13`, `:34`). The human emptied `research/` in this
  repository on 2026-12-14 (`docs/discussions/2026-12-14-specs-research-cleanup.md:45`, R4), and
  `git ls-files research` prints nothing. agc itself keeps the folder as a convention for adopters: pm reads
  research notes that the human supplies there (`content/skill-pm.md:41`).
- The host loads `agc-research` by its description. A research subagent of this session loaded it and reported
  that it wrote no `research/<topic>.md` only because its task forbade changing a file.
- The human's own private skills repository holds a tidied copy of each of the two texts, so neither is lost when
  this repository deletes the one and rewrites the other.

### Five sentences of the role guides

This session found the first four. The ticket-reviewer of this run found the fifth (*Review*).

- `.claude/skills/agc-code-reviewer/SKILL.md:13` says "Write PASS only when the third exits 0." The third command
  reports only the tests that a finished ticket names (`scripts/check-scenario-tests.mjs:139-167`); a red test
  that no ticket names fails the second command alone. The server refuses a PASS with a failed test in any case, so
  this is a matter of wording.
- `.claude/skills/agc-sr-engineer/SKILL.md:15`: in the column "you also do, in the same task" the cell begins
  "Nothing under `test/`.", which reads as "nothing to do". It means that the role changes nothing there.
- `.claude/skills/agc-pm/SKILL.md:13` and `:37` write `person` for a scenario that a person checks. The ticket
  format calls it `device-or-person` (`docs/ticket-format.md:120`, `tools/ticket-file.ts:34`); `command`, beside
  it in the same sentence, is the format's own word. No program reads the table.
- `.claude/skills/agc-qa-engineer/SKILL.md:7` says that a test uses `node:test` and `node:assert/strict` "and
  nothing else". Thirteen test files import `js-yaml`, `better-sqlite3` or `zod`
  (`grep -lE 'from "(js-yaml|better-sqlite3|zod)"|(import|require)\("(js-yaml|better-sqlite3|zod)"\)' test/*.test.mjs`),
  and no test imports another package from outside Node.js: `js-yaml` and `zod` are dependencies of the product and
  `better-sqlite3` an optional one (`package.json`).
- `.claude/skills/agc-sr-engineer/SKILL.md:13` tells its reader to remove the four old outputs of a removed or
  renamed `.ts` file "in the same commit (`git rm`)". Constitution §6 lists the only sanctioned git mutations of
  a role, `git add`, `git commit`, a fast-forward `git push`, `git stash` and `git stash pop`
  (`content/const-15-core-tail.md:12`), and the constitution ranks above a role guide. No other skill of this
  repository names `git rm` or `git mv` (`grep -n 'git rm\|git mv' .claude/skills/agc-*/SKILL.md` prints that
  line alone).

### What moves with the change

- `test/e178a-integrator-role.test.mjs:292-307` (test *AC16: the paths tracked under .claude/ are exactly this
  repository's skills*) compares `git ls-files .claude` with a list of twelve paths; `:300` names
  `.claude/skills/agc-design-extract/SKILL.md`. No other test names a `SKILL.md` of this repository by its path
  (`grep -ln 'agc-[a-z-]*/SKILL.md' test/*.test.mjs` prints that file alone). Five tests compose a role in this
  repository, and through the server they read the front matter of that role's guide
  (`test/e603-sr-engineer-core.test.mjs:134-147` and the four like it); no front matter of a role guide changes
  here, and the two skills this run deletes or rewrites are no role guides.
- `test/fixtures/e611/design-extract-body.txt` and `test/fixtures/e613/research-body.txt` hold the two bodies as
  they were when the roles were deleted. No test and no script reads them
  (`grep -rl 'design-extract-body\|research-body' test scripts tools bin .github` prints nothing). The command lines
  of four finished tickets do (E611, E613, E623, E712); no program runs the command of a finished ticket again
  (`grep -rn 'kind === "command"' tools scripts` finds one line, which looks for a shell `rm`). The other files
  under `test/fixtures/e611/` belong to `test/e611-design-file.test.mjs:18` and stay.
- Besides the two skills themselves and the test above, `git grep -l -e 'agc-design-extract' -e 'agc-research'`
  lists only history: finished tickets, discussion records, lane records under `.current/history/`, the lines of
  finished tickets in `docs/backlog.md`, the closed manifest `specs/fanout-e729.md`, and `CHANGELOG.md:686`, an
  entry of 6.0.0 which says that this repository keeps the research method as its own skill. That stays true.
  `README.md`, `CONTRIBUTING.md`, `CLAUDE.md`, `docs/agent-map.md` and the texts under `content/` and
  `templates/` name neither.
- The approved tickets that have not run, E727 and E728, name no path under `.claude/skills/` and neither the test
  nor the fixtures above (`docs/tickets/E727.md:6`, `docs/tickets/E728.md:6`).
- The five sentences change text that the human approved with E729. The command scenarios of that finished ticket
  compare each guide with its approved copy under `docs/discussions/2026-12-27-role-guides-of-this-repository/`;
  they will differ from then on, and no program runs them again.

### What this session proposed first and withdrew

- To number the steps of `agc-release-engineer` anew. The steps are 1, 3 to 13 and 17, and the two that the
  reference file cites exist (`.claude/skills/agc-release-engineer/SKILL.md:45`, `:48`;
  `references/release-cd.md:88`). The skill and its reference file cite a step by its number 15 times
  (`grep -o '[Ss]tep [0-9]' .claude/skills/agc-release-engineer/SKILL.md .claude/skills/agc-release-engineer/references/release-cd.md | wc -l`);
  new numbers would move them for no gain.
- A skill for the rules of cutting tickets here. Of the three rules that only a note of the session held, the
  check of tests that compare a whole output is in the product (`content/skill-ticket-reviewer.md:20`), and the
  other two hold for every repository that uses agc, so they belong in the product and not in a skill of this one.
- Two more steps in CI. `.github/workflows/ci.yml` and `test/e427-ci-wiring.test.mjs` are allowed paths of E727
  (`docs/tickets/E727.md:6`).

## Trial

The whole change of the ticket was made on a scratch clone of `main` @ `2da6af57`, in a temporary directory, with
`node_modules` linked to the primary checkout's as in a lane, and committed there. The clone is scratch work.

- S2–S8: each of the seven commands exits 1 on `main` and 0 on the clone, run by zsh and by bash. The sentence of
  Q9 and its command S8 were added on the clone after the first review.
- S1: in a second clone, with only the entry taken out of the list of the test,
  `node --test --test-name-pattern AC16 test/e178a-integrator-role.test.mjs` fails and names
  `.claude/skills/agc-design-extract/SKILL.md` as the path that git tracks and the list does not hold. On the first
  clone, where the removal of the skill file is committed too, the test passes.
- The state that qa-engineer hands on: the second clone with the entry taken out and the two fixtures deleted,
  committed. The full suite there: 5 476 tests, 5 475 passed, one failed, the test `AC16`. It is the only test
  for the expected-red list.
- The full suite on the clone (`npm test`, which builds and runs `check:agent-map` and `check:no-comments` first):
  5 476 tests, all passed, exit 0. The build left no difference in the tree (`git status --short` printed
  nothing).
- The second and third commands of the code-reviewer's suite on the clone, that is the suite with the reporter
  `scripts/scenario-results-node.mjs` and then `node scripts/check-scenario-tests.mjs --results <file>`: 5 476
  tests passed, and the checker prints `ok — 793 named test(s) in 205 done ticket(s) passed`. The seven finished
  tickets that name the test `AC16` are among them (*Settled while cutting*, 7).
- With the sentence of Q9 applied on the clone as well, the three commands of the code-reviewer's suite ran again
  (`npm run pretest`, the suite with the reporter, the checker): each exits 0, 5 476 tests passed, and the checker
  prints the same line.
- With the record, the ticket and the backlog line committed in the clone, `npm run check:md-tables`,
  `npm run check:tickets` (215 files, 0 problems), `npm run check:bookkeeping`, `npm run check:agent-map`,
  `npm run check:no-comments` and `npm audit --audit-level=high` exit 0, and so does
  `node scripts/check-doc-reads.mjs test/e178a-integrator-role.test.mjs`.
- With the ticket set to `done` in a copy and the results of that test file recorded by
  `scripts/scenario-results-node.mjs`, `node scripts/check-scenario-tests.mjs --results <file> --tickets <copy>`
  prints `ok — 1 named test(s) in 1 done ticket(s) passed`: the title in S1 is the title of the test.
- `node scripts/check-tickets.mjs docs/tickets/E730.md` reports 7 scenarios and 0 problems.
  `node scripts/fanout.mjs validate` and `node scripts/fanout.mjs waves` exit 0 on a trial manifest of one lane,
  which is scratch work and is not committed.

Not tried: a lane, and whether a session researches differently with the new `agc-research`. No evaluation was
run.

## Rulings

Q-numbered rows are rulings made in this session. Each was put with a recommendation; the human answered "Q1-Q4
照建議" to the first batch, "Q5-Q8 都照建議" to the second, and "q9 照建議" to the question that the review of
the ticket raised.

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-27 | Is the scope of this run one ticket, the clean-up, with the preparation of a release left for a run of its own and the rest left alone? | Yes. The ticket holds the two skills left from deleted roles and the four sentences of the role guides. Whether it touches `agc-release-engineer` is asked apart. | — |
| Q2 | 2026-12-27 | Is `agc-design-extract` deleted from this repository? | Yes, with `test/fixtures/e611/design-extract-body.txt`, which nothing reads. | `2026-12-17-role-guide-design-auditor.md` R11 (the text is no longer kept in this repository) |
| Q3 | 2026-12-27 | Is `agc-research` rewritten as the way research is done in this repository? | Yes, in about 30 lines; the human sees the whole text before approving. | `2026-12-17-role-guide-researcher.md` R2 (the kept text is replaced) |
| Q4 | 2026-12-27 | Does "nothing else" in the qa-engineer guide shut out other test frameworks and assertion libraries only, so that a test may import a package the product depends on? | Yes. The sentence is rewritten to say so. | — |
| Q5 | 2026-12-27 | Does this ticket leave `agc-release-engineer` as it is, its form to be settled in the run on the preparation of a release? | Yes. No `disable-model-invocation`, no table of contents and no new heading in this ticket. With that field a skill leaves the list a session sees (the Claude Code skills page says "Description not in context"), and the guide on how a release is made stands nowhere but in the folder of this skill (*Seen on the way*, 2). | — |
| Q6 | 2026-12-27 | Is the text shown to the human in this session the new `agc-research`? | Yes: the file `agc-research.md` in the folder beside this record, shown in full before the ruling. It keeps the three tiers of sources, three sources from two tiers under a recommendation, the `(stale)` mark after 18 months, the shallow default and the word of the person before a deep run. It adds where findings go, the form of a finding and the check of quotations before a report. It drops the persona, the capitals, the two time limits, the cost figures without a date and `research/<topic>.md`. | — |
| Q7 | 2026-12-27 | Is `test/fixtures/e613/research-body.txt` deleted in the same ticket? | Yes. Nothing reads it, and after the rewrite it matches no file. | — |
| Q8 | 2026-12-27 | Are the four sentences changed as the table put before the human says? | Yes. code-reviewer: "Write PASS only when all three exit 0." sr-engineer: "Change nothing under `test/`." pm, twice: `device-or-person` for `person`. qa-engineer: "and no other test framework or assertion library. A test may import a package that the product itself depends on." for "and nothing else." | — |
| Q9 | 2026-12-27 | Does this ticket also change the sentence of the sr-engineer guide that names `git rm`, which the ticket-reviewer found? | Yes. In the row `a .ts file`, "in the same commit (`git rm`)" becomes "in the same commit (delete the files, then `git add` their paths)". Constitution §6 lists the git mutations of a role without `git rm`, and the two ways end in the same state. Whether agc grants `git rm` and `git mv` is left to a run on the product (*Seen on the way*, 9). | — |

## Not to do

- A change to the form or the contents of the five role guides beyond the sentences of Q8 and Q9.
- A check that reads the guides and compares the paths, commands and versions they name with the code. The guides
  are one day old and no fact in them has gone stale; it can be taken up when one does.
- The two steps that CI lacks (the tables of the documents; `dist/` equal to a build). They wait for E727, which
  owns the workflow file.
- A skill of this repository for the rules of a ticket cut.
- A measurement of what the guides change. The next lanes show it at no cost: what their reviews send back can be
  set against *What reviews sent back* in `docs/discussions/2026-12-27-role-guides-of-this-repository.md`.

## Seen on the way

Nobody ruled on these. Each is a matter for a run of its own.

1. The preparation of a release has no home in the repository. Each release this session rebuilt it from a note of
   its own and from old session records: the checks before the brief, a rehearsal of the bump in a scratch clone,
   the change log entry with its citation check, the brief for the gate. A dry run records the steps that would
   change a file and does not carry them out
   (`.claude/skills/agc-release-engineer/scripts/release.mjs:141-144`), and the workflow's dry run is `start
   --dry-run` alone (`.github/workflows/release.yml:99-105`), so the bumped tree is built and tested nowhere before
   the real run. Two ways are open: a skill that holds the procedure with its helper scripts and a template of the
   gate's spec, or a release script whose dry run builds and tests the bumped tree. The second touches
   `.github/workflows/release.yml`, an allowed path of E727.
2. `agc-release-engineer` is the manual fallback of the release workflow and is in no record of a call since
   2026-12-19, while five versions were released by the workflow
   (`git for-each-ref --format='%(creatordate:short) %(refname:short)' refs/tags` shows v6.0.0 to v6.3.0 between
   2026-12-21 and 2026-12-27). Its first heading and its `## Persona` are those of the deleted role's SOP (`:5`,
   `:7`), and its reference file of 118 lines has no table of contents. Neither `CLAUDE.md`, `CONTRIBUTING.md` nor
   `README.md` names the skill or its reference file
   (`grep -c 'agc-release-engineer\|release-cd' CLAUDE.md CONTRIBUTING.md README.md` prints 0 for each), so a
   session learns that a release guide exists from the skill's entry in its list of skills.
3. At the cut nothing checks two rules: that a scenario about the text of a document is verified by a command
   (the rule is `docs/ticket-format.md:127`, and the checker of tickets does not look for it), and that a case
   which the Context of a ticket decides has a scenario of its own (not among the eight checks of
   `content/skill-ticket-reviewer.md:18-25`).
4. The rule of the qa-engineer guide that a test starts a child with `process.execPath`
   (`.claude/skills/agc-qa-engineer/SKILL.md:14`) is checked by no program; 13 test files start a bare `node`
   (`grep -lE "(spawnSync|spawn|execFileSync|execFile)\(\s*[\"']node[\"']" test/*.test.mjs`).
5. Five facts in the guides carry a date typed by hand, `2026-12`, and nothing reads them again
   (`grep -n '2026-12' .claude/skills/agc-*/SKILL.md`: `agc-sr-engineer` `:17`, `:24`, `:25`; `agc-qa-engineer`
   `:15`; `agc-architect` `:35`).
6. The guides say that code for another major of the MCP SDK is a ticket of its own
   (`.claude/skills/agc-sr-engineer/SKILL.md:24`); no such ticket exists. As fetched by a subagent on 2026-12-27,
   the SDK's README says that 1.x gets fixes "for at least six months after the v2 release (2026-07-27)".
7. Node.js 20 reached its end of life on 2026-04-30 (the Node.js release schedule, fetched by a subagent on
   2026-12-27); `package.json` allows it and CI runs it.
8. `test/eval/run-eval.mjs:12-17` names four model ids of an older generation. Whether they still answer is
   unverified.
9. The sr-engineer guide tells its reader to remove the outputs of a removed `.ts` file with `git rm`
   (`.claude/skills/agc-sr-engineer/SKILL.md:13`). The served texts name neither `git rm` nor `git mv`
   (`grep -n 'git rm\|git mv' content/*.md` prints nothing), and Constitution §6 lists the only sanctioned git
   mutations without them. Roles of lanes ran them all the same. Since 2026-12-19 the session records of this
   machine hold a shell command with `git rm` or `git mv` in the sessions of eleven lanes, the lane of E729 among
   them, where a fixture was deleted that way (`grep -cE '"command":"[^"]{0,200}git (rm|mv) '` over the records:
   24 lines in sessions of lanes and 8 in sessions of the primary checkout; one call can be recorded more than
   once). No gate reads a git command. The ticket-reviewer of this run found the sentence of the guide, and Q9
   changes it. Whether agc grants the two commands is a question about the product
   and stays open.

## Settled while cutting

Facts fixed while the ticket was written. None is a ruling; each follows from a ruling above or from a rule that is
already in force.

1. One ticket. It names nine files, six of them `SKILL.md` files and three under `test/`, and one lane does it
   in a few tasks within the `task_size` budget.
2. The three files under `test/` are qa-engineer's, the two fixtures included: the sr-engineer guide of this
   repository changes nothing under `test/`. The six `SKILL.md` files are documents, and sr-engineer builds them.
3. The test `AC16` is the verification of the deletion of the skill (S1). With its entry taken out, the test is red
   until the removal of the skill file is staged, so it goes on the expected-red list; *Trial* shows both states.
   The test reads `git ls-files .claude`, which lists the index (`test/e178a-integrator-role.test.mjs:295`). Tried
   in a third scratch clone: twelve paths are listed after the file is deleted from the working tree, eleven after
   `git add` of its path.
4. A scenario on the text of a `SKILL.md` is verified by a command: a `SKILL.md` under `.claude/skills/` is a
   tracked `.md` outside `content/` and `templates/`, which the ticket format calls a document
   (`docs/ticket-format.md:127-134`), and a test never reads one.
5. The research skill changes as a whole, so S3 compares it with the approved text, as E729 did for the five
   guides. The four guides change in single sentences, so S4–S8 look for the new words and for the absence of the
   old ones and compare no whole file: a scenario states the change only (`docs/ticket-format.md:136-142`).
6. A role deletes a file from the working tree and stages the removal with `git add <its path>`. Tried in a
   scratch clone with git 2.54.0: after the file is removed and `git add test/fixtures/e613/research-body.txt` is
   run, `git status --short` prints `D  test/fixtures/e613/research-body.txt`. When the folder of the file is gone
   too, git prints `warning: could not open directory` and stages the removal all the same. `git rm` is not among
   the git operations of Constitution §6 (*Seen on the way*, 9).
7. The command lines of five finished tickets fail once this ticket is done, if a person runs them again: those of
   E611, E613, E623 and E712 that read one of the two fixtures or look for words of the two old texts, and S1–S4
   of E729, which compare four guides with their text of 2026-12-27. The ticket leaves those files alone. A finished
   ticket records what was verified on its day, and no program runs such a command again (*What moves with the
   change*). The texts of E729 in the folder beside its record stay as approved. Seven finished tickets name the
   test `AC16` in a verification line (E603, E605, E606, E607, E609, E611, E614), and the `Then` line above it
   lists the paths under `.claude/` as they were on the day of that ticket, `agc-design-extract` among them in
   E611 and E614. Those lines stay too: the title of the test does not change, so the checker of scenario tests
   still finds it.
8. "A package that the product itself depends on" in the new sentence of the qa-engineer guide covers the
   `dependencies` and the `optionalDependencies` of `package.json`. The three packages that tests import today
   are among them (`js-yaml`, `zod`; `better-sqlite3`), and no test imports any other package from outside
   Node.js.
9. No line is added to the rulings index of `docs/agent-map.md`. The rulings change no artifact, role, gate or
   process of agc. The index does not list the rulings that kept the two texts, and its line on research (a role
   guide for research is the user's own skill, R1 of `2026-12-17-role-guide-researcher.md`) still holds:
   `agc-research` is no role guide and is not in `roleGuides`.
10. Each statement of the new `agc-research` was checked against this repository before it was shown: that
    spec-workshop sends a lookup to a subagent (`content/skill-spec-workshop.md:19-20`), that ticket-reviewer opens
    every `file:line` and runs every command again (`content/skill-ticket-reviewer.md:18`), that a current-state
    claim carries a `file:line` or a command or is labelled unverified (`content/skill-spec-workshop.md:20`), and
    that this repository tracks no research report (`git ls-files research` prints nothing). The tiers, the three
    sources from two tiers, the 18 and the 12 months, the shallow default and the word of the person before a deep
    run are those of the old text (`.claude/skills/agc-research/SKILL.md:9-11`, `:21-31`, `:33`).
11. The new text has 41 lines, the front matter and the blank lines counted, against the "about 30" of Q3. The
    human saw the whole text before ruling Q6.

## Tickets

- E730 — The design-extraction skill and two unread fixtures are deleted, the research skill holds this
  repository's own method, and five sentences of the role guides are corrected (`docs/tickets/E730.md`; 8
  scenarios: one verified by a named test, seven by command). Q2 lands in S1 and S2, Q7 in S2, Q3 and Q6 in S3, Q4
  and Q8 in S4–S7, Q9 in S8. Q1 and Q5 need no scenario: the first is the scope of this run, the second leaves a skill as it
  is.

## Waves

One ticket, one lane. Its files are six `SKILL.md` files, one test file and two fixtures; no other approved ticket
names one of them (E727 and E728 were compared, *What moves with the change*).

| wave | ticket | depends on |
|---|---|---|
| 1 | E730 | — |

## Review

2026-12-27, ticket-reviewer as a subagent, in the full steps, 3 rounds, 6 challenges (none blocking, 6 advice),
all closed. The first and the second round each replied `close` with three points of advice. The record and the
ticket changed after each of the two replies, so they were sent again; the third round read the changed places and
replied `close` with nothing open. None of the six points was a challenge to a ruling, and no ruling changed; the
second point became a question to the human, ruled as Q9. Each point was checked by spec-workshop before the
change.

- A1, closed by a change: the test `AC16` reads the index, so it turns green when the removal of the skill file is
  staged and not when the file is deleted. The ticket's notes for the roles and point 3 of *Settled while cutting*
  say so now.
- A2, closed by the ruling Q9: the sr-engineer guide names `git rm`, which Constitution §6 does not list. The
  ticket gained a row of its table and the scenario S8.
- A3, closed by a change: finished tickets name the test `AC16` and list the paths of their own day (point 7 of
  *Settled while cutting*).
- A4, closed by a change: the record cited this section before it existed.
- A5, closed by a change: point 9 of *Seen on the way* gave 55 records for `git rm` and `git mv`. That figure
  counted matches, not lines, and some of them were in sessions of the primary checkout. The point now gives the
  lines by kind of session.
- A6, closed by a change: the title of the ticket, its Context and the backlog row said of all five sentences that
  they "say something other than what they mean". The fifth means what it says and is corrected for another
  reason. The three places say "are corrected" now, and the Context names the reason.
- The reviewer opened the cited lines, ran the greps and the counts again, ran the commands of S2–S8 on `main` and
  on the clone with bash and with zsh, ran the checkers and looked up four quotations in the saved pages. It read
  the logs of the suite and did not run the suite, and it did not repeat `npm audit` or the run of the scenario
  checker with the ticket set to `done`. Those runs are this session's (*Trial*).

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-27 | human | The ticket file E730 with its 8 scenarios and the wave table (wave 1: E730, no dependency), as the request for approval showed them; and the rulings Q1–Q9, each taken as recommended, which the request said and which the human confirmed as their own with this approval. The text of `agc-research` in the folder beside this record was shown to the human in full before the ruling Q6. The request also named: the results of the trial and of the review (*Trial*, *Review*); that the ticket touches neither `agc-release-engineer`, `agc-architect`, `content/` nor a file of E727 or E728; that the command lines of five finished tickets fail if a person runs them again (*Settled while cutting*, 7); that the question whether agc grants `git rm` and `git mv` stays open (*Seen on the way*, 9); and that neither a lane nor an evaluation of the new `agc-research` was tried. | the human's reply "核准, 都是我的裁決" to the request for approval in this session |
