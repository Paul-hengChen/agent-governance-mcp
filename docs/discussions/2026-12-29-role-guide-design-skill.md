# The skill that designs role guides comes into this repository

Spec-workshop run, 2026-12-29 and 2026-12-30.

Source: the human's request in this session, to bring the personal skill `agc-role-guide-design` into this
repository through spec-workshop and tickets. The human carried a scope draft with it, written on 2026-12-29 by
the session that built the skill. The draft is in no repository: it lies beside the skill's source copy, outside
this repository, as `scope-draft-into-agc.md`. It is input and no ruling: this run checked again every statement
it makes about this repository (*What the draft says, checked*), and what it marks as its author's leaning is one
opinion. Line numbers are those of `main` @ `84aabc0b`, version 6.5.0. The run began on `de414745`, and `main`
moved twice during it: to `37af436f`, which added three tickets of another run (E735 to E737), their record,
three backlog lines, eight lines at the end of `docs/agent-map.md` and one key of `.current/.config.json`; and
to `84aabc0b`, the merge of that run. Of the lines this record cites one moved, `docs/config.md:621` to `:650`,
and is corrected below (`git diff --numstat de414745 84aabc0b` on each cited file: six changed, and one cited
line lies behind a change).

Short names in this record: the skill is the folder `agc-role-guide-design`; a path such as `SKILL.md`,
`references/agc-contract.md` or `scripts/serve_check.mjs` with no other folder before it is a path inside the
skill. The contract page is `references/agc-contract.md`. The draft's decisions D1 to D9 keep their names.

## Survey

### The skill

A skill in the Agent Skills form. It takes a repository that uses agc to role guides that are installed and
verified: one `SKILL.md` for each of the five roles served in two parts, the lane protocol addendum and the check
scripts the guides call (`SKILL.md:9-33`). It holds no role guide itself.

| file | lines | what it is |
|---|---|---|
| `SKILL.md` | 254 | the method in 13 phases, the ground rules, how far it is proven |
| `references/agc-contract.md` | 167 | what agc does with a role guide, written against 6.4.0 |
| `references/role-guide-shapes.md` | 143 | what belongs in each role's guide |
| `references/review-briefs.md` | 145 | the briefs for the independent reviews |
| `references/report-template.md` | 88 | the report to the person |
| `scripts/prepare_clone.py` | 569 | makes a throwaway clone that cannot push, and removes it |
| `scripts/lane_seed_test.py` | 602 | starts a lane in a throwaway clone with `agc feature start` and shows what it holds |
| `scripts/install_guides.py` | 476 | copies staged guides into a repository and sets the config keys |
| `scripts/scan_guides.py` | 380 | finds text a guide must not hold |
| `scripts/ref_check.py` | 289 | checks that every path a guide names exists |
| `scripts/serve_check.mjs` | 217 | asks agc for each role's prompt and checks that the guide is in it |
| `assets/copy_run.py` | 289 | a template for a guide's own check script: runs a command in a copy of a commit |

12 files, 3,619 lines (`wc -l` in the folder): six Python files with 2,605 lines, one Node file, five documents.

- **One digest covers the folder.** Run inside it,
  `find . -type f | LC_ALL=C sort | xargs shasum -a 256 | shasum -a 256` prints
  `f54bbb5c120e2e7d9ed0e9706c8ad0fb6623271d6bc4a1afd59158d5e802abe5`.
- **Three copies exist outside this repository, each with that digest** (run on each, 2026-12-29): the source
  copy, in a folder of the human's outside any repository; an installed copy in the personal skills folder of
  the agent host; and a second installed copy in the personal skills folder of another configuration directory
  of the same host, the one this session runs with. None is in git. The draft names the first two.
- **It holds nothing private that a scan finds.** A search of the 12 files for a home path, a user or company
  name, an address and a link found two lines, both patterns of `scripts/scan_guides.py` (`:42`, `:308`). The
  hygiene scan of `agc check`, run on a scratch repository that holds the 12 files with this repository's own
  keyword list, reports no hit (`runHygieneScan` of `dist/tools/hygiene-scan.js`). `SKILL.md:39` names a default
  staging folder below the home folder by `~`, with no user name.
- **What the scripts need** (read by a subagent, not run): the standard library only, no import of a sibling
  file; the newest feature in use is of Python 3.7, and `SKILL.md:4` asks for 3.9. They were run on Python
  3.14.4 only; on 3.9.6 they parse and print their help (the draft). No line but the first is a comment and no
  docstring exists. Unguarded and for POSIX only: `os.symlink` and `os.readlink` in `assets/copy_run.py`, `sh -c`
  in `scripts/serve_check.mjs:75`.
- **How a script finds agc**: `scripts/lane_seed_test.py` by `--agc`, else `agc` on `PATH` (`:236-243`);
  `scripts/serve_check.mjs` by `--agc`, then `AGC_SERVER_ROOT`, then `PATH` (`:70-81`); `scripts/ref_check.py` by
  `--agc`, else `PATH`, and it goes on without agc (`:121-124`). The other four never look for it, and none uses
  its own location.
- **`scripts/serve_check.mjs` rests on agc's inside.** It imports `buildPromptForRole` of `dist/prompts/build.js`
  and `PROMPT_REGISTRY` of `dist/tools/registry.js`, both there today (`dist/prompts/build.js:300`,
  `dist/tools/registry.js:878`), and it matches served text: `## Role guide`, `Role guide folder: `,
  `Warning: role guide`, `## Architecture Map Index`. A change of one of them breaks the script without a word.
- **`assets/copy_run.py` and `agc trial` overlap.** Both run a command in a temporary copy of a commit. Only the
  asset replaces an exact text that must match once, brings untracked files, runs with no edit and clears its
  copy on a signal; only `agc trial` deletes lines, inserts after a heading, appends and links `node_modules`
  (`tools/trial.ts`). The asset is copied into an adopter's repository as one file (`SKILL.md:161`).
- **How far it is proven**, in the skill's own words (`SKILL.md:246-254`) and the draft's: three independent
  reviews and one check of a single question; one real repository taken through it; no automated test; nothing
  run on Linux or on Windows; `scripts/serve_check.mjs` not run on Node 20.

### What the draft says, checked

| the draft says | checked | evidence |
|---|---|---|
| agc ships no role guide of its own | holds | `docs/agent-map.md:248`; the ruling's own words, `docs/discussions/2026-12-16-stack-pack-portability.md:39`, rule out a default guide. The skill holds none. |
| Existing text enters through a ticket: it stands beside the record and a lane copies it | holds, twice | `docs/discussions/2026-12-27-role-guides-of-this-repository.md:277` and `docs/tickets/E729.md:39-44`, 5 tracked files; the record of 2026-12-28 has 5 more, and `docs/tickets/E732.md:258-263` compares them with `cmp` |
| A lane gets only tracked files here | holds | `.current/.config.json`: `artifacts` is `repo`, no `knowledge` key |
| A test lists every tracked path under `.claude/` | holds | `test/e178a-integrator-role.test.mjs:292-308`, 15 paths |
| `.claude/skills/` is described as this repository's own | holds, in three places | `CLAUDE.md:79`, `docs/architecture.md:509`, `CONTRIBUTING.md:112` |
| Whether a lane session lists a skill of that folder was not checked | answered | Claude Code's page on worktrees: "In a worktree with its own `.claude/skills` directory, only that copy loads." A lane is a worktree with the tracked folder. `disableBundledSkills`, which this repository sets for its windows, takes out only the skills that come with the host (its settings reference). |
| Everything tracked ships | holds | `package.json` has no `files` key and there is no `.npmignore`; `npm pack --dry-run --ignore-scripts --json` lists the files under `.claude/skills/`, 85 under `docs/discussions/` and 621 under `test/` |
| agc needs no Python today | holds | `docs/install.md:5`; `git ls-files '*.py'` prints nothing; `.github/workflows/ci.yml:13-14` sets up Node 20 and 22. `Dockerfile:3` installs python3 for native builds only. |
| No agc command writes into the personal folder of the host | holds | `README.md:227-228`; in `bin/agc-init.mjs` only `:3865` names `.claude/`, in a message of `eject` |
| `check:no-comments` leaves the skill's Node file out | holds | `scripts/check-no-comments.mjs:11`, `:71-74`; `test/check-no-comments.test.mjs:429`. Run on the file by name it exits 0. |
| `check:md-tables` was not run on the skill's documents | run now | on a scratch repository with the 12 files: `check:md-tables — OK (5 file(s) scanned, 0 malformed tables)` |
| `scripts/scan_guides.py` on the skill prints 7 findings and 2 notes | holds | run on a scratch copy: 8 of the 9 on the contract page (`:32`, `:77`), one note on `SKILL.md:40` |
| Three bullets of the contract page's section 5 are in no document | half | `docs/install.md:274` says that a link is copied as its target's bytes and that a tracked path is never copied. Not in a document: see *The contract page against 6.5.0*. |
| The highest ticket id is E730 | stale | E734 at the start of this run and E737 since `37af436f` (`docs/backlog.md`, `docs/tickets/E737.md`); the next is E738 |
| Two copies outside the repository | three | *The skill*, above |
| In Node a signal handler does not run while `spawnSync` waits | holds | *Trial*, 5 |

