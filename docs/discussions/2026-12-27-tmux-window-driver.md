# A second way to open windows: tmux, on macOS and on Linux

Spec-workshop run, 2026-12-27. Approved by the human the same day (*Approval*). The run of the tickets waits for the
human's word.

This is the first of the four records of the second version of the run bot (B1, Q4). Three things get a record of their
own after it: answers in the chat program, a ticket assigned in the tracker, and Teams.

Source: the human's discussion report of 2026-12-26 and 2026-12-27, an untracked draft in the primary checkout that the
human named in this session, with its list of what was left for a second version; and the record of the first version,
`docs/discussions/2026-12-27-start-command-and-conductor-events.md`. Line numbers are those of `main` @ `0fc05166`.

## Survey

### What the first version left

- Its four tickets are `done` (`docs/tickets/E723.md:8`, `docs/tickets/E724.md:8`, `docs/tickets/E725.md:8`,
  `docs/tickets/E726.md:8`) and released in v6.3.0 (`gh release view v6.3.0`, published 2026-12-27).
- The event file has never been written in this clone: `.current/.config.json` holds no `conductorEvents`, and the
  directory `git rev-parse --git-common-dir` prints holds no `agc-conductor-events.jsonl`. The recorded run is the one
  of E723–E726, at step `done` (`conductor.mjs state`); a person started it by hand.
- The program outside agc (the bridge) and its watchdog are in another repository. Nothing in this repository shows
  how far they are.

### Linux and tmux

- **One interface, one implementation.** A window is opened, read, typed into, looked for and closed through
  `WindowDriver`, five actions (`tools/lane-launch.ts:190-196`). The only implementation drives iTerm2 through
  `osascript` (`tools/lane-launch.ts:1598-1630`). It is built in two places: the lane launcher's host dependencies
  (`tools/lane-launch.ts:1693`) and the conductor's (`tools/conductor.ts:1481`), so the start command of E726 opens
  its conductor through it too.
- **The host check.** `itermInstalled` is true only on `darwin` with iTerm2 in one of two folders
  (`tools/lane-launch.ts:1632-1635`). Without it the launcher and the conductor refuse with
  `iTerm2 is not installed; only iTerm2 is supported` (`tools/lane-launch.ts:72`, `tools/lane-launch.ts:1583`), and
  the conductor adds the fix `install iTerm2` (`tools/conductor.ts:66`).
- **What is not tied to iTerm2.** A window id is a string everywhere outside the driver (`tools/lane-launch.ts:167`,
  `tools/conductor.ts:48`, `tools/conductor-events.ts:14-29`); only the driver asks for digits
  (`tools/lane-launch.ts:1617-1620`). The signs that the launcher reads on the screen are plain strings
  (`tools/lane-launch.ts:30`, `tools/lane-launch.ts:38`, `tools/lane-launch.ts:44-50`). The command that a window runs
  is a POSIX shell line (`tools/lane-launch.ts:699-708`).
- **One more place that knows only the Mac.** The path of the managed settings file of Claude Code is the macOS one
  (`tools/lane-launch.ts:55`, `tools/lane-launch.ts:1698-1699`). A file that cannot be read counts as one that does not
  set `fallbackModel` (`tools/lane-launch.ts:1574-1579`), so on Linux that check would pass without looking
  (`tools/lane-launch.ts:1591-1594`). The path on Linux is not verified.
- **Other programs the source runs:** `git`, `gh`, `az`, `node`, `tar` and `osascript`, the last one only in the
  driver (searched in `tools/`, `scripts/`, `bin/`, `guards/`, `lib/`, `transport/`, `prompts/`, `index.ts`).
- **Tests.** The whole suite runs on Linux in CI (`.github/workflows/ci.yml:11`), where no iTerm2 exists, so every
  test of a window uses a stand-in. Fourteen test files and one fixture name iTerm2 or the driver (`grep -l -i -E 'iterm|windowdriver'` over
  `test/*.test.mjs` and `test/fixtures`; the count was corrected after the ticket review).
- **Texts that name iTerm2 or the Mac as a condition:** `README.md:180`, `README.md:213`, `README.md:265`,
  `docs/config.md:638`, `docs/bridge-contract.md:110`, `docs/bridge-contract.md:120`, `docs/bridge-contract.md:125`,
  and the introduction that the server sends to every session, `content/server-introduction.md:12`.
- **The contract with the bridge.** The event file's `window` is a string, the id as the conductor prints it
  (`docs/bridge-contract.md:184`); the version of the contract rises only when a field is renamed or changes its
  meaning (`docs/bridge-contract.md:268-269`).
- **Where a choice of the driver could live.** `.current/.config.json` is tracked in this repository
  (`git ls-files .current/.config.json`; `"artifacts": "repo"`, `.current/.config.json:5`), so a key in it is the same
  in every clone of it, on the Mac and on a machine in the cloud. `agc init` records `"artifacts": "local"` by
  default, where the file is each clone's own (`docs/config.md:224-247`).
- **tmux had not been tried before this run.** It was not installed on the human's Mac (`which tmux`, before Q3);
  Homebrew was. The feasibility note of the lane launcher says the same of 2026-11 and names `tmux new-session -d`
  with `send-keys` as untested (`git show '0785f187^:specs/e443-phase0-host-check.md'`, part "方案 B"). That note found
  two things about iTerm2 only by trying: a folder that is not trusted stops at the trust screen, and the prompt cannot
  be given on the command line (part "方案 A"). *Trial* is the first try.
