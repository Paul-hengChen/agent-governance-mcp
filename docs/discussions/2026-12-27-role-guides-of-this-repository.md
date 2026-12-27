# The role guides of this repository hold this repository's own rules

Spec-workshop run, 2026-12-27.

Source: the human's requests in this session. The role guides of this repository do not fit the work of developing
agc itself; write guides that do, from the purpose, the architecture and the SOPs of this repository, and with the
tickets E727 and E728 in view, whose run waits for them (B1). Write them in the standard form of a skill, consult
what the industry publishes for a role or a technology, and bring it in (B2). Line numbers are those of `main` @
`cfb5cf68`.

The text of the five guides stands in the folder beside this record,
`docs/discussions/2026-12-27-role-guides-of-this-repository/`, one file a guide. It is the text put before the
human for approval; the ticket copies it.

## Survey

### What a role guide is

- agc serves five roles as a core SOP plus the workspace's own role guide, a `SKILL.md` named in `roleGuides`
  (`docs/agent-map.md:247-251`; `ROLE_GUIDE_REGISTRY`, `prompts/role-guide.ts:14`). On a conflict the core wins.
  Under Claude Code the host loads a guide in `.claude/skills/<dir>/SKILL.md` through the Skill tool.
- A guide is meant for a repository's own craft: its stack, conventions and checks (`docs/install.md:506`).
- Each core SOP has one step that runs the checks the guide lists: sr-engineer step 5
  (`content/skill-sr-engineer.md:21`), qa-engineer step 5 (`content/skill-qa-engineer.md:42`), code-reviewer step 4
  (`content/skill-code-reviewer.md:68`), pm step 6 (`content/skill-pm.md:45`), architect step 5
  (`content/skill-architect.md:32`). The pm and architect schemas let a guide add sections
  (`content/skill-pm.md:14`, `content/skill-architect.md:10`).
- This repository names five guides: `.claude/skills/agc-<role>/SKILL.md` for sr-engineer, qa-engineer,
  code-reviewer, pm and architect (`.current/.config.json`, `roleGuides`).
- The server warns when a guide's body holds `tw_update_state(` (`prompts/role-guide.ts:35-36`, `:117`).

### What the five guides hold today

They are the passages the 6.0.0 split classed as craft and moved out of the general SOPs, word for word
(`docs/discussions/2026-12-16-role-guide-pm.md:113` and the records of the other roles of that day).

| guide | bytes | holds |
|---|---|---|
| sr-engineer | 7 776 | a persona; seven passages of checks for a feature with a design file; a type-check line for three languages; a security checklist of three general points |
| qa-engineer | 3 096 | a persona; "tests verify intent"; general security smoke cases; the resident-test hygiene rule; CI runnability for three runners; six fields of a visual harness |
| code-reviewer | 753 | a persona; a recommendation to judge on another model; a line coverage figure of 80% |
| pm | 1 686 | a persona; three spec sections (problem statement, user stories, out of scope); an example spec |
| architect | 2 129 | a persona; two blueprint sections (sequence diagram, decision records); a reachability self-check for visual baselines; an example |

- This repository has no design file: `git ls-files design` lists nothing, and no ticket of the 213 under
  `docs/tickets/` has a `design` field that names a file (`grep -l '^design: *design/' docs/tickets/*.md`).
- It has no coverage tool: the development dependencies are the compiler, `tsx`, three type packages and one SDK
  (`package.json`).
- The old code-reviewer guide advises a judge on another model than the builder's. agc's own model hint is the same
  for both roles (`content/skill-sr-engineer.md:2`, `content/skill-code-reviewer.md:2`).
- The persona of each role says again what its core SOP rules: building to the tests and never editing them
  (`content/skill-sr-engineer.md:17`), the clarification and task-size gates (`content/skill-sr-engineer.md:10-11`),
  test author and never judge (`content/skill-qa-engineer.md:10-11`), clean context
  (`content/skill-code-reviewer.md:11`), the ambiguity gate (`content/skill-pm.md:44`), the open-questions gate
  (`content/skill-architect.md:33`). The subagent definitions name the role as well
  (`templates/claude-code-agents/code-reviewer.md:4`, `templates/claude-code-agents/qa-engineer.md:4`). What is left
  of a persona is a title.
- With a ticket file, pm's three sections say the ticket again: the spec of lane e726 opened with a problem
  statement and user stories that restate the ticket's Context, and its out-of-scope list restates the lane row.
  Without a ticket file they carry what nothing else does: the spec of the release gate `release-cd-v6.3.0` kept
  the base commit, the human's rulings and the exclusions there. Both specs were read from the history of `main`.
- A text search of the session transcripts on the human's machine since 2026-12-19 finds the skill call of the
  architect guide 3 times and those of the other four between 231 and 298 times each. One call can be recorded
  more than once, so the figures give the proportion only.

### How a standing rule reaches a role today

