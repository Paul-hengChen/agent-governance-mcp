# Workspace Configuration

A workspace changes how agent-governance-mcp behaves in four places:

- **`.current/.config.json`**: one JSON file of optional keys (task-list format, opt-in features, fan-out settings).
- **Override files in `.current/`**: a file with the same name as one of the server's bundled text files (a constitution fragment or, for most roles, a role SOP) replaces that file for this workspace.
- **`.current/exemptions.json`**: the paths a person has exempted from the build gate's zero-errors rule.
- **Environment variables**: read by the server, its hook scripts, the `agc check` command, or the coordinator agent.

With none of these set, the server reads markdown-checkbox task lists and serves the bundled constitution and role SOPs.

> **An opt-in feature that looks dead?** Several keys (`tokenBudgetPerFeature`, `driftBaselineIds`, `cutApprovalAutoTier`, `staleDispatchNotifyFile`) switch on a feature that does nothing until the key is set. See [docs/arming.md](arming.md) for how to arm each one and check that it is live.

A few terms used below:

- **Primary checkout**: the main clone of the repository. **Lane**: a linked git worktree that `agc feature start` creates for one ticket; its per-lane state lives in `.current/<lane>/` (the primary checkout's own lane is `_primary`).
- **Role SOP**: the instructions the server ships for one role (`pm`, `sr-engineer`, `code-reviewer`, and so on) and serves to that role's agent. For `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` and `architect` it is agc's **core SOP** (agc's process for the role).
- **Role guide**: your own craft for `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` or `architect`, an Agent Skills `SKILL.md` that the `roleGuides` key names; the server serves it after the core SOP.

---

## `.current/.config.json`

The file holds one JSON object. Every key is optional, and a missing file means every default applies.

```json
{
  "taskPaths": ["tasks.md"],
  "host": "claude-code",
  "artifacts": "local"
}
```

How the file is read:

- **Schema-versioned.** The file carries `schema_version`. An older file is upgraded and rewritten the first time the server reads it. See [docs/schema-versions.md](schema-versions.md).
- **Re-read on change.** The server checks the file's modification time on every read, so an edit takes effect without a restart. A lane worktree reads its own copy: `agc feature start` copies a git-ignored `.current/.config.json` into the new lane once, so a later edit in the primary checkout does not reach a running lane. Change the lane's copy too.
- **Never blocks the server.** A file that cannot be used (unreadable, not valid JSON, not a JSON object, or a `schema_version` newer than this server knows) is ignored as a whole and every default applies. In file mode every `tw_get_state` result then carries a `config_error` field that names the file and the problem; in HTTP mode `tw_get_state` does not report it.
- **Most bad values are dropped silently.** Each key has its own rule for a usable value (listed in its section), and an unusable value usually reads as if the key were absent. The exceptions are in their sections: an invalid `taskPattern` makes the task tools fail, a bad `laneProtocolAddendum` path makes `fanout.mjs render` exit 2, and a bad `nodeModulesLinks` entry, `waveDoneAt` value, `launchOptions` value, `architectureMap` path or `roleGuides` path is reported where it is read. Keys the server does not know are kept in the file and ignored.
- **Some tools read the file directly.** The `agc` commands, the two hooks and `fanout.mjs check --cut` read it as raw JSON (`agc feature` from the primary checkout). The lane launcher, the conductor and the other scripts that need it load it the way the server does, upgrade included. Each section names its readers.

| Key | Type | Read by |
|---|---|---|
| `taskPattern` | string (regular expression) | the task tools, `tw_detect_drift`, `tw_update_state` (a `PASS` write), `scripts/merge-invariants.mjs` |
| `taskPaths` | array of strings | the task tools, `tw_detect_drift`, the pre-flight freshness check |
| `driftBaselineIds` | array of strings | `tw_detect_drift` |
| `tokenBudgetPerFeature` | positive number | the usage hook and the coordinator |
| `host` | string | every role prompt, `tw_switch_role` and the SessionStart hook |
| `cutApprovalAutoTier` | object | the coordinator and PM; the lane launcher and the conductor (`manifest` field) |
| `staleDispatchNotifyFile` | string (path) | `tw_get_state` |
| `artifacts` | `"local"` or `"repo"` | `agc init`, `agc check`, `agc eject`, the conductor, the integrator |
| `knowledge` | `"local"` or `"repo"` | `agc init`, `agc feature`, `fanout.mjs check --cut`, the lane launcher, the conductor, the integrator, spec-workshop, the coordinator and PM |
| `nodeModulesLinks` | array of strings | `agc feature start` |
| `laneProtocolAddendum` | string (path) | `fanout.mjs render`, the lane launcher, the integrator |
| `sisterRepos` | array of objects | the integrator, `fanout.mjs handoff --check` |
| `ticketDir` | string (path) | the ticket checker, the server's AC-execution PASS check, the lane launcher, `fanout.mjs`, `scripts/batch-summary.mjs`, `scripts/check-scenario-tests.mjs`, the conductor, `agc init`, `agc feature`, and the roles that read or write ticket files |
| `laneLaunchLimit` | positive integer | the lane launcher |
| `launchOptions` | object | the lane launcher, the conductor |
| `waveDoneAt` | `"merged"` or `"pr-open"` | the lane launcher, the conductor, the integrator |
| `prHost` | `"github"`, `"azure-devops"` or `"none"` | `agc init`, `agc pr-host`, the conductor, the integrator, spec-workshop, the coordinator |
| `prAutoMerge` | boolean | the integrator, spec-workshop, the coordinator, the conductor (`open`, `reply`) |
| `unattendedAfterMinutes` | positive integer | the lane launcher, the conductor, the integrator |
| `conductorEvents` | boolean | the conductor |
| `conductorAnswers` | boolean | the conductor |
| `architectureMap` | string (path) | the `spec-workshop`, `ticket-reviewer` and `pm` prompts and `tw_switch_role` for `pm`, `spec-workshop` and `ticket-reviewer` |
| `roleGuides` | object (role name to path) | the `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` and `architect` prompts and `tw_switch_role` for `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` and `architect` |

### `taskPattern` — task-line pattern (optional)

The regular expression the task tools use to recognise one task row in a task list. The value is the source of a JavaScript regular expression, compiled without flags and matched against each line with surrounding whitespace removed.

```json
{
  "taskPattern": "^- \\[([ x])\\] (T-\\d+)\\s+(.+)$"
}
```

| Value | Task rows are matched by |
|---|---|
| absent (or not a string) | `^- \[([ x])\] (\S+)\s+(.+)$`, which matches `- [ ] T01 build login flow` and `- [x] PROJ-42 fix race` |
| set | the given pattern |

Semantics:

- **Groups by position.** Group 1 is the checkbox mark: the task is complete only when it is exactly `x`. Group 2 is the task id. Groups 3 and later are joined with a space into the description; when they are empty, the id is the description. A line where group 1 or group 2 does not match is not a task.
- **Writes keep the default shape.** `tw_add_task` always writes `- [ ] <id> <description>`, and `tw_complete_task` / `tw_rollback_task` look for `- [ ] <id>` / `- [x] <id>` rows. A custom pattern must therefore also match rows of that shape, or the tools cannot read back what they write.
- **An invalid pattern stops the task tools.** A value that is not a valid regular expression makes every task tool fail with `Invalid taskPattern in .current/.config.json: <reason>` until it is fixed.
- **Who reads it.** Every task tool (`tw_add_task`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task`, `tw_get_next_task`, `tw_sync`), `tw_detect_drift`, `tw_update_state` on a `PASS` write in a feature lane that has its own task list, and the post-merge task-list check (`scripts/merge-invariants.mjs`).

### `taskPaths` — candidate task-list files (optional)

The task list the tools read and write is the lane's own `.current/<lane>/tasks.md`. `taskPaths` names the workspace's other task-list file, the one kept outside `.current/<lane>/` (for example a `tasks.md` or `TODO.md` at the root), as an ordered list of candidates.

```json
{
  "taskPaths": ["docs/tasks.md", "TODO.md"]
}
```

| Value | Candidates, tried in order |
|---|---|
| absent (or no string entry) | `.current/tasks.md`, `tasks.md`, `TODO.md` |
| set | the listed paths, relative to the workspace root |

Semantics:

- **Optional.** An array of paths relative to the workspace root. Entries that are not strings are dropped; an array with no string entry counts as absent. The list replaces the defaults; it does not add to them.
- **The first existing file wins.** The workspace task file is the first candidate that exists and is not inside a `.current/<dir>/` folder.
- **What the workspace task file is used for.** When the lane's `.current/<lane>/tasks.md` does not exist yet, the task tools move that lane's rows from the workspace task file into it on first use (the primary checkout copies the whole file). When `.current/<lane>/tasks.md` is git-ignored in the workspace and absent, the workspace task file stays the task list; in a lane worktree only an untracked one counts, so lane rows never go into a tracked team file. The pre-flight freshness check and `tw_detect_drift` also fall back to it when the lane file does not exist.
- **No task list at all** is allowed; see [Working without a task list](#working-without-a-task-list).

### `driftBaselineIds` — task ids the drift check leaves out (optional)

Lists task ids that `tw_detect_drift` treats as already accounted for. In a long-lived workspace, completed tasks from earlier features would otherwise be reported again on every run as "completed in the task list but not in the handoff".

```json
{
  "driftBaselineIds": ["T-E7-01", "T-E7-02"]
}
```

Semantics:

- **Optional.** An array of task-id strings. Entries that are not strings are dropped; an array with no string entry counts as absent. Absent means an empty list.
- **What it changes.** `tw_detect_drift` leaves the listed ids out of its "completed in the task list but absent from the handoff" check and out of the `tasksCompleted` array it returns. Every other drift check still covers them (for example, a task the handoff calls complete while the task list shows it open).
- **Who writes it.** The user adds the ids of the tasks just shipped; editing the list by hand is the only writer.
- **Who reads it.** Only `tw_detect_drift`.

### `tokenBudgetPerFeature` — token budget per feature (opt-in)

Sets a token budget for one feature. It arms two things: the optional usage hook starts recording token use, and the coordinator stops and hands to the human when a feature has spent 80% of the budget.

```json
{
  "tokenBudgetPerFeature": 500000
}
```

Semantics:

- **Opt-in.** A positive finite number. Zero, a negative number, a string or any other value reads as absent, and absent means no recording and no budget check.
- **The usage hook (Claude Code only).** The `SubagentStop` hook `bin/agent-governance-usage-hook.mjs`, when you register it, appends one line per finished subagent (the line holds the feature, the subagent's type and the four token counts summed from its transcript) to `.current/<lane>/usage.jsonl`. It writes nothing while this key is not a positive number. It reads the key from the workspace's `.current/.config.json` directly and never rewrites the file. Registering the hook: [docs/install.md](install.md#subagentstop-usage-hook-claude-code-only-opt-in).
- **The budget check (the coordinator).** After each completed subagent dispatch, the coordinator adds up the four token counts of every `usage.jsonl` line for the active feature and, at 80% of the budget or more, stops routing and reports the total, the budget and the percentage to the human. Without the hook there is no `usage.jsonl` and this check, the token brake, does not run. This instruction is one of the coordinator's Claude Code parts, so the coordinator prompt serves it only when `host` is `"claude-code"` (see [`host`](#host--the-agent-host-role-guides-are-composed-for-optional)).
- **Not enforced by the server.** No `tw_*` tool checks the budget or blocks a write on it.

### `host` — the agent host role guides are composed for (optional)

Names the agent host the workspace runs under, so the server knows which role SOP parts to serve. `agc init` writes it.

```json
{
  "host": "claude-code"
}
```

| Value | The served role SOPs |
|---|---|
| `"claude-code"` | include the parts written for Claude Code (subagent dispatch, subagent reply watermark checks, subagent token use and the token budget check) |
| absent, or any other value | leave those parts out |

Semantics:

- **Written by `agc init`.** A new `.current/.config.json` is created with `"host": "claude-code"`, whatever `--adapter` is chosen. On an existing file, `agc init` adds the key when it is absent or does not hold a non-empty string, and never overwrites a key that already holds a non-empty string.
- **Only `claude-code` is recognised.** Only the exact value `claude-code` loads the parts written for Claude Code. An absent key, an empty string or any other value leaves them out; it is never an error.
- **Who reads it.** Every role prompt, where it is composed, and `tw_switch_role`. The optional SessionStart hook also reads it, but with the key absent it includes the Claude Code parts, since it runs only under Claude Code.
- **Whole-file overrides are not filtered.** A whole-file `.current/skill-<role>.md` override (see [`.current/skill-<role>.md`](#currentskill-rolemd--role-guides)) is served as written, without this filtering.

### `cutApprovalAutoTier` — cut-approval auto-tier threshold (opt-in)

Arms the constitution's **Cut-Approval Auto-Tier**: a ticket cut that meets ALL threshold conditions may be approved without halting for the human. The role allowed to approve the cut sets `cut_approved: true` and records `cut-approved: auto-tier` and the threshold facts in `pending_notes` of the same write.

```json
{
  "cutApprovalAutoTier": {
    "maxFiles": 2,
    "maxPriority": "P3",
    "allowSchemaChange": false,
    "allowDesignArmed": false,
    "manifest": false
  }
}
```

| Field | Default | Meaning |
|---|---|---|
| `maxFiles` | `2` | The cut may touch at most this many files. A positive number; a fraction is rounded down. |
| `maxPriority` | `"P3"` | Most-urgent bound, in the form `P<n>`: the ticket's priority must be this or lower-urgency (numerically ≥). At the default, P2, P1 and P0 tickets never auto-approve. |
| `allowSchemaChange` | `false` | `true` lets cuts containing a schema change auto-approve. |
| `allowDesignArmed` | `false` | `true` lets design-armed cuts (a design source was detected) auto-approve. |
| `manifest` | `false` | `true` lets a fan-out lane cut contained in a human-approved manifest row auto-approve (the constitution's manifest tier and all its conditions). The lane launcher and the conductor refuse to start a wave unless this field is exactly `true`. |

Semantics:

- **Absent key = tier disabled.** Every cut halts for human approval. Cut review is the human checkpoint with the most leverage, so removing it is an explicit per-workspace opt-in, never a default.
- **Present key (even `{}`) = tier armed.** Omitted or invalid fields fall back to the defaults above. The three `allow…`/`manifest` flags count only when they are exactly `true`. A value that is not an object reads as absent (tier disabled).
- **The manifest tier replaces the size threshold, not the safety flags.** With `manifest: true`, the lane row's owned set replaces `maxFiles` / `maxPriority` (they are not added to); the schema-change and design-armed conditions, and `allowSchemaChange` / `allowDesignArmed`, apply exactly as for the threshold tier.
- **Advisory, not enforced.** The server reads the key but never checks the threshold, and no `tw_*` tool gates a write on it. The coordinator or PM reads the config and applies the tier, with the same trust model as `cut_approved` itself.

### `staleDispatchNotifyFile` — stale-dispatch watch-file emit (opt-in)

`tw_get_state` reports a `stale_dispatch` advisory when the handoff names a role in flight (`next_role` set) and its `dispatched_at` is more than 15 minutes old. Without this key that advisory is seen only by whoever calls `tw_get_state` next. With the key set, the server also writes the advisory to a file, so an **external** watcher can turn the file change into an alert. The server starts no daemon or timer of its own.

```json
{
  "staleDispatchNotifyFile": ".current/stale-dispatch.notify"
}
```

Semantics:

- **Absent key = disarmed.** No file is ever written.
- **Present = write on threshold crossing.** A non-empty string; any other value reads as absent. The file receives the advisory JSON (`role`, `dispatched_at`, `elapsed_minutes`, `threshold_minutes`, `message`, plus `workspace` and `emitted_at`), written atomically (temporary file, then rename). The path is relative to the workspace (an absolute path is also accepted); missing parent folders are created.
- **One write per dispatch.** Later `tw_get_state` calls in the same stale window skip the write (`notify.skipped_duplicate: true` in the advisory), so a watcher fires once per crossing, not once per read. A new dispatch (a new `dispatched_at`) arms the write again. The file's own content is what records the last write; no handoff state is added.
- **Never blocks the read.** A failed write (a path that cannot be written, a broken config) shows as `notify.error` inside the `stale_dispatch` advisory; `tw_get_state` itself always succeeds. File mode only (not the HTTP/SQLite mode).
- **Triggered by a read, not a timer.** The write happens when something calls `tw_get_state` after the threshold has passed. If no session reads state during the idle time, nothing fires.

Check that it works:

1. Set the key in `.current/.config.json` as above.
2. Make sure the handoff has a dispatch in flight that is older than 15 minutes (`next_role` set, `dispatched_at` in the past, or wait one out).
3. Call `tw_get_state`: the result's `stale_dispatch.notify` shows `emitted: true`, and the file exists at the configured path.
4. Call `tw_get_state` again: `notify.skipped_duplicate: true`, and the file's modification time is unchanged.
5. Example watcher (macOS): `fswatch .current/stale-dispatch.notify | while read -r _; do osascript -e 'display notification "stale agent dispatch" with title "agent-governance"'; done`

### `artifacts` — git posture for governance runtime artifacts

Records whether the governance runtime artifacts (`.current/`, `tasks.md`, `qa_reports/`, `review_reports/`) stay out of git or are tracked. Written by `agc init --artifacts=local|repo` (see [docs/install.md](install.md#keeping-governance-artifacts-out-of-git-agc-init---artifactslocalrepo)).

```json
{
  "artifacts": "local"
}
```

| Value | Meaning |
|---|---|
| `"local"` | Artifacts are kept out of git by rules in the repo's shared `.git/info/exclude` (never `.gitignore`). |
| `"repo"` | Artifacts are tracked like any other file. |
| absent | Undeclared. `agc check` prints `agc check — artifacts undeclared — run agc init --artifacts=local\|repo` when it can read the config file. |

Semantics:

- **Default `local`, at `agc init` time only.** `agc init` without the flag records `"local"` on a workspace where no artifact path is tracked yet. **Exception:** if any artifact path is already tracked, the run without the flag records nothing and asks you to choose, because `local` exclude rules would have no effect on files git already tracks.
- **Absence is not `local`.** Nothing fills in a value. Only the exact strings `"local"` and `"repo"` count; anything else (absent, misspelled, not a string) reads as undeclared and is never an error.
- **Advisory drift check.** `agc check` compares the declared value with the repository (`local`: exclude rules present and nothing tracked; `repo`: no artifact exclude rule present) and prints one line per mismatch. It never changes the exit code.
- **Who reads it.** `agc init`, `agc check` and `agc eject`, in the folder they run in; the conductor, to decide where it reads the config from (see [The conductor](#the-conductor--what-it-reads)); and the integrator, which under `"local"` reads a lane's reports in the lane's worktree, because they are not on its branch.

`agc check` also runs an information-hygiene scan and an added-comment scan. Neither has a config key; the hygiene scan's keyword list is named by the `AGC_HYGIENE_KEYWORDS` environment variable (see [Environment variables](#environment-variables)). Both are described in [docs/install.md](install.md#keeping-governance-artifacts-out-of-git-agc-init---artifactslocalrepo).

### `knowledge` — keep knowledge files out of git too (optional)

Records whether the knowledge files (`specs/`, `design/`, `research/`, the ticket directory (see [`ticketDir`](#ticketdir--ticket-file-directory-optional)) and `docs/backlog.md`) also stay out of git, so a team repository carries no agc file at all. Written by `agc init --knowledge=local|repo` (see [docs/install.md](install.md#keeping-knowledge-files-out-of-git-too-agc-init---knowledgelocalrepo)).

```json
{
  "artifacts": "local",
  "knowledge": "local"
}
```

| Value | Meaning |
|---|---|
| `"local"` | `agc init` writes exclude rules anchored at the workspace root (prefixed in a subdirectory workspace) to the repo's shared `.git/info/exclude` for `specs/`, `design/`, `research/`, the ticket directory and `docs/backlog.md`, plus `AGENTS.md` / `.antigravityrules` only when agc creates them (a file your team already has gets no rule). |
| `"repo"` or absent | The knowledge files are tracked like any other file (the default). |

Semantics:

- **Needs `"artifacts": "local"`.** Each lane's seed record lives in the git-ignored `.current/`, so `agc init --knowledge=local` with any other artifacts mode exits 2 and writes nothing.
- **Who reads it.** `agc feature start`, `agc feature reseed`, `agc feature finish` and `fanout.mjs check --cut` read the key as raw JSON from the primary checkout's `.current/.config.json`, and `agc init` from the folder it runs in; spec-workshop reads it before its commit and, with `"local"`, commits only the discussion record. The lane launcher and the conductor read it in the primary checkout too: with `"local"`, the launcher starts a lane only once `agc feature finish` has left a finish record for every lane it depends on, and the conductor reads the discussion record and the fan-out manifest from the primary checkout instead of from `origin/<target>`. The integrator and the coordinator follow it as well: with `"local"`, they change knowledge files in the primary checkout, without a commit. With the key absent or `"repo"`, none of the `agc` commands does anything extra, except that `agc feature start` first checks that the design file of every open ticket is on the base (see docs/install.md); with `"local"` it skips that check.
- **Lanes see a snapshot.** `agc feature start` copies the primary checkout's untracked knowledge files into the new lane and records each file's content hash in `.current/<lane>/knowledge-seed.json`. A later edit in the primary checkout reaches a running lane only through `agc feature reseed`; `agc feature finish --shipped` copies back only the files the lane created or changed, except a spec the lane created directly under `specs/` (not in its seed record, not a `specs/fanout-*.md` manifest), which is not copied back and is deleted with the worktree. `agc feature finish --abandoned` copies the created or changed files to an `abandoned/<ticket-id>/` folder instead (for example `design/abandoned/<ticket-id>/`), and copies nothing under `specs/`: a spec the lane created or changed is deleted with the worktree.
- **Switching back.** `agc init --knowledge=repo` records `"repo"` and leaves the exclude rules in place (as `--artifacts=repo` does); running `agc init` again without the flag keeps the declared value.

### `nodeModulesLinks` — `agc feature start` node_modules link locations (optional)

By default `agc feature start` links one `node_modules`: the lane's root `node_modules` becomes a symlink to the primary checkout's. A repository whose JavaScript lives in a subdirectory (for example `web/`) can list the directories to link instead:

```json
{
  "nodeModulesLinks": ["web"]
}
```

| Value | What `agc feature start` links |
|---|---|
| absent | The root `node_modules` only. |
| `["web"]` | `web/node_modules` only. No root link, and no warning about a missing root `node_modules`. |
| `[".", "web"]` | Both, root first (list order). |
| `[]` | Nothing; no `node_modules` line is printed. |

Semantics:

- **Optional.** An array of directory paths relative to the repository root. `"."` means the root. Each listed `<dir>/node_modules` in the lane is linked to the same `<dir>/node_modules` in the primary checkout.
- **The list replaces the root default.** It is not added to it: list `"."` to keep the root link.
- **Validation.** An entry is valid when it is a non-empty string that, after one trailing `/` is stripped, is exactly `.` or a `/`-separated path whose every segment is non-empty, is not `.` or `..`, and contains no backslash, no `*` `?` `[` `]` and no control character (C0 or DEL); and it does not start with `/` or a Windows drive prefix (`C:`). So `./web`, `a//b`, `../up` and `/abs` are invalid. Duplicates (`"web"` and `"web/"`) are linked once, at the first occurrence.
- **Invalid entries are skipped with a warning.** Each one prints one warning line; the valid entries still apply. A value that is not an array (a string, `null`, an object) is ignored with a warning, and only the root `node_modules` is linked.
- **Where it is read.** At `agc feature start`, as raw JSON from the primary checkout's `<repo root>/.current/.config.json` (never written). A missing or unparseable config file counts as "key absent". A subdirectory workspace's own `.current/.config.json` is not read for this key.
- **Per-location checks.** A directory other than the root must already be a real directory in the lane checkout (no symlinked path segment); otherwise `agc feature start` warns and creates nothing there. The primary checkout's `<dir>/node_modules` must exist (else the usual "run `npm install` first" warning), and a `<dir>/node_modules` the lane checkout already has is left alone.
- **Exclude rules.** Each listed directory other than `"."` adds a `/<dir>/node_modules` rule (no trailing slash: the lane copy is a symlink) to the shared `.git/info/exclude`, next to the usual lane rules, so the link never shows in `git status`.

### `laneProtocolAddendum` — repo lane-protocol addendum for `fanout.mjs render` (optional)

`node scripts/fanout.mjs render` writes the dispatch prompt for one fan-out lane. By default that prompt tells the lane to read agc's own `docs/lane-protocol.md`, named by its absolute path inside the agc install that `render` runs from, and nothing else. A repository that adds its own lane rules on top of agc's generic ones names its addendum file here, and `render` then points the lane at both:

```json
{
  "laneProtocolAddendum": "docs/lane-protocol-addendum.md"
}
```

| Value | What the rendered prompt tells the lane to read first |
|---|---|
| absent (or not a non-empty string) | `<agc install>/docs/lane-protocol.md` only, as an absolute path. Rendered even when the install holds no such file. |
| set | `<agc install>/docs/lane-protocol.md` (agc's generic lane rules) as an absolute path, then the configured addendum as written. |

Semantics:

- **Optional.** A path relative to the repository root that names a file. Keep it a tracked file, so it exists in every lane worktree; the path goes into the prompt exactly as written and resolves the same in the primary checkout and in the worktree.
- **Where it is read.** By `render`, from the primary checkout's `<repo root>/.current/.config.json`, once the primary checkout is found. With no primary checkout, `PRIMARY_NOT_FOUND` stays the only report. The lane launcher writes its prompts with the same code, and the integrator reads the addendum for the repository's own commands.
- **Where the generic rules come from.** The prompt names the absolute path of `docs/lane-protocol.md` inside the agc install, also when that install is the primary checkout itself, since a relative `docs/lane-protocol.md` would resolve only in agc's own checkout. That absolute path appears only in the rendered prompt, never in a tracked file. Run `render` from the primary checkout: run from a lane worktree's own build output, the agc install is that worktree, so the prompt would name a path inside the worktree.
- **Errors (key set only, exit 2, no prompt printed).** Each is reported together with any other missing source:
  - `ADDENDUM_INVALID` — the value is absolute, starts with `~`, or normalizes to `.` or to a path whose first segment is `..` (a name such as `..foo` is accepted). The message does not echo the value.
  - `ADDENDUM_ABSENT` — the value names no regular file under the primary checkout (missing, or a directory).
  - `LANE_PROTOCOL_ABSENT` — the agc install holds no `docs/lane-protocol.md`. Never raised while the key is unset.
- **Unusable config is a warning, not a failure.** When the primary checkout's `.current/.config.json` cannot be used (unreadable, unparseable, a newer `schema_version`), `render` still prints the key-unset prompt and exits 0, with one `CONFIG_UNREADABLE` warning line on stderr naming the load error.

### `sisterRepos` — sister repos the integrator reads (optional)

A repository whose fan-out waves depend on work in another repository (a "sister repo") declares that repository here once, so the integrator does not have to remember where it lives:

```json
{
  "sisterRepos": [
    {
      "name": "receiver",
      "path": "../receiver",
      "owns": "the device protocol",
      "backlog": "docs/backlog.md",
      "contracts": ["README.md"]
    }
  ]
}
```

Semantics:

- **Optional.** The value is an array of objects. Each object has `name` (the short name manifests use), `path` (where the sister repo's checkout is), `owns` (what that repository owns, free text) and, optionally, `backlog` (its backlog document) and `contracts` (an array of its contract documents).
- **Paths.** `path` is relative to this repository's root, so it resolves the same for everyone who clones the two repositories side by side; an absolute path (POSIX, Windows or drive form) or a `~` path is dropped, so no local path lands in this file. `backlog` and `contracts` are paths relative to the sister repo's root.
- **Which entries are dropped.** An entry is dropped when it is not an object; when `name` is not a string matching `^[A-Za-z0-9_.-]+$`, or is `.` or `..`; when `path` is not a non-empty string, or is absolute or starts with `~`; or when `owns` is not a non-empty string. A `backlog` that is not a non-empty string is left out of the entry, and a `contracts` array keeps only its non-empty strings (left out when none remains). A string holding only whitespace counts as empty here. A later entry whose `name` was already kept is dropped (the first one wins). Dropping is silent: it is never an error, and the other entries still apply.
- **Absent when nothing is valid.** The kept entries count, in list order and exactly as written, only when at least one entry is valid. A missing key, a value that is not an array, or an array with no valid entry all mean "no sister repos".
- **Who reads it.** The integrator's `status` and take-over (`接手`) modes read each sister repo, read-only, through `node scripts/lane-status.mjs --repo <path>` (its in-flight lanes and their branches) and `git -C <path> rev-parse --short <branch>` (each branch's commit), with `<path>` resolved against the primary checkout. `node scripts/fanout.mjs handoff --check <manifest>` resolves each row of the manifest's optional `## 外部依賴` (external dependencies) table through this key: the row's `repo` cell is a `name` declared here, and the recorded commit is compared with that branch in the sister repo now. A row naming an undeclared repo stops the check with `SISTER_REPO_UNKNOWN`; a declared `path` that is not a git repository stops it with `SISTER_REPO_NOT_GIT`. The integrator also takes the `repo` names from this key when it writes that table. No other tool reads the key.

### `ticketDir` — ticket-file directory (optional)

Ticket files (one Markdown file per ticket, format in [docs/ticket-format.md](ticket-format.md)) live in one directory. `node scripts/check-tickets.mjs` with no argument (also `npm run check:tickets`) checks every `.md` file directly inside it, except `README.md`. A repository that keeps its documents somewhere else names the directory here:

```json
{
  "ticketDir": "work/tickets"
}
```

| Value | Ticket directory |
|---|---|
| absent (or not usable) | `docs/tickets` (the default) |
| `"work/tickets"` | `work/tickets` |

Semantics:

- **Optional.** A path relative to the workspace root. When the directory does not exist, the checker prints that there is no ticket directory and exits 0.
- **Usable value.** A string holding at least one character other than whitespace that is relative (not POSIX or Windows absolute, no drive prefix such as `C:`), does not start with `~`, does not normalize to `.` (the workspace root itself, as `.`, `./` or `a/..` do), and does not normalize to a path whose first segment is `..` (a name such as `..foo` is accepted). Any other value (absolute, `~`, the workspace root, escaping with `..`, empty or whitespace-only, not a string) is dropped silently and the default applies; it is never an error.
- **Who reads it.** The ticket checker; the server's AC-execution PASS check, which counts a spec's `Ticket:` line only when its path lies inside this directory; the lane launcher, which reads each lane's ticket statuses here to decide when a lane has settled or stopped; the conductor, which reads here which tickets have stopped and what they ask; `fanout.mjs`, which looks ticket ids up here; `scripts/batch-summary.mjs` and `scripts/check-scenario-tests.mjs`, which use it as their default folder; `agc feature start`, which checks the design file of every open ticket; the knowledge-file handling of the [`knowledge`](#knowledge--keep-knowledge-files-out-of-git-too-optional) key, which treats the ticket directory as a knowledge file; and the roles that read or write ticket files (the coordinator, spec-workshop, `pm` and `qa-engineer`).

### `laneLaunchLimit` — lane launcher parallel limit (optional)

The lane launcher (`node <agc install>/scripts/lane-launch.mjs <manifest>`) starts the lanes of one wave of a fan-out manifest, each in its own terminal window. This key caps how many of its lanes are open at once; lanes over the limit queue and start as others finish.

```json
{
  "laneLaunchLimit": 2
}
```

| Value | Lanes open at once |
|---|---|
| absent (or not usable) | `3` (the default) |
| `2` | `2` |

Semantics:

- **Optional.** A positive integer. Any other value (zero, negative, fractional, not a number) is dropped silently and the default applies; it is never an error.
- **What counts as open.** A lane counts from the moment the launcher starts it until its final report reaches the mailbox (its lane report, or the report it sends after a batch stop; a progress report does not count) or its window is gone; a paused lane still counts.
- **Who reads it.** Only the lane launcher, from the primary checkout's `.current/.config.json`.
- **Known limitation: an abandoned lane releases its dependents.** `agc feature finish --abandoned` also leaves a finish record, and with `"knowledge": "local"` (or once the lane's branch is gone) the launcher takes that record as the depended-on lane being finished, although nothing merged. Before you run the launcher again after abandoning a lane, re-plan the lanes that depend on it.
- **The windows refuse instead of asking.** The launcher opens each window in bypass permission mode with Claude Code's setting `permissions.denyInsteadOfPrompting`, and the conductor opens an integrator or a fresh conductor the same way. A command for which Claude Code would still show a Yes / No box is refused at once, and the agent is told why. The menu question tool is not offered, so a menu question becomes a question in text. The plan-mode tools are not offered either, and a question that an MCP server asks is cancelled. This needs Claude Code 2.1.319 or later. It is always on, with or without `unattendedAfterMinutes`, and no key switches it off.
- **Every window refuses the git operations that no role may run**: `git reset`, `git clean`, `git rebase`, `git stash drop`, `git stash clear`, `git commit --amend`, a forced push, `git checkout -- <file>` and `git checkout --force`. A lane's window and a conductor's window also refuse `git push`, `gh pr create`, `gh pr merge`, `az repos pr create` and `az repos pr update`; the integrator's window does not, because the integrator pushes and opens the wave's pull request. The launcher and the conductor hand these rules over as Claude Code's setting `permissions.deny`. They hold in the window's subagents too, a refused command does not end the session, and no key switches them off.
- **Limits of these rules.** A rule matches one spelling of a command: `git reset` is refused, `git -C . reset` is not. A commit whose message holds ` --amend` is refused although it amends nothing. Claude Code's documentation says that such rules are no security boundary: they stand behind the role's instructions and do not replace them.
- **What can still wait.** Claude Code can still ask three things when a session starts: whether you trust a new folder, whether you approve the project's MCP servers and, until you have accepted it once, its warning about bypass permission mode. A window waits there until you answer; after two minutes the launcher or the conductor reports that the session did not start.
- **A window that you open yourself**, the first conductor included, gets neither the setting nor the rules above. A first conductor that `start` opens and a conductor that `reply` opens get both, like every window that the conductor's script opens (see [The conductor](#the-conductor--what-it-reads)). To start your own window in the same mode with the setting, run this in the primary checkout, then invoke the `conductor` prompt. The first time, Claude Code shows its bypass warning here; accept it, and the later windows open without it:

  ```bash
  claude --permission-mode bypassPermissions --settings '{"permissions":{"denyInsteadOfPrompting":true}}'
  ```

### `launchOptions` — model, effort and settings per kind of window (optional)

The lane launcher and the conductor open windows that run Claude Code. This key names the model, the effort and the Claude Code settings that each kind of window starts with:

```json
{
  "launchOptions": {
    "lane": { "model": "sonnet", "effort": "high", "settings": { "autoMemoryEnabled": false } },
    "integrator": { "model": "opus", "effort": "high" },
    "conductor": { "model": "sonnet" }
  }
}
```

| Kind | Window |
|---|---|
| `lane` | each lane session that the lane launcher opens: first start, relaunch or resume |
| `integrator` | each integrator that the conductor opens |
| `conductor` | the first conductor that `conductor.mjs start` opens, and the fresh conductor that a conductor opens after a wave |

Semantics:

- **Optional.** Each kind is an optional object with three optional fields. `model` goes to `claude --model` and `effort` to `claude --effort`, as written. An absent field adds no option, so Claude Code chooses as it does without the key: for example the model you last chose with `/model`.
- **`settings`** leaves out what a window of that kind never uses. It takes four settings of Claude Code, each `true` or `false`; agc adds the ones you name, as written, to the settings it hands the window with `claude --settings`, beside the `permissions` it sets itself (see [`laneLaunchLimit`](#lanelaunchlimit--lane-launcher-parallel-limit-optional)). The subagents of the window start with them too. agc names none of them by default; in the example a lane starts without Claude Code's own memory.

  | Key | The window starts without |
  |---|---|
  | `"disableClaudeAiConnectors": true` | the connectors of your Claude account |
  | `"enableArtifact": false` | Claude Code's artifact tools |
  | `"autoMemoryEnabled": false` | Claude Code's own memory |
  | `"disableBundledSkills": true` | the skills that come with Claude Code |

  What a key does exactly is in Claude Code's own documentation of its settings; a key that your version of Claude Code does not know is ignored by it. Find out first what the roles in your windows use: a lane that reads a design through a connector of your account needs that connector, and a window without Claude Code's memory sees nothing of what Claude Code was told to remember for the project.
- **Only these four, and only `true` or `false`.** When one value among the settings has the wrong type, Claude Code uses none of them, so the window would start without the `permissions` of agc too. In a trial with Claude Code 2.1.358 a run with `-p` said nothing about it, and a window started on Claude Code's own request to fix the settings, in place of the message that was typed into it. agc therefore hands over only what it has checked: any other key, `permissions` among them, and any other value is left out and named on standard error. The four change only the window that starts with them. `syncClaudeAiSkills` and `syncClaudeAiPlugins` are not among them for that reason: a window that starts with one of them changes what Claude Code keeps in step with your account for every window on the machine, and a window you open yourself afterwards can start without the plugins of your account until they are fetched again.
- **A value that cannot be used is left out and named on standard error**, by its place in the file: `launchOptions` when the key is not an object, `launchOptions.<kind>` when a kind is not an object, `launchOptions.<kind>.<field>` when `model` or `effort` is not a string or is empty or only whitespace, `launchOptions.<kind>.settings` when `settings` is not an object, `launchOptions.<kind>.settings.<key>` when a key is not one of the four or its value is not `true` or `false`. A key that holds anything but letters, digits, `_` and `-`, or more than 64 characters, is named `a key of launchOptions.<kind>.settings`. Every other value still counts and the window opens. A kind or a field that this key does not define is ignored without a line.
- **agc does not check that a model or an effort exists.** With an unknown model Claude Code starts and its first request fails; it ignores an unknown effort with a warning.
- **Who reads it.** The lane launcher, once when it starts, from the primary checkout's `.current/.config.json`. The conductor, each time it opens a window, from the primary checkout under `"artifacts": "local"` and from `origin/<target>` otherwise, so without `"artifacts": "local"` a change counts for the conductor only once it is on the target branch.
- **A window that you open yourself**, the first conductor included, does not read the key; a first conductor that `conductor.mjs start` opens and a conductor that `conductor.mjs reply` opens do. For your own window, type `--model` and `--effort` yourself, and put the settings keys into the `--settings` you type. It does not get the rules for git operations either (see [`laneLaunchLimit`](#lanelaunchlimit--lane-launcher-parallel-limit-optional)).
- **Not for subagents.** The model of a subagent comes from its role's dispatch pin or its own definition, not from this key.

### `waveDoneAt` — when a wave counts as done (optional)

Says when a wave of a fan-out manifest counts as done: once its pull request has merged, or as soon as it is open. A repository whose pull requests wait for a human review or a manual merge sets `"pr-open"`, so the next wave does not wait for the merge.

```json
{
  "waveDoneAt": "pr-open"
}
```

| Value | A wave is done when |
|---|---|
| absent (or not usable) | its pull request has merged (the default, `"merged"`) |
| `"merged"` | its pull request has merged |
| `"pr-open"` | its pull request is open |

Semantics:

- **Optional.** `"merged"` or `"pr-open"`. The lane launcher names any other value in a line on its standard error and uses `"merged"`; it is never an error.
- **Dependencies under `"pr-open"`.** The next wave can start while the previous wave's pull request is still open, so the lane launcher starts a lane that depends on a lane of an earlier wave only once that lane's work has merged into the ref the dependent lane starts from (the manifest's `base:` for the first wave, the manifest's `target:` for a later one, `main` without it). Until then it lists the lane as waiting and names the work not yet merged; run it again after the merge to start the lane. A lane that depends on nothing starts at once, and a lane already started is never started again.
- **A conductor waits for the merge under `"pr-open"` too.** Before it closes a wave, the conductor also runs `fanout.mjs handoff --check` on the manifest, and that check passes only once the wave has merged into the target branch. So with a conductor the next wave opens after the merge under both values, and until then `conductor.mjs wave-done` answers with a line that names this check. This is a known limit; without a conductor the setting works as described here.
- **A deleted branch under `"pr-open"`.** Once `agc feature finish --shipped` has deleted the depended-on lane's branch, the launcher checks the branch tip it recorded while the branch existed; a finish record alone does not count. A lane the launcher never saw (started by hand) has no recorded tip, so its dependents keep waiting: start them by hand once the work has merged.
- **Dependencies under `"merged"`.** The next wave starts only after the previous wave's pull request has merged, so a deleted branch with a finish record counts as merged once the depended-on lane's work has also landed in the ref the dependent lane starts from. Work that is still only on the integration branch does not count: the launcher lists the lane as waiting until the wave's pull request has merged.
- **Who reads it.** The lane launcher, from the primary checkout's `.current/.config.json`, and the conductor, from the primary checkout only under `"artifacts": "local"` and from `origin/<target>` otherwise (see [The conductor](#the-conductor--what-it-reads)). The integrator also acts on it: it arms auto-merge only under `"merged"`, and under `"pr-open"` it reports wave-done once the pull request is open.

### `prHost` — pull-request host (optional)

Says where this repository opens and merges pull requests, so the conductor and the integrator use the right tool. It is written only by `agc init --pr-host=<value>`; without the flag, `agc init` prints the host it detected from the origin remote and the command to record it, and writes nothing.

```json
{
  "prHost": "azure-devops"
}
```

| Value | Pull requests live on |
|---|---|
| `"github"` | GitHub |
| `"azure-devops"` | Azure DevOps |
| `"none"` | nowhere: the repository has no remote |

With no key (or a value that is not usable), the host is resolved at run time from the host part of `git remote get-url origin` (https, ssh and scp-like forms such as `git@host:path`):

| Origin host | Resolves to |
|---|---|
| `github.com` | `github` |
| `dev.azure.com`, `ssh.dev.azure.com`, or any host ending `.visualstudio.com` | `azure-devops` |
| no `origin` remote | `none` |
| any other host, or a local path or `file://` URL (shown as `local path`) | `unknown` |

Semantics:

- **Optional.** `"github"`, `"azure-devops"` or `"none"`. Any other value is dropped silently and the host comes from origin; it is never an error.
- **The key always wins.** When the key is set, the origin remote is not read. The conductor sees the key only where it reads the config (see [The conductor](#the-conductor--what-it-reads)). With no key, the conductor and the integrator resolve the host from origin by the table above, through the same function, so the two always agree.
- **Recording it.** `agc init --pr-host=github|azure-devops|none` writes the key (overwriting an earlier value) and prints `agc init — prHost <value> recorded`. An invalid value exits 2 and writes nothing. Running `agc init` again without the flag keeps a key already set and prints no host line.
- **`agc pr-host`** prints the resolved host and where it came from (the config key, or the origin host when the key is not set) and changes nothing. The integrator runs it before opening a pull request.
- **spec-workshop** reads the key (else the origin URL) before opening the pull request for its discussion record: it runs `gh pr create` only when the host is `github`, and otherwise asks the human to open or merge the pull request.
- **The coordinator** reads the key the same way for the pull request of its `docs/*` bookkeeping branch, opened when no fan-out wave is open.

### `prAutoMerge` — whether the integrator and spec-workshop arm auto-merge (optional)

Says whether a wave's pull request, and spec-workshop's pull request for its discussion record, may merge without a person. It is a property of the repository, not of its host, so the key is the same whatever `prHost` resolves to. It is written only by `agc init --pr-auto-merge=<true|false>`; agc never writes it on its own.

```json
{
  "prAutoMerge": false
}
```

| Value | At a wave's pull request, the integrator | At its discussion record's pull request, spec-workshop |
|---|---|---|
| `true` | arms auto-merge | arms auto-merge |
| `false` | does not arm auto-merge | does not arm auto-merge, and asks the human to merge |
| absent (or not usable) | asks the human, and prints the `agc init --pr-auto-merge=<true\|false>` command that keeps the answer | arms auto-merge |

Semantics:

- **Optional.** A JSON boolean, `true` or `false`. Any other value (the string `"false"` included) is dropped silently and reads as no key; it is never an error.
- **Acts only under `waveDoneAt` `"merged"`.** Under `"pr-open"` the integrator arms nothing, whatever the key says. spec-workshop does not read `waveDoneAt`.
- **Recording it.** `agc init --pr-auto-merge=true|false` writes the key (overwriting an earlier value) and prints `agc init — prAutoMerge <value> recorded`. Any other value exits 2 and writes nothing. Running `agc init` again without the flag keeps the key as it is and prints nothing about it.
- **Who reads it.** The integrator, spec-workshop and the coordinator, from the primary checkout's `.current/.config.json`. The coordinator treats the key as spec-workshop does, on the pull request of its `docs/*` bookkeeping branch: it arms auto-merge unless the key is `false`. `conductor.mjs open` reads it too, only to warn you when `unattendedAfterMinutes` is set and merges wait for a person. `conductor.mjs reply` is refused unless the key is `true` ([`conductorAnswers`](#conductoranswers--answers-from-a-program-outside-agc-optional)).

### `unattendedAfterMinutes` — how long a question waits for you in a fan-out (optional)

Says how many minutes the integrator waits for your answer to a question before two subagents settle it in your place: one rules, the other reviews the ruling. The fan-out then goes on, and the conductor shows you each such ruling so that you can ratify or overturn it. The rules, and the questions that always stay with you, are in agc's `docs/unattended-mode.md`.

```json
{
  "unattendedAfterMinutes": 30,
  "prAutoMerge": true
}
```

| Value | A question to the human |
|---|---|
| absent (or not usable) | waits for the human, however long it takes |
| a positive integer | waits that many minutes, then goes to the subagents, unless it is one that stays with the human |

Semantics:

- **Optional.** A positive whole number. Any other value (`0`, a fraction, the string `"30"`) is dropped silently and reads as no key; it is never an error.
- **What it needs.** It works only under a conductor, with `prAutoMerge` `true` and `waveDoneAt` `merged` (the default). When one of them is missing, every question waits for the human. `conductor.mjs open` prints a line when the key is set and `prAutoMerge` or `waveDoneAt` does not fit.
- **The two subagents.** Copy the templates `spec-workshop` and `ticket-reviewer` from agc's `templates/claude-code-agents/` into the directory where Claude Code looks for subagents, for example `~/.claude/agents/`.
- **Who reads it.** The lane launcher, the conductor and the integrator, from the primary checkout's `.current/.config.json`. With the key set, the launcher also resumes a stopped ticket on an agent ruling, a `代理` row of the manifest's Decisions table, and `conductor.mjs state` prints the value.

### `conductorEvents` — the conductor's event file (optional)

Makes the conductor's script write each of its notices as one line of a file, so that a program outside agc can read them and, for example, pass them on to a chat program. The script writes the lines; agc itself sends nothing, and no session is told to send anything.

```json
{
  "conductorEvents": true
}
```

| Value | The conductor's script |
|---|---|
| `true` | writes its notices to the event file |
| absent, or any other value | writes no line, and creates and renames no event file |

Semantics:

- **Optional.** Only `true` switches it on. Any other value (`false`, `1`, the string `"true"`) leaves it off; it is never an error. `agc init` never writes the key.
- **Where the file is.** `agc-conductor-events.jsonl` in the directory `git rev-parse --git-common-dir` prints, beside the conductor's own state, so git never tracks it. A new run starts a new file and keeps the file of the run before it as `agc-conductor-events.prev.jsonl`.
- **The text can leave your machine.** The whole text of every question of the integrator, and every list the conductor shows you, is written to the file, so a program that reads it can send that text off the machine. The path of the primary checkout is written `<primary>` and your home directory `~`; agc looks for nothing else in a text.
- **A line that cannot be written stops nothing.** The command prints `conductor: event not written — <why>` on standard error, and does and prints everything else as it does without the key.
- **Who reads it.** Only the conductor's script, at each command, from the primary checkout's `.current/.config.json`, also when `artifacts` is not `"local"`.
- **The format** of the file, when each line is written and how a program reads it are in [docs/bridge-contract.md](bridge-contract.md).

### `conductorAnswers` — answers from a program outside agc (optional)

Lets a program outside agc, for example one that is connected to a chat program, pass on the choice you made there. The program calls `agc conductor reply`, and agc stores the choice as your answer.

```json
{
  "unattendedAfterMinutes": 30,
  "prAutoMerge": true,
  "conductorEvents": true,
  "conductorAnswers": true
}
```

| Value | `agc conductor reply` |
|---|---|
| `true` | stores the choice, when unattended mode and `conductorEvents` are on too |
| absent, or any other value | is refused and stores nothing |

Semantics:

- **Optional.** Only `true` switches it on. Any other value (`false`, `1`, the string `"true"`) leaves it off; it is never an error. `agc init` never writes the key.
- **What it needs.** The command also needs unattended mode, that is `unattendedAfterMinutes` set, `prAutoMerge` `true` and `waveDoneAt` `merged` (the default), and `conductorEvents` `true`. When one of them is missing, the command is refused and says which.
- **What it takes.** A choice, never words of your own: an option of a question, the option that a question recommends, the ratification of an agent's rulings, the overturn of one, or that a check by a person passed. An answer in your own words is given at the machine.
- **Who may answer.** agc checks nobody. The program decides who may answer, and a reply by this command counts as your own answer.
- **It is no security boundary.** The key holds back a program that keeps to the contract. Any program on the machine can call `conductor.mjs answer`, which does not look at the key.
- **Who reads it.** Only the conductor's script, at `reply`, from the primary checkout's `.current/.config.json`, also when the command runs in a lane's worktree.
- **The command**, its results and its reasons are in [docs/bridge-contract.md](bridge-contract.md#answering-from-your-program).

### `architectureMap` — architecture map index for spec-workshop, ticket-reviewer and pm (optional)

Names a markdown file that maps the project (its artifacts, roles and processes). When the key is set, the `spec-workshop`, `ticket-reviewer` and `pm` prompts carry the map's section index, and `tw_switch_role` returns the same index for `pm`, `spec-workshop` and `ticket-reviewer` in the field `architecture_map_index`. Those role SOPs tell the role to read the section that matches the question before it states how the project works.

```json
{
  "architectureMap": "docs/agent-map.md"
}
```

The index is a fenced data block headed `## Architecture Map Index`, placed after the role's instructions and before the project state. Its first line is the configured path as written; then one line per `## ` heading of the map, in file order, as `<start>-<end> <heading>` (1-based line numbers; a section ends on the line before the next `## ` heading or on the file's last line). `### ` headings are not sections, and fenced code in the map is not skipped.

| Value | The three prompts carry |
|---|---|
| absent | nothing (no block, no `architecture_map_index` field) |
| a path to a readable file | the section index |
| a path that names no file (or a directory, or a file that cannot be read) | a notice naming the path; no index |
| refused (see below) | a notice naming the refused value; no index |

Semantics:

- **Optional.** A path relative to the repository root and inside it. A value that is not a string, is empty, is absolute (POSIX or Windows form, or starts with a drive letter), starts with `~`, or normalizes to `.` or to a path starting with `..` is refused: the key reads as absent, every other key still loads, and the config is not reported as broken (no `config_error`).
- **Read on every prompt.** The map file is read when the prompt is built (and on each `tw_switch_role` call for `pm`, `spec-workshop` and `ticket-reviewer`), so an edit to the map shows up on the next call.
- **No other role.** No other prompt and no other `tw_switch_role` role carries the index.

### `roleGuides` — your own role guide on top of agc's core SOP (optional)

Some roles are served in two parts: agc's **core SOP** (its process, always served) and your **role guide** (your own craft for that role), a standard Agent Skills `SKILL.md`. Today five roles are served this way: `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` and `architect`. `roleGuides` maps a role name to the path of its `SKILL.md`, relative to the workspace root; the file can sit anywhere in the repository.

```json
{
  "roleGuides": { "sr-engineer": "guides/go-craft/SKILL.md" }
}
```

The role's served text then reads, in order: the core heading `## Core SOP (agc)` and a short note saying the core wins where your role guide disagrees with it; the core SOP; then `## Role guide`, a `Compatibility:` line when the front matter has `compatibility`, a line naming the role guide's folder (the agent reads the files your guide names from there; agc does not paste `references/`, `scripts/` or `assets/`), and your file's body with its front matter removed.

| Value | The role is served with |
|---|---|
| absent, or no entry for the role | the core SOP only |
| a path to a readable file inside the workspace | the core SOP, then your role guide |
| a path that is absolute, leads outside the workspace (with `..` or through a symlink), or names no readable file | a first line `Warning: role guide <path> could not be read; ...`, then the core SOP only; the chain keeps running |

Semantics:

- **Optional.** A value that is not an object whose values are all strings reads as absent. An entry for a role not served in two parts is ignored.
- **No `.current/` file for these roles.** A role served in two parts never reads `.current/skill-<role>.md`; your craft comes only from the file `roleGuides` names, and with no entry the role gets the core SOP only. You choose the path; agc does not require `.claude/skills/`. Every other role keeps its whole-file override (see [`.current/skill-<role>.md`](#currentskill-rolemd--role-guides)).
- **A whole old guide warns.** When your role guide contains `tw_update_state(`, it looks like a whole old role SOP (agc's process twice, the two copies disagreeing); the guide gets a warning line before the core heading and is still served. Keep only your craft in it.
- **Model hint.** `metadata.recommended_model` (`opus`, `sonnet`, `haiku` or `fable`) in your role guide's front matter sets the role's model hint; otherwise the core SOP's own value applies. A top-level `recommended_model` in a role guide is not read.
- **Write a clear `description`.** Say in the skill's `description` which work the guide covers. On Claude Code a personal skill (`~/.claude/skills/`) with the same name wins over a project skill, so the skill Claude Code finds by name can differ from the file agc reads by path.
- **Do not also list it in a subagent's `skills:`.** agc already serves the role guide; listing the same skill in the subagent's `skills:` loads it twice. The server cannot see subagent definitions and does not detect this. If your subagent definition carries a role guide of its own, that guide takes precedence over the one `roleGuides` names.
- **Loaded by Claude Code.** When [`host`](#host--the-agent-host-role-guides-are-composed-for-optional) is `"claude-code"` and the path is exactly `.claude/skills/<name>/SKILL.md`, agc does not paste the body: the role guide block gives the folder line and an instruction to invoke the skill (its front matter `name`, else `<name>`) with the Skill tool before the core step it belongs to, and Claude Code handles the skill's own fields. Two costs: the agent must actually invoke it (the server does not check); and a personal `~/.claude/skills/` skill of the same name is loaded instead of the file `roleGuides` names. The skill's `allowed-tools` applies when the agent invokes it, as it does when you do. In every other case the body is pasted.
- **Host-run fields get no warning.** agc reads only `name` (for the Skill tool instruction), `compatibility` and `metadata.recommended_model`, and never checks `name` or `description` against the Agent Skills format. Fields the host runs, such as `allowed-tools`, `hooks` or `model`, get no warning. When the body is pasted, none of them takes effect (agc serves text only). When Claude Code loads the skill, Claude Code handles them.

### The conductor — what it reads

The conductor (the `conductor` MCP prompt and `scripts/conductor.mjs`) reads `waveDoneAt` and [`launchOptions`](#launchoptions--model-effort-and-settings-per-kind-of-window-optional) (with the same resolvers as the lane launcher) and `prHost` from `.current/.config.json` in the primary checkout under `"artifacts": "local"` and on `origin/<target>` otherwise, also when `artifacts` is not set (`<target>` is the run's target branch). So without `"artifacts": "local"`, a change to one of these keys counts only once it is on the target branch. Before it closes an integrator, the wave's pull request must have merged (`"merged"`, the default) or be open or merged (`"pr-open"`). It reads the pull request with `gh` or `az`, by `prHost` (see that key), and hands a state it cannot read to the human. Its commands `state` and `open` also read `unattendedAfterMinutes`, and so does `check` when `conductorEvents` is on; `open` reads `prAutoMerge` and `waveDoneAt` beside it, always from the primary checkout (see that key). Every command reads [`conductorEvents`](#conductorevents--the-conductors-event-file-optional), from the primary checkout too. It finds the ticket files through [`ticketDir`](#ticketdir--ticket-file-directory-optional). It keeps its own state in `agc-conductor.json` and its mailbox in the folder `agc-conductor/`, both in the directory `git rev-parse --git-common-dir` prints, so neither is ever tracked. With `conductorEvents` `true` it also writes the event file `agc-conductor-events.jsonl` there, and `start` leaves its note `agc-conductor-start.json` there until the run opens. `reply` leaves its note `agc-conductor-replies.json` there while it opens a conductor.

To start a run, invoke the `conductor` prompt in the primary checkout, then send the path of your approved discussion record (the file spec-workshop wrote under `docs/discussions/`) as the next message. To ask what still stops a run before you start it, run `node <agc>/scripts/conductor.mjs precheck --record <record> [--target <branch>]` in the primary checkout, where `<agc>` is the folder agc is installed in. It runs the checks of `open --record` and looks where the record is: the version in your checkout must be the one on the target branch (`origin/<target>`), or, under `"knowledge": "local"`, the record must be in the primary checkout. It goes through every check and prints one `not ready — <reason>` line for each condition that is not met. It opens no window, starts no session and writes neither `agc-conductor.json` nor the mailbox; it only runs the `git fetch` that `open` also runs. It exits 0 when all conditions are met and exits 1 otherwise; wrong arguments, or a record that cannot be read, print the usage and exit 2.

A program outside agc, for example one that takes the word from a chat program, starts a run with `agc conductor start --record <record> [--by <label>]` in the primary checkout. It makes the checks of `precheck` and three checks of the record: a wave table, an approval row decided by `human`, and one ticket or more that is not `done`. It also refuses while a run is under way, while an earlier start is not finished, and while the run before still has something that waits for you. Before it looks at the record it brings the checkout to the newest target branch by fast-forward, when the checkout is on that branch. Then it opens the first conductor's window, sends the record's path itself and says whether the start passed. Such a start is made on the human's word and counts as the human's start: call it only when a person has asked for this run. When the person names a ticket and not a record, the program first asks `agc conductor record-of --ticket <id>` which approved record holds it; the command only looks. The run goes to the origin's default branch; start a run to another branch by hand. The answers of the command, every reason it can give and what a computer needs before the first start are in [docs/bridge-contract.md](bridge-contract.md).

`open` and `precheck` refuse, and name the reason, when an integrator window of the run is still open, when the `git fetch` of the target branch fails, or when one of these start conditions is not met:

- **A pull-request host.** There is none when the repository has no `origin` remote or when [`prHost`](#prhost--pull-request-host-optional) is `"none"`. Then start the run with the `integrator` prompt and send `fan-out <record>` instead.
- **The manifest tier.** [`cutApprovalAutoTier.manifest`](#cutapprovalautotier--cut-approval-auto-tier-threshold-opt-in) is `true` in the primary checkout.
- **A program that opens the windows**: iTerm2 on a Mac, in `/Applications` or `~/Applications`, or tmux on a Mac or on Linux. The new windows open there, whatever terminal you work in yourself (see [The windows — iTerm2 or tmux](#the-windows--iterm2-or-tmux)). Where neither is there, the conductor and the lane launcher refuse and name what is missing. Then start the `integrator` prompt and send `fan-out <record>`: it gives you one prompt per lane, and you open the sessions and paste the prompts yourself.
- **Trust in the primary checkout.** It has an entry of its own in `~/.claude.json`: run `claude` once in that folder and choose "Yes, I trust this folder".
- **No `autoContinueAtUsageLimit`** in the primary checkout's `.claude/settings.json` or `.claude/settings.local.json`, whatever its value: in a project file, this Claude Code setting can only turn off the automatic continue after a usage limit.
- **No `fallbackModel`** in any Claude Code settings file (user, project, local or managed): a lane never changes the model of its role.

The lane launcher checks every one of these conditions but the first, and also reads the two project settings files of the lane worktrees. Three more things that a new window needs are not checked: `claude` on the `PATH`, the server registered under the name `agent-governance-mcp`, and the bypass warning accepted once (see [`laneLaunchLimit`](#lanelaunchlimit--lane-launcher-parallel-limit-optional)).

With an `unknown` host the run starts, but the conductor cannot read the state of a pull request, so it asks you to confirm it.

### The windows — iTerm2 or tmux

The lane launcher and the conductor open every window of a run (the conductor's, the integrators' and the lanes') in one program, iTerm2 or tmux. Which one, agc decides for each clone:

- **By the machine.** A Mac with iTerm2 opens iTerm2 windows, also when tmux is installed. A Mac without iTerm2, and Linux, open tmux windows. `tmux` counts as installed when `tmux -V` runs and exits 0. A Mac with neither program and a Linux machine without tmux refuse. So does every other system, Windows included, whatever is installed there.
- **By your switch, which comes before the machine.** It is the key `agc.windowDriver` in git's own config: `tmux` or `iterm2`, in lower case. When the program it names is not installed, or when it has another value, agc refuses and names the reason.

```bash
git config agc.windowDriver tmux       # tmux windows
git config agc.windowDriver iterm2     # iTerm2 windows
git config --unset agc.windowDriver    # the machine decides again
```

Run these in the clone. Git's config is never tracked, and the primary checkout and every worktree of the clone read the same value. A value in your global git config counts for each of your clones, and a clone's own value comes before it. No key of `.current/.config.json` and no environment variable sets it. Do not change the switch while a run is under way: agc cannot read or close a window of the other kind.

What to know about tmux windows:

- **Where they are.** Each window is a session of a tmux server of agc's own, which does not read your tmux config. The `<id>` in the commands below is the window id in agc's lines, for example `agc-3f9c12ab`.

  | to | run |
  |---|---|
  | list the windows | `tmux -L agc ls` |
  | look at a window and type into it | `tmux -L agc attach -t <id>`; leave it with `Ctrl+B`, then `d` |
  | close a window by hand | `tmux -L agc kill-session -t <id>` |

- **When your shell sets `TMUX_TMPDIR`**, put `env -u TMUX_TMPDIR` before these commands: agc's server keeps its socket in tmux's own directory under `/tmp`.
- **Size.** A window takes the size of the terminal that attaches to it, and keeps it. Use a terminal of 80 columns or more, because agc reads lines of the screen.
- **Ctrl+Z does nothing** in a window that you attached to with the command above. Claude Code would suspend itself there, and the window would be lost. With `tmux -CC` the key is not held back: do not press it there.
- **Environment.** A window is a login shell. It gets ten variables of the command that started agc's tmux server, and no other: `HOME`, `USER`, `LOGNAME`, `SHELL`, `PATH`, `TMPDIR`, `LANG`, `LC_ALL`, `LC_CTYPE` and `SSH_AUTH_SOCK`. So `claude` has to be on the `PATH` of that shell, and a login or a token has to come from a file or from the shell's start files.
- **Not as root.** Claude Code refuses to run without permission prompts for root, and every window runs that way.
- **Linux.** The managed settings file of Claude Code that agc checks is `/etc/claude-code/managed-settings.json` there. On Linux the tmux windows were tested with a stand-in program only: no real run has been made there yet.

---

## `.current/exemptions.json`: build-gate exemptions (optional)

The constitution's build gate asks for zero compile and type errors. An entry in this file is the only way to exempt a path from it; an exemption written anywhere else does not count.

```json
{
  "schema_version": 1,
  "exemptions": [
    {
      "path": "test/legacy.test.ts",
      "reason": "type errors against the old fixture format",
      "expires_when": "the fixtures are converted"
    }
  ]
}
```

Semantics:

- **Every entry needs all three fields**, each a non-empty string. An entry without one is not exempted and is named in `errors`; the other entries still apply.
- **A file that cannot be used exempts nothing**: unreadable, not valid JSON, not a JSON object, no `exemptions` array, or a `schema_version` other than `1` (the key may be absent). `errors` names the reason.
- **Who reads it.** `tw_get_state`, in file mode only, returns it as `exemptions` (`count`, `entries`, `errors`). The server blocks nothing on it; the roles leave the listed paths out when they check the build gate.
- **Who writes it.** You, or an agent once you have approved the entry. Take an entry out when its `expires_when` condition is met; the server does not check that.
- **Lanes.** A lane worktree reads its own copy. A file you have committed is in its checkout; when git ignores `.current/`, `agc feature start` copies the file into the new lane as a snapshot. A later change in the primary checkout does not reach a running lane: copy the file again by hand.

---

## Override files in `.current/`

The server serves text it ships in its `content/` folder: the constitution (in fragments), the role SOPs, a few shared parts and the introduction (`server-introduction.md`), a short text that tells every session of a workspace with `.current/` what agc is and which prompt fits which stage. For each of these files it looks for `<workspace>/.current/<same file name>` first and uses that file when it exists, else the bundled one; the SOPs of `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` and `architect` and `skill-reviewer-visual.md` are always the bundled ones (see [`.current/skill-<role>.md`](#currentskill-rolemd--role-guides)). Overrides are per file: overriding one file leaves every other file on the bundled version. The override files are read from `.current/` itself, never from a `.current/<lane>/` folder. An empty `.current/server-introduction.md` switches the introduction off. The server reads the introduction once, when it starts, so a change reaches the sessions that connect to a server started later; over HTTP it sends none.

**Lanes**: a lane worktree has its own `.current/`. Override files you have committed are in its checkout. When git ignores `.current/` (`"artifacts": "local"`, the default), `agc feature start` copies the override files into the new lane as a snapshot and prints their names. A later change in the primary checkout does not reach a running lane: copy the file again by hand.

**Caveat for every override**: an override changes the text the agents read, not the server's checks. The role-transition rules and the gates that check each `tw_update_state` write are code. Removing a step from the text does not lift its gate (for example, removing the completion-evidence rule from `const-08-chain-31-mid.md` does not stop the server from rejecting a code-reviewer write that completes a task without judge evidence), and text that contradicts the code leads to rejections that are hard to understand.

### `.current/const-*.md` — constitution fragments

The constitution is put together from ordered fragments. Which fragments a prompt includes depends on the mode: the single-agent lite mode leaves out the chain fragments, and the design fragments are included only for a feature with a design source. Drop a file with a fragment's name in `.current/` to replace that fragment:

```
.current/const-01-core-head.md
.current/const-02-design-mvp.md
.current/const-03-core-surgical.md
.current/const-04-design-surgical.md
.current/const-05-core-standards.md
.current/const-06-chain-31-head.md
.current/const-07-design-chain-gates.md
.current/const-08-chain-31-mid.md
.current/const-09-design-chain-vround.md
.current/const-10-chain-31-tail.md
.current/const-11-design-chain-32.md
.current/const-12-chain-r10-s4.md
.current/const-13-design-chain-s4.md
.current/const-14-chain-end.md
.current/const-15-core-tail.md
```

- **To replace the whole constitution**, override every fragment the modes you use include. There is no single-file override: a `.current/constitution.md` is read by nothing.
- **Who reads them.** Every role prompt, `tw_switch_role` and the optional SessionStart hook.

Use cases:

- Stricter rules for a regulated codebase (for example, extra security checks).
- Looser rules for a sandbox or experiment workspace.
- Custom roles or other routing chains (advanced).

### `.current/skill-<role>.md` — role guides

Each of these role SOPs is one file. Drop any of these in `.current/` to replace that role's SOP for this workspace:

```
.current/skill-conductor.md
.current/skill-coordinator.md
.current/skill-coordinator-lite.md
.current/skill-integrator.md
.current/skill-spec-workshop.md
.current/skill-ticket-reviewer.md
```

- **Who reads them.** The role prompts (`/teamwork` reads `skill-coordinator.md`, `teamwork-lite` reads `skill-coordinator-lite.md`, and the `conductor`, `integrator`, `spec-workshop` and `ticket-reviewer` prompts each read the file of their own name) and `tw_switch_role` for `coordinator`, `spec-workshop` and `ticket-reviewer`. The optional SessionStart hook reads `skill-coordinator-lite.md`, or `skill-coordinator.md` with `AGC_DEFAULT_SKILL=full`.
- **`skill-reviewer-visual.md`** has no prompt of its own and no whole-file override: the code-reviewer's SOP tells the agent to read the bundled file for a feature with visual baselines; a workspace `.current/skill-reviewer-visual.md` is not read.
- **`skill-coordinator.md`** is not a bundled file: the coordinator's SOP is put together from the `coord-*.md` parts below. A whole-file `.current/skill-coordinator.md` replaces all of them, whatever `host` is.
- **Not for `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` or `architect`.** Each is served as agc's core SOP plus the role guide named in [`roleGuides`](#roleguides--your-own-role-guide-on-top-of-agcs-core-sop-optional); `.current/skill-sr-engineer.md`, `.current/skill-qa-engineer.md`, `.current/skill-code-reviewer.md`, `.current/skill-pm.md` and `.current/skill-architect.md` are not read.
- **Served as written.** A whole-file override is not filtered by [`host`](#host--the-agent-host-role-guides-are-composed-for-optional), so it carries whatever host-specific text you put in it.

Use cases:

- Stricter ticket review for a regulated codebase (extra ambiguity checks in `skill-ticket-reviewer.md`).
- Craft for `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` or `architect` (for example, an accessibility checklist) does not go here: put it in a role guide named by [`roleGuides`](#roleguides--your-own-role-guide-on-top-of-agcs-core-sop-optional).

### `.current/coord-*.md` and `.current/partial-*.md` — parts of role guides

Some role SOP text is kept in smaller files, and each of them can be overridden the same way:

- **`coord-01-core-head.md` to `coord-07-core-sop.md`**: the seven parts of the coordinator's SOP. `coord-02-host-dispatch.md`, `coord-04-host-watermark.md` and `coord-06-host-token.md` are the Claude Code parts: the prompts and `tw_switch_role` serve them only when `host` is `"claude-code"`, and the optional SessionStart hook also serves them when `host` is absent. A whole-file `.current/skill-coordinator.md` makes all seven unused.
- **`partial-step1-preflight.md`**: a shared step that several role SOPs include in place of a `{{PARTIAL:step1-preflight}}` marker.

---

## Working without a task list

A task list is optional. When no task-list file exists (neither the lane's `.current/<lane>/tasks.md` nor any [`taskPaths`](#taskpaths--candidate-task-list-files-optional) candidate), `tw_complete_task`, `tw_rollback_task`, `tw_void_task` and `tw_get_next_task` return an error result (`No task list file found…`) instead of failing; `tw_add_task` creates the lane's task list, or, outside a lane worktree when git ignores `.current/`, the first `taskPaths` candidate (`.current/tasks.md` by default). Prompts and handoff state work as usual.

This is useful when:

- You want the constitution and the handoff discipline, but no formal task tracking yet.
- A workspace's tasks live in an external tool (an issue tracker) and you do not mirror them locally.

---

## SessionStart hook gating (the hook itself is opt-in)

The SessionStart hook (`bin/agent-governance-context.mjs`) is not registered by default: governance context loads when you invoke a prompt. This section applies only if you registered the hook as described in [docs/install.md](install.md#sessionstart-hook-claude-code-only--opt-in-not-recommended-as-default).

The hook prints nothing unless the workspace contains **any of** `.current/`, `tasks.md` or `TODO.md`, so unrelated projects stay clean. To opt a workspace in, create `.current/` (`mkdir -p .current`); to opt it out, remove or rename those markers.

---

## Environment variables

| Variable | Read by | Purpose |
|---|---|---|
| `AGC_SERVER_ROOT` | the SessionStart hook and the usage hook | The agent-governance-mcp checkout the hook loads its text and code from. Default: the checkout the hook script lives in. When several are set, `AGC_SERVER_ROOT` wins, then `TEAMWORK_SERVER_ROOT`, then `SDD_SERVER_ROOT`. |
| `TEAMWORK_SERVER_ROOT` | the SessionStart hook and the usage hook | Same as `AGC_SERVER_ROOT`, used only when `AGC_SERVER_ROOT` is not set. |
| `SDD_SERVER_ROOT` | the SessionStart hook and the usage hook | Same as `AGC_SERVER_ROOT`, used only when neither of the two above is set. |
| `AGC_DEFAULT_SKILL` | the SessionStart hook | Set to `full` to inject the full coordinator (`/teamwork`) and the full constitution. Any other value or unset: the lite coordinator (`teamwork-lite`). |
| `AGC_AUTO_ROUTE` | the coordinator agent (not server code) | Set to `0` to turn off auto-routing in `/teamwork`: the coordinator then shows the next role and waits until the human tells it to continue or starts that role's prompt. Unset or any other value: auto-routing is on. No server code reads this variable; the coordinator's SOP tells the agent to read it from the shell environment (for example `printenv AGC_AUTO_ROUTE`) at the start of a session, so it works only where the agent can read the environment. |
| `CLAUDE_PROJECT_DIR` | the server (role prompts and the introduction), the SessionStart hook and the usage hook | The workspace folder when a prompt names no workspace path. Claude Code sets it for the server and for hooks. Not set: the folder the process was started in, so in a client that does not set it, give the prompt its `workspace_path` argument or set the variable in the `env` block of the server's entry. The usage hook uses the `cwd` field of its hook input first. The `tw_*` tools do not read it: they get the workspace path as an argument. |
| `TW_AUTH_TOKEN` | the server, HTTP mode only | When set, every HTTP request must carry it as a bearer token. When not set, the server prints a warning and serves requests without authentication. See [docs/http-mode.md](http-mode.md). |
| `TW_ALLOWED_ORIGINS` | the server, HTTP mode only | Comma-separated list of allowed request origins. See [docs/http-mode.md](http-mode.md). |
| `AGC_HYGIENE_KEYWORDS` | `agc check` | Names the keyword-list file the information-hygiene scan reads for its `keyword` category. A path under the workspace's `.current/` is refused. See [docs/install.md](install.md#keeping-governance-artifacts-out-of-git-agc-init---artifactslocalrepo). |