- **What Claude Code's documentation says** (the Markdown pages under `code.claude.com/docs/en/`, read 2026-12-27; a
  subagent read them first, and each line below but the last was then found in the page itself):
  - The managed settings file is `/etc/claude-code/managed-settings.json` on Linux and WSL, with the same optional
    directory `managed-settings.d/` beside it as on macOS (`managed-settings.md`, the lines "Linux and WSL" and
    "File-based").
  - A login is kept in the Keychain on macOS and in `~/.claude/.credentials.json` on Linux. On macOS that file is used
    too when the Keychain rejects the write, "such as when it's locked in an SSH session" (`authentication.md`).
  - A token from `claude setup-token` is described "for CI pipelines, scripts, or other environments where interactive
    browser login isn't available" (`authentication.md`). The automatic continue after a usage limit "is on by default
    in interactive sessions signed in with a claude.ai subscription" (`interactive-mode.md`). The pages do not say
    whether a session signed in with such a token counts, and that part names no operating system and no tmux.
  - "`tmux` has known limitations on certain operating systems and traditionally works best on macOS", said of the
    split panes of agent teams (`agent-teams.md`). Nothing was found about keys that a script sends.
  - The field `hasTrustDialogAccepted` of `~/.claude.json`, which the launcher reads (`tools/lane-launch.ts:52`,
    `tools/lane-launch.ts:1565-1572`), is not named in the pages the subagent read; `settings.md` says only that the
    file holds "per-project state such as trust decisions" (the subagent's reading, not opened again).

### The three later things

The three parts below are what the survey found for the things that get records of their own. B1 and Q4 rest on them.
They are checked again when those records are written; nothing in them is cut here.

### Answers in the chat program

- **Three ways today.** The human's answer comes in the conductor's window, in the integrator's window, or as a pull
  request to the target branch (`docs/unattended-mode.md:203-205`).
- **Who stores a reply.** The conductor's session turns each reply that the human gives in its window into an
  `answer` call and never stores a reply the human did not give (`docs/unattended-mode.md:582`). There are five forms
  of the call (`tools/conductor.ts:35`) for seven cases (`docs/unattended-mode.md:586-594`).
- **What the session adds.** It looks at the open question first (`docs/unattended-mode.md:583-584`), stores an
  unclear reply at once and asks afterwards (`docs/unattended-mode.md:600-607`), puts in front of the words what they
  refer to, quoted, so that the text says by itself what was decided (`docs/unattended-mode.md:611-617`), and shows
  the human the line that `answer` prints (`docs/unattended-mode.md:619`).
- **`--ratify` covers what the last list printed** (`docs/unattended-mode.md:576`).
- **After the store.** The integrator moves the replies into the manifest with `take-answers`
  (`docs/unattended-mode.md:466-469`). When no integrator is open, `answer` prints the command that opens one, and at
  step `done` the conductor runs it once the human has finished answering (`docs/unattended-mode.md:623-629`).
- **The contract says no.** No command takes an answer from the bridge, and nothing is answered through the event
  file (`docs/bridge-contract.md:131-132`, `docs/bridge-contract.md:149-150`). B7 of the first record ruled so for the
  first version.

### Teams

- No chat program is named in the source, the served texts or the user documents (`git grep -i` for the two names
  outside `docs/discussions/`, `docs/tickets/` and `docs/backlog.md`: nothing). agc is tied to none (B10 of the first
  record).

### A ticket assigned in the tracker

- **The start command takes a record**, nothing else (`tools/conductor.ts:35`, `docs/bridge-contract.md:10-12`). B2
  of the first record: the human names the one discussion record to run.
- **A ticket file does not name its record.** Its fields are `id`, `title`, `priority`, `depends on`,
  `allowed paths`, `needs device or person`, `status`, `source` and `design` (`docs/tickets/E723.md:1-11`). The start
  command goes from the record to its tickets (`docs/bridge-contract.md:91-103`).
- **The tracker mirror is one-way**, repository to tracker, and only when a person asks for it; what is edited on the
  tracker is never read back (`docs/ticket-format.md:184-188`).
- **The tracker map is a local file** in git's own directory and does not travel with a clone
  (`docs/ticket-format.md:204-207`). No code reads it (searched in `tools/`, `scripts/`, `bin/`). In a public
  repository a ticket file holds no item number (`docs/ticket-format.md:192-193`).
- **A stop's open question is never posted to a tracker item by a tool** (`docs/ticket-format.md:197-198`).

## Trial

Made on 2026-12-27 on the human's Mac (macOS 27.3, Claude Code 2.1.358) after Q3, with tmux 3.8a, installed from
Homebrew for it. A scratch script built a `WindowDriver` on tmux and took the rest from agc's own built code:
`launchCommand`, `sessionOpenCommand` and `closeWindow` of `dist/tools/lane-launch.js`. The session was given no
prompt; `closeWindow` typed `/exit`.

The five actions were made like this. `open` is `tmux new-session -d -s <name>` in the primary checkout, then the
command line typed with `send-keys -l` and `Enter`, as the iTerm2 driver types it into a new window
(`tools/lane-launch.ts:1604-1607`). `contents` is `capture-pane -p`. `writeText` is `send-keys -l`, with `Enter` for
a new line. `exists` is `has-session`. `close` is `kill-session`. A window's id was the name of the session.

- **A window of 200 columns and 50 rows.** The session of a conductor's window (`tools/lane-launch.ts:699-705`) came
  up. The ready mark `permissions on` (`tools/lane-launch.ts:30`) was on the screen 2.1 seconds after `open`, in the
  line `⏵⏵ bypass permissions on (shift+tab to cycle)`. `closeWindow` (`tools/lane-launch.ts:1522-1545`) answered
  `closed` after 1.9 seconds: the typed `/exit` was on the screen before `Enter`, the session ended, the shell left
  with it (`; exit`, `tools/lane-launch.ts:706-708`), and tmux removed the session by itself, so `close` was never
  called. After that `exists` was false.
- **tmux's own default size**, 80 columns and 24 rows: the same; ready mark after 1.0 second, `closed` after 1.9.
- **An id that is gone.** `capture-pane` and `kill-session` exit 1. When no session is left the tmux server ends too,
  and the message is then `no server running on <socket>`, not that the session is missing.
- **Environment variables.** Two sessions on one tmux server, the first created by a process with a variable set to
  `first`, the second by a process with the same variable set to `second`: the shells of both printed `first`. A
  session gets the environment of the server, which is that of the process that created the first session. A switch
  kept in an environment variable would not reach every window.
- **The hosted CI image.** The software list of GitHub's Ubuntu 24.04 image does not name tmux (`Ubuntu2404-Readme.md`
  of `actions/runner-images`, read 2026-12-27), and CI installs no system package today
  (`.github/workflows/ci.yml:16-33`).