The draft does not say that this repository is public: `gh repo view --json visibility` prints `PUBLIC`. A file
that enters it is published under its licence (`LICENSE`: ISC) and reaches every install.

### What this repository checks in a new tracked folder

- `test/e178a-integrator-role.test.mjs:292-308` fails on any new path under `.claude/`.
- `check:no-comments` reads `.ts` files everywhere and `.mjs` files directly under `bin/`, `scripts/` and
  `.claude/skills/agc-release-engineer/scripts/`, and anywhere under `test/` (`scripts/check-no-comments.mjs:11`,
  `:71-74`). No check reads a Python file.
- `check:md-tables` reads every tracked `*.md` outside `qa_reports/` and `review_reports/`
  (`scripts/check-md-tables.mjs:10`, `:111-120`); CI runs it (`.github/workflows/ci.yml:51-53`).
- CI runs on `ubuntu-latest` with Node 20 and 22 and installs one tool that is not of Node, tmux
  (`.github/workflows/ci.yml:11-14`, `:33-34`). By ruling, a test that needs such a tool fails without it and
  says why (`docs/discussions/2026-12-27-tmux-window-driver.md:337`). Whether that image brings `python3`, and
  which version, was not looked up.
- A test that a finished ticket names may not be skipped: `scripts/check-scenario-tests.mjs:164-165` reports it.
- A scenario holds no hash, no line count and no comparison with an earlier version, and a test reads no
  document (`docs/ticket-format.md:127-142`). The two precedents verify a copied text by a `cmp` command.
- One skill of `.claude/skills/` already has scripts with tests of their own: `agc-release-engineer`, four `.mjs`
  files, run by `test/e394-release-script.test.mjs`, `test/e732-check-entry.test.mjs` and others.

### How a host finds a skill

From Claude Code's documentation, read by a subagent on 2026-12-29; each line is a statement of the named page.

- A personal skill wins over a project skill of the same name (skills page, *Resolve skills that share a name*:
  "Enterprise over personal, and personal over project"). This repository's own documents say so too
  (`docs/config.md:650`).
- The description of every listed skill is in the session's context; the listing has a budget of 1% of the
  context window; `disable-model-invocation: true` takes the description out (skills page).
- An entry of a skills folder may be a link to a folder elsewhere (skills page, *Where skills live*).
- A folder outside the two skills folders is loaded as a plugin's `skills/` directory, under the name
  `<plugin>:<skill>`, or from `.claude/skills/` of a directory added with `--add-dir` (skills page).
- A server may provide skills over MCP: the extension `io.modelcontextprotocol/skills`, files read as resources,
  the name `<server>:<skill>`, from Claude Code 2.1.331 on, with conditions of the plan and of the way the
  session signs in (MCP page, *Use skills from MCP servers*). Whether a script delivered that way can be run is
  not documented.
- Not documented: where personal skills are read from when `CLAUDE_CONFIG_DIR` names another directory. Seen
  here: this session runs with such a directory, the skill lies in its `skills/` folder, and the session lists it.

### The contract page against 6.5.0

A subagent held each statement of the page against this repository: 144 statements, of which 12 quotations are
exact, 122 statements hold, 7 are about files outside this repository, one is stale and two are wrong.

- Stale: the version (`references/agc-contract.md:3`). Between `v6.4.0` and `v6.5.0`, of the files the page rests
  on only `docs/install.md` changed, in the pinned tag (`git log v6.4.0..v6.5.0`, 83 commits).
- Wrong, `:124`: two of its three "observed" behaviours are in `docs/install.md:274`.
- Wrong, `:156`: the workspace's instruction file is not the only text above the integrator's SOP; the
  constitution is above it too (`content/const-15-core-tail.md:51`).

What `agc feature start` does with knowledge files and no document says, read in `bin/agc-init.mjs`:

- A link to a folder inside a knowledge folder is left out, with no message (`:1712-1715`, `:1753`, `:1808`). A
  knowledge folder that is itself a link is read through (`:1718-1724`).
- A file that is only staged counts as tracked and is not copied (`:1794-1801`: `git ls-files` lists the index).
  `docs/install.md:274` gives as the reason "the checkout already has it", which is not true of a staged file.
- One file or folder that cannot be read stops the whole copy: every read comes before the first write
  (`:1800-1811`), the error is caught as one warning, `could not seed the lane's knowledge files (…) — copy them
  by hand or re-run in a new lane` (`:1833-1837`), and the command goes on. The lane launcher shows a failed
  start only: on exit 0 it reads nothing of the output (`tools/lane-launch.ts:1757-1760`), so a lane that the
  launcher opens has no knowledge files and nobody is told.

### The cases the draft saw by hand

The draft lists 18 behaviours of the scripts, seen by hand in repositories that no longer exist. A subagent read
the scripts against the list (read, not run). Two entries of case 5 differ from the code: a lanes folder that is
a link is not refused, the clone is removed and the link stays (`scripts/prepare_clone.py:212`, `:219`); and a
removal that stopped inside a lane makes the next run leave the lanes folder (`:228-238`). Its estimate for all
18 as tests that start a script as a process: 700 to 1,000 lines, about 35 seconds on this machine, three of
them with real signals; the variants on letter case hold on a file system that ignores case only, and the
unreadable-file cases cannot run as root. `assets/copy_run.py` may take 15 seconds longer for each interrupted
run on Linux (`:155-169`, `:274`; not run there).

### What bears on the form, on Python and on the contract page

Gathered for D2, D4 and D6 after the first rulings.

- **A prompt of agc is always the constitution, the SOP and the state block** (`prompts/build.ts:455`);
  `cat content/const-*.md | wc -c` prints 42,909. The skill says "You hold no agc role" (`SKILL.md:43`).
- **The constitution's list of git operations binds a session in an agc role** and leaves a skill that runs
  outside a role to its own rules (`content/const-15-core-tail.md:12`). Two scripts run `git clone`
  (`scripts/prepare_clone.py:345`, `scripts/lane_seed_test.py:276`), which is not on that list.
- **The number of prompts is pinned**: asserted in `test/e466-prompt.test.mjs:82`, stated in `CLAUDE.md:8`, and
  every prompt is a line of a generated block (`docs/agent-map.md:25-42`).
- **Served text can name a file of agc's install folder**: the token `<agc install>` is replaced when a prompt is
  built (`prompts/install-root.ts:14`; used in `content/skill-spec-workshop.md:22`).
