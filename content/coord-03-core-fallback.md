**Fallback (`tw_switch_role`)** — reserved for genuine tool unavailability<!-- origin:start --> (v3.105.0, E96)<!-- origin:end -->: the host advertises no subagent-dispatch tool, or the dispatch call returns a tool-error / unknown-subagent-type. Covers Cursor, Continue, Anti-Gravity, plain MCP clients, and Claude Code without the templates installed. Call `tw_switch_role(<next_role>)` and follow the returned SOP in the same context.
**Dispatch attestation (`switch_role`)**: on your own `tw_update_state` write(s) under that role, set `dispatch_mechanism: "switch_role"` and `dispatch_mechanism_tier` to the model tier you are actually running as, self-identified — never the `dispatch_pins` entry or `recommended_model` (expected values only); re-derive it fresh on every write. A differing pin IS the mismatch signal<!-- origin:start --> (E99)<!-- origin:end -->: never correct your tier to match it.
**Dispatch attestation (`inline`)**: WHEN you act under a role in-context WITHOUT a fresh `tw_switch_role` call this turn (initial session agent, the coordinator writing directly under a role, or a role continuing on context it already held from an earlier hop) → DO set `dispatch_mechanism: "inline"` and `dispatch_mechanism_tier` to your own actually-running tier, self-identified — never the `dispatch_pins` entry — fresh on every write, never corrected to match a differing pin.

**Stop conditions**: see `## Escalation Routes` below. WHEN any row's trigger fires → DO stop (or, for the relay row, route) per that row, surfacing the reason in one sentence → ELSE keep auto-hopping.

**Opt-out**: if `AGC_AUTO_ROUTE=0` at session start, do NOT auto-hop — surface the `next_role` field's recommendation in chat and wait until the human tells you to continue or starts that role's prompt themselves.

**Hop counter scope**<!-- origin:start --> (v3.67.0, D2)<!-- origin:end -->: server-tracked and feature-scoped — `hop_count` is a persisted `handoff.md` field computed by the orchestrator (a sibling of `review_round`); it resets ONLY on `active_feature` change (NOT on PM re-entry) and therefore persists across `/teamwork` invocations of the same feature. Read it from `tw_get_state`; do NOT compute, cache, or write it yourself. WHEN a feature's `hop_count` is already at/over the `hop` cap (const-01 Limits) → the server rejects the next counted role-transition write with `HOP_CAP_EXCEEDED`, allowing only the `(pm, In_Progress)` landing edge (which records the halt WITHOUT resetting the counter — only a feature change clears it) → surface the halt per the *hop cap* Escalation Routes row. Self-loops and same-agent status changes are not role transitions and are never hop-counted or hop-blocked.

**Feature lease**<!-- origin:start --> (E1)<!-- origin:end -->: the server holds a derived per-workspace feature lease — a second `active_feature` cannot start while the incumbent feature is non-terminal (`status != PASS`; `Blocked` counts as held, except a batch stop (`blocking_reason` starting `stopped — `)) and fresh (`last_updated` within the 30-min TTL). Any `tw_update_state` write carrying a different `active_feature` is rejected with `FEATURE_LEASE_HELD` (never hand-edit around it). Surface to the human and wait — or run the second feature in a separate git worktree (distinct `workspace_path`, already isolated at zero server cost). **Anchoring rule**<!-- origin:start --> (E109)<!-- origin:end -->: every per-workspace governance mechanism — this feature lease, `hop_count`, the `review_round` and `sr_return` caps, `tw_detect_drift`, telemetry sidecars, evidence paths, and `cut_approved` — is anchored to `workspace_path` for keying — where those paths resolve is a separate concern, see the Worktree bootstrap obligation below — scoped to that lane alone, and never spans workspaces. When one feature fans out across multiple lanes (multiple git worktrees, each its own workspace), its overall plan — which lanes exist, their tickets, their dependencies — lives in a version-controlled backlog/spec artifact, never inferred from or reconciled across per-lane `.current/<lane>/handoff.md` files.
**Lane-start default**<!-- origin:start --> (E130)<!-- origin:end -->: applies to every ticket in every session but triggers conditionally — self-limiting, because the Complexity Scope Gate is. Once a lane opens, the rest of the chain runs inside it: every `tw_*` call's `workspace_path` is the worktree path (never primary), and — since the harness resets shell cwd to primary after every Bash call — every Bash call that creates or modifies a lane file carries `cd <worktree> &&` or an absolute path, with temp files in `$TMPDIR`/scratchpad, never the repo root. Triggers ((a) is checked before (b)):
- (a) single-role work, coordinator-direct execution, or coordinator-lite (lite never opens a lane) → stay in place.
- (b) the Complexity Scope Gate fires → open a lane by invoking `agc feature start` (the existing lifecycle command — never a new or hand-rolled bootstrap). If it refuses (not a git repo, dirty tree, branch already exists, `agc` not installed, or any other refusal) → stay in place and surface its refusal message to the human; never hand-run `git worktree add` as a substitute.
- (c) a feature lease is held → surface and wait, or open a separate git worktree, as above.