- **Reading git's own config** has precedents in the source (`bin/agc-init.mjs:1844`,
  `tools/merge-invariants.ts:384`). In a scratch repository, a value set with `git config` in the primary checkout was
  read back from a linked worktree, and `git status` showed no change: every worktree of a clone sees it, and git
  never tracks it.
- **Which agc a second repository uses.** In this host agc is registered once for every project, from the built files
  of this checkout (`claude mcp get agent-governance-mcp`). A change that is merged here and pulled into this
  checkout is therefore what a run in another repository on this Mac uses, before any release.

Not tried: the slash line of a role prompt and its second try after `Unknown command`
(`tools/lane-launch.ts:1501-1518`); a session that runs for hours, the signs of a usage limit, and the question about
background work at `/exit`; a person attached to the session with a terminal of another size while the script reads
it; a Mac with no user signed in at the screen; Linux.

### A second trial, while the tickets were cut

Made on 2026-12-27 after Q8 and Q9, on the same Mac with the same tmux, each time on a socket of the trial's own and
with no config file (`-f /dev/null`). A stand-in program put its terminal into raw mode and wrote down every byte it
was sent.

- **A `;` at the end of a text is lost.** `send-keys -l -- 'abc;'` delivered `abc`, and `;` alone delivered nothing:
  tmux takes a `;` that ends an argument for the end of the command. With a backslash before it (`abc\;`) the program
  got `abc;`. With that backslash before the last `;` alone, these texts arrived whole too: four `;`, 2 000 `;` in one
  call, `a;;`, and texts that end with a backslash and a `;`.
- **A long text is refused.** 4 000 bytes arrived whole. 20 000 bytes of one letter, and 6 000 Chinese characters
  (18 000 bytes), were refused with `command too long`, exit 1, and nothing arrived.
- **Line breaks and Enter.** A line feed inside a text arrived as a line feed (`0a`), a carriage return as `0d`, and
  the key `Enter` as `0d`. `paste-buffer` turned the line feed into a carriage return unless it was called with `-r`.
- **Chinese text** arrived byte for byte and came back whole from `capture-pane`, also from a server that was started
  with `PATH` and `HOME` alone, without `LANG`; with `-u` and without it.
- **What tmux answers for a window that is not there**, each with exit 1: `error connecting to <socket> (No such file
  or directory)` when nothing was ever started on the socket; `can't find session: <name>` while the server runs;
  `no server running on <socket>` after the last session has ended. The file of the socket stays when the server ends.
- **A name is matched by its beginning** unless the target starts with `=`: `has-session -t agc-envprobe` exited 0 for
  a session named `agc-envprobe1`, and `-t =agc-envprobe` exited 1. A second session of a name that exists is refused
  with `duplicate session: <name>`.
- **The environment a window gets.** The shell that the trial ran in, a command of a Claude Code session, held twelve
  variables of that session: `CLAUDECODE`, `CLAUDE_PID`, `CLAUDE_EFFORT` and nine that begin `CLAUDE_CODE_`, among
  them `CLAUDE_CODE_SESSION_ID`, `CLAUDE_CODE_CHILD_SESSION` and `CLAUDE_CODE_MESSAGING_TOKEN` (the names were read
  with `env`; no value was printed). A server started with eleven variables of the caller and no other (`HOME`,
  `USER`, `LOGNAME`, `SHELL`, `PATH`, `TMPDIR`, `TMUX_TMPDIR`, `LANG`, `LC_ALL`, `LC_CTYPE`, `SSH_AUTH_SOCK`) gave its
  window those of them that were set, what tmux and the shell add (`TERM`, `TMUX`, `TMUX_PANE`, `PWD` and the like),
  and none of the twelve. What Claude Code does with the twelve in a session that inherits them was not tried.
