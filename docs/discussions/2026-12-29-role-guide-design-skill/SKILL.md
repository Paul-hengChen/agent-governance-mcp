---
name: agc-role-guide-design
description: Designs the role guides of a repository that uses agc (agent-governance-mcp) - one SKILL.md per agc role (pm, architect, qa-engineer, sr-engineer, code-reviewer), the lane protocol addendum and the check scripts the guides call. Builds them from the repository's own code, history and review findings plus current industry practice, proves every command in a throwaway clone, has the result reviewed independently, and installs only after the person approves. Use whenever someone asks to design, write, set up, improve, update or review the role guides, role skills or role "SKILL" files of a repository that runs agc, or its lane addendum, wants review findings folded back into such guides, or says a repository needs its own rules for agc's roles, even when they only say "set up the skills for this repo" or 「幫這個 repo 設計對應的 SKILL」. Not for a skill that is not an agc role guide (a research method, a release manual), and not for reviewing code.
compatibility: Needs an installed agc 6.x (the agc command or its install folder), git, Python 3.9 or later and Node 20 or later. Subagents and web access improve the research and review phases; without them, do those phases yourself and say so in the report.
metadata:
  checked-against-agc: "6.4.0"
---

# Designing the role guides of a repository that uses agc

agc serves five roles in two parts: its own **core SOP** (the process: what to read, which gates to pass, what to write to the shared state) and the repository's **role guide** (the craft: how this code base is built, tested and reviewed). The key `roleGuides` in `.current/.config.json` names one `SKILL.md` per role. A guide earns its place only with what this repository knows and agc cannot: which files move together, which command proves a change, what reviews here have sent back.

This skill takes one repository from nothing, or from guides that need work, to installed and verified guides. The points marked **Lesson** are the ones that cost the most to learn.

Paths such as `scripts/…`, `references/…` and `assets/…` are relative to this skill's folder. Every script explains itself with `--help`.

## What you deliver

One staged folder, later installed as one folder inside the repository:

```
<destination>/                      for example research/role-guides/
├── <prefix>-pm/SKILL.md            one folder per role that has something to say
├── <prefix>-architect/SKILL.md
├── <prefix>-qa-engineer/SKILL.md
├── <prefix>-sr-engineer/SKILL.md   a guide may carry references/ for detail that few tasks need
├── <prefix>-code-reviewer/SKILL.md
├── lane-protocol-addendum.md       only when the repository runs parallel lanes
├── tools/                          the check scripts the guides call
└── README.md                       for the maintainer: sources, how it was verified, what is not verified
```

and up to three keys in `.current/.config.json`: `roleGuides`, and where they apply `laneProtocolAddendum` and `architectureMap`.

## Ground rules

These hold through every phase. Each is here because of what goes wrong without it.