- The integrator starts each manifest from the latest one (`content/skill-integrator.md:79`). Each of the last 13
  manifests has a section of notes for the lane's pm, 1.4 to 2.9 KB, and the same standing rules are in it every
  time: no comment in code or tests (10 of 13), no amended commit (12), trial edits by `agc trial` (13), no absolute
  path in an evidence file (13), the `covers:` line and the lane-status check (13), a build task for every scenario
  (13). The manifests were read from the history of `main`; the newest is `specs/fanout-e723-e726.md:43-55`.
- pm copies the notes into the spec, and the coordinator types them into each brief. Whether a rule arrives
  depends on that. In the 48 briefs of the lanes e718 to e726:

| rule in the brief | qa-engineer (of 13) | sr-engineer (of 13) | code-reviewer (of 13) |
|---|---|---|---|
| the full suite under the test lock | 12 | 7 | 0 |
| no `npm ci`, no `npm install` in a lane | 5 | 4 | 5 |
| no comments | 13 | 7 | 1 |
| `npm audit` | 0 | 8 | 2 |
| `npm run check:md-tables` | 0 | 1 | 0 |
| the fan-out scope check | 0 | 3 | 5 |
| the `covers:` line holds ids only | 0 | 0 | 13 |

- Every role subagent loads its guide; few read the lane addendum. Of the 23 role subagents of the lanes e722,
  e723, e725 and e726, 23 invoked their `agc-<role>` skill and 3 read `docs/lane-protocol-addendum.md`. The seven of
  lane e726 all had `CLAUDE.md` in their context.
- The addendum holds one rule for a role and not for the lane: the three commands a code-reviewer runs before PASS
  (`docs/lane-protocol-addendum.md:24`).

### What reviews sent back

The review reports added to the history of the repository since 2026-12-01 hold 16 different lines that open with
`required —` (`git log --all --since=2026-12-01 --diff-filter=AM -p --format= -- 'review_reports/*.md'`, the lines
that begin `+required — `). 12 are test defects, and they share one shape: with a line of the product taken out,
every test still passed.