- **The skill's five documents have 87,073 bytes**, `SKILL.md` 33,336 of them (`wc -c`). A host loads `SKILL.md`
  when the skill starts and a reference when a phase names it.
- **No function of the six Python files has a type hint on its result**: 76 definitions, none with `->`
  (`grep -cE '^\s*def '` against `'^\s*def .*\)\s*->'`, file by file). The constitution asks type hints of
  Python (`content/const-05-core-standards.md:4`). This repository has no linter, no type check and no comment
  check for Python, and none of its five role guides names the language (`grep -il python` on them prints
  nothing).
- **The six files parse and print their help on Python 3.9.6** (run with the system interpreter, 2026-12-29).
- **The image that `ubuntu-latest` names lists Python 3.14.4** among its languages (the runner images' page for
  that image, read by a subagent on 2026-12-29). Whether `python3` is on `PATH` there without a set-up step the
  page does not say, and it was not run.
- **One pattern of the scanner differs between the languages**: `\bgit\s+rebase\b` on the text
  `先跑git rebase main` is no match in Python and a match in Node (both run). See *Trial*, 7.
- **The files the contract page rests on change in most releases.** They are 15: 13 files of agc that the page
  names, and `bin/agc-init.mjs` and `tools/config.ts`, whose code carries what its sections 2 and 5 state. The
  six releases from 6.0.1 to 6.5.0 changed 2, 13, 5, 5, 2 and 1 of them
  (`git diff --name-only <tag>..<tag> -- <the 15>`). `docs/install.md` is in every one, because a release
  rewrites the pinned tag (`.claude/skills/agc-release-engineer/scripts/release.mjs:1110-1112`).
- **The page calls itself a map**: "When the installed version is newer, read the named file again: the installed
  text is right, this page is a map" (`references/agc-contract.md:3`); its section 7 tells how to find what a
  newer agc changed. Its quotations stand in table cells and bullets between double quotes, some cut short with
  "…" (`:62-63`, `:81`, `:105`); nothing marks them for a program.
- **A test reads no document** (`docs/ticket-format.md:127-135`); a check script may, as
  `scripts/check-md-tables.mjs` does.
- **A release gate proves its criteria one by one**
  (`.claude/skills/agc-release-engineer/references/release-gate-spec.md:33-49`), and the preparation of a
  release has eight steps (`.claude/skills/agc-release-engineer/references/preparing-a-release.md`).

### What bears on the place in the tree, on the way to a user and on the tests

Gathered for D3 and D5 after the rulings Q4 to Q6.

- **An adopter runs agc through `npx` from a tag** (`docs/install.md:7`, `:25`), which does not put `agc` on the
  `PATH` (`README.md:223-224`). The install folder is then a folder of the npm cache. A session learns its
  absolute path from the server: the introduction names three documents of the install folder
  (`content/server-introduction.md`), with the token that `prompts/install-root.ts:14` fills in.
- **The introduction has 26 characters of room.** With an install directory of 200 characters it has 2,022, and
  its limit is 2,048 (`test/e708-server-introduction.test.mjs:257-263`; counted on
  `content/server-introduction.md`). The same file asserts that every document the introduction names exists
  (`:222-237`).
- **The image built from `Dockerfile` holds `dist`, `content`, `package.json` and `node_modules`**
  (`Dockerfile:22-25`): no document and no skill folder. Over HTTP the introduction is not sent
  (`test/e708-server-introduction.test.mjs:217`).
- **The skill's description has 949 characters** (counted on `SKILL.md:3`), and the 12 files have 222,710 bytes,
  135,637 of them in the seven scripts (`wc -c`).
- **Which refusals rest on the file system.** The scripts lower-case a name themselves where they refuse `.git`
  and `.current` (`scripts/prepare_clone.py:168`, `scripts/install_guides.py:199-201`), so `.GIT/config` is
  refused on every file system. Whether a path lies inside another they ask the file system
  (`scripts/prepare_clone.py:173-179`, `scripts/serve_check.mjs:46`), so "under another letter case" is refused
  only where the file system ignores case; on CI's Linux such a path is another folder.
- **35 test files start a lane with `agc feature start` in a temporary repository**
  (`grep -lE '"feature", *"start"|feature start' test/*.test.mjs`), and one puts a stand-in `git` first on the
  `PATH` (`test/e215-start-hooks-path.test.mjs:198-206`).
- **A job of CI takes three and a half to six minutes** (`gh run view 52469951041`: 3 min 28 s on Node 22, 6 min
  1 s on Node 20). Nothing in that log says whether the runner has `python3`.
- **No Linux was at hand in this session**: the Docker client is installed and its daemon was not running. What
  the scripts do on Linux stays unverified until a lane's tests run in CI.

### What real runs of the scripts showed

Gathered for the cut, after ruling Q8. Three subagents ran the seven scripts on repositories that they built for
it, and this role ran some cases again (*Trial*, 9 to 12): macOS 15.7, git 2.50.1, Node 22.22.3, Python 3.14.4
and 3.9.6, agc 6.5.0 from this repository. Nothing was run on Linux. The scenarios of E740 to E747 state what
these runs printed. Where a case that a ticket asserts was run on both Pythons, the exit code and the verdict
were the same.

Ten of the draft's 18 cases held as it words them: 1 to 3, 6, 7, 11 to 13, 15 and 16. For the other eight the
ticket follows the run:

| case of the draft | the run | the ticket |
|---|---|---|
| 4, two signals in a row during the clone | Two equal signals always gave their own exit code. Two different signals back to back gave either code: `HUP` then `TERM` ended with 129 in 53 and with 143 in 7 of 60 runs on 3.14.4, with 129 in 17 and 143 in 43 on 3.9.6. With the second signal 0.3 seconds after the first, during a clean-up that a stand-in `git` stretches to one second, the first signal's code won in 140 of 140 runs. In all 996 runs nothing was left behind. | E740 S6: equal signals, and `HUP` then `TERM` in the stretched form |
| 5, `--remove`, "run it again" | Both differences that the reading found (*The cases the draft saw by hand*) showed: a lanes folder that is a link is left with no note, and once a lane's `.git` file is gone the next run takes that lane for someone else's and leaves it. An interrupted removal of a lane of 9,000 files ended there in 6 of 6 runs on 3.14.4 and in none of 6 on 3.9.6. A removal stopped at four other points was finished by the next run. | E740 S10: the next run finishes two states made by hand; the lane that is left is in *Seen on the way*, 5 |
| 8, a link to a folder inside a guide folder | Holds. A link that no guide names gives the same `PROBLEM`. | E741 S2 |
| 9, a file that cannot be read | With `knowledge: local`: `PROBLEMS (1)` for a file and for a folder, and `PROBLEMS (2)` when the file lies in a guide's own folder. Without the key: `LANE GETS THE GUIDES`, and `PROBLEMS (1)` when the file lies beside the guide folders. | E741 S3 and S4: the file lies under the knowledge folder, outside the guides |
| 10, guides staged and not committed | `PROBLEMS (4)` holds for three staged files: the number is the missing files and one. | E741 S5: three staged files |
| 14, a config behind a link | Refused when a key would change. When the config behind the link already holds every key, the full command exits 0 and writes the files. | E742 S2: a config in which a key would change |
| 17, `--out` inside the workspace | Refused with exit 2, through a link too. An `--out` that is a broken link or a file ends in a stack trace with exit 1. | E743 S4: the refusal; the stack trace is in *Seen on the way*, 7 |
| 18, `assets/copy_run.py` | `--bring` and `--link` through a link that the commit holds: exit 2 in every form. `--replace` through a link that leaves the copy: exit 2; through a link that stays inside the copy it is carried out, in the copy only. One `SIGTERM` while the command runs: the copy is removed; while git writes a copy of 20,000 files it stayed in 12 of 12 runs. A brought `.env` is a link to the file of the work tree. | E744 S3 to S8; the rest is in *Seen on the way*, 7 |

