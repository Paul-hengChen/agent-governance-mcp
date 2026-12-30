# What agc does with a role guide

Checked against agc 6.4.0. Paths are relative to the agc install folder. When the installed version is newer, read the named file again: the installed text is right, this page is a map.

Contents: 1 What a role receives, and which text wins · 2 Config keys · 3 Where each core SOP hands over · 4 Limits a guide easily breaks · 5 How the files reach a lane, and come back · 6 Slots of the lane protocol · 7 Finding out what changed in a newer agc

## 1. What a role receives, and which text wins

Source: `docs/config.md`, section `roleGuides`; `content/const-15-core-tail.md`, section `Document Priority`; code in `prompts/build.ts` and `prompts/role-guide.ts`.

Five roles are served in two parts: `pm`, `architect`, `qa-engineer`, `sr-engineer`, `code-reviewer`. The text such a role receives reads, in order:

1. `# Constitution`: agc's rules for every role (the `content/const-*.md` parts, about 200 lines).
2. `## Core SOP (agc)` with a note that the core wins where the role guide disagrees with it, then the core SOP.
3. `## Role guide`, then a `Compatibility:` line when the front matter has `compatibility`, then `Role guide folder: <folder> — read the files it names from there.`, then the body of the `SKILL.md` without its front matter.
4. Data: the state of the work, and for the pm the index of the architecture map.

**What a repository can replace.** A file in the repository's `.current/` folder named like an installed part (`const-*.md` for the constitution, `partial-*.md` for a step that several SOPs share) takes that part's place for every role there: stricter rules in one repository, looser ones in a sandbox. So judge a guide against what the roles of this repository get, not against the install: `scripts/prepare_clone.py` copies such files into the clone and names them, and `node scripts/serve_check.mjs <clone> --out <folder>` writes out each role's text as served. An old `.current/skill-<role>.md` of one of the five roles is not read any more.

Outside this text, the agent host loads the workspace's own instruction files into every session: Claude Code reads `CLAUDE.md` and `CLAUDE.local.md`; other hosts read `AGENTS.md` or a file of their own.

**Which text wins.** The constitution orders them: the workspace's instruction files, then the constitution, then the skill (its core SOP, then its role guide), then templates; the higher one wins on conflict. Three consequences for a guide:

- It cannot waive or loosen a rule of the constitution or of a core SOP. Where this repository needs an exception, the person rules, and the ruling is written into a workspace instruction file, which is the only place that outranks the constitution.
- It should not repeat what the texts above it say: the role has them, and a second wording is a second thing to interpret.
- It should not contradict the repository's own instruction files either; read them in phase 2.

What follows from the way a guide is served:

- agc pastes the body only. Files under `references/`, `scripts/`, `assets/` or `tools/` are read by the role only when the body tells it to and says when.
- agc reads three things from the front matter: `name`, `compatibility`, `metadata.recommended_model` (`opus`, `sonnet`, `haiku`, `fable`; it sets the role's model hint, so leave it out unless the person asks for it). A top-level `recommended_model` is not read. `allowed-tools`, `hooks` and `model` have no effect when the body is pasted, and agc gives no warning for them.
- A body that contains the text `tw_update_state(` is taken for a whole old role SOP: the role gets a warning line and the guide is still served. Keep state writes out of a guide; they belong to the core.
- A path that is absolute, leads outside the workspace (through `..` or a symbolic link) or cannot be read gives the role a first line `Warning: role guide <path> could not be read; …` and the core only. The chain keeps running, so nobody notices unless they look: this is why phase 9 checks serving.
- **Host loading.** Only when `host` is `"claude-code"` and the path is exactly `.claude/skills/<name>/SKILL.md`: agc does not paste the body, it tells the agent to invoke the skill with the Skill tool before a fixed core step (pm 2, architect 2, qa-engineer 4, sr-engineer 4, code-reviewer 4). Two costs: the agent has to invoke it and the server does not check; and a personal skill of the same name under `~/.claude/skills/` is loaded instead.
- **Subagent definitions** (`.claude/agents/*.md` in the repository, `~/.claude/agents/*.md` of the person). Do not also list a guide in a definition's `skills:`; it would load twice, and the server cannot see that. A definition that carries a role guide of its own takes precedence over the one `roleGuides` names, and every check of this skill still reports the guide as served: look at both folders in phase 2.
- A role with no entry in `roleGuides` gets the core only. An entry under any other key is ignored without a word, so a misspelled role name means that role silently has no guide.

## 2. Config keys

Source: `docs/config.md`, one section per key. All live in `.current/.config.json` of the primary checkout; a lane has a copy made at `agc feature start`.

| Key | What it does here | What goes wrong |
|---|---|---|
| `roleGuides` | Maps a role to the path of its `SKILL.md`, relative to the workspace root. The file can be anywhere in the repository. | A value that is not an object whose values are all strings reads as absent. A bad path gives the warning above. |
| `host` | Written by `agc init`. Only `"claude-code"` is recognised. It does two things: it switches host loading on for `.claude/skills/` paths, and it makes the coordinator's SOP (the `teamwork` prompt) include the parts written for Claude Code (subagent dispatch, watermark checks, token budget). The five core SOPs are the same with and without it. | Removing it to get pasted guides also removes those parts from the coordinator. Leave it alone and choose the path instead. |
| `artifacts` | `"local"` keeps `.current/`, `tasks.md`, `qa_reports/` and `review_reports/` out of git through the shared exclude file. | The reports of a lane are gone after `agc feature finish`. |
| `knowledge` | Written by `agc init --knowledge=local`, which also writes the exclude rules for `specs/`, `design/`, `research/`, the ticket folder and `docs/backlog.md`; it needs `"artifacts": "local"`. With `"local"`, `agc feature start` copies the untracked files there into a new lane. | Without it, an untracked guide never reaches a lane. Adding the key by hand writes no exclude rule, and the lane copy takes only files that git ignores. A path that is already tracked stays tracked. |
| `ticketDir` | The ticket folder; `docs/tickets` when absent. | — |
| `laneProtocolAddendum` | A file that the dispatch prompt of each lane tells the lane to read after agc's generic `docs/lane-protocol.md`; the integrator reads it for the repository's commands. | `ADDENDUM_INVALID` (absolute, `~`, or leading `..`), `ADDENDUM_ABSENT` (no regular file under the primary checkout), `LANE_PROTOCOL_ABSENT`; each stops the rendering of the dispatch prompt. |
| `architectureMap` | A document whose `## ` headings are given to `pm`, `spec-workshop` and `ticket-reviewer` as a line index in a block `## Architecture Map Index`, so they read the part they need. Read on every prompt. | A missing file gives a notice instead of the index, not an error. The file has to exist on the branch a lane starts from. |

Name `architectureMap` only when the repository has one document that says where things are and why (an architecture overview, a map of deliberate deviations). Do not write one for the purpose.

## 3. Where each core SOP hands over

Source: the five files `content/skill-<role>.md`; search them for `role guide`.

| Role | What the core says | So the guide may |
|---|---|---|
| pm | The spec holds fixed sections in a fixed order; "sections your role guide adds may go before, between or after them". After writing the spec: "run every check your role guide lists on the spec". | add sections to the spec; list checks on the spec |
| architect | The same two sentences for the architecture document. | add sections to the blueprint; list checks on it |
| qa-engineer | "Role guide checks: before handoff, run every check your role guide lists". | give house rules for tests; list checks before hand-off |
| sr-engineer | Step 5: "Role guide checks: before handoff, run every check your role guide lists". | say what moves together, which rules the code keeps, the commands; list checks |
| code-reviewer | Step 4: "run every check your role guide lists on the tests and the diff; each failed check is a finding at the tier the role guide gives it, `required` when it gives none". | list checks with a tier each; say where to look hard |

Each core says to skip the step when the guide lists no check. So a guide's checks are the part that is certain to be acted on: put what matters most there, numbered.

## 4. Limits a guide easily breaks

Each line names what a guide must not ask for, and why, with the place to verify. Reviews of the first guides found violations of most of them, written in good faith.

**The constitution, for every role** (`content/const-05-core-standards.md`, `content/const-15-core-tail.md`)

- **Test ownership.** Only the qa-engineer writes test files. Two carve-outs: another role may retarget an import path after it moved a module (no change to logic or expected values); on a bug ticket where the qa-engineer recorded no new test, the sr-engineer writes the reproduction test and may add lower-level tests of its own. The sr-engineer never edits a test the qa-engineer wrote. A guide adds no third carve-out.
- **Build gate.** Every hand-off has zero compile and type errors, except qa-engineer to sr-engineer, where errors are allowed only in test files on the expected-red list; a return of a test from the sr-engineer to the qa-engineer, or its stop to the pm, may carry those listed errors back and adds none. The only other exemption channel is `.current/exemptions.json`, and adding an entry needs the person. A guide must not call a known error acceptable, and must not demand a clean build on those returns.
- **Dependency audit.** A role that builds also runs the language's audit command and treats a high or critical finding as a build failure, unless the workspace's advisory record holds a disposition for it. The rule waives itself for a toolchain without an audit command. So: where the toolchain has one, the guide's checks name the command and the record file; where it has none, the guide may say so in one line.
- **Git.** A role may change the repository with `git add`, `git commit`, a fast-forward `git push`, `git stash` and `git stash pop`. Reading (`diff`, `log`, `status`, `show`) and `git fetch` are always allowed, and so is `git -c pull.rebase=false pull --ff-only` on the main or target branch. Forbidden for every role: `git reset`, `git rebase`, `git clean`, a forced push or checkout, `git checkout -- <file>`, `git stash drop` or `clear`, `git commit --amend`. Merging, switching branches, removing a worktree and deleting a branch belong to the integrator. One exception: in a ticket whose Context carries a `Merge:` line that the person approved, the sr-engineer runs that one `git merge --no-ff <commit>` and resolves its conflicts, test files included. To try an edit and discard it, the constitution names `agc trial`. The list binds what a guide tells a role to do; your own work in a throwaway clone is not a role's.
- **No shell `rm` on a computed path.** No `rm` or `rmdir` whose target is a variable or a command substitution, in a command or in a script a role runs: some hosts stop for a person on it. A check script removes its scratch copy through its language's file API.
- **Information hygiene and citation.** No durable output holds an internal address, a work-item link, a codename, a credential, or an absolute local path or user name. A guide must not ask for a report line that would hold one (for example "write the full path of the log"). Durable output also cites tracked paths only, with one exemption: review and test reports, hand-off notes and the handoff may name an untracked file, such as a check script of guides that stay out of git. A commit message, a pull request text or a change log may not.
- **Comment discipline.** Code carries no comments, except directives a tool reads, required licence headers and doc comments of an API published to outside users. A repository whose house style asks for more is a case for the person's ruling, not for a guide rule.
- **Mocks.** "Mock only external dependencies." A house rule that tells the qa-engineer to mock the repository's own modules contradicts it.
- **Files a role may not open.** `.env*`, a name that contains `secret`, and what `.aiignore` or `.geminiignore` list. A guide must not send a role to such a file.

**qa-engineer** (`content/skill-qa-engineer.md`)

- It does not read the ticket's implementation and never writes the build.
- A new scenario test has to be red before the build. One that is already green means the behaviour exists: the core says to keep the test and say so in the test report. A guide adds how to show that such a test can fail; it does not tell the role to delete or rewrite it.
- Showing that a test can fail. The core gives the negative control, "break code, see a test fail", to the code-reviewer, in a copy outside the worktree. It says nothing on whether the qa-engineer may do the same. The form that needs no ruling: the qa-engineer changes what its own test expects, in a scratch copy, and sees the test fail. A guide that lets it break product code, even in a copy, rests on the person's ruling; ask.
- The expected-red list `qa_reports/expected-red_<feature>.txt` is feature-scoped: "append, never overwrite", and "on a later pass, update the entries for the tests you changed". A guide rule about that list keeps both halves: entries of other passes and other roles stay, entries for the tests changed in this pass are brought up to date.

**sr-engineer** (`content/skill-sr-engineer.md`)

- It never edits a test the qa-engineer wrote (the carve-outs above). A guide must not offer "adjust the test" as a way out; the core has return routes for a test that cannot be built to.
- When a guide rule makes it stop, name the core's escalation row to use (for an unclear requirement: *awaiting clarification*). A guide that says only "stop" leaves the state unwritten.
- Long builds and suites end inside the turn. A guide must not tell it to start a run and hand off.

**code-reviewer** (`content/skill-code-reviewer.md`)

- Finding tiers are `required` (blocks approval), `recommended` and `optional`. A defect that the diff introduced is `required`; a guide cannot lower that. Give every guide check its tier, or it counts as `required`.
- The PASS write carries `qa_review`, `qa_suite_result` (`passed`, `total`, `failed`, `exit_code`, `command`), `expected_red_diff` and `ac_execution_log`. A guide says how the output of this repository's full check maps to these fields. It does not invent fields.
- In `ac_execution_log`, a scenario that a test or a command verifies needs a passing entry; only a scenario that needs a device or a person may go unexecuted. A guide must not tell the reviewer to log an automatable scenario as manual: the PASS is rejected.
- The report's Summary is one line: what changed and its scope. Extra material a guide wants reported goes to `qa_review` or to the section of the report it belongs to.
- The base of the diff. After the target branch has been merged into a lane, scope is computed against the merge base (`git diff origin/<target>...HEAD`, three dots; `integ/<feature>` when that is what the integrator merged), not against the commit the lane started from. A guide that defines `<base>` as "the start commit" makes the reviewer report merged-in files as the lane's own.
- The negative control runs in a copy outside the worktree, never through `git stash`.
- It reads only the diff against the base, the ticket's scenarios, the spec, the blueprint, its own earlier reports and the qa-engineer's records ("Read ONLY the diff vs base …"), and not the sr-engineer's notes ("Do NOT read sr-engineer's `pending_notes` commentary"). A guide must not send it to the sr-engineer's hand-off note or to other background. What it needs beyond the diff (the commit the work started from, who owns a shared document) has to be in the spec, so it is the pm guide that asks for it.

**pm** (`content/skill-pm.md`)

- The gates run in the core's order: Resource Audit, Question Batch, Ambiguity, then the spec, then the cut and its approval. A guide rule such as "stop and ask when X is unclear" has to send the question through the Question Batch Gate, not around it.
- The task list is written with `tw_add_task` and approved at the Cut-Approval Gate. A guide gives rules for where to cut; it does not define another format or another approval.

**architect** (`content/skill-architect.md`)

- A non-empty Open Questions section blocks the hand-off. A guide must not tell the architect to park a decision there and continue.

**All roles**

- No state writes, no routing, no gate names of your own: that is the core's.
- No `tw_*` call that the core does not already make at that point.
- One meaning per placeholder across all five guides. `<base>` for the reviewer and "the start" for the sr-engineer were once two different commits under one word.

## 5. How the files reach a lane, and come back

Source: `docs/config.md` section `knowledge`; `docs/install.md`, the parts on `agc init --knowledge`, `agc feature start`, `reseed` and `finish`. The three bullets on links, tracked files and unreadable files are not in those documents: they were observed with `agc feature start` of agc 6.4.0 in made-up repositories.

- `agc feature start <ticket-slug> [--base <branch>] [--path <dir>]` runs in the primary checkout. **The default base is `main`.** The lane is a git worktree beside the repository (`<repository>-lanes/<ticket-id>`). It gets a copy of the primary's `.current/.config.json` when it has none and git ignores the file there.
- A **tracked** guide is in the lane because it is on the base branch. Nothing else is needed, and nothing reaches the lane before the merge to that branch.
- An **untracked** guide reaches the lane only with `"knowledge": "local"`, and only under `specs/`, `design/`, `research/` or the ticket folder: `agc feature start` copies every untracked file there that git ignores in the lane, and records the hashes in `.current/<lane>/knowledge-seed.json`.
- Among those untracked files, a link to a file is copied as a file, and a link to a folder is not copied at all: a guides folder that is a link serves the primary checkout and no lane. The one link agc reads through is a knowledge folder that is itself a link (`research` as a link to a folder).
- A file that git tracks in the primary checkout is never copied this way, also when it is only staged there: it reaches a lane through the commit the lane starts from, or not at all.
- One file or folder under those paths that cannot be read stops the whole copy: agc prints `could not seed the lane's knowledge files`, and the lane gets none of them.
- An ignored `CLAUDE.local.md` at the root of the primary checkout is copied into a new lane as well. One that git does not ignore is not copied, and agc says so; `agc init --adapter=local` writes the ignore rule.
- The lane holds a snapshot. An edit in the primary reaches a running lane only through `agc feature reseed <file>…`, run inside the lane. It takes files, not folders, and refuses a file the lane itself changed. The copied config is a snapshot too.
- **What a lane creates or changes under these folders travels back.** `agc feature finish --shipped` copies each knowledge file that the lane created or changed to the same path in the primary checkout. A file changed on both sides makes finish refuse, and nothing is removed until someone resolves it. (One exception that does not concern guides: a spec the lane created directly under `specs/` is not copied back.) So nothing may write into the guides folder during a run: a check script that leaves a log, a cache folder or a report there plants that file in the primary checkout at finish, and an edit of a guide inside a lane either overwrites the primary's copy or blocks the finish. Keep scripts single-file, and send their temporary files to the system's temporary folder.
- Every file a guide or the config names (`architectureMap`, a check script, a document a check reads, a helper the tests need) has to exist on the base a lane starts from, or be copied in as above. A lane cut from another branch than the one you verified on can lack it. `scripts/lane_seed_test.py --base <branch>` shows this before a real lane does.

## 6. Slots of the lane protocol

Source: `docs/lane-protocol.md` (search it for the words that point to the addendum) and `content/skill-integrator.md` (search for `addendum`). The addendum holds only this repository's call forms, commands and lists. It does not restate or change the generic rules; where the two seem to conflict, a lane stops and asks the integrator.

For the lane:

| Generic section | The addendum gives |
|---|---|
| 1 Starting | how agc is called here when it is not on PATH; the build command to run once the worktree exists |
| 1 Starting | the command for changing dependencies when the dependency folder is a link to the primary's |
| 2 File boundaries | the list of shared generated artifacts: files built from many sources, which only one lane per wave may change |
| 2 File boundaries | the test folders, which belong to the qa-engineer |
| 3 Running and verifying | tracked build output that a lane commits; exceptions for top-level working files under `.current/` |
| 3 Running and verifying | an example of a check here that sees tracked files only, which is why the full suite runs after the commit |
| 5 Mailbox | the call form of agc's fan-out tool for the cut check |
| 7 A base merge mid-run | the tracked build output to rebuild after the merge; repository checks that also have to be computed against the merge base |

For the integrator: the build command; the command that proves CI is green for a commit, and what triggers CI when a lane branch is pushed; the full-suite command; the list of known flaky tests (say so when it is empty); a bookkeeping check, if there is one; a restart that is needed after a merge, if any.

**CI on lane branches.** The integrator's SOP takes the verdict on a lane from the CI run on the pushed lane branch: "the repo's CI must run on a lane-branch push — the addendum names its trigger". The local full suite, run under agc's `scripts/test-lock.mjs`, is its fallback for when CI cannot be consulted, and each use is recorded as a row in the manifest's Decisions table. A repository whose CI does not run on lane branches does not meet the first sentence, and the addendum cannot change that by saying so. The person chooses: add the trigger, or rule that the local full suite is the standing verdict here. With the second, the ruling is written into the workspace's instruction file (section 1), the one text an integrator reads that outranks its SOP; the addendum then names the command and points to that ruling, and the README records it for the maintainer.

Keep the generic protocol's section numbers as headings so that a lane finds the slot. Leave out a section with nothing to add.

## 7. Finding out what changed in a newer agc

1. Compare the version in the install's `package.json` with the one at the top of this page.
2. Search the five core SOPs for `role guide`: the hand-over sentences of section 3 should still be there, at whatever step number.
3. Read the `roleGuides` section of `docs/config.md` against section 1, and the list of roles served in two parts.
4. Read the constitution's rules named in section 4 again; a rule that was added or reworded there outranks every guide.
5. Run `node scripts/serve_check.mjs` on a clone with one small guide installed. It calls two internal modules of agc (`dist/prompts/build.js`, `dist/tools/registry.js`) and exits 2 when they are not where it expects them; then read a served prompt by starting the role in a throwaway clone instead.
6. Tell the person what differed, so this page can be corrected.