- **Copy mode.** A pane that was put into tmux's copy mode took no text: `send-keys` exited 1 with `no current
  client`, and the program got nothing. After `copy-mode -q` the text arrived; outside a mode `copy-mode -q` exits 0
  and does nothing.
- **Claude Code itself**, opened in a tmux window of such a server, in plan mode, in the primary checkout
  (`claude --model haiku --permission-mode plan`). Two lines typed with `send-keys -l`, a line feed between them,
  stood in the input as two lines of one message, and nothing was sent. One `Ctrl+C` emptied the input. `/exit` and
  `Enter` ended the session, and the window was gone by itself. Claude Code's documentation names `Ctrl+J`, which is
  the line feed, as a way to a new line that "works in any terminal without configuration" (`interactive-mode.md`
  under `code.claude.com/docs/en/`, read 2026-12-27). A first try opened the session with no permission mode named. It
  came up in the mode this Mac starts in (`auto mode on`), which the trial's own test for a ready session did not
  know, so the trial typed nothing and ended the session.
- **Claude Code refuses to run without permission prompts for root.** Its documentation says of the refusal that it
  "means you started or allowed `bypassPermissions` mode as root or under `sudo`" and tells the reader to start as a
  non-root user (`permission-modes.md`, same place, read 2026-12-27). Every window of a run is opened in that mode
  (`tools/lane-launch.ts:699-705`).
- **A prototype** of the driver and of the choice between the two kinds of window was applied to a scratch copy of
  `main` (`agc trial`) and built there. On real tmux, with the stand-in program, `/bin/sh` as the shell, an empty home
  directory and a socket in a directory of the trial's own, its driver passed 47 checks: the texts above byte for
  byte, the `;` kept and the long texts sent in pieces; the three answers for a window that is not there; an id that
  is only the beginning of another name; the environment; copy mode; and agc's own `startSession` and `closeWindow`
  (`tools/lane-launch.ts:1501-1549`) on a tmux window whose stand-in printed the ready line. That stand-in got the
  slash line, a prompt of two paragraphs as one message, and `/exit`.
- **Who runs the suite in CI.** The `Test` step of `ci.yml` (`.github/workflows/ci.yml:33-34`), and the release
  workflow, whose `start` runs `npm test` (`.claude/skills/agc-release-engineer/scripts/release.mjs:1127-1128`,
  `.github/workflows/release.yml:105`, `.github/workflows/release.yml:115`). Both run on `ubuntu-latest`
  (`.github/workflows/ci.yml:11`, `.github/workflows/release.yml:54`).
- **The tmux that CI will have.** The software lists of GitHub's runner images for Ubuntu 22.04, 24.04 and 26.04 do
  not name tmux, and the list for 24.04 carries the notice that the label `ubuntu-latest` "will use Ubuntu 26.04 in
  November 2026" (the readme files under `images/ubuntu/` of the repository `actions/runner-images`, read
  2026-12-27). Ubuntu 26.04 ships tmux 3.6a, 24.04 ships 3.4 and 22.04 ships 3.2a (`packages.ubuntu.com`, read the
  same day). The manual of 3.2a and of 3.4 has what the driver uses that is newest, `copy-mode -q` ("cancels copy
  mode and any other modes"); a target that begins with `=` for an exact match is in tmux since 2.1, `send-keys -l`
  since 1.7, and the backslash before a `;` since 0.9 (the manual at the tags `3.2a` and `3.4` and the change log in
  the tmux repository, read the same day). Nothing was run on any of these versions: the trials ran on 3.8a only, and
  the first run of the driver on another tmux is the CI run of the ticket's own tests.
- **A login shell changes `PATH`.** A window whose shell was `/bin/sh`, opened from a caller whose `PATH` began with
  a directory of the trial's own, had the system's directories first in its `PATH` and the caller's after them: on
  macOS the system's start file of a login shell orders the path anew. `HOME`, `LC_CTYPE`, `SSH_AUTH_SOCK`, `USER`
  and `LOGNAME` arrived as they were given.
- **What the change moves in the suite.** The suite was run three times, each time on a scratch copy of `main`
  (`agc trial`), which is not a git repository. Unchanged: 5 476 tests, 8 fail, each because the copy is no git
  repository (one test of the paths tracked under `.claude/`, six of the check that no test reads a document, one
  of the partition test). With the prototype, in which the stand-in that says whether iTerm2 is installed
  (`itermInstalled`, `tools/lane-launch.ts:206`) gives way to one that gives the refusal of the choice: 317 fail,
  in 33 more files, nearly all through one shared stand-in of the tests, `test/fixtures/e443b/harness.mjs:294-297`.
  With that harness brought in line and the step that installs tmux added to both workflows: 27 fail, the same 8 and
  19 more, in seven files: `test/e704-conductor-precheck.test.mjs` (8) and `test/e493-launcher-precheck.test.mjs`
  (4), which make a stand-in of their own; `test/e714-served-rules.test.mjs` (2), which makes one too and checks the
  sentence of the introduction; `test/e443b-window.test.mjs` (2, a test and its subtest), which expects the sentence
  that goes; `test/e466-rotation.test.mjs` (1), which expects the conductor to hold the iTerm2 driver; and
  `test/e427-ci-wiring.test.mjs` (1) and `test/e405-release-workflow.test.mjs` (1), which compare the steps of a
  workflow with a fixed list. `test/e577-launcher-request-queue.test.mjs:334` passes the old stand-in on by its
  name and did not fail. Three files read the harness's counter of that stand-in, `calls.iterm`
  (`test/e443b-scheduling.test.mjs`, `test/e550-relaunch-after-sendback.test.mjs`,
  `test/e552-resume-ruled-ticket.test.mjs`); the trial kept the counter, so they did not fail.
- **The commands of the tickets' document scenarios** were run in a scratch copy, in `sh`, `bash` and `zsh`: seven
  commands, each of which fails on today's files and passes on a draft of the changed ones (the two workflows, the
  two documents for contributors, the earlier ticket's verification line, the README, the config document and the
  contract document; for the command that runs the driver's tests without tmux, a sample test file stood in). The
  eighth, the check of the architecture map's citations, passes in the checkout as it is.

### A third trial, after the ticket review

Made on 2026-12-27, on the same Mac and tmux, after the first reply of ticket-reviewer (*Review*). The first three
points repeat or use what the reviewer had tried.

- **A long command typed into a new session is lost.** In `zsh`, `bash` and `sh`, each with a home directory of
  the trial's own, a command of 705 bytes that was typed right after `new-session` ran. One of 1 505 bytes did not
  run in `zsh` and in `sh`; in `bash` it ran, and did not run once the shell's start file waited a second. The
  shell stayed open with nothing started. The reviewer had found the limit at about 1 024 bytes.
- **Two other ways of giving the command ran every time**, with a start file that waited a second, at 1 505 and at
  6 005 bytes, in all three shells. One: the command as the argument of the shell, the session's program being
  `<shell> -l -i -c <command>`. The other: the command in a variable of the session's environment and a short line
  typed, `eval "$AGC_WINDOW_COMMAND"`. In both, the shell read the start files it reads for a typed command (two for
  `zsh`, one for `bash`, one for `sh`), and the session ended with the command.
- **The lane command of this repository** is 661 bytes and the integrator's 534, with no launch option set
  (`sessionOpenCommand(launchCommand(...))` of `dist/tools/lane-launch.js`, with a lane worktree path of 52 bytes).
  Whether an iTerm2 window loses a long command in the same way was not tried.
- **A shell that is given a command reads its start files first, also on Linux.** In the source of `dash`, the
  `/bin/sh` of Ubuntu, the option `-l` makes a login shell (`src/options.c:231-232`), and a login shell reads
  `/etc/profile` and `$HOME/.profile` before the command of `-c` is run (`src/main.c:150-174`; the `dash`
  repository at `git.kernel.org`, read 2026-12-27). Not run on Linux.
- **A pane is named with a colon** (the reviewer's trial): `capture-pane`, `copy-mode` and `send-keys` answer
  `can't find pane: =<id>` for the target `=<id>`, and take `=<id>:`. This session's own trials had used the
  colon throughout.