## Trial

Run in this session, on scratch copies; nothing outside this repository was changed.

1. The digest of the three copies and of the scratch copy: the same value, 12 files each.
2. `check:md-tables` and `check:no-comments` on a scratch repository with the 12 files: both exit 0.
3. The hygiene scan with this repository's keyword list on that scratch repository: no hit.
4. `python3 -B scripts/scan_guides.py` on the scratch copy: `12 files scanned (5 markdown), 7 findings, 2 notes`.
5. A Node script (22.22.3) with a `SIGTERM` handler that waits for `sleep 3`, sent `SIGTERM` after one second.
   With `spawnSync` the handler never ran and the call returned after three seconds. With `spawn` the handler
   ran after one second.
6. `npm pack --dry-run --ignore-scripts --json`: 2,830 entries of the working folder, among them the tracked
   files under `.claude/skills/`.
7. `scripts/scan_guides.py` on a scratch guide that names `git rebase main` four times: in a code span directly
   after Chinese text, in a code span after a space, in a fenced block of commands on a line that begins with
   Chinese text, and alone on a line of that block. It reports three; the line of the block that begins with
   Chinese text is not reported.
8. `agc feature start` of 6.5.0 on five scratch repositories made with `agc init --knowledge=local`; each run
   exits 0 and creates the lane. A link to a folder inside `research/role-guides/`: the guide file beside it
   reaches the lane, the link does not, and no line of the output names it. `research` itself a link to a folder
   outside: its file reaches the lane, under a real folder. One file under `research/` staged with `git add -f`
   and one untracked beside it: only the untracked one reaches the lane. One file without read permission, and in
   the fifth repository one folder without it: no knowledge file reaches the lane, and one line says
   `agc feature start — warning: could not seed the lane's knowledge files (EACCES: permission denied, …) — copy
   them by hand or re-run in a new lane`.
9. `scripts/prepare_clone.py`, by a subagent: the normal run and the draft's cases 1 to 7 on both Pythons, among
   them 996 runs with two signals. A plain clone took 0.4 to 0.6 seconds once git had an identity from the
   environment, and 5 seconds longer without one.
10. `scripts/lane_seed_test.py`, by a subagent: the normal run, the draft's cases 8 to 13 and the four layouts of
    `SKILL.md:248` from install to lane, on both Pythons. One `SIGTERM` while a stand-in `git` holds the lane's
    `git worktree add`: exit 143 and nothing left in 8 of 8 runs, and in 20 more under other conditions. Each
    layout ended with `result: SERVED` and `result: LANE GETS THE GUIDES`; one took about 2.8 seconds.
11. `scripts/install_guides.py`, `scripts/serve_check.mjs`, `assets/copy_run.py`, `scripts/scan_guides.py` and
    `scripts/ref_check.py`, by a subagent: a plain run of each, the draft's cases 14 to 18, and for the last two
    scripts a run with nothing to report and a run with one finding. A run took at most 0.3 seconds, the two
    signals to `assets/copy_run.py` about 1.2.