- **Stage outside the repository.** Write the draft to a folder of your own (default `~/agc-role-guides/<repository name>/<destination>`) until the person approves the installation. A person or another agent session may be working in the repository, and a half-written guide that agc already serves changes their run.
- **Read the repository; run nothing in it.** No build, no test run and no `tw_*` call in the repository's own folder: a build writes output folders, and reading agc state can migrate files. Everything that runs, runs in a throwaway clone. Make it with `python3 scripts/prepare_clone.py --repo <repository> --base <base> --to <scratch>/<name>`: a plain `git clone` sits on whatever branch happens to be checked out, lacks the local files agc reads, and pushes into the repository it came from. The clone holds every tracked file, including anything sensitive that was ever committed, so keep it in your scratch folder and remove it with `python3 scripts/prepare_clone.py --remove <scratch>/<name>` when you are done (a shell `rm` on a variable stops some hosts for a person).
- **Keep secrets out.** Do not open credential or key files (`.env*`, a name that says secret, password or keystore, signing keys), and do not copy them into a clone. When a build needs one, tell the person which file is missing. Nothing sensitive goes into a guide or a check script: no internal address, no tracker or work-item number, no person's name, no absolute path under a home folder.
- **Private names stay private.** A web search, or a subagent that uses the web, gets the technology ("fakes for system services in JVM unit tests"), never the name of the repository, the product or the organisation.
- **You hold no agc role.** This work is outside agc's role chain: take no role, write no agc state, start no agc prompt in the repository.
- **A rule needs a source.** Every rule in a guide comes from something you can point at: a file in the repository, a finding in a past review, a public reference, or the person's own word. Keep the list in the README. A rule without a source stays out: a plausible rule that is wrong for this code costs every later run.
- **A guide ranks last.** agc orders the texts a role follows: the workspace's own instruction files (`CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`), then agc's constitution, then the core SOP, then the role guide. A guide that contradicts a text above it is not obeyed, only confusing; one that repeats it doubles what every dispatch pays for. And a guide cannot waive a rule above it. Where the repository's practice differs from such a rule (its CI does not run on lane branches; its house style asks for comments that the constitution forbids), put it to the person: their ruling belongs in the workspace's own instruction file, which outranks the constitution, and the guide then points to it. (Where the shared `CLAUDE.md` is not theirs to change, that file is `CLAUDE.local.md`. `agc feature start` copies it into a lane only when git ignores it, which `agc init --adapter=local` arranges.)

## Settle these first

Find what you can in the repository and ask the person the rest in one message.

| Question | Why it matters |
|---|---|
| Where is the repository, and which branch do lanes start from (`<base>`)? | Every file a guide names has to exist on that branch, and the clone is put on it. |
| May the guide files be committed to the repository's git? | Decides where they live and how a lane gets them (phase 5). |
| If not: does the config already say `"knowledge": "local"`? | Without it an uncommitted guide never reaches a lane, and turning it on is the person's step (phase 5). |
| Is a person or a session working there now? | Decides when you may install, and whether fresh review reports are about to appear. |
| In which language are specs, reviews and comments written? | Write the guides in that language; leave commands and identifiers as they are. |
| Does the repository run parallel lanes (fan-out, integrator, conductor)? | Without lanes there is no addendum to write. |
| How deep? | **Full**: a repository with history and no guides yet. **Lean**: little code or little history; no role trial, a shorter review (phase 10). Guides that already exist: see *Updating guides that exist*. |

## The phases

| # | Phase | Done when |
|---|---|---|
| 1 | Read the installed agc | You can say, from its own text, what the constitution and each core SOP forbid and what each core hands to the guide. |
| 2 | Survey the repository | You know the stack, the real build and test commands and how long they run, the CI, the branch model, and what agc already has there. |
| 3 | Mine the evidence | A list of candidate rules, each with its source and the role it belongs to. |
| 4 | Collect outside practice | For each technology in use, the few public practices that apply to code that exists here. |
| 5 | Decide the layout | Destination, names, and the way a lane gets the files are fixed. |
| 6 | Write the guides | One guide per role, in the house form, every rule sourced. |
| 7 | Write the check scripts | Every check a guide lists is one command with one verdict. |
| 8 | Write the lane addendum | Every slot agc's lane protocol leaves to the addendum is filled or left out as not applying. |
| 9 | Verify mechanically | Format, serving, references and every command are proven in the clone. |
| 10 | Have it reviewed | An independent round finds nothing that would make a role act wrongly. |
| 11 | Present it | The person has the report and has approved, asked for changes, or ruled on the open points. |
| 12 | Install | Files and config are in place and a new lane demonstrably gets them. |
| 13 | Fold back | The findings of the first real runs are in the guides. |

### 1. Read the installed agc

Find the install with `dirname "$(dirname "$(realpath "$(command -v agc)")")"`, or take `AGC_SERVER_ROOT`. Read from it, in full:

- the constitution, `content/const-*.md` (about 200 lines in all): every role gets it above its core SOP;
- the five core SOPs `content/skill-pm.md`, `skill-architect.md`, `skill-qa-engineer.md`, `skill-sr-engineer.md` and `skill-code-reviewer.md`;
- in `docs/config.md` the sections on `roleGuides`, `host`, `artifacts`, `knowledge`, `laneProtocolAddendum` and `architectureMap`;
- when the repository runs lanes: `docs/lane-protocol.md` and `content/skill-integrator.md`;
- agc's own five guides under `.claude/skills/`, when the install has them: they show the form;
- what the repository replaces of all this. A file in its `.current/` folder named like an installed part (`const-*.md`, `partial-*.md`) takes that part's place for every role there, so read it in place of the installed one. `scripts/prepare_clone.py` copies such files into the clone and names them.

`references/agc-contract.md` holds what these said for agc 6.4.0 and the places where a guide most easily contradicts them. Use it as a map and a checklist, not as the source: where the installed version says something else, the installed text is right. Write the version you read into the README.

### 2. Survey the repository

Read, without running anything: the README and contribution notes; the agent instruction files (`CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`), which every role gets and which outrank everything else; subagent definitions, in the repository's `.claude/agents/` and in the person's own `~/.claude/agents/` (one that lists skills or carries role text of its own interacts with `roleGuides`, see the contract); the build files, the CI definitions, the test folders, the scripts, and the ignore rules. From git: the branch names, how merges are made, the form of commit messages.

Then what agc already has: `.current/.config.json` (`host`, `artifacts`, `knowledge`, `ticketDir`, an existing `roleGuides`), an old `.current/skill-<role>.md` of one of the five roles (agc no longer reads it, so it is the craft this repository once wrote down: mine it in phase 3), `.current/history/`, the lanes folder beside the repository, `specs/`, `qa_reports/`, `review_reports/`, the ticket folder and the discussion records.

Now make the clone (ground rules) and establish in it the true commands: build, all tests, one test, lint; time them. Note what CI runs and on which branches (does it run when a lane branch is pushed?), whether the toolchain has a dependency-audit command, and which files are generated, locked or shared by everyone (lock files, generated code, change logs, version files): these are what "moves together" in the sr-engineer guide and what lanes collide on in the addendum.

**Lesson:** a full check that runs longer than a few minutes is not run at every hand-off unless a narrower form exists. Plan both: the full form for the reviewer, a scoped form for the roles before it.

### 3. Mine the evidence

The best rules are the ones this repository already paid for. Sources, best first:

1. **Review and test reports of earlier agc runs.** Each rejection is a candidate rule for the role that could have prevented it: a loose assertion belongs in the qa-engineer guide, a forgotten file in the sr-engineer guide, a scope gap in the pm guide.
2. **Where runs stalled**: lane mailboxes, handoff history, dispatch logs, returns and blocks.
3. **Git history**: reverts, fix commits right after a merge, files that always change together, shared files touched from several branches.
4. **Review comments on pull requests**, when the tools the person has allowed can reach them.
5. **Rules already written down** (contribution notes, style guides, runbooks). Where a tool enforces the rule, the guide names the command and does not restate the rule.
6. **The person**: ask which three things go wrong most often.

**Lesson:** under `"artifacts": "local"` a lane's review and test reports are gone after `agc feature finish`. Mine a lane while it exists, or ask the person to keep the reports of the next wave until you have read them.

For each candidate note the role, whether it is a rule or a check, its source, and whether a script could decide it. Where past practice here went further than the core's wording allows, do not write it down as a rule: it becomes a point for the person to rule on (phase 11). With no history, say so: write thinner guides from the code, its documents and outside practice, and mark them in the README as unproven until phase 13.

### 4. Collect outside practice

For each technology in use (language, framework, test library, build tool, CI) find the primary sources: the official documentation, the maintainers' own testing or style guide, agent skills that a vendor publishes for that stack, a widely used review guide, a decision-record format for the architect, weakness catalogues for security checks. One subagent per technology works well; brief it to quote, to link, and to say which versions a statement holds for.

