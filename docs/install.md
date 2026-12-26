# Install

> 90% of users only need [Claude Code (CLI)](#claude-code-cli). Skip to your client; ignore the rest.

**Requirements**: Node.js 20+ (`node --version`; npm only warns about an older one), npm 10.1+ (`npm --version`) and git. Stdio mode needs no native module. HTTP mode needs `better-sqlite3`, for which npm downloads a prebuilt binary (Python + C++ toolchain only where none exists for your platform).

> ⏱️ **Let the first download finish in a terminal, before your client starts the server.** `npx -y --allow-git=root --omit=optional -p github:Paul-hengChen/agent-governance-mcp#v6.2.0 agc init --help` downloads the release and then prints a help text. That takes about a minute, or longer on a slow connection, but Claude Code waits only 30 seconds for a server. A download that is cut off can leave a broken install; `npx clear-npx-cache` removes it, and the next run downloads again. Later starts take a few seconds and need the network too, because `npx` asks GitHub for the tag each time. If they take more than 30 seconds, give Claude Code a longer limit in milliseconds, for example `MCP_TIMEOUT=120000 claude`.

---

## Pick your client

| Client | Section |
|---|---|
| Claude Code (CLI) | [↓ here](#claude-code-cli) |
| Claude Desktop | [↓ here](#claude-desktop) |
| Cursor | [↓ here](#cursor) |
| Windsurf | [↓ here](#windsurf) |
| Cline (VS Code) | [↓ here](#cline-vs-code) |
| Continue (VS Code / JetBrains) | [↓ here](#continue) |
| Zed | [↓ here](#zed) |
| Gemini CLI / Code Assist | [↓ here](#gemini-cli--code-assist) |
| Google Anti-Gravity | [↓ here](#google-anti-gravity) |

All clients point at the same command: `npx -y --allow-git=root --omit=optional github:Paul-hengChen/agent-governance-mcp#v6.2.0`. `--allow-git=root` is for npm 12 and later, which refuse packages from GitHub without it (`EALLOWGIT`); older versions work with or without it. `--omit=optional` leaves out the packages that only [HTTP mode](http-mode.md) needs, 250 MB or more.

---

## Claude Code (CLI)

Writes to `~/.claude.json`. Uses the CLI's own command. The first line below only downloads the release; let it finish:

```bash
npx -y --allow-git=root --omit=optional -p github:Paul-hengChen/agent-governance-mcp#v6.2.0 agc init --help
claude mcp add -s user agent-governance-mcp -- npx -y --allow-git=root --omit=optional github:Paul-hengChen/agent-governance-mcp#v6.2.0
claude mcp list
# agent-governance-mcp: ... - ✓ Connected
```

If the list says `Not checked`, Claude Code has not been opened in this folder yet: start `claude` there once, accept the folder, then run the last command again.

> ⚠️ Do **NOT** put `mcpServers` in `~/.claude/settings.json`. Claude Code CLI ignores that key (it's Claude Desktop's format).

Then [mark the workspace](#mark-the-workspace). (The [SessionStart hook](#sessionstart-hook-claude-code-only--opt-in-not-recommended-as-default) is optional — see its section before adding it.)

---

## Claude Desktop

Edit `claude_desktop_config.json`:
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "agent-governance-mcp": {
      "command": "npx",
      "args": ["-y", "--allow-git=root", "--omit=optional", "github:Paul-hengChen/agent-governance-mcp#v6.2.0"]
    }
  }
}
```

Restart Claude Desktop. Claude Desktop does **not** support the SessionStart hook — invoke roles via the prompt picker instead. It does not start the server in your project's folder, so give the project's absolute path as the prompt's `workspace_path` argument.

---

## Cursor

Edit `~/.cursor/mcp.json` (global) or `<project>/.cursor/mcp.json` (per-project). Same JSON block as Claude Desktop. Restart the app, then check the server under **Customize** in the sidebar. Cursor's documentation now calls it Grok Build; the files keep their names.

## Windsurf

Windsurf is now called Devin Desktop. Click **Customize** in the agent sidebar, then **MCPs**, and open the config file under **This computer**: `~/.config/devin/mcp_config.json` on macOS and Linux, `%APPDATA%\devin\mcp_config.json` on Windows. Same JSON block.

## Cline (VS Code)

In the Cline panel click the **MCP Servers** icon, open the **Configure** tab and click **Configure MCP Servers**: that opens `cline_mcp_settings.json`. Same JSON block.

## Continue

Edit `~/.continue/config.yaml` (YAML, not JSON):

```yaml
mcpServers:
  - name: agent-governance-mcp
    command: npx
    args:
      - "-y"
      - "--allow-git=root"
      - "--omit=optional"
      - "github:Paul-hengChen/agent-governance-mcp#v6.2.0"
```

## Zed

Edit `~/.config/zed/settings.json` (uses `context_servers`, not `mcpServers`):

```json
{
  "context_servers": {
    "agent-governance-mcp": {
      "command": "npx",
      "args": ["-y", "--allow-git=root", "--omit=optional", "github:Paul-hengChen/agent-governance-mcp#v6.2.0"]
    }
  }
}
```

## Gemini CLI / Code Assist

Edit `~/.gemini/settings.json`. Same JSON block as Claude Desktop.

## Google Anti-Gravity

Open the in-app MCP Server settings UI → add entry: command `npx`, args `-y --allow-git=root --omit=optional github:Paul-hengChen/agent-governance-mcp#v6.2.0`.

---

## Mark the workspace

The opt-in SessionStart hook (Claude Code) is a silent no-op unless the workspace contains **any of** `.current/`, `tasks.md`, or `TODO.md`, which keeps unrelated projects clean. `agc init` (below) creates `.current/.config.json` and `tasks.md`, adds the agc block to `CLAUDE.md` or `CLAUDE.local.md`, and creates `AGENTS.md` and `.antigravityrules` when they do not exist. If you had no `tasks.md`, `--artifacts=repo` (or a folder outside git) also gives you `.current/_primary/tasks.md`, the task list the tools write; the root `tasks.md` is then only an index, which they never write.

```bash
mkdir -p .current
# optional:
# touch tasks.md  # then add markdown checkboxes like - [ ] T01 …
```

Or use the bundled scaffolder:
```bash
npx -y --allow-git=root --omit=optional --package=github:Paul-hengChen/agent-governance-mcp#v6.2.0 agc init
```

The rest of this guide writes `agc` for short. `npx` does not install that command: type the command above with other words in place of `init`, or define the short form in your shell's start file: `alias agc='npx -y --allow-git=root --omit=optional -p github:Paul-hengChen/agent-governance-mcp#v6.2.0 agc'`. Leave out the `# …` comments when you copy a command: zsh, the default shell on macOS, hands them to `agc`, and most commands then refuse to run.

`agc init` also writes `"host": "claude-code"` into `.current/.config.json`, which gives the coordinator its Claude Code parts (subagent dispatch, the token budget check). If you use another client, set `host` to another name, for example `"cursor"`. A workspace marked by hand has no `host`: with Claude Code, run `agc init` or add the key yourself ([docs/config.md](config.md#host--the-agent-host-role-guides-are-composed-for-optional)).

### Keeping governance artifacts out of git: `agc init --artifacts=local|repo`

`agc init` also records whether the governance runtime artifacts — `.current/`, `tasks.md`, `qa_reports/`, `review_reports/` — should stay out of git or be tracked with the repo. The choice is stored as `"artifacts"` in `.current/.config.json` ([docs/config.md](config.md#artifacts--git-posture-for-governance-runtime-artifacts)). The flag is non-interactive (safe inside an agent session).

```bash
agc init                      # same as --artifacts=local on a fresh repo
agc init --artifacts=local    # keep them out of git
agc init --artifacts=repo     # track them like any other file
```

- **`local` (the default)** adds `/.current/`, `/tasks.md`, `/qa_reports/`, `/review_reports/` to the repo's shared `.git/info/exclude` (`git rev-parse --git-common-dir`), never to the tracked `.gitignore` — teammates who don't use agc see no change. The flip side: the exclude does not travel with a clone, so each checkout runs `agc init` once. Going from `local` to `repo` later takes three steps: `agc init --artifacts=repo`, delete the four rules from `.git/info/exclude`, then `git add`; while the rules are there, git refuses to add the paths and ignores new files under them. Going the other way leaves the files in git history, which is why `local` is the default.
- **`repo`** writes only the config key. It does not touch `.git/info/exclude`: rules an earlier `local` run added stay, and git ignores every untracked file under those paths until you delete them by hand (`agc check` reports them).
- **Already-tracked paths.** An exclude rule does nothing for a file git already tracks. With an explicit `--artifacts=local` on such a repo, `agc init` still writes the rules and the key, then prints the tracked paths, the exact `git rm -r --cached …` command that would untrack them, and a note that history still contains the files. It never runs that command for you.
- **Flag omitted on an already-tracked repo.** The `local` default is *not* applied: no exclude rules and no `"artifacts"` key are written; `agc init` lists the tracked paths and asks you to re-run with `--artifacts=local` or `--artifacts=repo`.
- **Re-running** without the flag keeps whatever is already declared; pass the flag again to switch.
- **Outside a git repository**, `local` is still recorded; the exclude write is skipped with a one-line note.
- An invalid value (`--artifacts=foo`) exits 2 with a usage error and writes nothing.
- When a directory name below the repo root in the workspace path contains a character unsafe for a gitignore exclude rule — a wildcard (`*`, `?`, `[`, `]`), a backslash (`\`), or a control character (including CR and LF) — `local` refuses to run (exit 2, nothing written) because the written rule could match unintended files or be split across lines, while `--artifacts=repo` works there as usual.

`agc check` reports (advisory, exit code unaffected) when the key is undeclared, or when the declared choice disagrees with the repo: `local` with exclude rules missing or an artifact path tracked, `repo` with an artifact exclude rule present.

`agc check` also runs an **information-hygiene scan** (advisory, exit code unaffected) for the classes of detail the constitution's Information hygiene rule bans from durable output. It checks the contents and the file names of every tracked file and every untracked file that is not ignored (outside a git repo: a walk of the directory that skips `.git` and `node_modules`, capped at 10,000 files). Two layers run:

- **Built-in shape patterns**, which name nothing concrete: `home-path` (an absolute home-directory path), `encoded-home-path` (a home path flattened into one hyphenated directory name), `temp-path` (a per-user or system temp directory with a segment below its root; the bare `/tmp/` root is not flagged), `design-file-key` (a design-tool file URL that carries a file key), `credential` (vendor-prefixed secret shapes such as a private-key header or a cloud, forge, chat or model-API token), `work-item-link` (a hosted tracker's work-item or org link) and `internal-host` (an http(s) URL on an internal-only domain suffix). A home path whose username segment is a generic placeholder or a template token is not listed; one line reports how many were skipped.
- **Your keyword list** (people, company, client codenames, adopter names), category `keyword`. It is read from the file named by `AGC_HYGIENE_KEYWORDS`, or else from a file named `agc-hygiene-keywords` directly in the directory `git rev-parse --git-common-dir` prints (never tracked, and shared by every linked worktree). The format is UTF-8 text with one literal keyword per line; blank lines and `#` comment lines are ignored, and keywords shorter than 2 characters are dropped. Matching is case-insensitive and needs a word boundary on both sides. A list under the workspace's `.current/` is refused. With no list, only the shape layer runs and one line says so.

Each hit is reported as file, line (or "file name") and category only. **The matched text is never echoed**: any part of a printed path that matches is shown as `***`. At most 50 hits are listed, followed by a count of the rest and a one-line summary.

`agc check` also runs an **added-comment scan** (advisory, exit code unaffected). It is diff-only: it looks only at lines the current change adds, compared with the merge-base of `HEAD` and the first ref that exists of the branch's upstream, `origin/main`, `origin/master`, `main` or `master` (else `HEAD`). Committed-on-branch, staged, unstaged and untracked non-ignored work are all in scope. Outside a git repo, or before the first commit, it prints nothing. It scans `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.mts` and `.cts` (JavaScript and TypeScript), `.c`, `.h`, `.cc`, `.cpp`, `.cxx` and `.hpp` (C and C++), `.java`, `.cs`, `.go`, `.kt`, `.kts`, `.swift`, `.rs`, `.py`, `.sh`, `.bash`, `.zsh` and `.rb`, matched case-sensitively on the last suffix (not `.d.ts`, `.d.mts` or `.d.cts`, nothing under `dist/` or `node_modules/`). Every other file, including YAML, TOML, JSON, Markdown, extensionless files and other languages, is skipped, so silence on it is not a clean result. Every line starts with `agc check — comments`. Each added comment line gets one warning, `<path>:<line> added comment`, doc comments included: a `//` or `#` line, and every line of a `/* */` span (nested in Rust, Kotlin and Swift), a Ruby `=begin`/`=end` span or a Python docstring, its delimiter lines and blank lines too. A Python docstring is a triple-quoted string that is the first statement of a module, `def`, `async def` or `class`; every other string, raw string or triple-quoted string is code. A line that holds both code and a comment counts as code, so a trailing comment (`foo(); // why`) is not flagged. Three kinds of comment are not flagged. The first is a shebang (`#!`) on line 1. The second is a directive that a tool reads, when it opens the comment and belongs to the file's language: `eslint-`, `@ts-`, `prettier-ignore`, `istanbul` and `c8` in JavaScript and TypeScript; `# type:`, `# noqa`, `# pylint:` and `# pragma` in Python; `//go:` and `//nolint` in Go, with no space after the slashes; and `swiftlint:` in Swift. A `//` or `#` directive covers its own line only; a `/*` directive covers its comment up to the closing `*/`. Any other directive, for example `# shellcheck`, is flagged; a `#pragma` line in C, C++ or C# is code. The third is a license header: the first run of consecutive comment lines in the file, with only blank lines or a line-1 shebang above it, when any of its lines contains `SPDX-License-Identifier`, `Copyright` or `License` (case-sensitive); the whole run is then exempt. At most 50 warnings are listed, then a count of the rest and a one-line summary that names the scanned extensions and repeats the comment rule. The scan uses heuristic per-language lexers, not parsers, so these known cases can be misread: a JS regex literal right after `)` and comment-like JSX text; shell and Ruby heredoc bodies; Ruby `%q{}`, `%w[]` and `/regex/` literals, `?#` and `?'` char literals, and text after `__END__`; C/C++ backslash-newline continuation of a `//` comment; C++ digit separators (`1'000`); Python f-string holes that reuse the outer quote; C# `$"…"` and `$@"…"` holes, which are not tracked; a Kotlin `"""` string followed by extra quotes, which closes on the first three; and Swift regex literals.

### When CLAUDE.md is a team file: `agc init --adapter=shared|local`

`agc init` writes the agc adapter block — the lines from `<!-- BEGIN agc-adapter -->` to `<!-- END agc-adapter -->` — into `CLAUDE.md`. **`--artifacts` does not cover that block**: it only decides where `.current/`, `tasks.md`, `qa_reports/` and `review_reports/` go, and an exclude rule has no effect on a file git already tracks. In a repo whose `CLAUDE.md` is tracked and shared with the team, the block would show in every teammate's diff. `--adapter` decides where the block goes:

```bash
agc init --adapter=shared    # the block goes in CLAUDE.md
agc init --adapter=local     # the block goes in CLAUDE.local.md, kept out of git
```

- **`local`** writes the block to `CLAUDE.local.md` beside `CLAUDE.md` and adds `/CLAUDE.local.md` (in a subdirectory workspace, the prefixed rule, e.g. `/sub/CLAUDE.local.md`) to the repo's shared `.git/info/exclude`, never to the tracked `.gitignore`. Claude Code loads `CLAUDE.local.md` together with `CLAUDE.md`, so the block works the same there, and `CLAUDE.md` is left byte-for-byte as it was. Like the artifact rules, the exclude does not travel with a clone, so each checkout runs `agc init` once. Outside a git repository the file is still written and the exclude write is skipped with a one-line note. A workspace path segment unsafe for an exclude rule is refused as for `--artifacts=local` (exit 2, nothing written).
- **`shared`** writes the block to `CLAUDE.md`. When a run newly adds the block to a `CLAUDE.md` that git tracks, `agc init` prints a one-line note suggesting `--adapter=local`. It runs no git command either way.
- **Flag omitted (first-install default).** `local` is picked on a first install into a team file (inside a git repository, `CLAUDE.md` tracked, artifacts mode `local`, and no agc block in `CLAUDE.md` yet), and with [`--knowledge=local`](#keeping-knowledge-files-out-of-git-too-agc-init---knowledgelocalrepo) when `CLAUDE.md` holds no agc block. Every other case is `shared` — `CLAUDE.md` untracked or absent, outside a git repository, `--artifacts=repo`, artifact paths already tracked with no mode declared, or a `CLAUDE.md` that already holds the block (an existing install, whose block is updated in place). A re-run keeps the block in `CLAUDE.local.md` when it is already there and `CLAUDE.md` holds none: `local` is then picked in any artifacts mode, inside or outside a git repository, before the first-install conditions are tested. If that re-run's workspace path has a segment unsafe for an exclude rule, it is refused the same way (exit 2, nothing written): the message says `local` was picked because `CLAUDE.local.md` already holds the agc block, names the segment, and suggests renaming the directory or moving the block into `CLAUDE.md`. An explicit `--adapter` always wins.
- **Moving an existing block.** `agc init --adapter=local` over a `CLAUDE.md` that already holds the block writes the block to `CLAUDE.local.md` but never edits the shared `CLAUDE.md`. It prints a note asking you to delete the lines from `<!-- BEGIN agc-adapter -->` to `<!-- END agc-adapter -->` in `CLAUDE.md` by hand and commit that change. Until you do, Claude Code reads the block twice and `agc check` reports it in both files.
- An invalid value (`--adapter=foo`, or `--adapter` with no value) exits 2 with a usage error and writes nothing. `--adapter local` (space form) works like `--adapter=local`.

**Why not `git update-index --skip-worktree CLAUDE.md`.** Hiding a local edit to `CLAUDE.md` with skip-worktree (or `--assume-unchanged`) looks clean: `git status` and `git diff` show nothing. Once a teammate changes `CLAUDE.md` upstream, though, `git pull` stops with "Your local changes to the following files would be overwritten" while `git status` and `git diff` still show no change, so the cause is hard to find. Use `--adapter=local` instead. If a flag is already set, clear it with `git update-index --no-skip-worktree CLAUDE.md` (or `--no-assume-unchanged`); `agc` never runs `git update-index` itself.

`agc check` covers both placements. The stale-version check reads whichever of `CLAUDE.md` and `CLAUDE.local.md` holds the block (with neither holding one, it checks `CLAUDE.md` for a version stamp), and a stale block in either file exits 1. Two advisories never change the exit code: the block found in **both** files (Claude Code loads both, so it is read twice), and `CLAUDE.md` or `CLAUDE.local.md` **flagged skip-worktree or assume-unchanged** in the git index, printed with the `git update-index --no-…` command that clears the flag (silent outside a git repository). `agc feature start` copies an ignored `CLAUDE.local.md` into a new lane, and `agc eject` removes the block from it, and removes its exclude rule only when the file is deleted (both below).

### Keeping knowledge files out of git too: `agc init --knowledge=local|repo`

`--artifacts=local` keeps only agc's runtime artifacts out of git. In a team repo where nothing agc writes may reach the repository or its history, `--knowledge=local` also keeps the knowledge files out: `specs/`, `design/`, `research/`, the ticket directory (`ticketDir` in `.current/.config.json`, default `docs/tickets/`) and `docs/backlog.md`. The choice is stored as `"knowledge"` in `.current/.config.json` ([docs/config.md](config.md#knowledge--keep-knowledge-files-out-of-git-too-optional)). It is opt-in: without the flag nothing changes.

```bash
agc init --artifacts=local --knowledge=local   # keep every agc file out of git
agc init --knowledge=repo                      # back to tracking the knowledge files
```

- **`local`** adds root-anchored rules for those paths (prefixed in a subdirectory workspace, e.g. `/sub/specs/`) to the repo's shared `.git/info/exclude`, never to the tracked `.gitignore`. `AGENTS.md` and `.antigravityrules` get a rule too, but only when agc creates them; a file your team already has is never excluded or changed.
- **Needs local artifacts.** `--knowledge=local` with `--artifacts=repo` (or an already-declared `repo`) exits 2 and writes nothing: each lane's seed record lives in the git-ignored `.current/`.
- **Adapter default.** With the mode on and no `--adapter`, the agc block goes in `CLAUDE.local.md` (kept out of git) unless `CLAUDE.md` already holds it, so init never creates an untracked `CLAUDE.md`. An explicit `--adapter` still wins.
- **Already-tracked paths.** As for artifacts, an exclude rule does nothing for a tracked file: `agc init` prints the tracked knowledge paths, the exact `git rm -r --cached …` command that would untrack them, and a note that history still contains them. It never runs that command for you.
- **`repo`** writes only the config key and leaves any rules an earlier `local` run added; delete them from `.git/info/exclude` by hand before you `git add` the files. **Re-running** without the flag keeps the declared value. An invalid value (`--knowledge=foo`) exits 2 with a usage error and writes nothing.
- **Lanes.** `agc feature start`, `agc feature reseed` and `agc feature finish` (below) keep the lane flow working in this mode: a lane gets a snapshot of the knowledge files, and finish brings back what the lane created or changed.

### Recording the pull-request host: `agc init --pr-host=github|azure-devops|none`

The conductor, the integrator, spec-workshop and the coordinator need to know where this repository opens pull requests. Without the flag, `agc init` reads `git remote get-url origin`, prints the host it detected (`github` for `github.com`, `azure-devops` for an Azure DevOps host, `none` with no origin remote) and the command that records it, and writes nothing: re-running with the flag is the confirmation. The value is stored as `"prHost"` in `.current/.config.json` ([docs/config.md](config.md#prhost--pull-request-host-optional)).

```bash
agc init --pr-host=azure-devops   # record the host
agc pr-host                       # print the resolved host and where it came from
```

- **An invalid value** (`--pr-host=bitbucket`) exits 2 with a usage error and writes nothing.
- **No key set.** Tools resolve the host from origin at run time by the same table; the key always wins when set.
- **`agc pr-host`** is read-only: it prints one line naming the host and whether it came from the config or from origin.

### Recording whether a wave's pull request may merge on its own: `agc init --pr-auto-merge=true|false`

The integrator, spec-workshop and the coordinator need to know whether they may arm auto-merge on a pull request they open. `--pr-auto-merge` records the answer as the boolean `"prAutoMerge"` in `.current/.config.json` ([docs/config.md](config.md), section `prAutoMerge`); agc never writes the key on its own.

```bash
agc init --pr-auto-merge=false   # no role arms auto-merge
agc init --pr-auto-merge=true    # they arm auto-merge
```

- **Recording it.** The flag writes the key as JSON `true` or `false`, overwriting an earlier value, and prints `agc init — prAutoMerge <value> recorded`. `--pr-auto-merge true` (space form) works the same.
- **An invalid value** (anything but `true` or `false`, or the flag with no value) exits 2 with a usage error and writes nothing.
- **Flag omitted.** The key is left as it is and nothing about it is printed.
- **What the integrator does with it.** The key counts only under `waveDoneAt` `"merged"` (the default): `true` arms auto-merge, `false` leaves the merge to the human, and with no key the integrator asks the human and prints the `agc init --pr-auto-merge=<true|false>` command that keeps the answer. Under `"pr-open"` it arms nothing. spec-workshop and the coordinator arm auto-merge on the pull requests for their own documents, such as the discussion record and the backlog, unless the key is `false`.
- **An unreadable config.** If `.current/.config.json` is not valid JSON, the key is not added, the file is left untouched and a warning says so.

### Checking an edited scratch copy: `agc trial`

`agc trial` copies a commit into a scratch directory, edits the named files there, runs a command in the copy and removes the copy itself, so a check on an edited copy of the committed tree needs no shell `rm`.

```bash
agc trial --file docs/guide.md --insert-after-h1 "trial line" --append '## Trial section\n\ntrial text' -- node --test test/guide.test.mjs
```

- **`--file <path>`** names one repository-relative file in the copied commit; repeat it for more files. Every edit applies to every named file, in this order: `--delete-line`, then `--insert-after-h1`, then `--append`.
- **`--delete-line <text>`** removes every line that contains the text; it must remove at least one line in each named file.
- **`--insert-after-h1 <text>`** inserts the text as new lines right after the first line that starts with `# `.
- **`--append <text>`** writes a newline, the text and a newline after the file's content. In this text and in `--insert-after-h1`, a backslash followed by `n` stands for a newline.
- **`--ref <ref>`** names the commit to copy; without it the copy is `HEAD`. Only committed content is copied (`git archive`), never uncommitted changes. When the repository root has a `node_modules` directory, the copy gets a symbolic link to it.
- **`--`** ends the options: everything after it is the command and its arguments, run in the copy as its working directory, without a shell.
- **Exit status.** `agc trial` exits with the command's own status. It exits 2 without running the command when the command line is malformed (no `--file`, no `--`, nothing after `--`; it prints its usage line), when a named file is not in the copied commit, or when an edit matches nothing; it exits 127 when the command cannot start.
- **The copy is removed in every case**, whether the command passes, fails or never runs.

---

## Feature lanes: `agc feature start` / `agc feature finish`

Optional plumbing for running one ticket per linked git worktree ("lane"). Both commands must be run from the **primary checkout**: each refuses to run from inside a linked worktree (you cannot remove the directory you are standing in).

### `agc feature start <ticket-slug> [--base <branch>] [--path <dir>]`

```bash
agc feature start e73-agc-feature-lifecycle            # forks from main
agc feature start e73-agc-feature-lifecycle --base develop --path ~/lanes/e73
```

- `<ticket-slug>` must start with a ticket id (`e73-…` → lane `e73`, `ABC-123-…` → lane `abc-123`); a slug without one is rejected before git runs. It creates branch `feat/<ticket-slug>` from `--base` (default `main`) and a linked worktree at `--path`.
- Default `--path`: `<parent-of-repo>/<repo-name>-lanes/<ticket-id>`, e.g. a repo at `/x/my-repo` gets `/x/my-repo-lanes/e73`. Missing parent directories are created. If the branch or the path already exists, or the path is still registered as a git worktree, the command fails and creates nothing.
- **Design files on the base.** Unless the primary checkout's `.current/.config.json` sets `"knowledge": "local"`, `start` first reads every ticket file in the ticket directory at `--base`. When a ticket whose `status` is not `done` names a design file in its `design` field and that file is not in the base commit, the command fails, names the ticket and the path, and creates nothing. `design: ignored` is not checked; a ticket file that cannot be parsed at the base is skipped with a warning.
- The lane id is printed as the last stdout line (`lane: <id>`). It is derived from the branch name by the same function the MCP server uses to find the lane's `.current/<lane>/` state. It is never written to a tracked file.
- Env bootstrap:
  - **Exclude rules.** `.env`, `/node_modules` and `/.current/**/base-sha` (plus one `/<dir>/node_modules` rule per non-root `nodeModulesLinks` entry) are added to the repo's shared `info/exclude` (`git rev-parse --git-common-dir`), not to the tracked `.gitignore`, so a fresh lane's `git status` is clean. The upsert is idempotent.
  - **`node_modules` links.** By default the lane's root `node_modules` is a **symlink** to the primary checkout's (no `npm install` needed in the lane). The primary checkout's `.current/.config.json` key `nodeModulesLinks` replaces that default with a list of directories to link (`"."` for the root; `[]` links nothing); see the `nodeModulesLinks` section of [docs/config.md](config.md). If the primary checkout has no `node_modules` at a listed location, the lane is still created, with a warning to run `npm install` in primary first.
  - **Shared `node_modules` warning:** never run `npm ci` / `npm install` inside the lane. `npm ci` deletes the directory first, which would delete primary's real `node_modules` through the link. For an independent install, `rm node_modules` in the lane (this removes only the link), then run `npm ci` there.
  - If the primary checkout has a `.env`, it is byte-copied into the lane (never over a `.env` the checkout already produced).
  - **Workspace config, override files and exemptions.** If the primary checkout has `.current/.config.json`, it is byte-copied into the lane, but only when the lane has none after checkout and git ignores `.current/.config.json` in the lane (with local artifacts, `.current/` is excluded, so the checkout carries no config and every opt-in would otherwise fall back to its default). `.current/exemptions.json` and your override files (your own versions of agc's texts, listed in [docs/config.md](config.md#override-files-in-current)) are copied under the same conditions; no other file of `.current/` is. The output names every copied file. The copies are a snapshot: later edits in the primary checkout do not reach the lane, so copy a changed file again by hand. A file that cannot be copied gives a warning, and the lane is still created.
  - If the primary checkout has a `CLAUDE.local.md` at the repo root (where `agc init --adapter=local` puts the agc block for a root workspace), it is byte-copied into the lane, but only when the lane has no file there and git ignores `CLAUDE.local.md` in the lane (the `/CLAUDE.local.md` exclude rule), so the lane's `git status` stays clean and `finish` can remove the worktree. When git does not ignore it, nothing is copied and one warning line says to run `agc init --adapter=local` in the primary checkout to add the rule. A subdirectory workspace's `CLAUDE.local.md` is not copied.
  - **With `"knowledge": "local"`** (see above): every untracked knowledge file of the primary checkout (`specs/`, `design/`, `research/`, the ticket directory, `docs/backlog.md`) is byte-copied into the lane, but only where the lane has no file after checkout and git ignores the lane path. A symlink is copied as its target's bytes; a dangling one is skipped with a warning; a tracked path is never copied (the checkout already has it). Each copied file's content hash is recorded in `.current/<lane>/knowledge-seed.json`. The lane holds a snapshot: later edits in the primary checkout do not reach it, except through `agc feature reseed`.
- **Records for `finish`.** The fork point is written to `.current/<lane>/base-sha` in the lane (git-ignored by the rule above); if the write fails, a warning says `finish` will record `base_sha=unknown`. The primary checkout's `git status` is saved in the lane's own git directory, so `finish` can name paths a lane session wrote into the primary checkout by mistake.
- **Hooks warning.** When `core.hooksPath` is a relative path that exists in the primary checkout but not in the lane, a warning says git runs no hooks in the lane until that directory is recreated there (for husky: `npx husky`).
- `agc feature start` does not run `agc init` in the lane. The lane's tracked files (including `CLAUDE.md`) are exactly what `git worktree add` checks out.

### `agc feature finish <ticket-id> (--shipped|--abandoned) [--base <branch>] [--pr <n>]`

Pass the bare ticket id (`e73`, not the slug). Exactly one of `--shipped` / `--abandoned` is required. `--pr <n>` takes a number and is accepted only with `--shipped`; it is recorded in the lane-close pointer and never looked up on a pull-request host. The lane is found by exact lane-id match (`e73` never matches an `e730` lane).

Before any check, `finish` prints two warnings that never change the outcome: the paths in the primary checkout's `git status` that are new since `agc feature start` (a lane session may have written there), and, when the lane launcher's record holds an open window for this lane, a reminder to close it.

#### `--shipped`

For a lane whose branch is merged. The refusals in steps 1 to 4 come before the first change, and such a run changes nothing. Step 6 can still stop a run after the lane close; a re-run goes on from there.

1. **Merge guard.** The branch must be an ancestor of `--base` (default `main`, which is not remembered from `start`: a lane started with a non-default `--base` must pass the same `--base` here). If it is not merged, the command fails with "merge it first, or use --abandoned" and touches nothing.
2. **Primary checkout state.** Unless an earlier run already closed the lane and no pending tickets are left to number, the primary checkout must have `--base` checked out and no uncommitted change to the paths this run writes there (`tasks.md`, `.current/<lane>/`, its history directory, `docs/backlog.md` plus the pending file when findings are numbered, and the tracked reports and specs step 5 removes); otherwise it refuses. A re-run that still has reports or specs to remove makes this check too.
3. **Pending tickets.** When the lane's `.current/<lane>/pending-tickets.md` is committed on `--base` (see [Lane findings](#lane-findings-pending-ticketsmd)), its findings get ids, rows are appended to `docs/backlog.md`, and both files are committed on `--base`.
4. **Lane close.** `.current/<lane>/` moves to `.current/history/<YYYY-MM>/<lane>/` and one pointer line is added under `## Closed Lanes` in the root `tasks.md`:
   `<!-- lane_closed: ticket=<id> branch=<branch> base_sha=<sha> pr=<n> history=.current/history/<YYYY-MM>/<lane>/ closed_at=<ISO time> … -->`. `pr=` is the `--pr` value, or `none`; `base_sha=` is the fork point `start` recorded, or `unknown`.
   - A tracked `.current/<lane>/` is moved with `git mv`, and the move and `tasks.md` are committed on `--base`. The lane's git-ignored files under it are then copied into the history directory.
   - An untracked `.current/<lane>/` (the usual case with local artifacts) is copied from the lane worktree into the history directory, not committed.
   - A git-ignored `tasks.md` gets the pointer by a plain file write, not committed. When neither `tasks.md` nor `.current/<lane>/` is tracked, no lane-close commit is made and one line says so; a report or spec removal (step 5) is still committed, in a commit of its own.
   - If `.current/history/<YYYY-MM>/<lane>/` already exists, the command refuses. A re-run after a later step failed finds the pointer already in `tasks.md`, skips the close, and only re-copies git-ignored lane files that changed since.
5. **Reports and specs.** Nothing under `specs/`, `qa_reports/` or `review_reports/` is copied into the primary checkout: git-ignored specs and reports go with the worktree, and specs are no longer copied to `specs/archive/<ticket-id>/`. Tracked files directly under `qa_reports/` or `review_reports/` on `--base` whose name holds the ticket id as a token (bounded by the start or end of the name, `_`, `.` or `-`; case ignored) are removed with `git rm` on `--base`, together with the tracked files directly under those two directories that one of the lane's own non-merge commits on its first-parent chain added after the fork point recorded in `.current/<lane>/base-sha`, while `--base` still holds them; with no fork point record, only the name match applies. A report merged in from the target branch, or one below the first level, stays, and a `qa_reports` or `review_reports` path that is itself a symlink is never removed through. The specs the lane added are deleted the same way: each file directly under `specs/` (never `specs/fanout-*.md`) that one of the lane's own non-merge commits on its first-parent chain added after the fork point recorded in `.current/<lane>/base-sha`, while `--base` still holds it. A spec the lane only changed, one merged in from the target branch, or one whose name merely contains the ticket id stays. Both removals go in the lane-close commit, or in a commit of their own when this run makes none (a re-run, or nothing of the close is tracked), and one line lists each set. With no fork point record, no spec is removed and one line says so. Nothing to remove is not a failure.
6. `git worktree remove` runs (never `--force`). A worktree with uncommitted changes makes git refuse with its own "contains modified or untracked files" error, and nothing more is removed.
7. The integrator mailbox is cleaned up (see below), then `git branch -d` runs (safe delete, never `-D`).
8. **Remote branch.** If an `origin` remote exists and a remote-tracking `origin/<branch>` ref exists locally, `git push origin --delete <branch>` runs (never forced, never retried, with no credential prompt). No origin remote, a branch that was never pushed, or a failed push prints a one-line hint and the command still succeeds.

#### `--abandoned`

For a lane you are dropping. There is no merge guard, and the branch is **kept**.

1. **Precondition:** if the lane has any uncommitted change other than its ticket-named reports (step 3), the command lists those paths and stops. Nothing is deleted or committed. A tracked ticket-named report with an uncommitted or staged change stops it the same way, so the edit is never discarded: commit or discard the change in the lane, then re-run.
2. **Pending tickets.** When `.current/<lane>/pending-tickets.md` is committed on the lane branch, its findings get ids: the new `docs/backlog.md` rows are committed on `--base` (default `main`) in the primary checkout, which must have `--base` checked out with `docs/backlog.md` clean, and the pending file, its blocks moved under `## Applied`, is committed on the lane branch.
3. **Reports deleted.** Tracked files directly under `qa_reports/` and `review_reports/` whose name contains the ticket id as a delimited token (`_`, `-`, `.` or name edge; case-insensitive) are deleted with `git rm` in the lane worktree, together with those the lane's own non-merge commits on its first-parent chain added after the fork point recorded in `.current/<lane>/base-sha`, while the branch head still holds them; with no fork point record, only the name match applies. Nothing is moved into an `abandoned/` folder, and git-ignored reports are not copied into the primary checkout: they go with the worktree.
4. **Specs deleted.** The specs the lane added are deleted with `git rm` in the same commit: each file directly under `specs/` (never `specs/fanout-*.md`) that one of the lane's own non-merge commits on its first-parent chain added after the fork point recorded in `.current/<lane>/base-sha`, while the branch head still holds it. A spec the lane only changed, or one merged in from the target branch, stays. With no fork point record, no spec is deleted and one line says so. Git-ignored specs are not copied to `specs/abandoned/<ticket-id>/` or anywhere else. The deletions get one commit on the kept branch, `chore(lane): abandon <ticket-id> — reports and specs removed`, and one line lists each set; with nothing tracked to delete, no commit is made.
5. **Lane state.** The lane's `.current/<lane>/` is copied into the primary checkout at `.current/history/<YYYY-MM>/<lane>/` (not committed): the whole directory when it is untracked, or only its git-ignored files when it has tracked content (that content stays on the kept branch).
6. `git worktree remove` runs (never `--force`), then the integrator mailbox is cleaned up.
- **Rough edge — an untracked report that git does not ignore:** it is neither deleted nor moved and stays where it is, so the worktree removal fails with git's own "use --force" error, and one line names the file. `agc` never retries with `--force`. Either `git add` + commit the file in the lane and re-run `finish --abandoned` (the re-run deletes it in its commit and removes the worktree), or remove the worktree by hand once the report is dealt with.

#### Lane findings (`pending-tickets.md`)

A lane files new findings as `pending-ticket` blocks in `.current/<lane>/pending-tickets.md`, without ids. `finish` is the one step that numbers them, on both paths, before the worktree is removed:

- **Only a committed file is numbered**: read from `--base` for `--shipped` (the merged lane branch), from the lane branch for `--abandoned`. Ids are allocated above the highest id in `docs/backlog.md`, the rows are appended there, and the numbered blocks move under `## Applied` in the pending file. Blocks already in the backlog are skipped, so a re-run is safe. A malformed block or an unresolvable `depends_on` in a committed file refuses the run before anything changes. So does a `docs/backlog.md` that is missing on `--base` or holds no table whose header starts with `| id | desc | priority |`. `agc init` does not create that file; each row finish adds has six cells: `id`, `desc`, `priority`, `depends_on`, `est. files` and `design-link`.
- **A file that exists only in the worktree** is not numbered. `finish` prints a warning listing its findings and keeps a copy at `.current/history/<YYYY-MM>/<lane>/pending-tickets.md` in the primary checkout (not committed), for a human to file. With `"artifacts": "local"`, `.current/` is excluded from git, so this is the path every lane takes.
- **`target_repo: <repo>`** marks a finding that belongs to another repository: it gets no id here, is moved under `## Applied` with the others, and is listed on stderr for a human ruling.

#### Both paths

- **With `"knowledge": "local"`**, finish compares the lane's untracked knowledge files with `.current/<lane>/knowledge-seed.json`, before it removes anything:
  - `--shipped` copies each knowledge file the lane created or changed to the same path in the primary checkout (an fs copy, not committed), except a spec the lane created directly under `specs/` (absent from its seed record, not `specs/fanout-*.md`): that spec is not copied back and is deleted with the worktree, and specs are never copied to `specs/archive/<ticket-id>/`. A changed file overwrites the primary copy only while that copy still has the seeded bytes.
  - Seeded copies the lane did not change are discarded, so a newer primary copy (for example a backlog row added after the lane started) is kept. A seeded file the lane deleted stays in the primary checkout.
  - **Both sides changed.** When the primary copy was edited too, finish refuses with the harvest-destination line naming that path, and nothing is removed or changed.
  - `--abandoned` copies created or changed knowledge files to `<dir>/abandoned/<ticket-id>/<path>` instead (`design/abandoned/<ticket-id>/…`; `docs/backlog.md` goes to `docs/abandoned/<ticket-id>/backlog.md`), never committed. It copies no spec: a spec the lane created or changed is not copied to `specs/abandoned/<ticket-id>/` and goes with the worktree.
  - **Numbering.** A worktree-only `pending-tickets.md` is numbered straight from the worktree in this mode: the new rows are appended to the primary checkout's untracked `docs/backlog.md`, without a commit.
- Removing a lane leaves the primary checkout's `node_modules` intact: git removes the lane's symlink and does not follow it.
- **Integrator mailbox.** On both paths, right after the worktree is removed, `finish` deletes `<worktree parent>/_mailbox/<lane>/` (`agc feature finish — removed mailbox <path>`) when it holds only `to-integrator.md`, `to-lane.md` and watch-lock files whose watch has exited. Anything else in it, or a watch still running, keeps the folder with one warning line (`agc feature finish — kept mailbox <path>: <reason>`); the exit code is unchanged, and no mailbox folder means no output. A mailbox kept outside that default location is not touched.
- **Calling `git worktree remove` directly on a lane, bypassing `agc feature finish`, is undefined behaviour.** No evidence disposition runs, and neither the shipped nor the abandoned guard applies.

**Secrets:** `agc feature` copies `.env` with a kernel-level byte copy (`fs.copyFileSync`). Its contents are never read into a JavaScript string, logged, or printed by any `agc feature` command. `CLAUDE.local.md` is copied the same way.

### `agc feature reseed <path>...`

```bash
agc feature reseed specs/fanout-<id>.md     # run inside the lane worktree
```

- Only with `"knowledge": "local"`, and unlike `start` and `finish`, it runs **inside a lane worktree**. Elsewhere it exits 1 and changes nothing.
- Copies each named knowledge file from the primary checkout over the lane's copy and records its new hash in `.current/<lane>/knowledge-seed.json`, so finish later sees it as unchanged. All paths are checked before anything is copied.
- **Refuses a file the lane changed** since it was seeded (exit 1, nothing changed): the lane's edit would be lost. A path outside the knowledge paths exits 2.
- When `fanout.mjs check --cut` in a lane prints `manifest changed since lane start — re-seed`, the primary checkout's fan-out manifest changed after the lane started: run `agc feature reseed specs/fanout-<id>.md` here, then run `check --cut` again.

---

## Leaving agc: `agc eject [--yes] [--purge-knowledge]`

`agc eject` takes agc back out of the current workspace. Run it from the workspace directory in the primary checkout.

```bash
agc eject                            # dry-run: print the plan, change nothing
agc eject --yes                      # apply the plan
agc eject --purge-knowledge          # dry-run, also plan design/, specs/, docs/backlog.md
agc eject --yes --purge-knowledge    # apply, including those
```

- **Dry-run by default.** Without `--yes` it prints the plan and changes nothing. There is no confirmation prompt, and it never reads stdin, so it is safe inside an agent session.
- **`--yes`** applies the plan and prints each line as it is applied.
- **`--purge-knowledge`** adds the domain-knowledge class to the plan. It is never the default. On its own it is still a dry-run.
- **Tracked paths are never deleted.** The disposition is decided per path from the git index, not from the declared `"artifacts"` mode. An untracked path is deleted from disk, and it has no git recovery. A tracked path is left alone and listed in one printed `git rm -r <paths>` command. That command removes the paths from the index and the working tree. `agc` never runs it and never runs any other git command that changes the repository. The plan header shows the declared `artifacts` mode.
- **Idempotent.** When nothing is left, it prints `agc eject — nothing to eject.` and exits 0.
- **Refusals.** It exits 1 inside a linked worktree. `--yes` also exits 1 while any linked worktree exists, and names each one. Finish those lanes first (`agc feature finish`). A dry-run prints the same list as a warning. An unknown flag exits 2.
- **Subdirectory workspaces.** Paths and exclude lines are computed for the current workspace's own prefix (`sub/.current/`, `/sub/tasks.md`, …). A sibling workspace elsewhere in the repo is never touched.
- **Paths with control characters.** A printed path that contains a control character (for example LF, CR or ESC) is shown with visible escapes (`\n`, `\r`, `\x1b`), so it cannot split a line or reach the terminal raw. The escaped text no longer names the real path, so when any listed path has one, the `git rm -r` command (or the `rm` command for `~/.claude/agents/`) is replaced by a note asking you to remove the paths by hand. The paths eject deletes or edits itself are unchanged.

| class | paths | disposition |
|---|---|---|
| (i) machine state | `.current/` | Removed: deleted if untracked, else listed in the `git rm -r` line |
| (ii-b) process evidence | `tasks.md`, `qa_reports/`, `review_reports/` | Removed, same per-path rule |
| (ii-a) domain knowledge | `design/`, `specs/`, `docs/backlog.md` | KEPT by default. These are the project's own rationale, and `docs/backlog.md` may be its plan. With `--purge-knowledge`, the same per-path rule applies |
| (iii) host traces | `CLAUDE.md` and `CLAUDE.local.md` adapter blocks, `AGENTS.md`, `.antigravityrules`, this workspace's artifact lines and `/CLAUDE.local.md` line in `.git/info/exclude` | `CLAUDE.md` / `CLAUDE.local.md`: only the `<!-- BEGIN/END agc-adapter -->` block is removed and all other content (such as your own notes in `CLAUDE.local.md`) is kept. Each file is deleted if the block was its only content. `AGENTS.md` / `.antigravityrules`: deleted only when the file equals the installed template (version stamp aside). Otherwise it is KEPT with an advisory to review it by hand. `.git/info/exclude`: only this workspace's artifact rules and its `/CLAUDE.local.md` rule (prefixed in a subdirectory workspace) are removed. The `/CLAUDE.local.md` rule is removed only when `CLAUDE.local.md` is deleted (it held only the block). While the file stays (your own notes beside the block, or a `CLAUDE.local.md` with no agc block, which eject leaves untouched), the rule stays too, so the notes never show as untracked for a `git add -A` to commit. The plan prints one line saying it is kept; remove it by hand from the shared `.git/info/exclude` when you no longer need it. Lane rules and unrelated lines stay. Outside a git repository this step is skipped with a note. With `"knowledge": "local"`, every rule that `--knowledge=local` added is kept: the knowledge rules, so untracked knowledge files never show up for a `git add -A`, and the `/AGENTS.md` and `/.antigravityrules` rules, also when eject deletes those files, so git ignores a new file of that name too. Remove them by hand from the shared `.git/info/exclude` when you no longer need them. |

**What `agc eject` cannot do.** Every run prints these four items, plus a fifth when it applies. Act on them yourself:

1. **Rewrite git history.** Anything that was ever tracked stays in history.
2. **Edit code comments.** Citations to `specs/`, `qa_reports/`, `review_reports/` or ticket/AC ids in source comments are not machine-decidable, so they are left as-is.
3. **Edit your host's MCP/settings registration.** For Claude Code the command is printed: `claude mcp remove -s user agent-governance-mcp`. For other hosts, remove this server's entry from their MCP config file by hand.
4. **Remove the machine-wide subagent templates in `~/.claude/agents/`.** Other projects on this machine may use them. The installed agc templates are listed with a manual `rm` command.
5. **Clear git index flags.** Printed only when `CLAUDE.md` or `CLAUDE.local.md` is flagged skip-worktree or assume-unchanged in the git index (see [When CLAUDE.md is a team file](#when-claudemd-is-a-team-file-agc-init---adaptersharedlocal)), with one `git update-index --no-skip-worktree <file>` or `git update-index --no-assume-unchanged <file>` line per flag. `git pull` can fail on a flagged file until the flag is cleared, and agc never runs `git update-index`.

---

## SessionStart hook (Claude Code only — OPT-IN, not recommended as default)

> **Not registered by default; most setups skip this section.** Governance context loads when you invoke a role prompt (`/teamwork` for the full coordinator, `teamwork-lite` for solo mode), so its cost comes only when you opt into a mode. Before that, a session in a workspace with `.current/` gets only the server's short introduction, over stdio: what agc is and which prompt fits which stage, with no rules and no mode declaration ([replace it or switch it off](config.md#override-files-in-current)). The hook instead injects its context into *every* session in a managed workspace, including sessions that never touch governed state, and a later `/teamwork` then adds a second, contradictory mode declaration. Register it only if you want auto-arming and accept that cost, and register it in exactly ONE settings file (a global + project-local double registration injects the block twice per session).

What it injects, as Claude Code `additionalContext`:

- **The lite coordinator** by default: the constitution composed for lite mode plus the coordinator-lite SOP. With `AGC_DEFAULT_SKILL=full` in the hook's environment it injects the full coordinator instead (the complete constitution plus the coordinator SOP), which is several times larger. A workspace's `.current/` overrides of constitution fragments or skill files are used in place of the server's.
- **The handoff state** of the current lane, parsed and rendered as a fenced data block (the same renderer the role prompts use), never the raw `handoff.md` file.
- To see the size for your workspace, run the helper from it: `npx -y --allow-git=root --omit=optional -p github:Paul-hengChen/agent-governance-mcp#v6.2.0 agent-governance-context | wc -c`.
- If the helper cannot load its own files (for example a moved checkout), it injects a short "hook misconfigured" hint naming `AGC_SERVER_ROOT` instead. `AGC_SERVER_ROOT` (or its aliases `TEAMWORK_SERVER_ROOT` and `SDD_SERVER_ROOT`, checked in that order) points the helper at another checkout.

Edit `~/.claude/settings.json`:

```json
{
  "hooks": {
    "SessionStart": [{
      "matcher": "",
      "hooks": [{
        "type": "command",
        "command": "npx -y --allow-git=root --omit=optional -p github:Paul-hengChen/agent-governance-mcp#v6.2.0 agent-governance-context",
        "timeout": 60
      }]
    }]
  }
}
```

`timeout` is **seconds**. 60 is enough once `npx` has the package, but the first download can take longer, and a hook that runs out of time does nothing. So let that download finish in a terminal first: step 2 under [Verify](#verify) does it.

Other clients (Claude Desktop, Cursor, …) don't have a SessionStart hook concept. For them, the constitution loads when you invoke a role prompt — that's expected.

---

## Running the conductor's script: `agc conductor`

`agc conductor` runs the conductor's script (`scripts/conductor.mjs` of the agc install) with the arguments that follow it, so a person or a program can call the script without knowing the folder agc is installed in.

```bash
agc conductor precheck --record <record>    # what still stops a run of this discussion record
```

- **Arguments, output and exit code.** The arguments are passed on unchanged and `agc conductor` reads none itself: with no argument, or with an unknown one, the script prints its own usage line. What the script prints arrives as it is, and the exit code is the script's.
- **Where to run it.** Run it in the primary checkout, not in a lane's worktree. The script works on the repository of the folder it is called in.
- **Which version.** The version you call has to be the version registered in your host, because the sessions the script opens get their texts from the registered server. A program does not see the `agc` alias of your shell, so it names the version itself, with the tag of the registered server entry as `<tag>`: `npx -y --allow-git=root --omit=optional -p github:Paul-hengChen/agent-governance-mcp#<tag> agc conductor precheck --record <record>`.
- **When the script cannot be loaded**, `agc conductor` prints one line that starts with `agc conductor: ` on stderr and exits 1.

What a program that starts runs can rely on is written down in `docs/bridge-contract.md`.

---

## Verify

```bash
# 1. MCP server registered + reachable
claude mcp list
# → agent-governance-mcp: ... - ✓ Connected

# 2. SessionStart hook helper works (cd into a managed workspace first)
cd <your-project-with-.current>
npx -y --allow-git=root --omit=optional -p github:Paul-hengChen/agent-governance-mcp#v6.2.0 agent-governance-context
# → JSON blob containing "additionalContext" with the constitution
```

If (2) produces no output:
1. One of `.current/`, `tasks.md`, `TODO.md` exists at workspace root? ([Mark the workspace](#mark-the-workspace))
2. `timeout` in `settings.json` is ≥ 60?
3. Restarted Claude Code after editing `settings.json`?
4. `claude mcp list` shows ✓ Connected?
5. `node --version` ≥ 20, network reachable, `npx clear-npx-cache` then retry.

---

## Invoke roles

In Claude Code, MCP prompts are namespaced slash commands:

All 11 registered prompts (`tools/registry.ts` → `PROMPT_REGISTRY`):

- `/mcp__agent-governance-mcp__teamwork` — Coordinator (auto-routes to specialists)
- `/mcp__agent-governance-mcp__teamwork-lite` — Coordinator (lite): solo-dev direct execution
- `/mcp__agent-governance-mcp__pm`
- `/mcp__agent-governance-mcp__architect`
- `/mcp__agent-governance-mcp__sr-engineer`
- `/mcp__agent-governance-mcp__code-reviewer`
- `/mcp__agent-governance-mcp__qa-engineer`
- `/mcp__agent-governance-mcp__integrator` — cross-lane fan-out planning + fan-in integration (prompt-only)
- `/mcp__agent-governance-mcp__spec-workshop` — rounds of rulings with the human into ticket files and a wave table (also a subagent template, for one agent ruling when a fan-out goes on without the human)
- `/mcp__agent-governance-mcp__conductor` — opens a fresh integrator session for each wave of an approved manifest (prompt-only)
- `/mcp__agent-governance-mcp__ticket-reviewer` — challenges spec-workshop's tickets before approval, in a fresh session (also a subagent template; never approves)

Send your request as the next message, not on the prompt's own line: a first word that looks like a path is taken for the workspace path, and the prompt then loads the wrong project. After `conductor`, send the path of the approved discussion record; after `integrator`, send `fan-out <record>`.

Want a shorter alias like `/teamwork`? A command file cannot start an MCP prompt, so let it load the role through the tools. Create `~/.claude/commands/teamwork.md` (or per-project `.claude/commands/teamwork.md`) with this line: "Call the agent-governance-mcp tools `tw_get_state`, then `tw_switch_role` with role `coordinator`, and follow the procedure it returns for this request: $ARGUMENTS". The other roles work the same way, except `teamwork-lite`, `integrator` and `conductor`: they need their full prompt names.

In other clients: in-app prompt picker (Claude Desktop), `@`-mention (Cursor's MCP prompt menu), or your client's MCP-prompt invocation. Prompt names are stable across clients.

---

## Upgrade / pin a version

Every command in this guide pins `#v6.2.0`, the release this guide describes. The repository's Releases page (and `git ls-remote --tags` on the repository) lists every tag; the newest release is the current one. To move to another release, put that tag, or `#main` for the unreleased tip, in place of `#v6.2.0` in your client's server entry (and in the SessionStart hook command and your `agc` alias, if you have them). In Claude Code remove the old entry first, because `claude mcp add` refuses a name that exists: `claude mcp remove -s user agent-governance-mcp`, then the `claude mcp add` command with the new tag. The npx cache can stay, because `npx` keeps each release in a folder of its own. Clear it only to repair a broken install or to free disk space:

```bash
npx clear-npx-cache
# or by hand, for npm's default cache folder on macOS and Linux:
rm -rf ~/.npm/_npx
```

Before you start Claude Code again, run `agc init` with the new tag once in each workspace: it downloads the release and updates the agc block in `CLAUDE.md` or `CLAUDE.local.md`. If you copied the subagent templates into `~/.claude/agents/`, copy them again.

[CHANGELOG.md](../CHANGELOG.md) records breaking changes per version.

`agc init` never rewrites an `AGENTS.md` or `.antigravityrules` that already exists, so after an upgrade `agc check` reports it as stale and exits 1 until you update it. If you have not edited the file, delete it and run `agc init` again. Otherwise copy the changed lines from `codex.md` or `antigravity.md` under [templates/agent-adapters](../templates/agent-adapters), and set the version in the first line to the installed one, which `agc check` prints.

### Upgrading to 6.0.0

From 6.0.0 some roles are served in two parts: agc's core SOP (its process, always served) and your own role guide, a standard Agent Skills `SKILL.md` named by the `roleGuides` key in `.current/.config.json` (see [`roleGuides`](config.md#roleguides--your-own-role-guide-on-top-of-agcs-core-sop-optional)). Today those are `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` and `architect`. For such a role a whole-file `.current/skill-<role>.md` override is no longer read. If you had one:

1. Cut it down to your role guide: keep your own craft (stack, conventions, checks) and drop the process steps, which the core SOP now serves.
2. Save the result as a `SKILL.md` anywhere in the repository, for example `.claude/skills/<name>/SKILL.md`.
3. Point `roleGuides` at it, e.g. `"roleGuides": { "sr-engineer": ".claude/skills/<name>/SKILL.md" }`, and delete the old `.current/skill-<role>.md`.

Notes for Claude Code:

- **A subagent's own role guide wins.** If your subagent definition (`~/.claude/agents/<role>.md`) carries a role guide of its own, that guide takes precedence over the one `roleGuides` names. The core SOP still wins over both.
- **No need to list it in `skills:`.** agc already serves the `roleGuides` skill, so the subagent's `skills:` list need not name it; listing it there loads it twice.
- **Two costs when Claude Code loads the skill.** When `host` is `"claude-code"` and the path is `.claude/skills/<name>/SKILL.md`, agc tells the agent to invoke the skill instead of pasting its body. Then: the agent must actually invoke the skill, which the server does not check; and a personal `~/.claude/skills/` skill of the same name is the one loaded, not the file `roleGuides` names.

**design-auditor is deleted.** 6.0.0 removes the `design-auditor` role: its prompt, its `tw_switch_role` role, its subagent template, and the `SOURCE_CREDIBILITY_UNVERIFIED`, `BASELINE_MANIFEST_MISSING` and `BASELINE_PROVENANCE_INCOMPLETE` gates. The design file is now written by `spec-workshop` with you, in the design format (`docs/design-format.md`), and the ticket's `design` field names it. If you installed the subagent template, delete your copy of `~/.claude/agents/design-auditor.md`; a `.current/skill-design-auditor.md` override is no longer read. A handoff a design-auditor wrote before 6.0.0 can still move on to pm.

**researcher is deleted.** 6.0.0 removes the `researcher` role: its prompt, its `tw_switch_role` role, its `next_role` and `dispatch_pins` values, its routing row and its subagent template. The coordinator does research work itself. If you installed the subagent template, delete your copy of `~/.claude/agents/researcher.md`; a `.current/skill-researcher.md` override is no longer read. No exit is kept: a handoff whose last writer is researcher is rejected and must be edited by hand.

**release-engineer is deleted; agc no longer governs releases.** 6.0.0 removes the `/release-engineer` prompt and `tw_switch_role("release-engineer")`: how you open pull requests and ship a version is yours to define, so use your own process. If you installed the subagent template, delete your copy of `~/.claude/agents/release-engineer.md`; a `.current/skill-release-engineer.md` override is no longer read. `agent_id: "release-engineer"` is removed, so a script that writes state under it is rejected. A handoff left at release-engineer leaves only by a `pm:In_Progress` write. Metrics are recorded at the judge's PASS, and the metrics field `released_version` is now `version`. The Constitution no longer grants a `release/*` branch namespace or `git tag`. No cleanup command is added.

**doc-writer is deleted.** 6.0.0 removes the `/doc-writer` prompt and `tw_switch_role("doc-writer")`, with its SOP and its subagent template. Doc edits that belong to a change go in the ticket's allowed paths, so sr-engineer makes them inside the chain; doc work after PASS is your own process. If you installed the subagent template, delete your copy of `~/.claude/agents/doc-writer.md`; a `.current/skill-doc-writer.md` override is no longer read. An open ledger row whose description starts with `doc-writer` is no longer exempt from the open-task check at PASS: complete it or void it with `tw_void_task`. Handoffs are not affected, because doc-writer never wrote state. No cleanup command is added.

---

## SubagentStop usage hook (Claude Code only, opt-in)

Durable token-usage accounting for the coordinator's Token Budget Brake: when a subagent finishes,
the hook sums the token counts in that subagent's transcript and appends one usage record to the
current lane's `.current/<lane>/usage.jsonl` sidecar, which the coordinator sums per feature instead
of relying on in-memory model arithmetic.
**Opt-in twice over**: the hook only writes when (a) it is wired in `settings.json` as below, AND
(b) the workspace's `.current/.config.json` sets `tokenBudgetPerFeature` to a positive finite
number — otherwise it is a silent no-op (no file, no accounting). Not wiring it is fully
supported: without the hook the brake does not run.
See [docs/arming.md](arming.md#1-token-usage-sidecar-usagejsonl--tokenbudgetperfeature) for how to
verify it is live.

Add to `~/.claude/settings.json` (the hook is not a package bin — point `command` at a local
checkout, or set `AGC_SERVER_ROOT` and reuse it in the path; with an `npx` install, clone the
repository at your tag first, the hook needs no `npm install` there):

```json
{
  "hooks": {
    "SubagentStop": [{
      "hooks": [{
        "type": "command",
        "command": "node /path/to/agent-governance-mcp/bin/agent-governance-usage-hook.mjs",
        "timeout": 10
      }]
    }]
  }
}
```

Best-effort by contract: the hook always exits 0 and never blocks or alters the dispatch's result.

---

## Usage report (Claude Code only)

After a run, this script shows where the tokens went. It adds up the requests of every window and every subagent that worked on a
workspace and in its lanes: the coordinator of each lane, the integrator, the conductor, `spec-workshop` and the rest.

```text
node <agc install>/scripts/usage-report.mjs [--workspace <dir>] [--lanes-root <dir>] [--projects-dir <dir>]
                                             [--since <time>] [--until <time>] [--json]
```

| option | meaning | default |
|---|---|---|
| `--workspace <dir>` | the primary checkout | the current directory |
| `--lanes-root <dir>` | the directory that holds the lane worktrees | `<name of the workspace's folder>-lanes` beside the workspace, where `agc feature start` puts them |
| `--projects-dir <dir>` | where Claude Code keeps its session records | `.claude/projects` in your home directory |
| `--since <time>` | count only requests at or after this time, for example `2026-12-25T03:00:00Z` | no start |
| `--until <time>` | count only requests before this time | no end |
| `--json` | print one JSON object instead of text | text |

**Which sessions it reads.** The script reads Claude Code's session records on the machine that ran the sessions, so it reports only
that machine's sessions, and only for as long as Claude Code keeps their records (its setting `cleanupPeriodDays`). A session belongs
to the report when it started in the workspace, in a folder inside it, or inside the lanes root. The worktree of a lane may be gone
already. The script changes nothing, and it prints no text of a conversation, no price and no absolute path.

**What the report holds.**

- **Each session**, in the order of their first request: its kind, its name, the first eight characters of its id, and the times of
  its first and last request. The kind is `lane` for a session inside the lanes root; otherwise it is the first agc prompt that was
  started in it, for example `integrator`, or `other`. A lane is named by its folder, any other session by its directory relative to
  the workspace (`.` is the workspace itself).
- **The session's own requests**, for each model: the number of requests, and the input, cache-write, cache-read and output tokens.
  The part of the cache write that is kept for one hour is also shown by itself. The first context and the largest context say how
  many input, cache-read and cache-write tokens the first request and the largest request had together.
- **Its subagents**, for each type and model: how many there were, and the same figures. A subagent whose type is not recorded is
  listed as `unknown`.
- **The requests that compact a conversation**, listed as `call:compact`. Claude Code makes them itself, outside the conversation, so
  they are a part of their own and are not in the session's own figures.
- **The totals** for each kind, part and model, and one total of everything.
- **What was left out**: the number of files that could not be read, over the whole projects directory, and the number of lines that
  are no JSON.

**The JSON form** (`--json`) has these fields:

| field | content |
|---|---|
| `workspace` | the name of the workspace's folder |
| `since`, `until` | the time range; `null` for an option that was not given |
| `sessions` | one entry for each session: `kind`, `name`, `id`, `first`, `last`, `firstContext`, `largestContext` (both `null` when the session itself made no counted request), and the lists `main`, `subagents` and `calls` |
| `main` | one row for each model: `model` and the figures |
| `subagents` | one row for each type and model: `type`, `model`, `count` (the number of subagents) and the figures |
| `calls` | one row for each source and model: `source` (`compact`), `model` and the figures |
| `totals` | one row for each `kind`, `part` and `model`, with `count` and the figures; `part` is `main`, a subagent type or `call:compact`; `count` is the number of subagents, or of sessions for `main` and `call:compact` |
| `total` | the figures of everything |
| `leftOut` | `files` and `lines` that were left out |

The figures are `requests`, `input`, `cacheWrite`, `cacheWrite1h` (the part of `cacheWrite` that is kept for one hour), `cacheRead`
and `output`.

**Exit codes.** 0 with the report, also when no session matched; 1 when the projects directory does not exist or cannot be read; 64
for a wrong option or a time that cannot be read.

**How it differs from the usage hook above.** The usage hook feeds the Token Budget Brake during a run and sees subagents only. The
report is read after a run and sees every session. It needs no setup, and neither one uses the other's figures.