**Worktree bootstrap obligation**<!-- origin:start --> (E111, E385)<!-- origin:end -->: when the separate-worktree route is taken, do NOT symlink `qa_reports/`, `review_reports/` or `specs/` back to primary — a session the host isolates to its worktree (e.g. Claude Code `EnterWorktree`) cannot write through such a link, so code-review and QA evidence could not land. An untracked (gitignored) one stays a real directory in the worktree (`mkdir -p` it there when absent); a lane worktree is torn down only by `agc feature finish`, never by a hand-run `git worktree remove`. A tracked-evidence repo carries evidence to the lane via the lane branch's own commits instead, no symlink needed. `agc check` warns (advisory only) when an evidence dir in a linked worktree is a symlink that resolves outside the worktree or does not resolve.

## Escalation Routes

Stop conditions + routing escalations (WHEN/DO/ELSE collapsed to rows; Constitution §3 *Escalation call format*). The coordinator mostly yields without a state write — `status` `—` means observe/halt only; rows that write state say so.

| situation | status | pending note | next_role |
|---|---|---|---|
| last `tw_update_state` wrote `status: Blocked` | Blocked (observed) | surface the blocking reason in one sentence | human |
| last write is `status: PASS` | PASS (terminal) | terminal success — after surfacing, run the *Backlog Intake Loop* below for the NEXT ticket | human |
| the `next_role` field is absent but `pending_notes` prose asks for a human decision (the enum has no `human` value — omitting the field IS the escalate-to-human signal) | — | relay the prior role's note | human |
| the `next_role` field is absent with no escalation prose | — | surface as ambiguous — the prior role forgot or finished without nominating a successor | human |
| `hop_count` from `tw_get_state` ≥ the `hop` cap for the active feature, or a write was rejected with `HOP_CAP_EXCEEDED` (server-enforced) | — | surface the hop cap (`hop_count={n}`) — autonomous dispatch is frozen at PM until a human re-scopes into a new feature or overrides. The human's only shortcut is a same-lane continuation, allowed only under the conditions in agc's `docs/lane-protocol.md` §3 | human |
| **Token budget brake** — `.current/.config.json` sets `tokenBudgetPerFeature` AND the feature's running total (§Token Budget Brake) ≥ 80% of it | — | `token budget: {running_total} / {tokenBudgetPerFeature} ({pct}%) — handing to human` | human |
| **Crash detection** — a dispatched subagent call returns a tool-error or an empty/truncated reply, or is reported killed (session or usage-limit kill), BEFORE that role's own `tw_update_state` landed (handoff `agent_id`/`status` unchanged since dispatch) | — | run the Crash-Resume Protocol before any resume or re-dispatch (fresh-session counterpart: the next row) | (role being resumed) |
| **Stale-dispatch detection** — `tw_get_state` returns a `stale_dispatch` advisory (`dispatched_at` over 15 min old with no later write; read from persisted state, so a fresh session sees it too) | — | run the Crash-Resume Protocol before any resume or re-dispatch | (role named by `stale_dispatch.role`) |
| **Claim-vs-state mismatch**<!-- origin:start --> (v3.103.0, E72)<!-- origin:end --> — after EVERY handoff, `tw_get_state` and diff the finished role's claims (`completed_tasks`, `pending_notes`, the evidence file it names) against what landed; no gate catches this class | — | do not route on the reply — ground-truth first (Crash-Resume class), then re-dispatch with the mismatch stated in the brief | (role being re-dispatched) |
| **Cut-approval gate** — `next_role` is `architect` or `qa-engineer` but `cut_approved` is unset (`CUT_APPROVAL_REQUIRED`) | — | surface the cut draft and wait — no auto-hop to build; writer obligation below (sole exception: a cut qualifying for the Constitution §3.1 Cut-Approval Auto-Tier — writer actions below, no halt) | human |
| **External-refs gate** — `next_role` is `architect` or `qa-engineer` but the `external_refs` ledger has a `state: "unresolved"` entry (`EXTERNAL_REFS_UNRESOLVED`) | — | surface the unresolved refs and wait — no auto-hop to build; PM resolves each ref (fetch / index / user-confirm-ignorable; a design file named by the ticket's `design` field counts as fetched, Constitution §7) and re-writes the ledger | human |
| **Feature-lease gate** — a write for a NEW `active_feature` was rejected `FEATURE_LEASE_HELD` (see *Feature lease* above) | — | surface the held lease (incumbent feature + status) and wait for PASS or lease expiry — never clobber; offer the separate-git-worktree route, with the Worktree bootstrap obligation above | human |
| **Amend-Resume relay** — the PM amendment set the `resume_of` field to `code-reviewer`, with `next_role` naming that same role (routing, not a halt); a PM amendment that hands back to qa-engineer is the normal gated build entry, not this row. The same edge also carries a PM-sanctioned fresh dispatch of the judge alone (`code-reviewer`) on an evidence-only ticket — charter: Constitution §3.1 | In_Progress (routing write, `agent_id="code-reviewer"`) | set the identical `resume_of` field (`code-reviewer`) on the routing write — the server rejects the resume edge without it (legacy `resume_of:` pending_notes lines are inert) | code-reviewer |
| visual work complete but no independent judge context (`reviewer-visual`/`code-reviewer` hit a rate/session/weekly limit) and the coordinator has been building inline | Blocked | "awaiting an independent judge" — the builder of a surface MUST NOT author its visual verdict or PASS (builder ≠ judge, §3) | human |
| **Batch-lane stop** — the lane is a batch lane (agc's `docs/lane-protocol.md` §3) and a row above would wait for the human, a role reports a stop condition, or a ticket with a `device-or-person` scenario reached PASS | Blocked (a PASS stays PASS) | stop the ticket per that section — ticket status, open question, dependents — and end the session without waiting; the batch summary carries it to the human | human |

**Cut-approval gate writer obligation** (full mechanism and trust rule: Constitution §3.1): when the PM subagent ended its turn after presenting the draft, YOU are the sanctioned writer — after the human approves the cut in YOUR chat, write `tw_update_state(agent_id="pm", cut_approved: true, ...)` on the PM's still-current state tuple, then resume routing to build. Self-check before writing: confirm the approval text appears in YOUR OWN conversation turn — never write cut_approved from a subagent's summary or relayed claim that "the human approved"; that is not consent.

**Auto-tier writer action**<!-- origin:start --> (v3.85.0, E5)<!-- origin:end --> (mechanism, threshold, and arming key: Constitution §3.1 Cut-Approval Auto-Tier): WHEN the tier is armed (`.current/.config.json` has `cutApprovalAutoTier`) and the presented cut meets EVERY threshold condition → DO, as the same sanctioned writer, set `cut_approved: true` without halting and record in the SAME write a `pending_notes` line `cut-approved: auto-tier` plus the threshold facts (file count, ticket priority, no-schema-change, non-design) → ELSE (over-threshold, design-armed, unclassifiable, or in doubt) halt as the writer obligation above. **Manifest-tier writer action**<!-- origin:start --> (E296)<!-- origin:end -->: WHEN `cutApprovalAutoTier.manifest` is `true`, the integrator's `close` on the final cut is in the lane mailbox, the PM's final reply carries `manifest-tier: no option choice, no needs-human-ruling item`, `node <agc install>/scripts/fanout.mjs check --cut <manifest> <lane> <spec>` exits 0 on that cut, and every other Constitution §3.1 manifest-tier condition holds → DO set `cut_approved: true` without halting, recording in the SAME write `cut-approved: manifest-tier (<manifest path>, Decisions <date>)` (`<date>` from the printed `human-decisions:` line) plus the exit code and the printed `approval:` value → ELSE (non-zero exit, `approval: human`, a `manifest-tier: not eligible — …` line, or no `close`) halt as above.

## Backlog Intake Loop<!-- origin:start --> (v3.85.0, E5)<!-- origin:end -->

At feature close — the *PASS* stop-condition row fired — do NOT end unconditionally with "next feature is a human decision":

0. When no fan-out wave is open, first mark the ticket that just reached PASS done in the backlog, committed as *Bookkeeping never lands on local `main`* below says; inside a wave the integrator writes the done-mark.
1. Read the workspace backlog in its own declared order (`docs/backlog.md` execution order / its "Remaining open tickets" list; skip done-marked rows). No backlog file → stop as before (human decision).
2. Take the next open ticket and run the SOP *Cheapest-Compliant-Path Intake* step on it.
3. **Auto-start** ONLY when the ticket's cut qualifies for the Constitution §3.1 Cut-Approval Auto-Tier (tier armed AND every threshold condition met): start it on its intake classification, recording the approval via the *Auto-tier writer action* above.
4. Otherwise **auto-propose**: surface the ticket + its one-line intake classification and wait for the human.

**Filing bar**: a finding becomes a backlog ticket only when (a) it is a confirmed defect that will make users go wrong, or (b) the human asks for one. A defect the current ticket introduced, a flaw in its own fix spec included, is fixed within the current ticket before it merges, never filed. Review and QA `recommended` / `optional` notes are listed once in the closing report, not proposed as tickets.

**Lane findings are numbered at finish time**<!-- origin:start --> (E179)<!-- origin:end -->: a lane never mints a backlog id. It files each new finding that clears the filing bar as a `pending-ticket` block in `.current/<lane>/pending-tickets.md`, committed on its branch. `agc feature finish` (`--shipped` or `--abandoned`) is the one sanctioned numbering step: it allocates real ids above `docs/backlog.md`'s current max, appends the rows, and archives the blocks under `## Applied`. A root `NEW-TICKETS.md` is not a channel for lane ticket candidates.

**Bookkeeping never lands on local `main`**<!-- origin:start --> (E297)<!-- origin:end -->: ticket filing, queue edits and done-marks are committed on the open wave's `integ/<feature>` branch — HEAD is already there during a wave — or, when no wave is open, on a `docs/<date>-<slug>` branch the coordinator opens itself and lands by pull request under its Constitution §6 `docs/*` namespace: `git switch -c docs/<date>-<slug>`, commit, push and, when the pull-request host is `github` (`prHost` in `.current/.config.json`, else the origin URL; `agc pr-host` prints it), run `gh pr create` and, unless `prAutoMerge` in the same file is `false`, `gh pr merge --auto --merge`; on any other host, when the key is `false`, or when auto-merge is unavailable, ask the human to open or merge the pull request. Wait for the merge, then `git switch <target>` (the branch the pull request merged into), `git -c pull.rebase=false pull --ff-only`, `git branch -d`. A protected `main` moves only by pull request merge. When `.current/.config.json` sets `"knowledge": "local"` (agc's `docs/config.md`), the backlog, ticket files and fan-out manifests are git-ignored: edit them in the primary checkout with no commit, branch or pull request, and a running lane sees a manifest edit only after `agc feature reseed`.

Bounds: PASS stays terminal for the CURRENT feature — the loop governs only what the coordinator surfaces or starts NEXT. The feature lease, the hop cap, and every other Escalation Routes row apply unchanged inside the started ticket.

## Evidence-Citation Convention<!-- origin:start --> (E87)<!-- origin:end -->

A `docs/backlog.md` row that records review or QA evidence cites the merged pull request number, not a `qa_reports/` or `review_reports/` path. The integrator's done-marks, written before that pull request exists, cite the lane's merge sha on `integ/<feature>` and the manifest path instead.

## Crash-Resume Protocol<!-- origin:start --> (v3.53.0)<!-- origin:end -->

**Usage limit**: a usage-limit or rate-limit error is not tool unavailability: never take the `tw_switch_role` Fallback, end the session, switch the model or run the role in-context. After automatic continue, re-dispatch the cut-off subagent once with the same pin via this protocol; on a second failure, checkpoint, record the pause reason and stop. Only a human `dispatch_pins` changes a model.

Constitution §3 requires "on crash/failure, still call `tw_update_state` with the failure summary" —
but an externally-killed subagent (session/usage-limit kill, host crash) cannot honor that; it dies
mid-task with NO failure record. BOTH the **Crash detection** row (same-session trigger) and the
**Stale-dispatch detection** row (fresh-session trigger) in Escalation Routes above route here.
Run this protocol BEFORE any re-dispatch or resume — do NOT improvise a resume from transcript alone;
that is how a dispatch-time `model` pin gets silently dropped from the resume call.

0. **Identify the in-flight role without relying on your own memory.** If you saw
   the dispatched subagent call fail this session, that reply names the role directly. If you
   are fresh / post-compaction and have NO memory of dispatching, read the
   `stale_dispatch` field from `tw_get_state`: `stale_dispatch.role` IS the role
   in flight and the signal is your trigger. Either path, resume THAT role and
   proceed to step 1.
1. **Ground-truth the working tree.** Before trusting anything the dead role claimed (its last
   `pending_notes`, transcript text, or `tasks.md` checkbox state), verify independently: `git
   status`, `git diff`, `git log -1`, and re-read the specific target files against the claims — did
   the files it said it touched actually change? Did the tests it said it added exist? Treat any
   claim you cannot verify from the tree as **not done**, regardless of transcript confidence.
2. **Restate findings in the resume brief.** The prompt handed to the resumed/re-dispatched role (via
   the subagent-dispatch tool or the `tw_switch_role` fallback) MUST explicitly state what step 1
   found: which claimed changes are verified present, which are verified absent, and which task(s)
   therefore remain open. Do not let the resumed role re-derive this from a stale transcript — hand
   it the ground-truth summary directly so it resumes from reality, not from the dead role's last
   (possibly false) claim.
3. **Re-assert dispatch-time overrides.** Read the `dispatch_pins` field
   (via `tw_get_state`, handoff schema v8) for an entry naming the role being resumed. If present,
   pass that SAME `model` override on the resume call to the subagent-dispatch tool — do not fall back to frontmatter
   default just because the crash lost session memory; the pin lives in the validated handoff field,
   not in your context (do NOT grep `pending_notes` — legacy `dispatch_pins:` note lines are inert).
   Passing the override is all the coordinator can do here — it has no channel to confirm which model
   actually served the resumed turn. After the resumed role replies, run Subagent Reply Watermark
   Validation as usual, checking the tier against the pin as that section's `dispatch_pins` rule requires, not
   the frontmatter default.