Keep a practice only when you can name the file in this repository where it applies and the version in use supports it. **Lesson:** general good practice is what the model already knows. What earns a line is the version-specific and the local. List the public sources in the README.

### 5. Decide the layout

**The files may be committed.** Put them in a tracked folder. A lane gets them from its base branch, so they have to be merged there before a lane starts, and they arrive through the repository's normal change flow (a branch and a pull request). A path of the form `.claude/skills/<name>/SKILL.md` together with `"host": "claude-code"` makes agc tell the agent to load the skill with the Skill tool instead of pasting the body; any other path is pasted. Choose the pasted form unless the person wants host loading or the repository already uses it: pasted text needs no action by the agent and cannot be replaced by a personal skill of the same name. With host loading, `.claude/skills/` holds skill folders only, so stage the check scripts, the addendum and the README in a second folder with its own destination; phases 9 and 12 say how two folders are installed. Never remove `host` to get pasted guides: it also switches on the Claude Code parts of the coordinator's SOP.

**The files stay out of git.** Then a lane gets them only when the repository keeps its knowledge files local and the folder lies under one that agc copies into a new lane: `specs/`, `design/`, `research/` or the ticket folder. `research/role-guides/` is the natural place. Knowledge is made local by `agc init --knowledge=local`, run in the repository; it writes the ignore rules as well as the key. The key added by hand writes no rule, and a lane gets only files that git ignores. The command changes how the whole repository handles specs and tickets and needs `"artifacts": "local"`: the person decides it and runs it, before you install. Three things follow from this layout:

- A lane holds a snapshot taken at `agc feature start`. A later edit reaches a running lane only through `agc feature reseed <file> <file> …`, run in that lane, naming each file.
- What a lane creates or changes under these folders is copied back to the primary checkout at `agc feature finish --shipped`, and finish refuses when both sides changed the same file. So nothing may write into the guides folder during a run: no log, no cache, no report.
- `agc feature start` starts from `main` unless `--base` names another branch.

**Without lanes, or with neither way open.** A repository that runs no lanes needs none of this: any folder serves. For files out of git, git has to ignore the folder so that it stays out of everyone's status: a line in the repository's own `.git/info/exclude`, written on the person's word as part of the installation. And where lanes run, the files may not be committed and the knowledge files are to stay tracked, no lane can get the guides. Say so before you write them: they would serve the primary checkout only.

**A tracked config needs committed guides.** When `.current/.config.json` is in git (`"artifacts": "repo"`), every checkout reads the names in it, so every checkout must have the files: guides that stay out of git would give everyone else a warning in place of the guide. `install_guides.py` refuses that combination. Where the files may not be committed, the config has to be a local file first, which is the person's decision (`agc init --artifacts=local`).

**Names.** `<prefix>-<role>`, with a short prefix of the repository's own (not `agc-`, which agc's own guides use). The folder name must equal `name` in the front matter. Look in `~/.claude/skills/` for a skill of the same name.

### 6. Write the guides

`references/role-guide-shapes.md` gives, per role, the sections of the house form, what belongs in each, what the texts above the guide already cover, and how a good rule reads. In short:

- Write for a reader who has the constitution, the core SOP and the repository's own instruction files directly above your text, and nothing from this conversation. What those already say stays out.
- Keep it short. The body is pasted into every dispatch of the role, so aim for under about 80 lines; put what only some tasks need into `references/<topic>.md` and say when to read it.
- End with numbered checks. Each check is one command or one yes-or-no question, says what to do when it fails, and in the code-reviewer guide carries its tier. Where checks run commands that judge the last commit, the section opens by saying that they are run on a committed tree.
- Give each command as the role will type it: one plain command per code span, no pipe and no chain. A lane session refuses git inside a compound command, and the role has to copy the verdict into its report. Call a script through its interpreter (`python3 <path>`, `bash <path>`): the execute bit does not survive the copy into a lane.
- Define each placeholder once (`<base>`, `<start>`) and say where the role gets its value.
- A role with nothing local to say gets no guide. An empty guide is worse than none.