| kind | where it was found |
|---|---|
| the ticket's Context or existing code decides a case and no scenario states it | E722 (a settings key longer than 64 characters), E719 (the forms of an ack's `re:`) |
| a condition has no case in which it alone is false | E719 (several new messages in one reading; only a proposal's topic counts) |
| "nothing is written" checked on the lines that hold a keyword | E722 S9, S10 |
| "one line" counted as calls of the stand-in | E726 S20 |
| two failures the ticket tells apart, and a test in which the call succeeds | E726 S6 (exit 2 and exit 128) |
| a stand-in that cannot fail the way the real thing does | E726 S5, S20 |
| a state checked before an act, and no case that changes it in between | E726 S4, S5 |
| "no exception leaves", with the failure caught earlier | E726 S12 |
| a person's git setting that changes the outcome | E726 S8 (`merge.autoStash`) |

The other four: one defect of the product, one of a document, and two where a documented remedy no longer worked.

### What only a session's memory held

`package-lock.json` has to be written by npm 10: a newer npm adds fields that the npm of the Release workflow
removes, and the release stops. The workflow runs Node 22 (`.github/workflows/release.yml:89`), whose npm is 10. No
file of the repository says so (issue #511, first box). The npm on the human's machine is 12.

### Checks that no automation runs

CI builds, runs the suite, checks the scenario tests, the agent map and the comment rule
(`.github/workflows/ci.yml:27-46`). No workflow runs `npm run check:md-tables` or `npm audit`, and no test or
script was found that compares the committed `dist/` with a build. A role runs these, or nobody does.

### Tests that name the guides

- No test, script or workflow reads the body of one of the five `SKILL.md` files (searched `test/`, `scripts/`,
  `bin/`, `.github/`, `tools/`, `prompts/`).
- Five tests compose a role in this repository: the guide file must exist, the server must read its front matter
  without a warning, the served text names the skill `agc-<role>`, and the model hint stays the core's
  (`test/e603-sr-engineer-core.test.mjs:134-149`, and the tests `E605 S3`, `E606 S3`, `E607 S3`, `E609 S3`). Each
  then looks in a loop for passages of the old guide in the served text, with the message
  `the role guide body is loaded by the host, not pasted`. With new guides the loop checks nothing its message
  says; the assertion before it compares the whole served text and does.
- `test/e178a-integrator-role.test.mjs:292` lists every path tracked under `.claude/`, so a new file there needs a
  change of that test.
- Six test files read a frozen copy of the old guide text under `test/fixtures/` and assert that the copy holds a
  passage: `test/e329-integrator-sop-followups.test.mjs:80-86`, `test/e393-builder-judge-core.test.mjs:113-116`,
  `test/e434-reviewer-visual.test.mjs:309-315` and `:438`, `test/e438-origin-fenced-labels.test.mjs:72-73`,
  `test/e439-rationale-fenced-stories.test.mjs:45-57`, `test/phase-0-5-sop.test.mjs:36-54`. Such an assertion cannot
  fail, and its title or message says the passage is in this repository's guide.
- The frozen copies have a second use that stays: `test/e605-qa-engineer-core.test.mjs:27`,
  `test/e606-code-reviewer-core.test.mjs:32`, `test/e607-pm-core.test.mjs:32` and the architect test read theirs as
  the text that must not come back into the core SOP. `test/fixtures/e603/role-guide-body.txt` has no such reader:
  only five of the six files above read it (`grep -n role-guide-body test/*.test.mjs`).
- No verification line of a finished ticket names a test whose title this change touches. One names another test
  of one of the six files (`docs/tickets/E615.md:256`). No tool runs the `command` lines of a finished ticket again
  (`scripts/check-scenario-tests.mjs` reads the `test` lines only).

### The standard form of a skill

Read on 2026-12-27 by a subagent of this session, from the live pages: the Claude Code skills documentation
(`https://code.claude.com/docs/en/skills`), Anthropic's skill authoring best practices
(`https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices`) and the Agent Skills
specification (`https://agentskills.io/specification`). What bears on these guides:

- Front matter: `name` and `description` are required. `name` is the folder's name, in lower case with hyphens, at
  most 64 characters. `description` has at most 1 024 characters, is in the third person, and says what the skill
  holds and when to use it. Other keys are optional; the keys of Claude Code alone do not travel to other hosts.
- Body: under 500 lines; only what the model does not know already; what to do, in the imperative; one term for
  one thing; concrete examples; a fact that ages is marked; a list of checks with a loop of fix and run again;
  forward slashes in paths.
- Files beside `SKILL.md` (`references/`, `scripts/`) are for a skill that nears 500 lines, one level deep, each
  named with when to read it. A file that is not read costs no context.
- Before a skill is invoked only its name and description are in context; after it, the whole `SKILL.md`.
- A rule that has to hold every time belongs in automation and not in a skill's text.
- The guidance asks for an evaluation of a skill: at least three cases, compared with a run without it.

### What the owners of the stack publish

Read on 2026-12-27 by four subagents of this session, from the live pages. This session did not open the pages
itself; the quotations are as the subagents returned them.

- The example the human gave, `https://github.com/GoogleChrome/modern-web-guidance`, is for browser code and says of
  itself that it is not for back ends, scripts or tests. Its form applies: an imperative with its reason, a date or
  a version beside a fact that ages, a closing step that verifies, and nothing that a model gets right unasked (its
  makers prune such content by evaluation).
- Guidance that is written for agents and comes from the owner of the technology was found for MCP only. For the
  rest of this stack the owners' documents are written for people.

| source | what was taken from it |
|---|---|
| MCP specification, stdio transport (`https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio.md`) | a server writes only MCP messages to standard output |
| MCP specification, Streamable HTTP (`https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http.md`) | the `Origin` check and the authentication stand before every request |
| the `mcp-builder` skill of `anthropics/skills` (`https://github.com/anthropics/skills/tree/main/skills/mcp-builder`) and Anthropic's article on tools for agents (`https://www.anthropic.com/engineering/writing-tools-for-agents`) | a tool's description says what it does, what it returns and when another tool fits better; one major of the SDK in a project |
| Node.js, test runner (`https://nodejs.org/api/test.html`) | each test file is a process of its own; `after` runs when a test fails too; a test has no time limit unless it is given one; `t.waitFor` is newer than Node 20 |
| Node.js, `child_process` (`https://nodejs.org/api/child_process.html`) | a command string for a shell runs whatever the string holds |
| OWASP cheat sheets: OS Command Injection Defense, Input Validation, Secure Code Review (`https://cheatsheetseries.owasp.org/`) | a value from outside never takes the place of an option; an allow-list form and a length; a value that fails is refused, not repaired; a reviewer follows outside input to commands and paths |
| CWE-22, CWE-88, CWE-367 (`https://cwe.mitre.org/`) | a path is checked after it is joined and resolved; an argument that begins with `-` is read as an option; the lock comes before the check |
| "Software Engineering at Google", chapters 11 to 13 (`https://abseil.io/resources/swe-book/html/toc.html`) | wait by polling up to a limit, not by a fixed time; test through the public interface; a stand-in is faithful to the real thing |
| Google's engineering practices, the reviewer's guide (`https://google.github.io/eng-practices/review/reviewer/looking-for.html`) | will the test fail when the code is broken; every line a person wrote, and not generated code; the documents change with the code |
| Command Line Interface Guidelines (`https://clig.dev/`) | exit codes are mapped to the failures a caller has to tell apart; what a program reads goes to standard output; config keys are an interface |
| architecture decision records (`https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions`, `https://adr.github.io/madr/`) and "Design Docs at Google" (`https://www.industrialempathy.com/posts/design-docs-at-google/`) | a decision is recorded with its options, the reason and how it will be confirmed; a fixed list of concerns that a design answers; none is written when nothing was to choose |
| INVEST and SMART tasks (`https://xp123.com/invest-in-good-stories-and-smart-tasks/`) | the tasks add up to the whole story |
| StrykerJS (`https://stryker-mutator.io/docs/stryker-js/tap-runner/`) | the name of the reviewer's check: mutation testing |

Not taken, and why:

- From MCP: tool annotations, output schemas, limits on a result's size, the rules for sessions and tokens, and the
  version negotiation of the newest revision. The server is on version 1 of the SDK, no ticket in view touches them,
  and each is a design question for a ticket of its own.
- From Node.js and OWASP: opening a file without checking it first, a look at every regular expression, and an
  explicit environment for every child process. The code does not work that way today, no review here found a
  defect of that kind, and a rule that the code beside it breaks would be read as a task.
- A stand-in that is tested against the real thing: no test here may open an iTerm2 window or a Claude Code
  session.
- From the review guides: the order of a review, the labels of a finding and when to pass. The core SOP rules them
  (`content/skill-code-reviewer.md:31`).
- From Cucumber and DORA: how a scenario is worded and how small a task is. spec-workshop and `docs/ticket-format.md`
  own the scenarios, and the constitution sets the size of a task.
- The TypeScript handbook and Google's TypeScript style guide: the compiler runs with `strict`
  (`tsconfig.json`), and the build is the check.
- Files beside `SKILL.md`: the longest guide has 51 lines.

### This code against those rules

- Child processes: every import from `child_process` under `tools/` and `bin/` is `execFileSync` or `spawnSync`,
  with a list of arguments; no file sets `shell: true`. One script starts a shell with a string
  (`scripts/check-version.mjs:113-121`). In 53 argument lists of git calls the paths follow `--`
  (`grep -rnE '"--"(,| *\])' tools/*.ts bin/*.mjs scripts/*.mjs`, less one line that is not a call). A revision
  stands before it (`tools/lane-status.ts:482`, `tools/fanout-manifest.ts:1740`): after `--` git reads a ref as a
  path. A ref from outside is refused when it is empty, begins with `-` or holds a space
  (`tools/fanout-manifest.ts:1140`; in part `:1828` and `tools/conductor.ts:1353`). Only `git fetch` takes a
  branch after `--` (`tools/conductor.ts:319`).
- Standard output: no `.ts` file calls `console.log`. Three places write to `process.stdout`, each the entry point
  of a command (`tools/conductor.ts:1500`, `tools/lane-launch.ts:1713`, `tools/lane-status.ts:1056`); the modules
  take their `out` and `err` functions from the caller (`tools/conductor.ts:176`).
- The SDK is `@modelcontextprotocol/sdk` 1.32.1 (`package.json`: `^1.32.1`), used through its `Server` class with
  request handlers (`index.ts:4`). `package.json` allows Node 20 and later; CI runs 20 and 22
  (`.github/workflows/ci.yml:14`).
- A path is kept inside the workspace by `isInsideWorkspace` (`tools/handoff-parse.ts:62`).
- Exit codes: the checks and commands sampled exit 0 when done, 1 on a refusal or a failed check, and 2 when they
  could not run (`scripts/check-doc-reads.mjs:696-705`, `scripts/check-scenario-tests.mjs:180-186`,
  `docs/install.md:156`, `docs/unattended-mode.md:272-273`). One older command gives 2, 3 and 4 other meanings
  (`tools/merge-invariants.ts:6-12`).
- The HTTP mode checks a token and an `Origin` allow-list before `/mcp` (`transport/http.ts:57-61`, `:87`;
  `docs/http-mode.md:27-28`).
- Tests: 246 of the 483 test files register an `after` or a `t.after`; of the 180 that start a child process, 35
  name a `timeout`; two listen on a port, both on port 0 (`test/e544-port-db-missing-value.test.mjs:107`,
  `test/e708-server-introduction.test.mjs:126`). Counted by `grep -l` over `test/*.test.mjs`.
- Built output in a review: the diff of lane e726 had 551 528 bytes, 224 671 of them under `dist/`
  (`git diff 522fc78e^1...522fc78e^2`, with and without `-- dist`).

## Trial

All of it on a scratch clone of `cfb5cf68`, outside the repository.

- The first drafts of the five guides in place of the old ones: the full suite ran, 5 476 tests, all passed.
- Then every edit of the ticket: the guides as they stand beside this record, the eleven test files, the frozen
  copy without a reader removed, the two sentences of the addendum. The full suite ran again: 5 476 tests, all
  passed. `npm run check:no-comments` and `npm run check:md-tables` exited 0.
- The documents of this run alone on `cfb5cf68`, which is the state of this record's pull request: the full suite
  ran, 5 476 tests, all passed.
- Every path the guides name exists.
- The commands the guides give were run: the citation check exits 0 on `main`; `scripts/check-doc-reads.mjs` exits
  1 on a probe that reads a document, and names it; `agc trial` with one line of `dist/tools/config.js` taken out
  turns 3 of the 6 tests of `test/e722-launch-settings.test.mjs` red, and all 6 pass on the unedited tree;
  `git diff <base>...HEAD -- . ':(exclude)dist'` leaves the built output out; `agc trial` with `--append ''` in
  place of `--delete-line` runs the 6 tests in an unchanged copy, and all pass.
- `agc trial` edits a copy only by taking lines out, by one insertion and by appending. A line that holds a
  constant cannot be taken out without breaking the module, so the code-reviewer guide names the copy outside the
  worktree first and `agc trial` for the case it fits. The reviewer of lane e726 made its own copy that way.
- Each `Verification: command` of the ticket was run on `main`, where it fails, and on the scratch clone with the
  change in place, where it passes.

Not tried: whether a role behaves differently with the new guides. No evaluation was run; the first lanes that
load them show it (*Settled while cutting*, point 17).

## Rulings

B-numbered rows are the human's own decisions, recorded as given. Q-numbered rows are rulings made in this session.

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| B1 | 2026-12-27 | What is to be made? | Role guides that fit the development of this repository, written from its purpose, architecture and SOPs, with E727 and E728 in view. The run of E727 and E728 starts after the new guides are on `main`. Given by the human as the request of this session. | — |
| B2 | 2026-12-27 | In what form, and from what else? | In the standard form of a skill. Where a role or a technology has guidance that the industry publishes, consult it and bring it in; subagents may collect it. The human gave `https://github.com/GoogleChrome/modern-web-guidance` as an example of such a source. Given by the human while the ticket was being cut. | — |
| Q1 | 2026-12-27 | Does this change go through a ticket and a lane, and not through an edit by this session? | Yes. This session ends with the record and one ticket; the text of the guides stands beside the record and a lane copies it. The pull request of this record does not put the guides on `main`: a run of the ticket does, and the run of E727 and E728 comes after it. | — |
| Q2 | 2026-12-27 | Does a guide hold only what is true of this repository and is said by neither the core SOP, the constitution nor `CLAUDE.md`? | Yes: this repository's commands, the checks before a hand-off with what passes, what moves together with a change, and the kinds of defect its reviews sent back. The general text goes, each persona included; the human keeps a copy of it outside this repository. With a ticket file pm adds no section; without one it keeps a problem statement and an out-of-scope list. The human then asked what a persona is and why it goes; the answer is in *Survey* (*What the five guides hold today*) and the ruling stood. B2 came after it; how the two fit is point 4 of *Settled while cutting*. | — |
| Q3 | 2026-12-27 | Does each standing rule go once into the guide of the role that needs it, so that a manifest and a brief stop repeating it? | Yes. The lane addendum gets one sentence that says so, and the three commands before PASS move from the addendum to the code-reviewer guide, with one line left that points there. | — |
| Q4 | 2026-12-27 | Is the scope the five role guides, with the assertions on the old guide text taken out of the tests in the same ticket? | Yes, one ticket for both. The frozen copies stay for the tests that use them as text that left the core. The skills `agc-design-extract`, `agc-research` and `agc-release-engineer` and the roles that have no guide are not touched. The ruling named six test files; the cut found eleven and one frozen copy without a reader (point 15 of *Settled while cutting*). | — |

## Not to do

- The three other skills of this repository, and a guide for a role that has none (coordinator, integrator,
  conductor, spec-workshop, ticket-reviewer).
- `CLAUDE.md`: its rules for adding a tool, a prompt, a gate or a file-mode writer stay there, and the guides point
  to them.
- Any core SOP, the constitution, the integrator SOP, the general lane protocol.
- The notes of a manifest that exists. The next manifest is written after the addendum's new sentence.
- The frozen copies under `test/fixtures/` that still have a reader.
- An evaluation of the guides.
- Any change of the product to meet a rule of the industry (*Seen on the way*).
- The other boxes of issue #511. Its first box is done by the sr-engineer guide once the ticket is merged.

## Seen on the way

Not rulings and not in the ticket. Each is for the human to take up or leave.

1. A tool that throws reaches the model with the error's stack (`index.ts:135`); the pre-flight refusal is thrown
   (`guards/session.ts:83`). The MCP guidance asks for a text that says what was wrong and what to send.
2. The subagent that read the MCP pages reports a newer revision of the specification and a version 2 of the
   TypeScript SDK, with fixes for version 1 promised for at least six months after 2026-07-27. This session did not
   verify it. The server is on 1.32.1.
3. Three rules that have to hold every time rest on a role's memory: the built output equals a build, the tables
   of the documents are well-formed, the dependency audit. The skills documentation puts such a rule in automation.
4. The reviewer's hand check has a tool: StrykerJS runs `node:test` files. A new dependency is a person's decision.
5. One script starts a shell with a string (`scripts/check-version.mjs:113-121`).
6. 17 of the 483 test files take the person's git settings out of a child's environment.

## Settled while cutting

1. **Names and files.** Each guide keeps its `name` and its path, and no file is added under `.claude/`
   (*Survey*, *Tests that name the guides*). A guide stays one file: the longest has 51 lines, and the standard
   form splits a skill near 500.
2. **Where the text is.** In the folder beside this record, one file a guide, front matter included. The ticket's
   scenarios compare each guide with its file. The folder stays as part of the record.
3. **What a guide does not repeat.** `CLAUDE.md` reaches every session, role subagents included, so the guides
   name it for the registries, the gates and the four steps of a file-mode writer and do not say them again. A rule
   of the general lane protocol that the coordinator passes on (one git command a call, the ticket's id in a commit
   title) is not in a guide either.
4. **How B2 fits Q2.** A practice that the industry states enters a guide only where this code depends on it, and
   in this repository's terms: the file, the helper, the command, with the source in brackets. What a model does
   right unasked stays out, as the standard form asks, and so does what the core SOP rules. The list of what was
   taken and what was not is in *Survey* (*What the owners of the stack publish*).
5. **The form.** Front matter of two keys; a description that says what the guide holds and when to use it; rules
   in the imperative with their reason; a date beside a fact that ages (the SDK's major, the Node versions, the
   npm of the Release workflow); a closing list of checks with a loop of fix and run again.
6. **The committed tree.** Each guide makes its checks on a committed tree with no untracked file of the role's
   own, because some checks read tracked files only (`docs/lane-protocol-addendum.md:22`,
   `docs/lane-protocol.md:53`). An untracked file of another session, as the primary checkout can hold, is not the
   role's to commit.
7. **No rule on skipping.** E727 rules that its tests never skip (`docs/tickets/E727.md:140`). That is its own
   ruling. The qa-engineer guide keeps the one exception this repository has, a closed range between two fixed
   commits that is skipped with a printed reason, and adds no general rule.
8. **The reviewer's list.** The code-reviewer guide names the kinds of assertion to try, in one sentence of its
   own. It does not send the reviewer to the qa-engineer guide or to the ticket's Context: the core limits what a
   reviewer reads (`content/skill-code-reviewer.md:11`). A case that the Context decides reaches the reviewer as a
   scenario under `## Added during build`, where the test author appends it (`content/skill-qa-engineer.md:36`).
9. **Built output in a review.** The reviewer reads the names of the changed files under `dist/` and not their
   lines: check 2 of its guide proves that they equal a build, and each name has to belong to a `.ts` file of the
   diff. In lane e726 that leaves out 40% of the diff.
10. **Security.** The general checklists go. The sr-engineer and code-reviewer guides hold the rules this code
    keeps: a list of arguments for a child process, a form check on a string from outside, a path kept in its
    folder, check and act as one step. In a git call that takes paths, the paths follow `--` and a ref from
    outside is checked and stands before it; the first draft put `--` before a ref, which git reads as a path.
11. **pm without a ticket.** Only a release gate arrives so. It keeps a problem statement and an out-of-scope list;
    user stories go in both cases. The guide shows the table from scenario to tasks by an example.
12. **architect.** The role ran a few times at most, and no finding stands behind its guide: it is built from the
    rules of `CLAUDE.md` and from what the industry asks of a design. The first proposal under Q2 dropped the
    decision records. The guide now keeps them in a short form: the options, the one taken and why, and what in
    the diff shows that the build followed it; a choice that a ruling already made is cited.
13. **The addendum.** Two sentences, given in the ticket. The addendum keeps what the lane and the integrator
    need. Whether the integrator then writes shorter notes is not known until a manifest is written after it.
14. **Size.** The five guides together go from 15 440 to 25 174 bytes. One ticket's chain, with pm, qa-engineer,
    sr-engineer and code-reviewer once each, loads 21 304 bytes where it loaded 13 311. Against that stands point 9:
    224 671 bytes of built output in the one review measured.
15. **The tests.** Q4 named six test files. The cut found five more, each with a loop over passages of the old
    guide whose message stops being true, and one frozen copy that no test reads once the six are changed. All are
    in the ticket, file by file. Five titles change; no finished ticket names them.
16. **Order of the runs.** This record's ticket runs first, alone. The lanes of E727 and E728 are cut after its
    merge and so load the new guides.
17. **Evaluation.** The standard form asks for one. None was run: a case here is a whole pass of a role on a
    ticket. The lanes of E727 and E728 are the first use, and their review reports show whether the kinds of defect
    of *Survey* come back. The lane of this ticket starts with the old guides: the new text is on its branch only
    after its own build.
18. **Real tmux sessions in a test.** E727 rules that its tests open real tmux sessions, on a socket of the test's
    own, with a stand-in program (`docs/tickets/E727.md:128-134`). The qa-engineer guide forbids an iTerm2 window
    and a Claude Code session in a test and lets a ticket rule real tmux sessions in that form. The first draft
    forbade every real session and would have stopped the test author of E727.
19. **Exit codes.** A new command follows 0, 1 and 2 as the commands sampled do. An existing command keeps the
    codes it has: one gives 2, 3 and 4 other meanings (`tools/merge-invariants.ts:6-12`).
20. **A document as a test's input.** The old hygiene rule named a fan-out manifest as a real file to assert on.
    A manifest is a document, and a test never reads one (`docs/ticket-format.md:127-134`): the guide keeps the
    rule for files that are not documents and sends the test author to a stand-in file for the rest.

## The guides, rule by rule

Where each rule comes from. `doc`: a document of this repository. `relay`: a rule the manifests and briefs repeat
(*Survey*). `review`: a finding (*Survey*, *What reviews sent back*). `ticket`: E727 or E728. `issue`: #511.
`owner`: a source of *What the owners of the stack publish*, checked against *This code against those rules*.
`judgement`: this session's, with no record behind it.

| guide | rule | from |
|---|---|---|
| sr-engineer | a `.ts` file is built and committed with its outputs; the outputs of a removed file go with it; another changed `dist/` file is a stop | doc (`tsconfig.json:14-16`, `docs/lane-protocol-addendum.md:20`), relay; the review of this record (the build is `tsc`, which leaves old outputs) |
| sr-engineer | the map's line citations move last, none added or removed | relay, ticket (E728) |
| sr-engineer | goldens and size caps are test files | doc (`docs/lane-protocol-addendum.md:14-16`, `CONTRIBUTING.md:164-174`) |
| sr-engineer | a documented exit code or line changes with its document | review; owner (Google's reviewer's guide) |
| sr-engineer | the lockfile is written by npm 10 | issue |
| sr-engineer | standard output is the protocol's | owner (MCP specification) |
| sr-engineer | one major of the SDK; Node 20 | doc (`package.json`, `.github/workflows/ci.yml:14`); owner (`mcp-builder`) |
| sr-engineer | a child process gets a list of arguments; paths after `--`, a ref checked and before it | owner (Node.js, CWE-88); the code (`tools/fanout-manifest.ts:1140`, `tools/lane-status.ts:482`) |
| sr-engineer | a string from outside is checked first and never repaired | review (E726), ticket (E727, E728); owner (OWASP) |
| sr-engineer | a path stays in its folder | owner (CWE-22, CWE-88) |
| sr-engineer | check and act are one step | review (E726); owner (CWE-367) |
| sr-engineer | exit codes keep their meaning; an existing command keeps its own | owner (Command Line Interface Guidelines); the code (`tools/merge-invariants.ts:6-12`) |
| sr-engineer | `node bin/agc-init.mjs`, `agc trial`, no install in a lane | doc (`docs/lane-protocol-addendum.md:8-10`, `docs/install.md:233-247`), relay |
| sr-engineer | the seven checks | relay; doc (`CONTRIBUTING.md:26`, `docs/lane-protocol-addendum.md:28`, `:33`); ticket (E728, the citation check) |
| qa-engineer | how a test reaches the product | counted: 483 test files, 482 on `node:test`, 197 import `../dist/`; owner ("Software Engineering at Google") |
| qa-engineer | no comments; no document read | doc (`CLAUDE.md`, `docs/ticket-format.md`, `scripts/check-doc-reads.mjs`) |
| qa-engineer | a shared helper is a test file | relay; counted: 35 and 34 test files import the two helpers |
| qa-engineer | `process.execPath` | counted: 142 test files use it, 13 a bare `node` |
| qa-engineer | nothing of `node:test` that Node 20 lacks | doc (`.github/workflows/ci.yml:14`); owner (Node.js) |
| qa-engineer | a title a finished ticket names stays | doc (`scripts/check-scenario-tests.mjs`), ticket (E728 S11) |
| qa-engineer | the resident-test hygiene rule | the old guide, without its example: a manifest is a document (`docs/ticket-format.md:127-134`) |
| qa-engineer | its own temporary directory, port 0, nothing of this machine; real tmux sessions only where a ticket rules them | relay, ticket (E727, `docs/tickets/E727.md:128-134`); owner (Node.js) |
| qa-engineer | cleanup in `after`; a time limit on a wait for a child | owner (Node.js); doc (`docs/lane-protocol-addendum.md:33`, the test lock) |
| qa-engineer | wait by asking again | relay; owner ("Software Engineering at Google") |
| qa-engineer | the nine kinds of assertion | review, kind by kind |
| qa-engineer | the three checks | doc, relay |
| code-reviewer | what to read of the diff | doc (`content/skill-code-reviewer.md:67`, the form of the diff); owner (Google's reviewer's guide); measured on lane e726 |
| code-reviewer | the three commands before PASS | doc (`docs/lane-protocol-addendum.md:24`, `.github/workflows/ci.yml:33-38`) |
| code-reviewer | each test can fail, seen green in the copy first | doc (`content/skill-code-reviewer.md:78`, `docs/install.md:233-247`), review; owner (Google's reviewer's guide, StrykerJS for the name) |
| code-reviewer | built code, allowed files, documents, dependencies, served texts | relay, doc (`CONTRIBUTING.md:26`, `CLAUDE.md`), issue |
| code-reviewer | where to look hard | review (E726), doc (`CLAUDE.md`, `docs/schema-versions.md`, `docs/http-mode.md:27-28`); owner (OWASP, MCP specification) |
| code-reviewer | the `covers:` line and no absolute path | relay; doc (`tools/evidence-file.ts:96-111`) |
| pm | no section with a ticket; two without | *Survey* |
| pm | the table of scenarios, tests and build tasks | relay; the spec of lane e726; owner (INVEST and SMART tasks) |
| pm | only the ticket's own notes are copied | Q3 |
| pm | the cut: outputs with their source, large files split, documents, the map last | relay; the cut of lane e726 |
| pm | a shared helper, its old member, a pinned title | ticket (E728) |
| pm | the three checks | relay; judgement for the second |
| architect | the rows for a tool, a gate, a persisted file, a writer, a served text | doc (`CLAUDE.md`, `docs/schema-versions.md`, `CONTRIBUTING.md`); owner (`mcp-builder`, for a tool's description) |
| architect | the rows for a config key, a command and a value from outside | owner (Command Line Interface Guidelines, OWASP); review (E726) |
| architect | decisions | owner (architecture decision records, "Design Docs at Google") |
| architect | limits to design within | doc (`CLAUDE.md`); owner (MCP specification) |
| architect | the four checks | judgement |

## Tickets

- E729 — The five role guides of this repository hold its own rules and checks, and the tests stop asserting on the
  old guide text (`docs/tickets/E729.md`; 15 scenarios, all verified by command). Rulings B2, Q1–Q4.

## Waves

One ticket, one lane. Its files are the five guides, the lane addendum, eleven test files and one fixture; no
other approved ticket names one of them (E727 and E728 were compared).

| wave | ticket | depends on |
|---|---|---|
| 1 | E729 | — |

## Review

2026-12-27, ticket-reviewer as a subagent, in the full steps, 3 rounds, 11 challenges (4 blocking, 7 advice), all
closed. Rounds 2 and 3 each replied `close`; two guide texts and the record changed after the second reply, so they
were sent again. Every challenge was to the text of a guide or of the record; the ticket file did not change. None
was a challenge to a ruling, and no ruling changed. Each point was checked by spec-workshop before the change.

- C1, blocking, closed by a change: the sr-engineer and code-reviewer guides put `--` before a ref. git reads a ref
  after `--` as a path (`git log -1 -- main` prints nothing), and this code puts a checked ref before it. Both
  guides and *This code against those rules* say so now, for a git call that takes paths (A6; point 10).
- C2, blocking, closed by a change: the qa-engineer guide forbade every real session in a test, and E727 rules real
  tmux sessions for its tests. The guide now forbids an iTerm2 window and a Claude Code session and lets a ticket
  rule real tmux sessions on a socket of the test's own (point 18).
- C3, blocking, closed by a change: the hygiene rule of the qa-engineer guide named a fan-out manifest as a file to
  assert on, against the rule of the same guide that a test never reads a document. The example is gone (point 20).
- C4, blocking, closed by a change: check 1 of the code-reviewer guide sent the reviewer to the ticket's Context,
  which the core does not let it read. It names the scenarios under `## Added during build` (point 8).
- Advice, closed by changes to the guides: the diff commands take the core's form `<base>...HEAD` (A1); "no
  untracked file" became "no untracked file of yours", in the guides and in point 6 (A2, A7); an existing command
  keeps its exit codes (A3, point 19); a test is seen green in the trial copy before a line is taken out, because
  that copy is not a git repository (A4); the outputs of a removed `.ts` file are removed with it (A5).
- The reviewer opened the cited lines, counted the figures of the Survey again, ran the checkers, ran the 15
  commands of the ticket on `main` and on a copy of its own with the change, tried the trial command of A4, and
  looked up on the live pages the Node version of `t.waitFor` and the time limit of a test. It did not run the full
  suite: those runs are this session's (*Trial*).

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-27 | human | The ticket file E729; the wave table (wave 1: E729, no dependency); the text of the five role guides in the folder beside this record, which the human asked to see and was shown in full before approving; the rulings Q1–Q4, each taken as recommended, which the request for approval said and which the human confirmed as their own with this approval; and the 20 points of *Settled while cutting*. The request named by themselves four things that changed after the rulings: how B2 is carried out, with what it costs in size (points 1, 4, 5 and 14); the decisions section put back into the architect guide in a short form (point 12); eleven test files and one deleted frozen copy where Q4 named six files (point 15); and that no evaluation was run (point 17). The request also gave the result of the review (*Review*), the order of the runs (point 16) and the six things of *Seen on the way*, as things for the human to take up or leave. | the human's reply "核准, 都是我的裁定" to the request for approval in this session |
