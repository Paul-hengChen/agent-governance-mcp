# Arming the Opt-Ins

Several server capabilities ship **implemented but disarmed**: they do nothing until a workspace
explicitly opts in through `.current/.config.json` (and, for the usage sidecar, a client hook). Each
one trades context, disk, or a human checkpoint for a benefit not every workspace wants. An unarmed
feature therefore looks dead: no file is written and no output changes. If a feature below appears
inert in your workspace, check whether it is armed before concluding it is missing.

Each section: how to arm it, the expected effect, and how to verify it is live.
The keys themselves are described in [docs/config.md](config.md), one section per key name.

## 1. Token-usage sidecar (`usage.jsonl` + `tokenBudgetPerFeature`)

Durable per-dispatch token accounting feeding the coordinator's opt-in Token Budget Brake.
**Double opt-in**, both steps required:

1. **Wire the hook** (Claude Code only): register `bin/agent-governance-usage-hook.mjs` as a
   `PostToolUse` hook with matcher `Agent|Task` (`Task` is the `Agent` tool's older name) in `~/.claude/settings.json`. The exact JSON block is in
   the [PostToolUse usage hook](install.md#posttooluse-usage-hook-claude-code-only-opt-in) section at
   the end of `docs/install.md`. Register it in at most ONE settings file.
2. **Arm the config key**: set `tokenBudgetPerFeature` to a positive finite number in
   `.current/.config.json`, e.g. `{ "tokenBudgetPerFeature": 500000 }` (the `tokenBudgetPerFeature`
   section of [docs/config.md](config.md)).

**Effect**: after each `Agent` (older name `Task`) subagent dispatch, one JSON record (timestamp, active feature,
dispatched subagent type, and the four token fields `input_tokens`, `output_tokens`,
`cache_read_input_tokens`, `cache_creation_input_tokens`) is appended to the current lane's
`.current/<lane>/usage.jsonl`. The coordinator sums it per feature and stops for human confirmation
once the total reaches 80% of `tokenBudgetPerFeature`. Either step missing means a silent no-op: no file, no
accounting, and the coordinator falls back to summing the `agent-*.jsonl` transcripts by hand. The
hook always exits 0 and never changes the dispatch's result.
Claude Code's `Agent` tool runs the subagent in the background, so the hook gets no token counts and the budget brake does not count those dispatches.

**Verify it's live**: dispatch any subagent via `Agent` (older name `Task`), then check that `.current/<lane>/usage.jsonl`
exists and gained a line whose `feature` matches the active feature. No file after a dispatch means
one of the two steps is missing.

## 2. `driftBaselineIds` — historical-drift noise fold

**Arm**: list already-shipped-and-reconciled task ids in `.current/.config.json`:
`{ "driftBaselineIds": ["T-E7-01", "T-E7-02"] }` (the `driftBaselineIds` section of
[docs/config.md](config.md)). Sanctioned writer: the user, after the judge's PASS.

**Effect**: `tw_detect_drift` leaves the listed ids out of the vibe-coding-drift comparison and out
of the reported `tasksCompleted` array, so a long-lived workspace stops re-reporting its historical
completed tasks as drift on every run. Ids not on the list still surface, and the other drift
directions (handoff ahead of the task list, FAIL / Blocked) are unaffected.

**Verify it's live**: run `tw_detect_drift` before and after adding a known-shipped id; the id
disappears from the report. An absent key is an empty baseline.

## 3. `cutApprovalAutoTier` — cut-approval auto-tier

**Arm**: set the key (even `{}`) in `.current/.config.json`; threshold fields and defaults are in
[docs/config.md §cutApprovalAutoTier](config.md#cutapprovalautotier--cut-approval-auto-tier-threshold-opt-in).

**Effect**: ticket cuts meeting ALL threshold conditions (small file count, low priority, no schema
change, not design-armed) auto-approve: the PM / coordinator sets `cut_approved: true` without
halting for the human and records `cut-approved: auto-tier` in `pending_notes`. With
`"manifest": true`, a fan-out lane cut inside a human-approved manifest row can auto-approve too.
Absent key = every cut halts for human approval (the default, and the last checkpoint you should
remove). Advisory: the server surfaces the key but never enforces the threshold itself.

**Verify it's live**: cut a ticket under the thresholds; the coordinator / PM proceeds without a
human halt and the handoff `pending_notes` carries the `cut-approved: auto-tier` line. Cuts over the
threshold still halt.

## 4. `staleDispatchNotifyFile` — stale-dispatch push channel

**Arm**: `{ "staleDispatchNotifyFile": ".current/stale-dispatch.notify" }` in
`.current/.config.json`; full semantics in
[docs/config.md §staleDispatchNotifyFile](config.md#staledispatchnotifyfile--stale-dispatch-watch-file-emit-opt-in).

**Effect**: when a `tw_get_state` read finds an in-flight dispatch stale (no state write for more
than 15 minutes with `next_role` set), the server writes the advisory payload to the watch file
(atomically, once per dispatch), so an **external** watcher such as fswatch or launchd can raise an
alert without waiting for the next read. Absent key = the advisory appears only in the
`tw_get_state` result. File mode only; it never blocks the read.

**Verify it's live**: the check in
[docs/config.md §staleDispatchNotifyFile](config.md#staledispatchnotifyfile--stale-dispatch-watch-file-emit-opt-in):
arm it, let a dispatch age past 15 minutes, call `tw_get_state`, and confirm
`stale_dispatch.notify.emitted: true` and that the file exists; a second read shows
`skipped_duplicate: true`.