### 7. Write the check scripts

Write a script when a check needs more than one command, when its result has to be read out of long output, or when a rule can be decided mechanically (a document against the code, lock files, generated files). A good check script:

- is one command and ends with one line `result: <WORD>`; its exit codes are documented and distinct (pass, fail, usage error, could not run);
- judges committed content: it runs in a copy of the last commit, so that an untracked or ignored file cannot make it pass on one machine only, and it says so when the work tree holds uncommitted edits;
- has a scoped form for speed and never writes into the work tree, least of all into the guides folder (phase 5);
- is a single file without imports of sibling files, needs no network and nothing beyond what the repository's own build needs;
- carries no comments (the constitution's rule for code in the workspace): what it does goes into its help text;
- prints what failed in the form the role's report asks for.

The full check that the code-reviewer runs before PASS mirrors what CI runs and prints the counts its report needs. To show that a test which is green before the build can fail, the role that wrote it changes what the test expects, in a scratch copy. `agc trial` runs a command in such a copy with three kinds of edit (delete a line, insert after a document's first heading, append to a file); when the proof needs an exact replacement or an untracked local file, copy `assets/copy_run.py` into `tools/` and have the guide call that. Breaking the product to see a test fail is the code-reviewer's own step in the core.

Try every script three ways: passing, failing (break something on purpose), and with a wrong argument.

### 8. Write the lane addendum

Only when the repository runs lanes. agc's `docs/lane-protocol.md` is generic and leaves named slots to the repository; `references/agc-contract.md` lists them. Fill each slot or leave out a section with nothing to add, keep the section numbers of the generic protocol so that a lane finds the slot, and prove each command. The addendum holds call forms, commands and lists; it changes no rule.

**Lesson:** the integrator's SOP takes its verdict on a lane from the CI run on the pushed lane branch, and its local full suite is a fallback for when CI cannot be consulted. A repository whose CI runs on the main branch only does not meet that, and an addendum has no authority to say "not needed here". Put it to the person with the choices (add the trigger, or rule that the local full-suite command is the standing verdict), and write only what they ruled; `references/agc-contract.md`, section 6, has the wording. Before you call any rule impossible here, read its full text: the constitution's dependency-audit rule, for one, already waives itself for a toolchain without an audit command.

### 9. Verify mechanically

Everything here runs in the clone from phase 2; make a new one when the base has moved since. Record each result in the README.

1. **Format.** `agentskills validate <guide folder>` for each guide (the validator of the Agent Skills format: `pip install skills-ref` in a virtual environment in your scratch folder).
2. **Forbidden content.** `python3 scripts/scan_guides.py <staging> --deny <word>` with one `--deny` per private name you know. With two staged folders, scan each: the check scripts, the addendum and the README go into the repository as well. It reads patterns, not meaning: read the files once more yourself for anything private.
3. **Install into the clone.** `python3 scripts/install_guides.py --staging <staging> --repo <clone> --dest <destination>`, with `--addendum <path>` and `--architecture-map <path>` where they apply. With two staged folders (host loading), install the second folder first, with `--files-only` and without those two options. When the layout is a committed one, commit in the clone.
4. **References.** `python3 scripts/ref_check.py <staging> --repo <clone> --self <destination>`: no path is `MISSING`; look once at each line it lists as `local`, `ending`, `agc` or not found. With two staged folders, run it for each with its own destination: the addendum names paths too. Name a file that a command writes, or one that is left out of the clone on purpose, with `--outside`.
5. **Serving.** `node scripts/serve_check.mjs <clone>`: each role is served with its guide and without a warning.
6. **Every command, as written.** Run each command of each guide in the clone exactly as the guide gives it, once so that it passes and once so that it fails. The clone cannot push, so a command that pushes fails there: read it instead.
7. **Lanes.** `python3 scripts/lane_seed_test.py --repo <clone> --base HEAD` when the repository runs lanes: a lane cut there gets every guide file and every path a guide names. In the clone, `HEAD` is the lanes' base, plus your commit of the guides when the layout is a committed one. Name with `--also` a file that a check needs and no guide names. A `PROBLEM` for a path that a new lane is not meant to hold (a build output, a file that each checkout makes for itself) is settled in the guide or the addendum, which has to say how a lane gets it; then name the path with `--outside`. Any other `PROBLEM` names a file the roles are sent to and a lane lacks, or says why agc would not copy it: change the guide or the layout, and tell the person when the cause lies in the repository itself (a file that cannot be read, a folder that is a link). Look at each line it prints as `not checked`: the test could not speak for that file.

### 10. Have it reviewed

You wrote the guides, so you read what you meant. Give them to readers who did not. `references/review-briefs.md` holds the briefs.

- **Contradiction and clarity** (brief A). A fresh reader gets the constitution, the core SOPs and the guides and looks for any place where following a guide breaks a text above it, any instruction a role cannot carry out with what it is given, and anything that reads two ways.
- **Facts** (brief B). A second reader checks every statement about the repository against the clone.
- **Role trial** (brief C, full depth only). In a clone that ends at the commit before a finished ticket (`prepare_clone.py --trial`; the brief says how to prepare it for each role), a fresh agent does one role's step with the served text (`node scripts/serve_check.mjs <clone> --out <folder>` writes it out per role) and that ticket. Compare with what really happened: would the guide's checks have caught what the real review found?

A round is clean when it returns no finding that would make a role act wrongly. At full depth, run brief A again after every rewrite until a round is clean. At lean depth, run A and B once; when that round was not clean, fix it and give the changed guides one more round of A. List what remains in the README.

**Lesson:** review again after you rewrite. On the first repository the round after the rewrite found thirteen more problems, five of them contradictions with a core SOP, because fixes are new text. **Lesson:** check each finding against the source before you edit. A reviewer is sometimes confidently wrong, and repairing a problem that does not exist creates one that does.

### 11. Present it

Use `references/report-template.md`. Say what is proven, what is not, and what you need from the person. Where the person has to rule, give a worked example with names from their own repository, say what each option leads to, and say which one the draft follows (by default the one that agrees with the texts above the guide). While you wait, say in one line what you are waiting for and what goes on meanwhile.

### 12. Install

Only on the person's explicit word for this repository, and when nobody is in the middle of a task there (or the person says to go on anyway). If the base branch moved since you verified, repeat steps 3 to 6 of phase 9 for what changed.

Always look first: add `--dry-run` to the command, read what it would write and its warnings. The order depends on the layout:

| Layout | Order |
|---|---|
| Files out of git | One run: `python3 scripts/install_guides.py --staging <staging> --repo <repository> --dest <destination>`, with `--addendum <path>` and `--architecture-map <path>` where they apply. |
| Files committed, config a local file (`"artifacts": "local"`) | The config works at once, the files only where they are checked out. So: on a branch, the same command with `--files-only` and without `--addendum` and `--architecture-map`; commit; pull request; after the merge, on the merged base, the full command without `--files-only`, which then only sets the config. |
| Files committed, config tracked too | One run on a branch; files and config go into the same commit and pull request. |

With two staged folders (host loading), each of these steps is two runs: the second folder first, with `--files-only`.

For the two committed layouts, the branch, the commit and the pull request follow the repository's own rules and the person's word. Do not switch branches in a checkout where someone is working: make the change in a separate worktree of the repository, or leave that step to the person.

The script adds its keys and keeps every other key of the config. Afterwards:

1. `git status` in the repository shows what you expect (nothing, when the files are ignored).
2. When the repository runs lanes: `python3 scripts/lane_seed_test.py --repo <repository> --base <base>` passes, with the same `--also` and `--outside` as in phase 9. It works in a clone of its own and leaves the repository alone. Do not run `serve_check.mjs` on the repository itself: composing a prompt reads agc's state there, and that read can migrate files.
3. Tell the person: the guides apply to role prompts started from now on and to new lanes; a lane that is already running needs the config keys and, for files out of git, `agc feature reseed` with each file; where the staged copy is.

Keep the staged folder. When the installed files are not in git, it is the source copy.

### 13. Fold back

A guide is proven by real runs, not by you. After the first wave, and while its reports still exist, read the review reports, the test reports, the returns and blocks, and what the person noticed. Sort each finding:

| The finding | What to do |
|---|---|
| A guide rule would have prevented it | Add the rule; its source is that report. |
| A guide rule caused it | Correct or remove the rule. |
| It comes from agc's core or its tools | Tell the person as a candidate improvement for agc; do not work around it in a guide. |
| It happened once and will not recur | Leave it out. |

Also remove rules that no run needed: a guide that only grows stops being read. Then go through phases 9 to 12 for what changed.

## Updating guides that exist

For a request to improve, review or correct guides that are already installed, with or without findings from runs:

1. **Phase 1 first, always.** agc may have changed since the guides were written, and you cannot judge a guide without the texts above it.
2. **Make the staged copy current.** Compare the installed folder with the staged copy (`diff -r`). A difference means someone changed the installed files: a colleague, or a lane whose change travelled back at finish. Look at each and take it into the staged copy, or ask. With no staged copy, copy the installed folder to the staging place.
3. **Then the work itself.** Findings from runs: phase 13. A request to review or improve without findings: phase 3 for new evidence, then phase 10 on the guides as they are. The depth of review for an update: brief A on every guide that changed, repeated until a round is clean; brief B for the facts that changed; a role trial only when a guide was rewritten as a whole.
4. **To retire a guide**, take its folder out of the staged copy and install with `--drop-role <role>`: the role then gets the core only. Afterwards remove the folder from the repository the way the repository removes files. A guide whose file is gone while the config still names it gives that role a warning on every prompt.
5. **Phases 9 to 12 for what changed**, installing with `--update`.

## How far this skill is proven

It was drawn from one real repository: files out of git, parallel lanes, pasted guides, agc 6.4.0, macOS. The scripts that only read a repository (`prepare_clone.py`, `scan_guides.py`, `ref_check.py`, `serve_check.mjs`, `lane_seed_test.py`) were run against that repository in their present form. `install_guides.py` and `assets/copy_run.py` were run on small made-up repositories only, where independent readers also took all four layouts (files out of git; committed with a local config; committed with a tracked config; host loading through `.claude/skills/`) through phases 9 and 12, failure cases included.

Three independent reviews, and then a check of one question only (can a script write, delete, push or copy where it must not, or leave something behind), each still found defects in the scripts. The last ones needed rare situations: a link in the work tree, a path into `.git`, two interruptions in a row. What was changed after that last check was tested by its author and not read again by anyone else. So when a script's result surprises you, look before you believe it, and say what you saw.

Two limits are known. The scripts judge a file by its name and never open it, so a credential under a harmless name is copied like any other file. And a script that is killed outright leaves its clone or its temporary folder behind. Such a clone cannot push. `prepare_clone.py --remove` takes away a clone that script made; the other two leave a folder in the system's temporary folder whose name starts with `agc-lane-seed-test-` or `copy-run-`.

No real repository has yet been taken through the three other layouts, through this text without a history of agc runs, or on Windows; whether Claude Code loads a host-loaded guide as agc asks was not tested either. On those paths verify more than this text asks for, and tell the person what you met so the skill can be corrected.