- **A window takes the size of an attached terminal** (the reviewer's trial): after a terminal of 60 by 20 had
  attached and left, the session stayed at 60 by 19. The longest line that agc looks for on the screen has 58
  characters (`tools/lane-launch.ts:44-50`).
- **The command that runs the driver's tests without tmux** (E727 S14) was tried on six sample test files, in `sh`,
  `bash` and `zsh`, with node 22: it passes when every test fails with the message, and fails when one test is
  skipped, skips itself or is left to do, when all pass, and when a test fails without the message. The first form of
  that command passed a file with skipped tests; the reviewer found it.

After the reviewer's second reply, the same day:

- **Claude Code itself, opened the new way** (Claude Code 2.1.358, `zsh`, plan mode, no message sent to a model).
  The session came up with nothing typed. Two lines typed with a line feed between them arrived as two lines. After
  `/exit` the window was gone by itself. The earlier trial with Claude Code had typed the command.
- **Ctrl+Z loses a window that was opened this way** (the reviewer's finding, repeated). Sent to the pane of the real
  Claude Code session, with no key binding: the window was gone at once. With a stand-in program that suspends itself
  as Claude Code's documentation says Claude Code does: the window was gone in `zsh`, `bash` and `sh` when the
  command ended with `; exit`; without that, it was gone in `bash` and `sh`, and in `zsh` it stayed and took no
  more input. With `exec` before the program the window stayed in all three and the stand-in took no more input.
  Typed into a shell, as an iTerm2 window has it, the stand-in came back with `fg` in all three; the window then
  did not close by itself when the program ended.
- **A key binding of the server keeps the key away.** With `bind-key -T root C-z display-message <text>` given in
  the tmux call that makes the session, a Ctrl+Z typed in an attached client did not reach the program, in the three
  shells with the stand-in and with the real Claude Code session; text typed afterwards in the client arrived, and so
  did text sent with `send-keys`. Made a second time on the same server, the binding was there once. The client was
  attached without a terminal: `tmux attach` ran as the program of a session on a second socket, with `TMUX` taken
  out of its environment.
- **A command that ends with `\;`.** Given as the argument of the shell as it was, a command whose last word was
  `\;` reached its program without that word: tmux takes a `;` at the end of an argument for the end of its own
  command. With the rule that typing a text has (a backslash before a `;` at the end), the word arrived.

After the reviewer's third reply, the same day:

- **What the key binding does not hold back** (the reviewer's trial): a Ctrl+Z inside a bracketed paste, the key
  with Shift in the form `CSI 122;6u`, the key with Alt, and a key that a control-mode client (`tmux -C`, the mode
  behind `tmux -CC`) sends with `send-keys`. Held back: the key typed plain or in the form `CSI 122;5u`, also
  while the pane is in copy mode. This session's own check: with the binding in place, `send-keys C-z` reached the
  program. iTerm2 with `tmux -CC` was not tried; Claude Code's documentation names it as the suggested way into
  tmux (page *Agent teams*, read 2026-12-27).
- **The client of the attach recipe with its `TERM` set by hand**: with `screen` and with `xterm` the client
  attached and the binding held; with `dumb` it did not attach. A server without a config file gave its panes
  `tmux-256color` here. The package `ncurses-base` of Ubuntu 22.04 and 24.04 lists `screen`, `tmux` and
  `tmux-256color` (its file lists at `packages.ubuntu.com`, read 2026-12-27).

## Rulings

B-numbered rows are the human's own decisions, recorded as given. Q-numbered rows are rulings made in this session.

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| B1 | 2026-12-27 | What does this version discuss? | The four things that the first version left for a second one: answering questions in the chat program; Linux with tmux, then the cloud; Teams; starting a run by assigning one ticket in the tracker. Given by the human in reply to Q1, which had asked whether the tmux work alone is the scope. | — |
| Q2 | 2026-12-27 | The discussion report puts two more things beside the move to the cloud: a lane's window holds nothing that can push, and the bot has an account of its own that cannot merge its own pull request. Are they left out of this version? The human first asked which two things were meant; they were then named one by one, with what agc does today. | Yes. Neither is cut in this version. They get a discussion of their own once the machine in the cloud and the bot's account exist. | — |
| Q3 | 2026-12-27 | May tmux be installed on the human's Mac, and may spec-workshop try the five actions of the driver there before the next questions? | Yes. spec-workshop installs it and makes the trial; the session of the trial is given nothing but `/exit`. Done the same day: *Trial*. | — |
| B2 | 2026-12-27 | Is there a second repository to try things in? | Yes, if one is needed: the human offers a private repository of their own that already uses agc and has run fan-outs under a conductor. Seen on the human's word, its settings only: its config is tracked, the manifest tier and unattended mode are on, its pull-request host is GitHub, and its adapter stamps say agc 6.2.0. Given by the human with the answers to Q2 and Q3, not asked. With the answers to Q4–Q7 the human added that they bring that repository to agc 6.3.0 themselves. | — |
| Q4 | 2026-12-27 | Does each of the four things get a record, an approval and a run of its own, and in which order? The human first asked whether Slack is one of them. It is not a thing of its own: answering in the chat program is tried with Slack first (B11 of the first record), and the bridge is in another repository (B10 there), so nothing of the bridge is cut here; what is decided about it is recorded for the human to carry there. | Yes. Four records, each approved and run by itself, in this order: tmux and Linux; answers in the chat program; a ticket assigned in the tracker; Teams. This record is the first. | — |
| Q5 | 2026-12-27 | Who decides which kind of window a clone opens? Three ways were put: (A) agc decides by the machine alone, iTerm2 on a Mac that has it and tmux on any other machine that has tmux; (B) a key in `.current/.config.json`; (C) as A, with a switch of the clone's own that is kept in git's own directory and never tracked. | C. Without the switch agc decides by the machine, as in A. A clone that sets the switch opens the kind it names, and no other clone changes. Not B: where the config is tracked, as here and in the human's second repository, a key would force one kind on the Mac and on a machine in the cloud alike. Not an environment variable: a tmux session gets the environment of its server (*Trial*). | — |
| Q6 | 2026-12-27 | Where does the move to the cloud end on agc's side? | Here: agc runs its windows in tmux on Linux, and the documents say what each kind of window needs. In: the tmux driver, a host check that Linux passes, the path of the managed settings file for each system, and the list of what a machine needs before the first start, written for both kinds of window. Out: how a machine in the cloud is set up, the bot's account, the scope of its token, and any install script or image. The human sets the machine up after the tickets are merged. | — |
| Q7 | 2026-12-27 | Do the tests of the tmux driver open a real tmux? | Yes. They open real tmux sessions that run a small stand-in program, not Claude Code, and make the five actions on them. CI gets a step that installs tmux. On a machine without tmux these tests fail and say why; they are never skipped without a word. | — |
| Q8 | 2026-12-27 | Does this item have one check by a person: a real run under tmux on the human's Mac, in the second repository (B2), before its ticket counts as done? The trial had made the five actions only; it had sent no role prompt and run no wave. | Yes. The ticket holds one scenario for a person: in that repository, with the clone set to tmux, a run of an approved record that the start command starts goes through to its last wave. The ticket is merged first and stays at awaiting manual verification until the human has made the run and accepted it. That run is also the first real run of the start command. The change needs no release for it: on this Mac every project uses the agc of this checkout (*Trial*). | — |
| Q9 | 2026-12-27 | Is a real run on Linux left to the human's own move to the cloud, so that on Linux the tickets are checked only by CI, with real tmux and a stand-in program? Before the answer the human was told what Claude Code's documentation says of tmux on other systems than macOS (*Survey*), and that a run in a Linux virtual machine on the Mac was the other way. | Yes. No real run on Linux stands in the way of the tickets. agc opens Linux without one; what the human's first run there finds becomes a ticket of its own. | — |

## Open questions

None. Q1 was withdrawn: it asked whether this run cuts the tmux work alone, and B1 answers it.

## Not to do

- How a machine in the cloud is set up, the account of a bot, the scope of its token, and any install script or image
  (Q6). The human sets the machine up after the tickets are merged.
- The two things that the discussion report puts beside the move to the cloud: a lane's window that holds nothing
  that can push, and a bot's account that cannot merge its own pull request (Q2).
- A real run on Linux (Q9). What the human's first run there finds becomes a ticket of its own.
- The three later things, each in a record of its own (Q4): answers in the chat program, a ticket assigned in the
  tracker, Teams.
- The bridge program: it is in another repository (B10 of the first record).
- Windows.

## Settled while cutting

Decided by spec-workshop while the tickets were written, inside the rulings above. None of them was a question of its
own; the human sees this list before the approval.

The cut:

1. Two tickets in two waves. E727 is the driver alone, with its tests on real tmux and the CI step; nothing calls it
   yet. E728 lets a clone use it: the choice, the refusals, the documents, and the run by a person of Q8. So the
   driver is checked by itself, on the Mac and in CI on Linux, before anything depends on it.
2. The driver gets a file of its own, `tools/window-tmux.ts`. The iTerm2 driver stays where it is and as it is: a
   test reads its source text in `tools/lane-launch.ts` (`test/e507-iterm-timeout.test.mjs:41-53`).

The tmux windows (E727):

3. agc's windows are on a tmux server of agc's own: the socket is named `agc`, no config file is read, and UTF-8 is
   forced. agc never touches or reads a person's own tmux sessions and settings.
4. One tmux session for each window. Its id is `agc-` and eight hex digits chosen at random, never the number that
   tmux gives a session. Every call names the session exactly. An id of another form is refused before tmux is
   called, so neither driver ever acts on a window of the other.
5. A window starts 200 columns wide and 50 lines high. tmux's own size for a session with nobody attached is 80 by
   24; agc reads lines of the screen, and a wide screen keeps them from being broken. A terminal that a person
   attaches gives the window its own size, and the window keeps it. That is accepted: the longest line agc looks for
   has 58 characters, and the documents ask for a terminal of 80 columns or more. (Added after the ticket review,
   A4.)
6. The program of a window is the caller's shell, started as a login shell with the command as its argument
   (`-l -i -c`). It reads the start files that the shell of a newly opened terminal window reads, and the window
   ends when Claude Code ends. Nothing is typed to open a window: typed into a new session, a command of more than
   about 1 000 bytes is lost on macOS (*Trial*). The shell starts in the home directory, whatever directory agc was
   called in, so that the shell's start files run the same for every caller. No shell waits behind Claude Code, so
   nothing that agc types is ever run by a shell. (Changed after the ticket review, A3: the first cut typed the
   command, as the iTerm2 driver does.)
7. A window gets ten variables of the program that started the tmux server, and no other: `HOME`, `USER`,
   `LOGNAME`, `SHELL`, `PATH`, `TMPDIR`, `LANG`, `LC_ALL`, `LC_CTYPE` and `SSH_AUTH_SOCK`. The trial passed an
   eleventh, `TMUX_TMPDIR`; it is left out, because it decides where tmux keeps its socket, and two callers with
   different values would each reach a server of their own and take the other's windows for gone. Without it the
   socket of every caller of one user is in tmux's own directory under `/tmp`.
   Everything else comes from the start files of the login shell. Without this, a window that a conductor or an
   integrator opens would get the variables of that Claude Code session (*Trial*). What follows from it: a token that
   is set only in the environment of the calling program does not reach a window; it has to be in a file or in the
   shell's start files. An iTerm2 window gets nothing of the caller either.
8. A text is typed byte for byte: a `;` at its end is kept, a long text goes in pieces, the pane is taken out of
   copy mode first, and a line feed stays a line feed. Enter is one carriage return.
9. A window counts as gone only on the three answers with which tmux itself says that the session or its server is
   not there. Any other failure is an error, which no caller takes for a window that is gone. A tmux call has the
   time limit of 30 seconds that the iTerm2 calls have.

The tests and CI (E727):

10. The tests open their sessions on sockets of their own, in a directory they make and remove, with `/bin/sh` and
    an empty home directory, and wait by asking with a limit. No test touches the windows of a run that is under way
    on the same machine. Without tmux every test that opens a session fails and says why, and none is skipped or
    left to do; the command that checks this reads the counts of the test run. (The counts were added after the
    ticket review, C1.)
11. Both workflows that run the suite install tmux first: `ci.yml` and `release.yml`. Each of their runs pays for
    `apt-get update` and the install; how long that takes was not measured.
12. From E727 on, `npm test` needs tmux on a contributor's machine too, and says so when it is missing (Q7).
    `CONTRIBUTING.md` says it.

The choice (E728):

13. The switch of Q5 is a value in git's own config: `git config agc.windowDriver tmux`, or `iterm2`, and
    `git config --unset agc.windowDriver` for the machine's choice. git never tracks it, and every worktree of a clone
    reads the same value. A value in the user's global git config counts for each of that user's clones.
14. Without the switch: a Mac with iTerm2 opens iTerm2 windows, so nothing changes for a clone that runs today; a Mac
    without iTerm2, and Linux, open tmux windows when tmux is installed. With the switch, the kind it names, or a
    refusal when that program is not installed. A value that is neither `iterm2` nor `tmux` is refused, in whatever
    case it is written. Any other system than macOS and Linux is refused.
15. Six refusal sentences, four of them with a fix that the conductor adds; the table is in the ticket. The sentence
    `iTerm2 is not installed; only iTerm2 is supported` goes, and a Mac with neither program gets
    `neither iTerm2 nor tmux is installed; the windows open in one of them`.
16. tmux counts as installed when `tmux -V` can be run and exits 0. No lowest version is asked for.
17. On Linux the host check reads `/etc/claude-code/managed-settings.json` and the directory `managed-settings.d`
    beside it, as Claude Code's documentation names them (*Survey*).
18. The switch is not to be changed while a run is under way. The documents say so, and agc does not enforce it: a
    window of the other kind is then an error for every action, and no window is opened a second time beside it.
19. Three things stay unchecked by agc, on both systems, and are named in the documents: `claude` on the `PATH` of
    the window's shell, the login, and a user that is not root.

The documents (E728):

20. The sentence of the introduction, which every client gets: `The conductor needs Claude Code on a Mac with iTerm2,
    or on a Mac or Linux with tmux`. The introduction grows by 22 characters, to 2 022 of the 2 048 its test allows.
21. The README names the condition in the same words in three places. `docs/config.md` gets a part of its own, *The
    windows — iTerm2 or tmux*, with the commands a person needs: `tmux -L agc ls`, `tmux -L agc attach -t <id>` and
    `tmux -L agc kill-session -t <id>`. It also says what to put before them when a person's shell sets `TMUX_TMPDIR`,
    and that a window takes the size of the terminal that attaches. `docs/bridge-contract.md` names what a machine
    needs for each kind of window.
22. The documents say that on Linux the tmux windows were tested with a stand-in program only, and that no real run
    has been made there yet (Q9).
23. The test of the introduction's sentence gets a new title, and the earlier ticket that names it, E714, gets that
    title in its verification line (`docs/ticket-format.md:254-255`).

The run by a person (E728):

24. The run of Q8 is scenario S16 of E728, written without the name of the second repository. It asks for a run that
    the start command starts and that goes through to its last wave, with every window a tmux session and no iTerm2
    window opened. The human watches with `tmux -L agc ls` and `tmux -L agc attach -t <id>`. No simulation takes the
    place of this check: unattended mode lets two subagents decide whether a simulation can stand for a person's
    check (`docs/unattended-mode.md:435-441`), and Q8 leaves this one to the human. The ticket says so.
25. This cut is run with the conductor. Only then is unattended mode on (`docs/unattended-mode.md:8-17`), and only in
    that mode is a lane whose last open scenario needs a person merged with its wave
    (`docs/unattended-mode.md:454-458`); an integrator alone would leave E728 unmerged (`docs/lane-protocol.md:70`),
    and the run of S16 needs the merged change in the primary checkout. (Points 24 and 25 were made plain after the
    ticket review, A6.)

Added after the reviewer's second reply (E727):

26. Ctrl+Z does nothing in a tmux window of agc. Claude Code suspends itself on that key; in a window opened as
    point 6 says, no shell is there to bring it back, and the window is lost (*Trial*). So agc's own tmux server
    gets a key binding with every window it opens: the key shows the line `Ctrl+Z is off in an agc window` and
    never reaches Claude Code. It holds for a person who types in a terminal attached with `tmux attach`, the way
    the documents give; it does not hold under `tmux -CC`, which sends its keys another way, and the documents say
    so (the reviewer's point F1). agc never sends that key.
    The reviewer advised a sentence in the documents alone; the binding was added because the trial showed that it
    removes the loss, and the documents say that the key does nothing (E728). A person's own tmux is not touched:
    the binding is on agc's server.
27. The rule for a `;` at the end of a typed text (point 8) holds for the command of a window too.

## Not taken

- A key in `.current/.config.json` for the kind of window, and an environment variable (Q5).
- The number that tmux gives a session, as the id of a window: tmux counts from zero again when its server starts
  again, and the server ends with its last session.
- One tmux session for a whole run, with one tmux window for each lane: a session for each window gives each of the
  driver's five actions one tmux call, and lets a person attach to one lane alone.
- The person's own tmux server: its settings could change what agc's windows do, and agc's sessions would stand among
  the person's own.
- `paste-buffer` for typing a text: it turns a line feed into a carriage return unless it is told not to, and
  `send-keys -l` in pieces delivers the same bytes without a buffer.
- A stand-in for tmux in the driver's tests, and tests that are skipped where tmux is missing (Q7).
- A name for a session that says which role or lane it holds. The id is in agc's lines; nothing asked for more.
- A lowest version of tmux.
- A check that refuses a changed switch while a run is under way (point 18).
- Anything for a socket file that is deleted while its server runs. tmux then answers that there is no server, and
  agc takes the windows for gone, although their sessions go on. A run lasts hours; nothing in agc removes the file.
- A real run on Linux in a virtual machine on the Mac (Q9).
- Typing the command into the shell of a new session, as the iTerm2 driver does: a long command is lost (point 6).
- The command in a variable of the session's environment, with a short line typed to run it. It ran in the trial
  too, and it keeps a shell behind Claude Code, as an iTerm2 window has, so that a suspended Claude Code comes back
  with `fg`. Against it: it needs tmux 3.2 for `new-session -e` (tmux's change log), it leaves the whole command in
  the environment of every window, and with a shell behind Claude Code whatever agc types while Claude Code is
  suspended, or after it has ended, is run by that shell.
- `exec` before the program, so that tmux holds Claude Code itself and no shell. The command is built by the
  launcher for both kinds of window (`tools/lane-launch.ts:699-705`), and in the trial the stand-in took no more
  input after Ctrl+Z in that form either.
- A sentence in the documents alone that forbids Ctrl+Z (point 26).
- A fixed size for a window (tmux's `window-size manual`): a person who attaches with a smaller terminal would see
  only a part of the window (point 5).
- A change to the iTerm2 driver. Whether it loses a long command as a new tmux session does was not tried; this cut
  leaves that driver as it is.

## Notes for the move to the cloud

Not part of this cut, and none of it was tried (Q6, Q9). They are what the trials, Claude Code's documentation and the
ticket review turned up that bears on a Linux machine:

- Claude Code refuses to run without permission prompts for root, and every window runs that way (*Trial*).
- A window gets ten variables of the calling program and no other, so a login or a token has to come from a file or
  from the start files of the shell (point 7). Claude Code's documentation names `~/.claude/.credentials.json` for
  the login on Linux (*Survey*).
- agc's tmux server keeps its socket in tmux's own directory under `/tmp`. A program that runs with a `/tmp` of its
  own, as a system service can be set up to, starts a server that a person who signs in cannot reach with
  `tmux -L agc`. From general knowledge of such services, not tried.
- A tmux server that a system service starts normally ends when that service stops, and the run with it. The
  reviewer's point, from general knowledge, not tried.

## Tickets

- E727 — A second window driver opens, reads, types into and closes the windows of a run as tmux sessions, tested on
  real tmux (`docs/tickets/E727.md`; 20 scenarios). Rulings Q6, Q7, Q9.
- E728 — The lane launcher and the conductor open their windows in iTerm2 or in tmux: the machine decides, or a
  switch in the clone's git config (`docs/tickets/E728.md`; 17 scenarios, one of them for a person). Rulings Q5, Q6,
  Q8, Q9.

## Waves

E728 uses the driver that E727 adds, so it runs after it. Run time: about two and a half hours for the two waves, an
estimate from the runs before, in which a ticket that ran alone took about 75 minutes from its dispatch to its merge;
it was not measured for these tickets. The run by a person (E728 S16) comes after the second wave. The cut is run
with the conductor (*Settled while cutting*, point 25).

| wave | ticket | depends on |
|---|---|---|
| 1 | E727 | — |
| 2 | E728 | E727 |

## Review

2026-12-27, ticket-reviewer as a subagent, in the full steps, 4 rounds, 16 challenges (1 blocking, 15 advice), all
closed. Rounds 2, 3 and 4 each replied `close`; the tickets changed after the second and the third reply, so each was
sent again. None was a challenge to a ruling, and no ruling changed; each point was checked by spec-workshop, most
by a trial, before the change.

- C1, blocking, closed by a change: the command that checks the tests on a machine without tmux did not check that no
  test is skipped. It now reads the counts of the test run (E727 S14).
- A3, advice, closed by a change of the design: a command typed into a new session is lost when it is long. The
  command is now the argument of the shell, and nothing is typed to open a window (E727 *open*, S1, S19; point 6).
- D1, advice, closed by a change of the design, further than advised: with the command as the shell's argument,
  Ctrl+Z loses a window. The reviewer advised a sentence in the documents; agc's tmux server now also holds the key
  back (E727 *Ctrl+Z in a window*, S20; point 26). F1 then narrowed what that promises: it does not hold under
  `tmux -CC`, and the documents say so (E728 S14).
- Advice, closed by changes to the tickets: a time-out keeps its code `ETIMEDOUT` (A1); a pane is named with a colon
  (A2); a value that a start file may change is not compared (A5); the launcher reads the switch of its manifest's
  clone (A7); the stand-ins of the existing tests keep their old member until the build (A8), and pm plans the task
  that removes it (D3); the documents name `TMUX_TMPDIR` and `claude` on the shell's `PATH` (A9); the second
  server of the attach recipe reads no config file, and its client's `TERM` is set (F2).
- Advice, closed in the record: a window takes the size of an attached terminal, which is accepted (A4, point 5);
  the cut is run with the conductor, and no simulation stands for the run by a person (A6, points 24 and 25); what
  is known of a system service is in *Notes for the move to the cloud* and in no user document, because nothing of
  it was tried (A9); the count of the Survey (A10); Claude Code itself was opened the new way (D2).
- The reviewer ran the checkers and the `Verification: command` lines against drafted documents in three shells,
  opened the cited lines, and tried on tmux 3.8a: the pane targets, the long command, the launcher's start and close
  routines on a window opened the new way, Ctrl+Z with and without the key binding through an attached client, and
  the attach recipe as the ticket gives it. It did not run anything on Linux, on another tmux or with node 20, opened
  no Claude Code session and no iTerm2 window, and did not repeat the full-suite run; the trials with a real Claude
  Code session are this session's alone.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-27 | human | The ticket files E727 and E728; the wave table (wave 1: E727, no dependency; wave 2: E728, which depends on E727); the rulings Q2–Q9, each taken as recommended, which the request for approval said and which the human confirmed as their own with this approval; and the 27 points of *Settled while cutting*. The request pointed to that list in the record and named by themselves the points that bear on the human's use: the switch and what decides without it (points 13 and 14), the tmux server of agc's own (point 3), the ten variables, with what follows for a token (point 7), that `npm test` needs tmux and that CI installs it (points 11 and 12), that the switch is not changed while a run is under way (point 18), and the three things agc does not check (point 19). Three changes of the design made after the review were named by themselves: the command as the shell's argument (point 6), the key binding that holds Ctrl+Z back, which the request offered to take out (point 26), and `TMUX_TMPDIR` not passed on (point 7). The request also gave the result of the review (*Review*), the known limits (no real run on Linux, no hold under `tmux -CC`, what the reviewer did not run, the iTerm2 driver not tried with a long command), that the cut is run with the conductor (point 25), and the run by a person that follows the merge of E728 (its scenario S16). With the approval the human said that the run waits: they first discuss this repository's skills in another session. | the human's reply "是, 都是我裁定的" to the request for approval in this session |