12. By this role, on scratch folders. `scripts/prepare_clone.py --remove` on three clones removed half by hand (a
    file of the work tree and `.git/HEAD` gone; the lane's folder gone; the lanes folder gone), the marker left:
    exit 0 and nothing left each time. `scripts/serve_check.mjs` on a workspace with five guides: `SERVED`, first
    line `agc 6.5.0`; with one guide file missing, `result: PROBLEMS (1)`, exit 1; with no `roleGuides`,
    `result: NO ROLE GUIDES (the config names none)`, exit 1; with `--out` inside the workspace, exit 2 and
    nothing written. `assets/copy_run.py` with links that the commit holds: every `--bring` and `--link`, and
    every `--replace` through a link that leaves the copy, exit 2 with the command not run. `scripts/scan_guides.py`
    and `scripts/ref_check.py` on the folders that E745 and E746 describe: the lines those tickets state.
13. E738 and E739 made from their own text on a scratch clone of `84aabc0b`: the 16 commands of E738 and the 8 of
    E739 exit 0, and the two tests that E738 names pass. The whole suite there: 5,589 tests, 5,571 pass, 18 fail,
    none skipped. The 18 are tests of `test/e727-tmux-driver.test.mjs`, which need tmux; that machine has none,
    and on unchanged `main` the same file gives 29 tests, 11 pass, 18 fail.
14. E748 made from its own text on that clone: its 7 commands exit 0; the proof of AC9, as the template then
    words it and with 6.5.0, prints `1`, `1` and nothing else; and the 24 test files that name the release skill
    pass (404 tests). The whole suite with the changes of all three tickets: 5,589 tests, 5,571 pass, the same 18
    fail, none skipped.
15. After the search for cases without a scenario (*Cases that no scenario covered*), by this role. The commands
    that changed, two of E738 (S16, S18), seven of E739 and seven of E748, each on the files before its ticket
    and after it, taken from the commits of that clone: every one fails before and exits 0 after. With one word
    of the result changed, a sentence taken out or a line added, the command of that text fails (E739 S1 to S3
    and S5 to S7, eight changes). The stricter check for a missing `python3`, on three made-up test files under
    Node 20.20.2 and 22.22.3: it passes when each test asks for `python3` first, and fails when one test builds
    first and when one test is skipped; a failed assertion and a thrown error both print the message once for a
    test. `test/release-staging.test.mjs` with `skills/` moved to its other list: 44 tests, 39 pass, 5 fail.
    `scripts/serve_check.mjs` with `--out` in its three verdicts: five files each time, the workspace unchanged;
    with one guide missing, the file of that role holds no sentence of a guide. `scripts/install_guides.py` with
    the five destinations of E742 S6: exit 1 each time, and no path under `.git` added, removed or changed.
16. After the ticket review, by this role. `node scripts/check-no-comments.mjs --cites` on the scratch clone with
    E738: exit 1, five citations of `docs/agent-map.md` named; with the six citations of E738's table moved:
    exit 0, and `npm run check:agent-map` exits 0. S19 of E738 there: exit 0, and exit 1 without the move. The
    two commands of E739 that changed again (S2, S4) and S6 of E748: each fails on the text of before and exits 0
    on the text of after. `scripts/install_guides.py` on a config behind a link: written with two spaces, the
    refusal that E742 S2 states; written on one line, a refusal for the layout instead.
17. On 2026-12-30, before the request for approval. The digest of the source copy, of the two installed copies
    and of the folder beside this record, each computed again (Q2): the value of *The skill*, 12 files each. On
    the scratch clone, with the two sentences of E739 and the six citations of E738 that the ticket review
    brought: the whole suite gives 5,589 tests, 5,571 pass, the same 18 fail, none skipped, in 6.8 minutes; the
    commands of E739 and of E748 exit 0, and so do S13 and S16 to S19 of E738, whose S1 to S12 hold only until
    E739 deletes the folder they compare with; the checker of citations, `check:md-tables` and `check:dist`
    exit 0. The 26 files of this record's commit on a scratch branch from `84aabc0b`, before the review and the
    approval were written into the record: the build and `check:agent-map`, `check:no-comments`, `check:dist`,
    `check:md-tables` and `check:bookkeeping` exit 0; the suite, run as CI runs it, gives the same numbers; and
    the check of scenario tests names the 18 tests that need tmux and no other.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-29 | D1. Once in this repository, is the skill a feature of agc for every adopter, with documents, tests and a line in the release notes, and not only a backup for its author? | Yes, delivered in steps. The first ticket brings the 12 files in as they are; the documents, the tests and the way a user gets the skill are tickets of their own, whose scope the later rulings set. What was put to the human with the question: the repository is public and every tracked file reaches every install, so a copy for the author alone cannot be kept here; agc ships no role guide of its own (`docs/discussions/2026-12-16-stack-pack-portability.md:39`), which stands, because the skill holds no guide. | — |
| Q2 | 2026-12-29 | D9. Does the ticket carry the skill as it is now, 12 files with the digest `f54bbb5c…`, and is every later change by another session a ticket of its own? | Yes. Before the request for approval spec-workshop computes the digest of the source copy again; when it has moved, it shows the human the difference and stages the files again before it asks. | — |
| Q3 | 2026-12-29 | D7. Are the behaviours of `agc feature start` that no document states written into agc's documents, with no change of behaviour and no ticket on behaviour? | Yes. The four of *The contract page against 6.5.0* go into the passage of `docs/install.md` that holds line 274; which ticket carries the edit is settled with the cut. That the lane launcher shows no warning of a start that exits 0 stays in *Seen on the way*, 3: a ticket on it only on the human's word. | — |
| Q4 | 2026-12-29 | D2. Does the skill stay a skill folder (`SKILL.md`, references, scripts), neither a twelfth prompt of agc nor a skill that the server provides over MCP? | Yes. What was put to the human with the question: a prompt of agc always carries the constitution and the state block and makes the session an agc role, whose list of git operations has no `git clone`, which two scripts run, while the skill says it holds no agc role; a twelfth prompt moves the pinned number of prompts; a skill provided over MCP reaches one host from one version on, and its documents do not say whether a script that arrives that way can be run. | — |
| Q5 | 2026-12-29 | D4. Does this run keep the six Python files and test them first, with a rewrite in Node as the direction but with no ticket for it in this run? | Yes, in three parts. (1) The six files come in as they are (Q1); the tickets after it test them by starting each script as a process, so that the same tests hold for a rewrite. (2) Until a rewrite, the documents say that this skill needs Python 3.9 or later while agc itself needs Node only; `npm test` and CI need `python3`, and a test that finds none fails and says why, as ruling Q7 of `docs/discussions/2026-12-27-tmux-window-driver.md` has it for tmux. (3) The six files have no type hints, which the constitution asks of Python (`content/const-05-core-standards.md:4`); none are added, because the direction is a rewrite, and the ticket that brings the files in says that this is the human's ruling. No ticket for the rewrite and no date: it is cut on the human's word. | — |
| Q6 | 2026-12-29 | D6. Is the contract page kept true by a check of each release: read against the difference since the last version before the release, and only then labelled with the new version; with no check of its quotations in CI and no shorter page that points at the documents? | Yes. Where the check stands (a step of the preparation, a criterion of the gate) is written in the ticket, which the human reads with the approval. The two statements of the page that are wrong today (`references/agc-contract.md:124`, `:156`) and its version are corrected by the ticket that edits `docs/install.md` for Q3. | — |
| Q7 | 2026-12-29 | D3. Does the skill stand in a new folder at the top of the tree, `skills/agc-role-guide-design/`, and not under `.claude/skills/`, and does a user work with it in place, from agc's install folder, with no copy step, no new `agc` command and no change of the server introduction? | Yes. `README.md`, `docs/config.md` and `docs/install.md` name the path and say how to start the skill. For a server that runs in a container, whose image has no such folder, the documents say to take the folder from a checkout of the tag. What was put to the human with the question: a session already learns the install folder's path from the introduction, which has 26 characters of room under its limit; under `.claude/skills/` every lane window of this repository would list the skill, the list of `test/e178a-integrator-role.test.mjs:292-308` would grow by 12 paths, and three documents call that folder this repository's own; a copy made by a command or by hand is stale after the next upgrade. | — |
| Q8 | 2026-12-29 | D5. Do all 18 cases that the draft saw by hand become automated tests, with the path from install to lane, less the two variants that rest on a file system that ignores case, one test ticket for each script, and CI on the runner's own Python? | Yes, in six parts. (1) The 18 cases and the path that ends in `SERVED` and `LANE GETS THE GUIDES`. (2) Left out: `--to` under another letter case (case 2) and `--out` under another letter case (case 17), which only a file system that ignores case refuses, while a test that a ticket names may not be skipped in CI; `.GIT/config` and `.GIT/x` are tested, because the scripts lower-case the name themselves. (3) The interruption cases (4, 13, 18) are tested with a stand-in `git` first on the `PATH` that leaves a mark when it is called, so that the test sends the signal at a known point. (4) `scan_guides.py` and `ref_check.py`, which the 18 do not cover, get two cases each: a run with nothing to report and a run with one finding; the line of a block that begins with text that is not Latin (*Seen on the way*, 4) is not tested. (5) One test ticket for each of the seven scripts, in the wave after the ticket that brings the files in; no two share a file. (6) CI uses the `python3` of the runner's image, and a step before the tests prints its version and fails without it; that step is part of the ticket that brings the files in. No version is pinned, and what is known of 3.9 stays what a run by hand showed. Also ruled with it: every test builds its own repositories in a temporary folder and uses this repository's `bin/agc-init.mjs` as agc; and because no script was ever run on Linux, a test ticket lets its lane change the script under test, only as far as a scenario that fails in CI needs, and the lane names each such change in its report. | — |
| Q9 | 2026-12-29 | Not in the draft. Do the 12 files stand in a folder beside this record for a lane to copy, as the precedent has it, and does the documents ticket of the second wave delete that folder once the skill is on `main`? | Yes. This departs from the precedent, which keeps the folder (`docs/tickets/E729.md:44`): here it holds 222,710 bytes with seven scripts that can be run, every tracked file reaches every install, and ruling Q2 makes the copy stale with the first later change. The approved text stays in the history of git, and this record holds its digest. | — |
| Q10 | 2026-12-30 | D8. Once the skill is on `main`, is the folder `skills/agc-role-guide-design/` of this repository its only source: the three copies outside the repository stay as they are during this run; what the run on a second repository changes in its copy comes in afterwards as tickets of their own, from a `diff -r` of that copy against `main`; and after that the human deletes the copies outside or makes the personal one a link to a checkout? | Yes. No ticket comes of it. What was put to the human with the question: the three copies have one digest (*Trial*, 1 and 17); a personal skill wins over a project skill of the same name (`docs/config.md:650`), and a host loads no skill from a folder `skills/` at the top of a tree (*How a host finds a skill*), so on this machine a call of the skill by its name runs a copy outside the repository, whatever `main` holds, until the human deletes that copy or makes it a link; an entry of a skills folder may be a link (the same part); when a lane changes the skill here and a session changes a copy there, each side holds what the other lacks and only a merge by hand joins them; and to delete a copy now is ruled out by the human's request, because another session uses an installed one. | — |
| Q11 | 2026-12-30 | Not in the draft. One task is at most 5 files and 300 lines (`content/const-01-core-head.md:18`), and sr-engineer must stop on a larger one (`content/skill-sr-engineer.md:11`). E738 copies twelve whole files with 3,619 lines, four of them of 569, 602, 476 and 380 lines, and E739 deletes the twelve beside this record. Does a file that a command copies or deletes whole count as one file of a task, at most five to a task, with its lines not counted and each copy proven byte for byte by `cmp`? | Yes. Every file that a ticket edits counts as usual. This record applies the ruling to E738 and E739 and to no other ticket, and it changes no text of the constitution. What was put to the human with the question: by the letter the copy is about 17 tasks over parts of files, each part written out again, where one byte of difference fails a scenario and a task over the limit stops the lane; a `Merge:` line in the ticket would need a commit with these files made outside a lane, no ticket has used one, and it would replace Q9; one task of an earlier run moved three scripts of 1,616, 632 and 48 lines with `git mv` (`.current/history/2026-12/e614/tasks.md:12`). Found when this ruling was recorded, and not put with the question: four earlier rulings gave five tickets an exception of this kind for what a command deletes (R8 of `docs/discussions/2026-12-14-specs-research-cleanup.md`, R28 of `docs/discussions/2026-12-21-repo-comment-cleanup.md`, R4 of `docs/discussions/2026-12-22-comment-cleanup-leftovers.md`, R13 of `docs/discussions/2026-12-25-doc-check-and-readme-highlights.md`); those leave such lines or files out of the limit altogether, while this one still counts the files. | — (an exception to the constitution's `task_size` budget for E738 and E739 only, as those rulings gave E586, E647, E691, E712 and E717) |

## Settled while cutting

Points that the tickets needed and that no ruling names. None overturns a ruling; point 6 leaves the letter of
Q8, part 3, for one case and says why. Each is told to the human in the request for approval, and the approval
covers them.

1. **Three waves.** Q8 puts the test tickets in the wave after the ticket that brings the files in. The path from
   install to lane (Q8, part 1) starts three scripts, and its lane may have to change any of them for CI (Q8, last
   sentence), while no two lanes of a wave own one file. So that path is a ticket of its own, E747, in a third
   wave, after the tickets of those three scripts. E748 is in the third wave too: it rests on the version that
   E739 writes into the skill.
2. **A release does not stage `skills/`.** E738 lists the folder beside `.claude/` in `NON_SOURCE_DIRS` of
   `test/release-staging.test.mjs:28-33`. A change under it reaches `main` by a pull request of its own, and an
   uncommitted one stops a release, as one under `.claude/` does
   (`.claude/skills/agc-release-engineer/scripts/release.mjs:203-207`).
3. **The three lines that describe the tree** (`CLAUDE.md`, `docs/architecture.md`, `CONTRIBUTING.md`) are in
   E738, with the folder they name. Every other document is in E739. E738 also moves six citations of
   `docs/agent-map.md`: the line it adds to `CLAUDE.md` and the three it adds to the CI workflow shift lines that
   the map cites, and the checker of citations fails until they follow.
4. **What E739 carries**: the sentences of Q3 in `docs/install.md`; a new section of that guide on the skill (how
   to start it, that it takes no agc role, what it needs, the container); one pointer each in `README.md` and
   `docs/config.md` (Q7); one line of `CONTRIBUTING.md` that says `npm test` needs `python3` (Q5, part 2); the
   three corrections of the contract page and its version in the two places that name it (Q6); and the deletion
   of the folder beside this record (Q9). The new section says that the scripts are written for macOS and Linux
   and that nothing of them was tried on Windows (*The skill*: two files use calls that are for POSIX only). It
   also says what a person does who runs agc through `npx`, which puts no `agc` command on the `PATH`
   (`README.md:223-224`): ask the agent to give the install folder to the skill's scripts as `--agc`. Three
   scripts look for the command, and one of them goes on without it and says nothing.
5. **Each script's ticket has a scenario of its normal run** beside the draft's cases, and E743 has the two other
   verdicts of `scripts/serve_check.mjs`, `PROBLEMS` and `NO ROLE GUIDES`. A file of tests that held refusals
   only would pass on a script that refuses everything.
6. **Seven cases are tested in the form that a run showed** (*What real runs of the scripts showed*): case 4 with
   two equal signals, and with `HUP` then `TERM` only where the clean-up is stretched; the second run of case 5
   on two states made by hand; case 9 with the file under the knowledge folder and outside the guides; case 10
   with three staged files; case 14 with a config in which a key would change; case 17 without the broken link;
   case 18 with `--replace` through a link that leaves the copy, and with one `SIGTERM` while the command runs.
   Case 18 has no stand-in for git, which Q8, part 3, names for it: `assets/copy_run.py` runs a command that the
   test gives it, and that command leaves the mark itself, at the point where the copy exists and the command
   runs. A `git` that waits holds the script before that point (*Trial*, 11: exit 143, the command not run).
7. **Without `python3` a test fails as the tmux tests do** (Q5, part 2): each test asks for `python3 --version`
   first and fails with a message that holds `python3 is not installed`. The scenario for it is a command in the
   form of `docs/tickets/E727.md:279`, made stricter: it runs the file with a `PATH` that holds nothing and asks
   for one error with that message for each test of the file, for as many failures as tests, and for no skipped
   and no todo test.
8. **One test is skipped where the suite runs as root**: E741 S3, the file without read permission, which root
   can read. It skips with its reason, as S8 of `test/lane-override-copy.test.mjs:141-144` does. CI does not run
   as root: there that test, which `docs/tickets/E711.md` names, would be skipped, and the step *Check ticket
   scenario tests* reports a skipped test that a finished ticket names (`scripts/check-scenario-tests.mjs:164-165`,
   `.github/workflows/ci.yml:39-41`).
9. **Files with the name of a credential are made by the tests, in temporary folders only**: an `.env` and a
   `db_secret.txt` with made-up text. E740, E742 and E744 need them to prove a refusal or a link. No such file is
   tracked, and no tracked file gets such a name. Tests of this repository do the same today
   (`test/agc-feature-lifecycle.test.mjs:79`).
10. **No fixture folder.** Every repository, staged folder and stand-in `git` of a test is written by the test.
11. **`check:no-comments` stays as it is.** It does not read `skills/` (*What this repository checks in a new
    tracked folder*), and the seven scripts hold no comment today. The new test files are under `test/`, which
    it reads.
12. **No ticket touches `CHANGELOG.md`.** The line in the release notes (Q1) is written with the entry of the
    release that carries the tickets.
13. **Where the release check stands** (Q6 leaves it to the ticket): a step of the preparation, the second of
    nine, before the tree is checked, because the gate changes no file; and a criterion of the gate, AC9, which
    fails when one of the two version lines does not name the new version or when one of the 15 files changed
    after the page was last changed. The PASS write becomes AC10. The list of the 15 files stands once, in the
    proof of AC9.
14. **E748 changes three documents of this repository's release skill**, under
    `.claude/skills/agc-release-engineer/`: no script, and nothing that an adopter runs.
15. **A document's new text is checked word for word.** Where E739 and E748 give a text, the scenario compares
    whole lines and their place (E739 S1 to S3 and S5; E748 S2 and S4). A lane that words a line otherwise fails
    the scenario.
16. **How a test is written has no scenario.** Each of the eight test tickets says so of its own bullets: that a
    test starts the script as a process, the folders it makes and removes, the environment it gives a run and
    the 20 seconds it gives one. The code reviewer holds the test file against them. What a missing `python3`
    does has a scenario: every test of the file fails and says `python3 is not installed`, also on a machine
    that lacks git too. What a `python3` does that is found and fails is not decided.
17. **The release workflow gets no step for Python.** It runs the suite too
    (`.github/workflows/release.yml:124`), on the same runner image as CI (`:56`). Q8, part 6, names CI; there
    the step shows the version in the log before the tests. Where `python3` is missing, the tests of both
    workflows fail and say so.

## Open questions

The draft's decisions and where each stands. A question is put only when every decision it rests on is ruled.

| decision | question | state |
|---|---|---|
| D1 for whom | Q1 | ruled |
| D9 timing | Q2 | ruled |
| D7 the three observations | Q3 | ruled |
| D2 in what form | Q4 | ruled |
| D4 Python | Q5 | ruled |
| D6 the contract page | Q6 | ruled |
| D3 where in the tree, and how it reaches a user | Q7 | ruled |
| D5 tests | Q8 | ruled |
| D8 the copies outside the repository | Q10 | ruled |
| not in the draft: what becomes of the files beside this record | Q9 | ruled |
| not in the draft: how a copy of twelve whole files is cut into tasks | Q11 | ruled |

None is open. Every question of the five batches has a ruling.

## Not to do

From the human's request and the draft; each holds for the record, the tickets, the commits and the pull request.

- No absolute path of the machine this run is made on, and no name of a product, company, person or host.
- Nothing from the other folder that lies beside the skill's source folder: it holds one adopter's guides.
- No change, move or deletion of a copy of the skill outside this repository during this run: another session
  uses an installed one.
- A test never runs a script on a real repository: it makes its own in a temporary folder.

## Seen on the way

Not part of the cut; each is the human's to take up or to leave.

1. `agc trial` checks the path of `--file` as text (`tools/trial.ts:89-93`) and looks at the last part of it only
   (`:126`). With a committed link to a folder, a `--file` that goes through the link would be edited where the
   link points, outside the copy. Read, not run.
2. `agc trial` waits for its command in `spawnSync` (`tools/trial.ts:143`) and handles no signal, so a signal to
   it leaves the folder `agc-trial-*` behind. Read, not run.
3. The lane launcher reads nothing of what `agc feature start` prints when it exits 0
   (`tools/lane-launch.ts:1757-1760`); a warning of the start reaches nobody. See *The contract page against
   6.5.0*; ruling Q3 leaves it here.
4. `scripts/scan_guides.py` does not report a forbidden git command in a fenced block of commands when the
   command stands directly after text that is not Latin, with no space between (*Trial*, 7). In a code span it
   is reported.
5. `scripts/prepare_clone.py`, each seen in a run (*Trial*, 9). With two different signals back to back the exit
   code is either signal's, while `--help` promises one code for each signal. A `--remove` that is stopped once a
   lane's `.git` file is gone leaves that lane for good. A `--remove` that is stopped between the marker and the
   last folder leaves a folder that every later run refuses. With a linked work tree as `--repo`, `--to` can land
   inside the primary checkout. With a tracked `.current` that is a link, the note says that the clone has no agc
   config, while the clone reaches the folder outside, for writing too. An interrupted run leaves the parent
   folder of `--to` that it made. Left out with no line: `CLAUDE.local.md`, a `const-*.md` or the exclude file
   when it is a link, and at `--remove` a lanes folder that is a link.
6. `scripts/lane_seed_test.py`, each seen in a run (*Trial*, 10); no case gave a wrong verdict or left a folder.
   Its clone does not carry the repository's own git identity: where no other identity exists, a run took 20.7
   seconds in place of 0.6. When `scripts/serve_check.mjs` stops with exit 2, one message holds the full path of
   the temporary folder. In cases 9 and 11 a line above the `PROBLEM` reads as good news.
7. The other scripts, each seen in a run unless marked (*Trial*, 11). `assets/copy_run.py`: one `SIGTERM` while
   git writes a copy of 20,000 files leaves the copy and a running git (12 of 12 runs; none of 10 with 3,000
   files); on Linux an interrupted run should take about 15 seconds (read, not run); the command can change the
   `.env` of the work tree through the link, while `--help` says that the work tree is not changed; `--replace`
   through a link that stays inside the copy is carried out, against `--help`; a process that the command starts
   in a session of its own outlives a signal; an `.env` that is committed is copied with the commit.
   `scripts/scan_guides.py` does not look for private content in the front matter of a guide.
   `scripts/serve_check.mjs`: an `--out` that is a file or a broken link ends in a stack trace with exit 1;
   `NO ROLE GUIDES` is exit 1, which `--help` does not say; a config without `schema_version` is rewritten by
   the read. `scripts/install_guides.py`: `--dest ..x`, a legal name, is a usage error, and `--dry-run` prints
   `config: roleGuides set`. `scripts/ref_check.py`, read and not run: without `--agc` and without an `agc`
   command on the `PATH` it goes on with no agc install and says nothing (`:121-124`);
   `scripts/lane_seed_test.py` and `scripts/serve_check.mjs` stop there and say what to pass.
8. tmux is not installed on the machine of this run: 18 of the 29 tests of `test/e727-tmux-driver.test.mjs` fail
   there, on unchanged `main` too (*Trial*, 13).

## Tickets

- E738 — The skill's twelve files stand in `skills/agc-role-guide-design/` as the human approved them, CI shows
  the Python of its runner, three documents that describe the tree name the folder, and the architecture map's
  citations follow (`docs/tickets/E738.md`; 19 scenarios). Rulings Q1, Q2, Q5 part 3, Q7, Q8 part 6, Q9 and Q11.
- E739 — The documents say where the skill is, how to start it and what it needs; the install guide states four
  behaviours of `agc feature start`; the contract page is corrected and labelled 6.5.0; the folder beside this
  record goes (`docs/tickets/E739.md`; 8 scenarios). Rulings Q3, Q5 part 2, Q6, Q7, Q9 and Q11.
- E740 — Tests of `scripts/prepare_clone.py`: the draft's cases 1 to 7 and the normal clone
  (`docs/tickets/E740.md`; 13 scenarios). Rulings Q5 and Q8.
- E741 — Tests of `scripts/lane_seed_test.py`: cases 8 to 13 and the lane that gets the guides
  (`docs/tickets/E741.md`; 9 scenarios). Rulings Q5 and Q8.
- E742 — Tests of `scripts/install_guides.py`: cases 14 to 16 and the plain install (`docs/tickets/E742.md`;
  8 scenarios). Rulings Q5 and Q8.
- E743 — Tests of `scripts/serve_check.mjs`: case 17 and its three verdicts (`docs/tickets/E743.md`;
  4 scenarios). Ruling Q8.
- E744 — Tests of `assets/copy_run.py`: case 18 and the plain runs (`docs/tickets/E744.md`; 9 scenarios).
  Rulings Q5 and Q8.
- E745 — Tests of `scripts/scan_guides.py`: nothing to report, and one finding (`docs/tickets/E745.md`;
  3 scenarios). Rulings Q5 and Q8 part 4.
- E746 — Tests of `scripts/ref_check.py`: a path that exists, and one that does not (`docs/tickets/E746.md`;
  3 scenarios). Rulings Q5 and Q8 part 4.
- E747 — Tests of the four layouts from install to lane, each ending with `SERVED` and `LANE GETS THE GUIDES`
  (`docs/tickets/E747.md`; 5 scenarios). Rulings Q5 and Q8 part 1.
- E748 — Each release reads the contract page against what changed and labels it with the new version: a step of
  the preparation and a criterion of the gate (`docs/tickets/E748.md`; 7 scenarios). Ruling Q6.

Eleven tickets, 88 scenarios. No ticket has a design source or a scenario for a device or a person. The `source`
field of each is empty: the repository is public, and no tracker item stands behind the request.

## Cases that no scenario covered

On 2026-12-29 one fresh subagent for each ticket read that ticket and the section *Every decided case has a
scenario* of `docs/ticket-format.md`, nothing else, and listed the cases that the ticket's prose decides and no
scenario covers: 86 in all. Each was answered with a scenario line, with a corrected sentence or with a reason.
No case needed a new decision of the human. What was run for the answers is *Trial*, 15.

Three kinds came back from most test tickets and have one answer each:

- **P, the check for a missing `python3`** ("each test", "the message begins", "before it builds anything"; 15
  cases). The scenario's command now gives a `PATH` that holds no program and asks for one error that holds
  `python3 is not installed` for each test of the file, with as many failures as tests. A test that builds first
  fails there for a missing git and is counted. "Begins" became "holds", the word of the scenario of E727.
- **X, "or does not exit 0"** (7 cases). The sentence is gone. Q5, part 2, is about a machine without `python3`,
  and that case has the scenario.
- **W, how a test is written** (temporary folders and their removal, no repository outside them, the environment
  of a run, the 20 seconds of a run, a script that is started and never imported, `--agc` always given; 21
  cases). Each ticket now says that no scenario checks these bullets and that the code reviewer holds the test
  file against them. They show in the test's code, or only when a script hangs or a machine differs. Three of
  them are house rules of this repository's qa-engineer guide (`.claude/skills/agc-qa-engineer/SKILL.md:23-25`).
  The 30 seconds of a run that is interrupted are asserted by that run's scenario.

| ticket | listed | how they were answered |
|---|---|---|
| E738 | 4 | Which of the two lists of `test/release-staging.test.mjs` gets `skills/`: a corrected sentence with the reason, five tests of that file fail with the other list. That the CI step cannot fail quietly: a corrected sentence and a line of S14, the test compares each step whole. The spaces of the row of `CLAUDE.md` and of the line of `CONTRIBUTING.md` (2 cases): S16 and S18 now match them. |
| E739 | 20 | 19 by scenario lines that compare word for word: the five sentences at their place in the bullet (S1, 5 cases), the nine lines of the new section (S2, 9), the paragraph alone between the table and `Semantics:` (S3, 2), the bullet on `python3` (S5, 1), the line of sources of the contract page (S7, 1), 6.5.0 on one line of each file (S6, 1). One, that `npm run check:md-tables` exits 0, by a corrected sentence: it exits 0 before the ticket too, and CI runs it on the lane's branch. |
| E740 | 6 | P 2, X 1, W 3. |
| E741 | 5 | P 1, X 1, W 2. The skip of S3 under root: the ticket now says that no scenario checks it; it cannot be set up without root, and CI does not run as root. Besides the five: S6 now names the second `PROBLEM` line. |
| E742 | 6 | P 2, X 1, W 2. A destination in `.git` that is refused and written to all the same: S6 now asks that `.git` holds the paths it held before and no other. |
| E743 | 2 | W 1. What `--out` holds in the two failing verdicts: lines in S2 and S3. |
| E744 | 6 | P 2, X 1, W 2. The run's `TMPDIR` after an interrupt: S6 and S7 now say that the copy is gone, which the ticket defines as the folder gone and the `TMPDIR` empty. |
| E745 | 8 | P 3, X 1, W 4. |
| E746 | 7 | P 2, X 1, W 4. |
| E747 | 10 | P 3, X 1, W 3. What the two checks leave behind (3 cases): a corrected sentence, *both checks hold* now means the two checks and the state after them, and every scenario asserts it. |
| E748 | 12 | 11 by scenario lines that compare word for word: the 14 lines of the new step (S2, 9 cases, one of them that the step holds no list of the 15 files of its own) and the two lines of AC9 with the 15 paths (S4, 2 cases). One, `npm run check:md-tables`, as in E739. |

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E738 | — |
| 2 | E739 | E738 |
| 2 | E740 | E738 |
| 2 | E741 | E738 |
| 2 | E742 | E738 |
| 2 | E743 | E738 |
| 2 | E744 | E738 |
| 2 | E745 | E738 |
| 2 | E746 | E738 |
| 3 | E747 | E741, E742, E743 |
| 3 | E748 | E739 |

- No two tickets of a wave name the same file in their allowed paths, so each is a lane of its own. Wave 2 has
  eight lanes. The lane launcher opens three at once unless `laneLaunchLimit` says otherwise
  (`docs/config.md:373-392`; this workspace does not set the key), and the others wait their turn. Earlier
  records planned a first wave of 7 and of 11 tickets
  (`docs/discussions/2026-12-25-doc-check-and-readme-highlights.md:133`,
  `docs/discussions/2026-12-05-merged-waves.md`).
- Run time, as said to the human with the request for approval: about 7 to 9 hours for the three waves, most of it
  the second. The basis is two measured runs of 2026-12-29. E734, one ticket with 10 scenarios: 56 minutes from
  `run-started` to `wave-closed`, about 29 of them the lane's work and about 27 the closing of the wave
  (`docs/discussions/2026-12-29-answers-in-the-chat-program.md:399-401`). E735 to E737, one lane with 36
  scenarios: 111 minutes from the lane's first commit to its last review (`d1c35f29`, `7dd544a5`) and 25 minutes
  from there to the merge of the wave's pull request (`84aabc0b`), by the commit times of `git log`. Both give
  about 3 minutes of lane work for a scenario and about 25 minutes for a closing. By that, wave 1 (19 scenarios,
  17 of them commands) is about an hour and a quarter with its closing, and wave 3 (two lanes side by side, 5 and
  7 scenarios) about three quarters of an hour. Wave 2 has 57 scenarios in eight lanes, three at a time: about an
  hour of lane work if nothing else counted. But every lane runs the whole suite before its review passes,
  `scripts/test-lock.mjs` lets one such run go at a time across all lanes, and one run took 6.7 minutes on this
  machine when little else ran, 11 minutes beside other work and 17.4 minutes while eleven subagents were reading
  (`duration_ms` of the three runs of this session, the last two those of *Trial*, 13 and 14). With two runs for
  each lane that is 16 runs, 3 to 4.6 hours at the two slower speeds, in which the lanes mostly wait for each
  other; the closing merges eight lanes. So wave 2 is put at 5 to 7 hours. No wave of eight lanes has been
  measured, and all lanes draw on one account's quota, so the figure has a wide margin.

## Review

2026-12-29 and 2026-12-30, `ticket-reviewer` as a subagent, three rounds: 2 challenges that blocked and 8 pieces
of advice, all of which went into the tickets and this record. It replied `close` in the third round.

- E738, blocking: the line that it adds to `CLAUDE.md` and the three that it adds to the CI workflow move lines
  that `docs/agent-map.md` cites, and the map was not among the allowed paths, so the checker of citations would
  have failed in the lane. Corrected by this role: the map is an allowed path, the ticket names the six citations,
  and S19 runs the checker (*Settled while cutting*, 3; *Trial*, 16).
- E738 and E739, blocking: the copy and the deletion of twelve whole files do not fit the 300 lines of a task. It
  went to the human as Q11 and was closed by that ruling on 2026-12-30.
- Advice taken: S6 of E748 reads the version from the contract page and no longer from `package.json`, so that a
  release between E739 and E748 does not fail it; the new section of the install guide says what a person does who
  runs agc through `npx` (point 4); the sentence for `README.md` names the path, as Q7 has it; point 6 says why
  case 18 has no stand-in for git; S2 of E742 names the layout of its config; the basis of the run time, with a
  third time for the suite, and the release workflow (point 17); "holds" for "begins" in point 7; and in the row
  of Q11 the fourth earlier ruling of its kind, R8 for E586, which the third round found missing.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-30 | human | The ticket files E738 to E748; the wave table (three waves: E738; then E739 and the seven tickets E740 to E746, each after E738; then E747 after E741, E742 and E743, and E748 after E739); the rulings Q1 to Q11, each taken as recommended, which the request for approval said and which the human confirmed as their own with this approval; and the 17 points of *Settled while cutting*. The request listed the 17 one by one and marked these for the human to look at: three waves, where Q8 names the wave after the first (point 1); a release does not stage `skills/` (point 2); case 18 has no stand-in for git and so leaves the letter of Q8, part 3 (point 6); one test is skipped where the suite runs as root (point 8); the tests make files with the name of a credential, in temporary folders only (point 9); the release check stands as the second of nine steps of the preparation and as the gate's criterion AC9, and the PASS write becomes AC10 (point 13); a document's new text is checked word for word (point 15); and how a test is written has no scenario, and what a `python3` does that is found and fails is not decided (point 16). It said of Q11 that four earlier rulings had given five tickets an exception of its kind, which the row of Q11 names, and that this record applies Q11 to E738 and E739 only and makes no general rule of it. It gave the run time as about 7 to 9 hours for the three waves, 5 to 7 of them the second, with a wide margin. It said that the eight points of *Seen on the way* get no ticket, and that the folder beside this record goes to `main` with the commit of this record and stays until E739 deletes it (Q9). Between the request and the reply the human asked whether the plan brings the skill into agc; the answer repeated what the rulings Q1, Q3 to Q8 and Q10 hold and what the tickets do, and decided nothing. With the reply the human said to open the pull request of this record without auto-merge and not to merge it yet: it waits for the human's word, and the run cannot start before the record is on `main`. | the human's reply "核准, 但先不要打開 auto-merge, 這份先開 PR 就好, 先不 merge" to the request for approval, in this session |
