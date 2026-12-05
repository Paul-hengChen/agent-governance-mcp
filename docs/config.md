# Workspace Configuration

The server defaults to a generic markdown-checkbox task format and the bundled constitution. Override per-workspace via files under `.current/`.

> **Opt-in features looking dead?** Several capabilities (usage.jsonl token sidecar, `driftBaselineIds`, `cutApprovalAutoTier`, `staleDispatchNotifyFile`) ship implemented but disarmed. See [docs/arming.md](arming.md) for how to arm each one and verify it's live before concluding it doesn't exist.

## `.current/.config.json` — task format override

Customize where and how the server reads task lists:

```json
{
  "taskPattern": "^- \\[(?<state>[ x])\\] (?<id>T\\d+) (?<title>.+)$",
  "taskPaths": ["tasks.md", "docs/backlog.md"]
}
```

| Field | Purpose |
|---|---|
| `taskPattern` | Regex with named groups `state`, `id`, `title`. Matches one task per line. |
| `taskPaths` | Ordered list of files the server scans for tasks. First-match wins for a given task id. |

Both fields are optional. Omit `taskPattern` to use the default `- [ ] T\d+ …` shape; omit `taskPaths` to use the default `tasks.md` at the workspace root.

**Schema-versioned**: `.config.json` carries `schema_version` and is lazily migrated on first read. See [docs/schema-versions.md](schema-versions.md).

### `artifacts` — git posture for governance runtime artifacts

Records whether the governance runtime artifacts (`.current/`, `tasks.md`, `qa_reports/`, `review_reports/`) stay out of git or are tracked. Written by `agc init --artifacts=local|repo` (see [docs/install.md](install.md#keeping-governance-artifacts-out-of-git-agc-init---artifactslocalrepo)); added in config `schema_version` 2.

```json
{
  "artifacts": "local"
}
```

| Value | Meaning |
|---|---|
| `"local"` | Artifacts are kept out of git by rules in the repo's shared `.git/info/exclude` (never `.gitignore`). |
| `"repo"` | Artifacts are tracked like any other file. |
| absent | Undeclared. `agc check` prints `agc check — artifacts undeclared — run agc init --artifacts=local\|repo`. |

Semantics:

- **Default `local` — at `agc init` time only.** `agc init` without the flag records `"local"` on a workspace where no artifact path is tracked yet. **Exception:** if any artifact path is already tracked, the flag-less run records nothing and asks you to choose explicitly — a silent `local` there would add exclude rules that have no effect on the tracked files.
- **Absence is not `local`.** Neither the server nor the config v1→v2 migration seeds a value: `loadConfig` surfaces `WorkspaceConfig.artifacts` only for the exact strings `"local"` / `"repo"`; anything else (absent, misspelled, non-string) reads as undeclared and never errors.
- **Advisory drift check.** `agc check` compares the declared value with the repo (`local`: exclude rules present and nothing tracked; `repo`: no artifact exclude rule present) and prints one line per mismatch. It never changes the exit code.
- **Advisory hygiene scan (not a config key).** `agc check` also scans tracked and untracked, non-ignored files, contents and file names, for the constitution's Information hygiene classes (`home-path`, `encoded-home-path`, `temp-path`, `design-file-key`, `credential`, `work-item-link`, `internal-host`, and `keyword`). It is advisory and never changes the exit code. Keywords come from the file named by the `AGC_HYGIENE_KEYWORDS` env var, or else from `agc-hygiene-keywords` in the git common dir. That file is UTF-8 with one literal keyword per line and `#` comment lines, and is never read from under `.current/`. Output names the file, line and category only, and never echoes the matched text. See [install.md](install.md) for details.
- **Advisory comment-length scan (not a config key).** `agc check` also scans only the lines the current change adds (diff against the merge-base with the upstream, `origin/main`, `origin/master`, `main` or `master`, else `HEAD`; silent outside git or before the first commit). Only `.ts/.tsx/.js/.jsx/.mjs/.cjs/.mts/.cts`, `.c/.h/.cc/.cpp/.cxx/.hpp`, `.java`, `.cs`, `.go`, `.kt/.kts`, `.swift`, `.rs`, `.py`, `.sh/.bash/.zsh` and `.rb` are scanned (no `.d.ts`, `.d.mts`, `.d.cts`, `dist/` or `node_modules/`); every other file is skipped, so silence on it is not a clean result. Every line starts with `agc check — comments`. It reports `long-block` for a comment block over 7 counted lines that the change adds to or edits. Python docstrings (the first statement of a module, `def`, `async def` or `class`) count as comments; strings in every language are code. Not counted: `/*`, `/**`, `*/`, `"""`, `'''`, `=begin` and `=end` lines, and doc tags with their continuation lines up to the next tag — JSDoc `@param`, `@returns`, `@return`, `@throws` and `@example`; the same plus `@exception` in Java, Kotlin, C/C++, C#, Go, Rust and Ruby; Doxygen `\param`, `\returns`, `\return`, `\throws`, `\exception` and `\example` in C/C++; C# XML `<param>`, `<typeparam>`, `<returns>`, `<exception>` and `<example>`; Swift `- Parameter`, `- Parameters`, `- Returns` and `- Throws`; and in Python docstrings the Google sections `Args:`, `Arguments:`, `Returns:`, `Return:`, `Raises:`, `Yields:`, `Example:`, `Examples:` and Sphinx fields `:param`, `:type`, `:returns`, `:return`, `:rtype`, `:raises`, `:raise`, `:yields`. Rustdoc headings, Go doc prose and shell comments have no tag exclusion, and tags never leave the ratio. It reports `high-ratio` for a file whose comment lines are over 30% of its non-blank lines when the change adds a comment line; files under 50 non-blank lines are exempt from the ratio. The thresholds are fixed. It is advisory and never changes the exit code. The scan uses heuristic per-language lexers, not parsers, so these known cases can be misread: a JS regex literal right after `)` and comment-like JSX text; shell and Ruby heredoc bodies; Ruby `%q{}`, `%w[]` and `/regex/` literals, `?#` and `?'` char literals, and text after `__END__`; C/C++ backslash-newline continuation of a `//` comment; C++ digit separators (`1'000`); Python f-string holes that reuse the outer quote, Kotlin, Swift, Ruby and C# interpolation nested past one level, and C# `$"…"` holes, which are not tracked; a Kotlin `"""` string followed by extra quotes, which closes on the first three; Swift regex literals; Swift keywords outside the listed set, a Swift parameter named like a callout, NumPy docstring sections, rustdoc sections and Kotlin `@property` and `@constructor`, which are not tag-excluded; and blank lines inside a docstring or `=begin` span, which count toward block length. See [install.md](install.md) for details.

### `cutApprovalAutoTier` — cut-approval auto-tier threshold (opt-in)

Arms the Constitution §3.1 **Cut-Approval Auto-Tier**: a ticket cut meeting ALL threshold conditions may be auto-approved — the sanctioned writer sets `cut_approved: true` without halting for the human, recording `cut-approved: auto-tier` + the threshold facts in `pending_notes` of the same write.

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
| `maxFiles` | `2` | Cut may touch at most this many files. |
| `maxPriority` | `"P3"` | Least-urgent bound: the ticket's priority must be this or lower-urgency (numerically ≥). At the default, P2/P1/P0 tickets never auto-approve. |
| `allowSchemaChange` | `false` | `true` lets cuts containing a schema change auto-approve. Never by default. |
| `allowDesignArmed` | `false` | `true` lets design-armed cuts (design source detected) auto-approve. Never by default. |
| `manifest` | `false` | `true` lets a fan-out lane cut contained in a human-approved manifest row auto-approve (Constitution §3.1 manifest tier, all eight conditions). Strict `true` only. Never by default. |

Semantics:

- **Absent key = tier disabled.** Every cut halts for human approval, exactly the pre-v3.85.0 behavior. Cut review is the highest-leverage human checkpoint (E5 risk note: remove it last, only once retro data shows the tier is safe) — so removing it is an explicit per-workspace opt-in, never a default.
- **Present key (even `{}`) = tier armed.** Omitted or invalid fields fall back to the conservative defaults above; a non-object value is treated as absent (tier disabled).
- **The manifest tier replaces the size threshold, not the safety flags.** With `manifest: true`, the lane row's owned set replaces `maxFiles` / `maxPriority` (they are not added to); the schema-change and design-armed conditions — and `allowSchemaChange` / `allowDesignArmed` — apply exactly as for the threshold tier.
- **Advisory, not enforced.** The server parses and surfaces the key (`loadConfig`) but never checks the threshold or gates a write on it. The coordinator/PM reads the config and applies the tier — the same attestation trust model as `cut_approved` itself.

### `staleDispatchNotifyFile` — stale-dispatch watch-file emit (opt-in)

The `stale_dispatch` advisory is pull-only: it is computed at `tw_get_state` time, so nobody sees a stale in-flight dispatch until the next session reads state. This key arms the cheapest push channel (E22): when the read-time threshold check fires (>15 min since `dispatched_at` with a `next_role` in flight), the server writes the advisory payload to the configured watch-file. An **external** watcher — the server spawns no daemon or timer — turns the file change into whatever alert you want.

```json
{
  "staleDispatchNotifyFile": ".current/stale-dispatch.notify"
}
```

Semantics:

- **Absent key = disarmed.** No file is ever written; `tw_get_state` output is byte-identical to the pre-E22 behavior.
- **Present = emit on threshold crossing.** The watch-file receives the advisory JSON (`role`, `dispatched_at`, `elapsed_minutes`, `threshold_minutes`, `message`, plus `workspace` and `emitted_at`), written atomically (tmp + rename). The path is workspace-relative (absolute also honored); parent directories are created as needed.
- **One emit per distinct dispatch.** Subsequent `tw_get_state` calls in the same stale window skip the write (`notify.skipped_duplicate: true` in the advisory payload) — a watcher fires once per crossing, not once per read. A new dispatch (fresh `dispatched_at`) re-arms the emit. The dedupe cursor is the watch-file content itself; no new handoff state.
- **Never blocks the read.** A failed emit (unwritable path, corrupt config) surfaces as `notify.error` inside the `stale_dispatch` payload; `tw_get_state` itself always succeeds. File-mode only.
- **Pull-triggered, not a timer.** The emit happens when something calls `tw_get_state` after the threshold passed. If no session reads state during the idle window, nothing fires — that trade-off is by design (E22 cut: no daemon).

Verify it works:

1. Arm the key in `.current/.config.json` as above.
2. Ensure the handoff has an in-flight dispatch older than 15 min (`next_role` set, `dispatched_at` in the past — or just wait one out).
3. Call `tw_get_state`; the response's `stale_dispatch.notify` shows `emitted: true` and the file exists at the configured path.
4. Call `tw_get_state` again: `notify.skipped_duplicate: true`, file mtime unchanged.
5. Example watcher (macOS): `fswatch .current/stale-dispatch.notify | while read -r _; do osascript -e 'display notification "stale agent dispatch" with title "agent-governance"'; done`

### `nodeModulesLinks` — `agc feature start` node_modules link locations (optional)

By default `agc feature start` links one `node_modules`: the lane's root `node_modules` becomes a symlink to the primary checkout's. A repo whose JavaScript lives in a subdirectory (for example `web/`) can list the directories to link instead:

```json
{
  "nodeModulesLinks": ["web"]
}
```

| Value | What `agc feature start` links |
|---|---|
| absent | The root `node_modules` only — the behavior before this key existed. |
| `["web"]` | `web/node_modules` only. No root link, and no warning about a missing root `node_modules`. |
| `[".", "web"]` | Both, root first (list order). |
| `[]` | Nothing; no `node_modules` line is printed. |

Semantics:

- **Optional.** An array of repo-relative directory paths. `"."` means the repo root. Each listed `<dir>/node_modules` in the lane is linked to the same `<dir>/node_modules` in the primary checkout.
- **The list replaces the root default.** It is not added to it: list `"."` to keep the root link.
- **Validation.** An entry is valid when it is a non-empty string that, after one trailing `/` is stripped, is exactly `.` or a `/`-separated path whose every segment is non-empty, is not `.` or `..`, and contains no backslash, no `*` `?` `[` `]` and no control character (C0 or DEL); and it does not start with `/` or a Windows drive prefix (`C:`). So `./web`, `a//b`, `../up` and `/abs` are invalid. Duplicates (`"web"` and `"web/"`) are linked once, at the first occurrence.
- **Invalid entries are skipped with a warning.** Each one prints one warning line; the valid entries still apply. A value that is not an array (a string, `null`, an object) is ignored with a warning, and only the root `node_modules` is linked.
- **Where it is read.** At `agc feature start`, from the primary checkout's `<repo root>/.current/.config.json` (raw JSON, never written). A missing or unparseable config file counts as "key absent". A subdirectory workspace's own `.current/.config.json` is not read for this key.
- **Per-location checks.** A non-root directory must already be a real directory in the lane checkout (no symlinked path segment); otherwise `start` warns and creates nothing there. The primary's `<dir>/node_modules` must exist (else the usual "run `npm install` first" warning), and a `<dir>/node_modules` that the checkout already produced is left alone.
- **Exclude rules.** Each listed directory other than `"."` adds a `/<dir>/node_modules` rule (no trailing slash: the lane copy is a symlink) to the shared `.git/info/exclude`, next to the usual lane rules, so the link never shows in `git status`.
- **No schema version change.** The key is additive-optional; config `schema_version` stays 2 and no migration exists. `loadConfig` surfaces the normalized, deduplicated valid list as `WorkspaceConfig.nodeModulesLinks` (present only when the key is an array); the parser is `parseNodeModulesLinks` in `tools/config.ts`.

### `laneProtocolAddendum` — repo lane-protocol addendum for `fanout.mjs render` (optional)

`node scripts/fanout.mjs render` writes the dispatch prompt for one fan-out lane. By default that prompt tells the lane to read agc's own `docs/lane-protocol.md`, named by its absolute path inside the agc install `render` runs from, and nothing else. A repo that adds its own lane rules on top of agc's generic ones names its addendum file here, and `render` then points the lane at both:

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

- **Optional.** A path relative to the repo root that names a file. Keep it a tracked file, so it exists in every lane worktree; the path goes into the prompt byte-verbatim and resolves the same in primary and in the worktree.
- **Where it is read.** By `render`, from the primary checkout's `<repo root>/.current/.config.json` (through `loadConfig`), once primary is known. With no primary, `PRIMARY_NOT_FOUND` stays the only report.
- **Where the generic rules come from (key set).** The prompt names the absolute path of `docs/lane-protocol.md` inside the agc install, also when that install is the primary checkout itself; the key-unset pointer names the same path, since a relative `docs/lane-protocol.md` would resolve only in agc's own checkout. That absolute path appears only in the rendered prompt, never in a tracked file. Run `render` from primary: run from a lane worktree's own build output, the agc install is that worktree, so the prompt would name an absolute path into the worktree.
- **Errors (key set only, exit 2, no prompt printed).** Each is reported together with any other missing source:
  - `ADDENDUM_INVALID` — the value is absolute, starts with `~`, or normalizes to `.` or to a path whose first segment is `..` (a name such as `..foo` is accepted). The message does not echo the value.
  - `ADDENDUM_ABSENT` — the value names no regular file under primary (missing, or a directory).
  - `LANE_PROTOCOL_ABSENT` — the agc install holds no `docs/lane-protocol.md`. Never raised while the key is unset.
- **Unusable config is a warning, not a failure.** When primary's `.current/.config.json` cannot be used (unreadable, unparseable, a future `schema_version`), `render` still prints the key-unset prompt and exits 0, with one `CONFIG_UNREADABLE` warning line on stderr naming the load error.
- **No schema version change.** The key is additive-optional; config `schema_version` stays 2 and no migration exists. `loadConfig` surfaces a non-empty string value verbatim as `WorkspaceConfig.laneProtocolAddendum`; any other value is treated as absent, never as an error.

### `sisterRepos` — sister repos the integrator reads (optional)

A repo whose fan-out waves depend on work in another repo (a "sister repo") declares that repo here once, so the integrator does not have to remember where it lives:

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

- **Optional.** The value is an array of objects. Each object has `name` (the short name manifests use), `path` (where the sister repo's checkout is), `owns` (what that repo owns, free text) and, optionally, `backlog` (its backlog document) and `contracts` (an array of its contract documents).
- **Paths.** `path` is relative to this repo's root, so it resolves the same for everyone who clones the two repos side by side; an absolute path (POSIX, Windows or drive form) or a `~` path is dropped, so no local path lands in this tracked file. `backlog` and `contracts` are paths relative to the sister repo's root.
- **Which entries are dropped.** An entry is dropped when it is not an object; when `name` is not a string matching `^[A-Za-z0-9_.-]+$`, or is `.` or `..`; when `path` is not a non-empty string, or is absolute or starts with `~`; or when `owns` is not a non-empty string. A `backlog` that is not a non-empty string is left out of the entry, and a `contracts` array keeps only its non-empty strings (left out when none remains). A string holding only whitespace counts as empty here. A later entry whose `name` was already kept is dropped (the first one wins). Dropping is silent: it is never an error, and the other entries still apply.
- **Absent when nothing is valid.** `loadConfig` surfaces the kept entries, in list order and byte-verbatim, as `WorkspaceConfig.sisterRepos` only when at least one entry is valid. A missing key, a value that is not an array, or an array with no valid entry all mean "no sister repos".
- **Who reads it.** The integrator SOP's `status` and take-over (`接手`) modes read each sister repo, read-only, through `node scripts/lane-status.mjs --repo <path>` (its in-flight lanes and their branches) and `git -C <path> rev-parse --short <branch>` (each branch's sha), with `<path>` resolved against primary. `node scripts/fanout.mjs handoff --check <manifest>` resolves each row of the manifest's optional `## 外部依賴` table through this key: the row's `repo` cell is a `name` declared here, and the recorded sha is compared with that branch in the sister repo now. A row naming an undeclared repo stops the check with `SISTER_REPO_UNKNOWN`; a declared `path` that is not a git repository stops it with `SISTER_REPO_NOT_GIT`. Nothing else reads the key.
- **No schema version change.** The key is additive-optional; config `schema_version` stays 2 and no migration exists. The parser is `parseSisterRepos` in `tools/config.ts`.

### `ticketDir` — ticket-file directory (optional)

Ticket files (one Markdown file per ticket, format in `docs/ticket-format.md`) live in one directory. `node scripts/check-tickets.mjs` with no argument (also `npm run check:tickets`) checks every `.md` file directly inside it, except `README.md`. A repo that keeps its documents somewhere else names the directory here:

```json
{
  "ticketDir": "work/tickets"
}
```

| Value | Ticket directory |
|---|---|
| absent (or not usable) | `docs/tickets` (the default, `DEFAULT_TICKET_DIR`) |
| `"work/tickets"` | `work/tickets` |

Semantics:

- **Optional.** A path relative to the workspace root. When the directory does not exist, the checker prints that there is no ticket directory and exits 0.
- **Usable value.** A string holding at least one character other than whitespace that is relative (not POSIX or Windows absolute, no drive prefix such as `C:`), does not start with `~`, does not normalize to `.` (the workspace root itself, as `.`, `./` or `a/..` do), and does not normalize to a path whose first segment is `..` (a name such as `..foo` is accepted). Any other value (absolute, `~`, the workspace root, escaping with `..`, empty or whitespace-only, not a string) is dropped silently and the default applies; it is never an error.
- **Where the default is applied.** `loadConfig` surfaces the value verbatim as `WorkspaceConfig.ticketDir` only when it is usable; `resolveTicketDir(workspacePath)` in `tools/config.ts` returns the configured directory, or `docs/tickets`, joined to the workspace path.
- **No schema version change.** The key is additive-optional; config `schema_version` stays 2 and no migration exists.

### `knowledge` — keep knowledge files out of git too (optional)

Records whether the knowledge files — `specs/`, `design/`, `research/`, the ticket directory (`ticketDir` above) and `docs/backlog.md` — also stay out of git, so a team repo carries no agc file at all. Written by `agc init --knowledge=local|repo` (see [docs/install.md](install.md#keeping-knowledge-files-out-of-git-too-agc-init---knowledgelocalrepo)).

```json
{
  "artifacts": "local",
  "knowledge": "local"
}
```

| Value | Meaning |
|---|---|
| `"local"` | `agc init` writes root-anchored exclude rules (prefixed in a subdirectory workspace) to the repo's shared `.git/info/exclude` for `specs/`, `design/`, `research/`, the ticket directory and `docs/backlog.md`, plus `AGENTS.md` / `.antigravityrules` only when agc creates them (a file your team already has gets no rule). |
| `"repo"` or absent | Today's behaviour: the knowledge files are tracked like any other file. |

Semantics:

- **Needs `"artifacts": "local"`.** Each lane's seed record lives in the git-ignored `.current/`, so `agc init --knowledge=local` with any other artifacts mode exits 2 and writes nothing.
- **Who reads it.** `agc init`, `agc feature start`, `agc feature reseed`, `agc feature finish` and `fanout.mjs check --cut` read the key raw from the primary checkout's `.current/.config.json`. With the key absent or `"repo"`, none of them does anything new.
- **Lanes see a snapshot.** `agc feature start` copies the primary checkout's untracked knowledge files into the new lane and records each file's content hash in `.current/<lane>/knowledge-seed.json`. A later edit in the primary checkout reaches a running lane only through `agc feature reseed`; `agc feature finish` copies back only the files the lane created or changed.
- **Switching back.** `agc init --knowledge=repo` records `"repo"` and leaves the exclude rules in place (as `--artifacts=repo` does); a flag-less re-run keeps the declared value.
- **No schema version change.** The key is additive-optional; config `schema_version` stays 2 and no migration exists.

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
- **Where the default is applied.** `loadConfig` surfaces the value verbatim as `WorkspaceConfig.laneLaunchLimit` only when it is usable; the launcher applies the default of 3 itself.
- **Who reads it.** Only the lane launcher, from the primary checkout's `.current/.config.json`.
- **No schema version change.** The key is additive-optional; config `schema_version` stays 2 and no migration exists.
- **Known limitation: an abandoned lane releases its dependents.** `agc feature finish --abandoned` also leaves a finish record, and with `"knowledge": "local"` (or once the lane's branch is gone) the launcher takes that record as the depended-on lane being finished, although nothing merged. Before you re-run the launcher after abandoning a lane, re-plan the lanes that depend on it.

---

### `waveDoneAt` — when a wave counts as done (optional)

Says when a wave of a fan-out manifest counts as done: once its pull request has merged, or as soon as it is open. A repo whose pull requests wait for a human review or a manual merge sets `"pr-open"`, so the next wave does not wait for the merge.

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
- **Dependencies under `"pr-open"`.** The next wave can start while the previous wave's pull request is still open, so the lane launcher starts a lane that depends on a lane of an earlier wave only once that lane's work has merged into the ref the dependent lane starts from (the manifest's `base:` for the first wave, the manifest's `target:` for a later one, `main` without it). Until then it lists the lane as waiting and names the work not yet merged; re-run it after the merge to start the lane. A lane that depends on nothing starts at once, and a lane already started is never started again.
- **A deleted branch under `"pr-open"`.** Once `agc feature finish --shipped` has deleted the depended-on lane's branch, the launcher checks the branch tip it recorded while the branch existed; a finish record alone does not count. A lane the launcher never saw (started by hand) has no recorded tip, so its dependents keep waiting: start them by hand once the work has merged.
- **Dependencies under `"merged"`.** Unchanged: the next wave starts only after the previous wave's pull request has merged, so a deleted branch with a finish record counts as merged.
- **Where the default is applied.** `loadConfig` surfaces the value verbatim as `WorkspaceConfig.waveDoneAt` only when it is `"merged"` or `"pr-open"`; a separate resolver applies the default.
- **Who reads it.** The lane launcher, from the primary checkout's `.current/.config.json`.
- **No schema version change.** The key is additive-optional; config `schema_version` stays 2 and no migration exists.

---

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
- **The key always wins.** When the key is set, the origin remote is not read. With no key, the conductor and the integrator resolve the host from origin by the table above, through the same function, so the two always agree.
- **Recording it.** `agc init --pr-host=github|azure-devops|none` writes the key (overwriting an earlier value) and prints `agc init — prHost <value> recorded`. An invalid value exits 2 and writes nothing. Re-running `agc init` without the flag keeps a key already set and prints no host line.
- **`agc pr-host`** prints the resolved host and where it came from (the config key, or the origin host when the key is not set) and changes nothing. The integrator runs it before opening a pull request.
- **Where the default is applied.** `loadConfig` surfaces the value verbatim as `WorkspaceConfig.prHost` only when it is `"github"`, `"azure-devops"` or `"none"`; it fills no default.
- **No schema version change.** The key is additive-optional; config `schema_version` stays 2 and no migration exists.

---

### `prAutoMerge` — whether the integrator arms auto-merge (optional)

Says whether a wave's pull request may merge without a person. It is a property of the repository, not of its host, so the key is the same whatever `prHost` resolves to. It is written only by `agc init --pr-auto-merge=<true|false>`; agc never writes it on its own.

```json
{
  "prAutoMerge": false
}
```

| Value | At a wave's pull request, the integrator |
|---|---|
| `true` | arms auto-merge |
| `false` | does not arm auto-merge |
| absent (or not usable) | asks the human, and prints the `agc init --pr-auto-merge=<true\|false>` command that keeps the answer |

Semantics:

- **Optional.** A JSON boolean, `true` or `false`. Any other value (the string `"false"` included) is dropped silently and reads as no key; it is never an error.
- **Acts only under `waveDoneAt` `"merged"`.** Under `"pr-open"` the integrator arms nothing, whatever the key says.
- **Recording it.** `agc init --pr-auto-merge=true|false` writes the key (overwriting an earlier value) and prints `agc init — prAutoMerge <value> recorded`. Any other value exits 2 and writes nothing. Re-running `agc init` without the flag keeps the key as it is and prints nothing about it.
- **Who reads it.** The integrator, from the primary checkout's `.current/.config.json`.
- **Where the default is applied.** `loadConfig` surfaces the value verbatim as `WorkspaceConfig.prAutoMerge` only when it is a JSON boolean; it fills no default.
- **No schema version change.** The key is additive-optional; config `schema_version` stays 2 and no migration exists.

---

### Conductor — what it reads (no key of its own)

The conductor (the `conductor` MCP prompt and `scripts/conductor.mjs`) reads `waveDoneAt` with the same resolver as the lane launcher, from `.current/.config.json` in the primary checkout under `"artifacts": "local"` and on `origin/<target>` otherwise (`<target>` is the run's target branch): before it closes an integrator, the wave's pull request must have merged (`"merged"`, the default) or be open or merged (`"pr-open"`). It reads the pull request with `gh` or `az`, by `prHost` (see that key), and hands a state it cannot read to the human. It keeps its own state in `agc-conductor.json` and its mailbox in the folder `agc-conductor/`, both in the directory `git rev-parse --git-common-dir` prints, so neither is ever tracked. It adds no config key and no schema version change.

---

### `host` — the agent host role guides are composed for (optional)

Names the agent host the workspace runs under, so the server knows which role-guide segments to serve. `agc init` writes it.

```json
{
  "host": "claude-code"
}
```

| Value | The served role guides |
|---|---|
| `"claude-code"` | include the segments marked for Claude Code (subagent dispatch, subagent reply watermark checks, subagent token observability) |
| absent, or any other value | leave those segments out |

Semantics:

- **Written by `agc init`.** A new `.current/.config.json` is created with `"host": "claude-code"`, whatever `--adapter` is chosen. On an existing file, `agc init` adds the key when it is absent or does not hold a non-empty string, and never overwrites a key that already holds a non-empty string.
- **Only `claude-code` is recognised.** Only the exact value `claude-code` loads the role-guide segments marked for Claude Code. An absent key, an empty string or any other value leaves them out; it is never an error.
- **Who reads it.** Every role prompt, where it is composed, and `tw_switch_role`, both through `loadConfig`.
- **Whole-file overrides are not filtered.** A whole-file `.current/skill-<role>.md` override (see that section below) is served as written, without this filtering.
- **No schema version change.** Config `schema_version` stays 2.

---

## `.current/const-*.md` — constitution override

> ⚠️ **Changed in v3.44.0.** There is no longer a single `content/constitution.md`, so **`.current/constitution.md` is not read by anything** — dropping that file has no effect and produces no error. If you set one up before v3.44.0, migrate it to per-fragment overrides as below.

The constitution is composed additively from **15 ordered fragments** in `content/` (`prompts/constitution-manifest.ts` picks which ones ship per dispatch mode). Override is therefore **per fragment**: drop a same-named file in `.current/` and it replaces that fragment for this workspace.

```
.current/const-01-core-head.md        # §1 watermark, dispatch pins
.current/const-02-design-mvp.md
.current/const-03-core-surgical.md
.current/const-04-design-surgical.md
.current/const-05-core-standards.md   # escalation-call format, rule grammar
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

Same `loadContent()` fallback as the skill overrides below: `<workspace>/.current/<fragment>` first, else the bundled `content/<fragment>`. To replace the whole document, override every fragment your dispatch mode loads — overriding one leaves the other 14 on the shipped default. Fragment order and tags are listed in `prompts/constitution-manifest.ts`; run the composition through `composeConstitution()` if you need to see the assembled result.

Use cases:
- Stricter rules for a regulated codebase (e.g. additional security gates).
- Looser rules for a sandbox / experiment workspace.
- Custom roles or alternate routing chains (advanced).

**Caveat**: hand-written fragments must keep the server-enforced contracts (`§3.1 server-enforced chain`, `§4 routing chain`). The state machine in `tools/transitions.ts` and the 33 gates registered in `gates/registry.ts` are code, not text — drift between your custom constitution and the code yields confusing rejections.

---

## `.current/skill-<role>.md` — per-role skill override

The same fallback applies to **every** role SOP. Drop any of these in `.current/` to replace just that role for this workspace:

```
.current/skill-coordinator.md
.current/skill-coordinator-lite.md
.current/skill-pm.md
.current/skill-architect.md
.current/skill-researcher.md
.current/skill-design-auditor.md
.current/skill-sr-engineer.md
.current/skill-code-reviewer.md
.current/skill-qa-engineer.md
.current/skill-reviewer-visual.md
.current/skill-doc-writer.md
.current/skill-release-engineer.md
```

**Renamed visual sub-skill**: `skill-qa-visual.md` is now `skill-reviewer-visual.md`, loaded by code-reviewer. After upgrading, a `.current/skill-qa-visual.md` override is no longer read (rename it to `.current/skill-reviewer-visual.md`), and a template copied by hand to `~/.claude/agents/qa-visual.md` stays behind (delete it and copy `templates/claude-code-agents/reviewer-visual.md`).

The server's `loadContent()` (`prompts/build.ts`) checks `<workspace>/.current/<filename>` first, falls back to the bundled `content/<filename>`. Per-file granularity — overriding `skill-pm.md` leaves every other role on the shipped default.

Use cases:
- Tighter PM gate for a regulated codebase (extra ambiguity checks).
- Domain-specific QA checklist (e.g. accessibility-mandatory project).
- Custom researcher heuristics (preferred T1 sources for your domain).

**Caveat (same as constitution override)**: skill files cannot soften server-enforced behaviours. e.g. removing the PASS-evidence step from `skill-code-reviewer.md` does NOT lift the gate — the server still rejects a code-reviewer PASS that carries no `qa_review` when no `qa_reports/review_<id>.md` exists. Text-layer overrides are guidance to the agent; the gates are code.

> Since **v3.1.0** (commit `ef65eb2`, 2026-05-12). Same `loadContent()` mechanism as the constitution-fragment override above and `.config.json`.
>
> `skill-coordinator.md` is a valid override key even though no such file ships in `content/` — the coordinator SOP is composed from `content/coord-01..07-*.md`, and a whole-file `.current/skill-coordinator.md` override short-circuits that composition and is returned verbatim (no host-capability filtering). See `composeSkill()` in `prompts/skill-manifest.ts`.

---

## "Vibe coding" mode (no task list)

If neither `tasks.md` nor `taskPaths` resolves to a real file, the task tools (`tw_add_task`, `tw_complete_task`, `tw_rollback_task`) fail gracefully — they return a structured error, not a crash. **Prompt injection and handoff state still function perfectly.**

Useful when:
- You want the constitution and `handoff.md` discipline, but no formal task tracking yet.
- A workspace's "tasks" live in an external tool (Linear, Jira, GitHub Issues) and you're not ready to mirror them locally.

---

## SessionStart hook gating (the hook itself is opt-in)

The SessionStart hook is **not registered by default** (since 2026-07-15, backlog E19) — governance context loads on prompt invocation instead. This section applies only if you registered the hook per [docs/install.md](install.md).

The bundled `bin/agent-governance-context.mjs` is a **silent no-op** unless the workspace contains **any of** `.current/`, `tasks.md`, or `TODO.md`. By design — keeps unrelated projects clean.

To opt-in: `mkdir -p .current` (the simplest path). To opt-out: rename `.current/` away.

---

## Env-var overrides

| Var | Purpose |
|---|---|
| `TEAMWORK_SERVER_ROOT` | Override the checkout location used by the SessionStart hook helper. Legacy `SDD_SERVER_ROOT` still honored as fallback. |
| `AGC_DEFAULT_SKILL` | Set to `full` to make `/teamwork` (full coordinator) the default skill in the SessionStart hook. Default: `lite`. |
| `AGC_AUTO_ROUTE` | Set to `0` to disable auto-routing in `/teamwork` (restore the pre-v3.13 manual-routing behaviour where the coordinator surfaces the next role and waits). Default: on. |
| `TW_AUTH_TOKEN` | HTTP mode only — see [docs/http-mode.md](http-mode.md). |
| `TW_ALLOWED_ORIGINS` | HTTP mode only — see [docs/http-mode.md](http-mode.md). |
| `AGC_HYGIENE_KEYWORDS` | Names the keyword-list file the advisory `agc check` information-hygiene scan reads for the `keyword` category. See [docs/install.md](install.md#keeping-governance-artifacts-out-of-git-agc-init---artifactslocalrepo). |
