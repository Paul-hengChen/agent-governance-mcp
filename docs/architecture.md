# Architecture

How the three layers fit together, what gates a state write, and how the routing chain is enforced.

---

## Three layers, one server

```
┌── Layer 1: Prompts ────────────────────────────────────────┐
│  Before any prompt: a client that connects over stdio in   │
│  a workspace with .current/ is sent the introduction       │
│  (content/server-introduction.md; it holds no rules)       │
│                                                            │
│  prompts/build.ts composes the text anew on every call:    │
│    content/const-*.md (15 ordered fragments)               │
│  + content/skill-<role>.md                                 │
│    (coordinator: content/coord-01..07-*.md fragments)      │
│  + your role guide, when roleGuides names one              │
│  + .current/<lane>/handoff.md state                        │
│  (Fragment selection per dispatch mode via manifest)       │
│                                                            │
│  11 registered prompts (tools/registry.ts):                │
│    teamwork, teamwork-lite, pm, architect, sr-engineer,    │
│    code-reviewer, qa-engineer, integrator, spec-workshop,  │
│    conductor and ticket-reviewer                           │
├── Layer 2: Tools (13 tw_* MCP tools) ──────────────────────┤
│  tw_get_state           tw_update_state                    │
│  tw_get_next_task       tw_add_task                        │
│  tw_complete_task       tw_rollback_task                   │
│  tw_void_task           tw_sync                            │
│  tw_detect_drift        tw_switch_role                     │
│  tw_index_prd           tw_clear_prd_chunks                │
│  tw_gate_stats                                             │
│                                                            │
│  The tools are the only route the server checks            │
│  (zod-validated args). A direct edit of handoff/tasks      │
│  files is not stopped; tw_detect_drift reports it later.   │
├── Layer 3: Guards ─────────────────────────────────────────┤
│  guards/session.ts    — pre-flight read snapshot           │
│                       + mtime freshness check              │
│  guards/file-lock.ts  — O_EXCL cross-process lock          │
│                       + stale-PID detection                │
│  (atomic tmp+rename publish: tools/handoff-write.ts,       │
│   tools/tasks-file.ts)                                     │
│  gates/               — 12 gate predicate modules,         │
│                         registry.ts and pipeline.ts:       │
│                         the 15-step gate pipeline below    │
└────────────────────────────────────────────────────────────┘
```

`<lane>` comes from the checked-out branch: `feat/<id>` or `feat/<id>-…` gives the ticket id `<id>` in lower case, anything else gives `_primary` (`tools/lane-paths.ts`). A lane is a linked git worktree that `agc feature start` creates for a ticket, with its own state, so several tickets can be built at once; its rules are in [docs/lane-protocol.md](lane-protocol.md).

---

## Per-write pipeline

Every `tw_update_state` call runs this **before** `.current/<lane>/handoff.md` (or the SQLite row) is touched. A rejection writes no state and returns text that starts with `⛔ <CODE>`, so the AI can self-correct or escalate. What follows the code depends on the gate's envelope (`GateEnvelope` in `gates/registry.ts`): a transition rejection carries a JSON object `{ error, attempted, allowed, hint }`; an orchestrator gate carries that gate's own JSON envelope; a plain-text gate carries a text message. The pre-flight check returns `⛔ BLOCKED` (no `tw_get_state` yet), and the freshness check in the storage write returns `⛔ STATE DRIFT` (state changed since the read). A tool call that ends in a thrown error, as these two checks do, is answered with the message of the error and nothing else; the server writes the name of the tool and the stack of the error to its standard error.

One guard runs first (G1, the pre-flight check), then the **15-step gate pipeline** (`UPDATE_STATE_GATE_PIPELINE`, `tools/handoff-orchestrator.ts`; the drawing names the file of each step's predicate, and steps 6 and 7 check in the pipeline itself), then round accounting, then the storage write. In file mode the write takes the file lock, checks freshness and publishes atomically (`tools/handoff-write.ts`); in SQLite mode it checks the `SNAPSHOT_KEY` token and writes the row in a transaction (`tools/storage-sqlite.ts`). Each step is one entry in the array — the order below is the execution order, and it is load-bearing (see `test/e35-pipeline-order.test.mjs`).

```
caller: tw_update_state({ agent_id, status, completed_tasks, qa_review?, ... })
                                          │
                                          ▼
┌─────────────────────────────────────────────────────────────────┐
│ GUARD (pre-pipeline)                                            │
├─────────────────────────────────────────────────────────────────┤
│ G1 Pre-Flight Check (guards/session.ts)                         │
│    hasReadState(workspace)? ─ no → ⛔ BLOCKED                   │
╞═════════════════════════════════════════════════════════════════╡
│ UPDATE_STATE_GATE_PIPELINE — 15 steps, in order                 │
├─────────────────────────────────────────────────────────────────┤
│  1 TRANSITION_VALIDATION          (tools/transitions.ts)        │
│      (prev_agent, prev_status) → (next_agent, next_status) must │
│      be in ALLOWED_TRANSITIONS, or be a same-agent self-loop    │
│      (In_Progress or Blocked) or the Amend-Resume edge. Also    │
│      applies the cap overrides:                                 │
│        review_round ≥ 4 (REVIEW_ROUND_CAP): matrix collapses    │
│          to (pm,In_Progress)                                    │
│        sr_return_count ≥ 2 (SR_RETURN_CAP): sr→qa return → pm   │
│        hop_count ≥ 14 (HOP_CAP_EXCEEDED): role change → pm      │
│  2 FEATURE_LEASE                  (gates/feature-lease.ts)      │
│  3 CUT_APPROVAL_REQUIRED          (gates/cut-approval.ts)       │
│      + a scope decision when the design file is armed           │
│  4 EXTERNAL_REFS_UNRESOLVED       (gates/external-refs.ts)      │
│  5 REPRO_MANIFEST_MISSING         (gates/expected-red.ts)       │
│  6 REVIEW_VERDICT_STATUS_MISMATCH                               │
│  7 NON_JUDGE_COMPLETED_TASKS_REJECTED                           │
│  8 QA_REVIEW_RECORD               (gates/qa-review.ts)          │
│  9 QA_COMPLETION_EVIDENCE_MISSING (gates/qa-review.ts)          │
│ 10 PASS_TASKS_INCOMPLETE          (gates/open-tasks.ts)         │
│ 11 PASS_MISSING_EVIDENCE          (gates/qa-review.ts)          │
│      file mode: for each completed task, the last verdict in    │
│      qa_reports/review_<id>.md, or in a report whose covers:    │
│      line names it, must be PASS                                │
│      SQLite mode: one PASS `reports` row per completed task     │
│      Evidence schema v4 (file mode, code-reviewer PASS) adds    │
│      field rules inside steps 6, 11, 13 and 14: qa_suite_result │
│      exit_code + failed (11); no still_red row in               │
│      expected_red_diff, and a clean run or every failure in     │
│      expected_red_diff.red_off_manifest, which must be empty    │
│      when dispatch_mode is bugfix (6); expected_red_diff        │
│      counting the manifest (13); ac_execution_log when armed    │
│      (14). Step 8 writes the judge report from these fields.    │
│ 12 PASS_VISUAL_SUBGATES           (gates/visual.ts)             │
│ 13 PASS_EXPECTED_RED_DIFF         (gates/expected-red.ts)       │
│ 14 PASS_AC_EXECUTION_LOG          (gates/ac-execution.ts)       │
│ 15 MISSING_REVIEW_EVIDENCE        (gates/code-review.ts)        │
╞═════════════════════════════════════════════════════════════════╡
│ POST-PIPELINE                                                   │
├─────────────────────────────────────────────────────────────────┤
│ P1 Round accounting (computeNewRound)                           │
│      (code-reviewer, FAIL) → review_round + 1                   │
│      (code-reviewer, PASS) | (pm, In_Progress) → review_round 0 │
│      sr_return_count: sr→qa return + 1; (pm, In_Progress) → 0   │
│      hop_count + 1 on every role change (feature change → 0)    │
│      else → unchanged                                           │
├─────────────────────────────────────────────────────────────────┤
│ P2 Storage Write                                                │
│      file mode (tools/handoff-write.ts):                        │
│        file lock (guards/file-lock.ts): O_EXCL                  │
│          .current/<lane>/.handoff.lock + stale-PID detection    │
│        freshness: current mtime == snapshot mtime?              │
│        tmp file + fs.renameSync → refreshSnapshotFor            │
│      SQLite mode (tools/storage-sqlite.ts):                     │
│        freshness: SNAPSHOT_KEY token unchanged?                 │
│        row written in one transaction                           │
│      drift → ⛔ STATE DRIFT (caller must re-read)               │
│      next same-session write won't self-trip freshness check    │
└─────────────────────────────────────────────────────────────────┘
                                          │
                                          ▼
                                  handoff state updated
```

Gate metadata (error code, producer, envelope, trigger edge, arm condition, clearing artifact, hint) is declared once per gate in `gates/registry.ts` — 27 entries: the 26 codes of the pipeline steps plus `DISPATCH_PIN_TIER_REJECTED`, which rejects a call at the tool boundary, before the pipeline. `tw_gate_stats` aggregates fire counts per gate from the telemetry sidecar.

---

## What the server does with the fields of `tw_update_state`

The tool's schema tells a caller how to fill a field: who writes it, its shape and limits, and which code rejects a wrong value. What the server does with a field afterwards, where it is kept and what it replaced:

- **`qa_suite_result`** — `{passed, total, failed?, exit_code?, command?}`, integers with 0 ≤ passed ≤ total, total ≥ 1, failed ≥ 0, exit_code 0-255. When the server records the judge report (`agent_id` code-reviewer, `status` PASS or FAIL, with `qa_review` or, in file mode, any of `qa_suite_result.exit_code`, `qa_suite_result.failed`, `expected_red_diff`, `ac_execution_log`), it writes one fixed line at the head of the new section — `suite-result: <passed>/<total> passed, <failed> failed, exit code <exit_code> (server-recorded from qa_suite_result)`, or `…; command: <command>)` when `command` is given; the failed and exit-code parts only when given — followed by the `qa_review` text (file mode: `qa_reports/review_<id>.md`; SQLite: each `reports` row's notes, where `failed` and `exit_code` are not recorded).
- **`expected_red_diff`** — `"skipped-no-manifest"`, or `{manifest_entries, still_red: [{test, disposition}], red_off_manifest: [{test, disposition}]}`; test ≤ 500, disposition ≤ 200 characters, each list ≤ 200 rows. File mode: the server writes it as the `## Expected-Red Diff` section of each id's judge report, after the `qa_review` text.
- **`ac_execution_log`** — one `{scenario_id, ran, outcome, result}` per entry; `result` is pass, fail or manual; scenario_id ≤ 64, ran ≤ 300, outcome ≤ 200 characters; ≤ 200 entries. File mode: the server writes each entry as `- <scenario_id> — <ran> — <outcome> — <result>` under `## AC Execution Log` in each id's judge report, after the `qa_review` text, and the per-scenario check reads that section.
- **`review_task_ids`** — the target(s) the `qa_review` evidence auto-record stamps (file mode: `qa_reports/review_<id>.md`; SQLite: `reports` rows). The server never falls back to "every open task". Never persisted.
- **`external_refs`** — `state` is one of fetched, indexed, user-confirmed-ignorable, unresolved. Feature-scoped: dropped on `active_feature` change.
- **`next_role`** — enum-validated metadata, never carried forward across writes that omit it. Replaces the legacy `next_role: <role>` line in `pending_notes` (handoff schema v7).
- **`resume_of`** — replaces the legacy `resume_of: <role>` line in `pending_notes` (handoff schema v7).
- **`review_verdict`** — replaces the legacy `review: APPROVED|CHANGES_REQUESTED` line in `pending_notes` (handoff schema v7).
- **`dispatch_pins`** — unknown keys are rejected; the four tier names are `opus`, `sonnet`, `haiku`, `fable`. A tier name always resolves to the latest model of that tier; a fully-qualified or dated model id is not accepted. A value outside the four is rejected at the tool boundary (before any gate), and the rejection names the role and the received value; an on-disk pin outside the four (written before this rule or by hand) is reported by `tw_get_state` as `dispatch_pins_advisory`, not rejected on read. Not re-armed on PM re-entry. The map itself gates no transition and is persisted in file mode only. Replaces the legacy `dispatch_pins: <role>=<model>` convention in `pending_notes` (handoff schema v8).
- **`dispatch_mode`** — handoff schema v11.
- **`cut_approved_source`** — handoff schema v14. Client-settable. A malformed value (missing prefix, empty feature name) is dropped at parse time, never rejected at the boundary. Feature-scoped like `dispatch_mode`: dropped on `active_feature` change, not re-armed on PM re-entry. Absence means non-inherited, the safe direction.
- **`dispatch_mechanism`**, **`dispatch_mechanism_tier`** — handoff schema v15. Never carried forward. The tier is not validated against a model vocabulary; beside `dispatch_mechanism` it makes a pin-vs-actual mismatch against `dispatch_pins` visible in the record.
- **`lease_override`** — the trust mechanics of `cut_approved` (Constitution §3.1), but usable on any edge, not build-entry-pinned. The rejection of an override without its note names the missing note in its hint. Never persisted, never carried forward: a later write omitting it is evaluated by the normal lease predicate. Ignored in SQLite/HTTP mode.

---

## Routing chain

```
USER → coordinator
         ├─ "design source detected (Figma / 設計稿)"  → pm (ticket's design file), else stop: spec-workshop first
         ├─ "plan / spec / create tasks"              → pm
         ├─ "design / architecture / contract"        → pm (pm decides on architect)
         ├─ "implement / fix / refactor"              → pm → qa-engineer → sr-engineer
         ├─ "review / verify / rollback"              → code-reviewer
         ├─ "test / write tests"                      → qa-engineer
         └─ "Q&A / research / 1-file edit / status check" → direct reply

specialist chain (full mode):
  pm → architect? → qa-engineer → sr-engineer → code-reviewer → PASS

roles outside the chain (registered prompts, not agent_ids):
  spec-workshop    — turns an idea into ticket files with the human; also
                     loaded by tw_switch_role as a subagent for an agent ruling
                     in unattended mode (docs/unattended-mode.md)
  integrator       — splits approved tickets into lanes, merges them
  conductor        — opens a fresh integrator window per wave
  ticket-reviewer  — challenges spec-workshop's ticket files before the
                     human approves; also loaded by tw_switch_role

lite mode (/teamwork-lite):
  single-shot direct execution; server-read-only (no agent_id in the chain).
```

Auto-routing in full mode: after each role's handoff, the coordinator dispatches the role named in the `next_role` field (a subagent; on a host that cannot open one, `tw_switch_role(<next_role>)`, except that the review then waits for a new session). It yields to the human on `Blocked`, on `PASS`, when the `next_role` field is absent, when `hop_count` reaches the `hop` cap (14 per feature), and before the build until the human has approved the cut (unless an auto-approval tier that the workspace switched on covers it) and every external reference is resolved. A held feature lease, a token budget that is 80% spent and a review that no independent judge can take stop it too; the full list is *Escalation Routes* in `content/coord-03-core-fallback.md`. Opt-out via `AGC_AUTO_ROUTE=0`.

---

## ALLOWED_TRANSITIONS Matrix

A mirror of `ALLOWED_TRANSITIONS` in `tools/transitions.ts`, which is the authoritative source; `npm run check:transitions-sync` (run at `postbuild`) compares this table with the compiled `dist/tools/transitions.js` and fails the build on any difference. Key: `(prev_agent, prev_status)` → the set of allowed `(new_agent, new_status)`. `null` is a fresh workspace.

| prev_agent | prev_status | allowed new (agent, status) |
|---|---|---|
| null | null | (pm, In_Progress), (pm, Blocked) |
| design-auditor | In_Progress | (pm, In_Progress) |
| design-auditor | Blocked | (pm, In_Progress) |
| pm | In_Progress | (architect, In_Progress), (pm, Blocked), (pm, In_Progress), (qa-engineer, In_Progress) |
| pm | Blocked | (pm, In_Progress), (pm, Blocked) |
| architect | In_Progress | (architect, Blocked), (pm, In_Progress), (qa-engineer, In_Progress) |
| architect | Blocked | (pm, In_Progress), (architect, In_Progress) |
| sr-engineer | In_Progress | (code-reviewer, In_Progress), (sr-engineer, Blocked), (pm, In_Progress), (qa-engineer, In_Progress) |
| sr-engineer | Blocked | (sr-engineer, In_Progress), (pm, In_Progress) |
| code-reviewer | In_Progress | (code-reviewer, FAIL), (code-reviewer, Blocked), (code-reviewer, PASS) |
| code-reviewer | FAIL | (sr-engineer, In_Progress), (pm, In_Progress), (qa-engineer, In_Progress) |
| code-reviewer | Blocked | (code-reviewer, In_Progress), (pm, In_Progress) |
| code-reviewer | PASS | (pm, In_Progress) |
| qa-engineer | In_Progress | (qa-engineer, Blocked), (sr-engineer, In_Progress) |
| qa-engineer | Blocked | (sr-engineer, In_Progress), (qa-engineer, In_Progress), (pm, In_Progress) |
| qa-engineer | FAIL | (sr-engineer, In_Progress), (pm, In_Progress) |
| qa-engineer | PASS | (pm, In_Progress) |
| release-engineer | In_Progress | (pm, In_Progress) |
| release-engineer | Blocked | (pm, In_Progress) |
| release-engineer | PASS | (pm, In_Progress) |

The table has 20 keys. Three groups are exit keys only, kept so a handoff written before 6.0.0 can still leave them: `release-engineer` (three keys) and `design-auditor` (two keys) were deleted in 6.0.0, no edge reaches them, each key leads only to `(pm, In_Progress)`, and `agent_id` rejects both names; `qa-engineer:FAIL` and `qa-engineer:PASS` are reached by no edge since E435. researcher was deleted in 6.0.0 with no exit key: a handoff whose last writer is researcher is rejected and must be edited by hand.

## Transition rules beyond the matrix

`validateTransition` in `tools/transitions.ts` checks, in this order: `agent_id` is set and known; the review-round cap; the hop cap; the sr-return cap; the self-loop fast path; the Amend-Resume edge; then the matrix above. The first rule that decides the write wins.

- **Review-round cap**: when `review_round ≥ 4` (`REVIEW_ROUND_CAP`), the only accepted write is `(pm, In_Progress)`; anything else is rejected with `REVIEW_ROUND_EXCEEDED`. pm's `(pm, In_Progress)` write resets `review_round` to 0. There is no qa round and no visual round.
- **Hop cap**: when `hop_count ≥ 14` (`HOP_CAP`) and the write changes role, only `(pm, In_Progress)` is accepted, from any state; anything else is rejected with `HOP_CAP_EXCEEDED`. The pm landing does not reset `hop_count`; only an `active_feature` change does.
- **sr-return cap**: `(sr-engineer, In_Progress) → (qa-engineer, In_Progress)` is the sr-engineer return. When `sr_return_count ≥ 2` (`SR_RETURN_CAP`), the third return is rejected with `SR_RETURN_CAP_EXCEEDED` and only pm may take it. The cap covers that one edge; every other write is evaluated normally. In SQLite/HTTP mode `sr_return_count` is not persisted, so the cap never fires there.
- **Self-loops**: a write by the same agent is accepted without the table lookup for exactly two status pairs, `In_Progress → In_Progress` and `Blocked → Blocked`. `PASS → PASS` and `FAIL → FAIL` are not self-loops, so PASS stays terminal.
- **Amend-Resume edge**: `(pm, In_Progress) → (code-reviewer, In_Progress)` is not a table row. It is accepted only when that write carries `resume_of: "code-reviewer"`; the field applies to that write only and is never carried forward. Without it the write falls through to `TRANSITION_REJECTED`, whose envelope names the edge and the field. `(pm, In_Progress) → (qa-engineer, In_Progress)` is an ordinary table edge.

Every feature runs one chain: pm → (architect) → qa-engineer → sr-engineer → code-reviewer. `qa-engineer:In_Progress` has no edge to code-reviewer, so the tests qa-engineer writes reach code-reviewer through sr-engineer. Five steps the pre-v5 chain allowed are rejected with `TRANSITION_REJECTED` and a step-specific `hint` (`REMOVED_OLD_PATH_STEPS` in `tools/transitions.ts`): `pm → sr-engineer` and `architect → sr-engineer` (the build entry is qa-engineer), `code-reviewer:In_Progress → qa-engineer` (code-reviewer closes the feature), and any write of `(qa-engineer, PASS)` or `(qa-engineer, FAIL)` (code-reviewer is the judge; a call to `tw_update_state` with a qa-engineer PASS is refused earlier, at the tool boundary, see *Judge rule*).

## Judge rule

code-reviewer is the judge on every feature (`JUDGE_ROLE = "code-reviewer"` in `tools/transitions.ts`).

- **PASS**: only `agent_id: "code-reviewer"` may write `status: "PASS"`, from `code-reviewer:In_Progress`. Any other role's PASS is rejected at the tool boundary (`status="PASS" requires agent_id="code-reviewer"`); a qa-engineer PASS gets a message that adds that qa-engineer writes tests and never writes PASS. `review_verdict: "APPROVED"` is consistent with a code-reviewer PASS.
- **completed_tasks**: only code-reviewer may grow it. A non-empty `completed_tasks` from any other role, qa-engineer included, is rejected with `NON_JUDGE_COMPLETED_TASKS_REJECTED`. A code-reviewer FAIL with `review_task_ids` removes those ids from `completed_tasks`.
- **tw_complete_task**: reserved for code-reviewer (`requireJudge` in `tools/transitions.ts`); any other caller is blocked.
- **Evidence**: the judge's PASS or FAIL `qa_review` is recorded to `qa_reports/review_<id>.md` (file mode) or `reports` rows (SQLite). On a PASS, the `PASS_MISSING_EVIDENCE` step requires for every id in `completed_tasks` that the last verdict in that file, or in another report whose `covers:` line names the id, is PASS; otherwise it rejects the write with `MISSING_EVIDENCE`. In SQLite mode one PASS row per id is enough. Report sections signed by qa-engineer before E435 still count (`REPORT_SIGNERS` in `tools/evidence-file.ts`).

---

## Entry points & model routing

Two **independent** axes decide (a) who runs the coordinator and (b) whether each role hop switches model. Don't conflate them — slash-vs-`@` is *not* the same as single-model-vs-routing.

```
                          entry point (two commands)
                                │
        ┌───────────────────────┴───────────────────────┐
        │                                                 │
   /teamwork (slash)                              @teamwork (mention)
   MCP prompt loaded                              spawn subagent
        │                                                 │
        ▼                                                 ▼
 ┌───────────────────┐                          ┌───────────────────────┐
 │ COORDINATOR brain │                          │ COORDINATOR brain     │
 │ = your session    │                          │ = Sonnet subagent     │
 │   model (e.g Opus)│                          │   (pinned sonnet)     │
 │ same context      │                          │ fresh, isolated ctx   │
 │ — @coordinator    │                          │ — @teamwork (sonnet)  │
 └────────┬──────────┘                          └──────────┬────────────┘
          │                                                │
          └──────────────────┬─────────────────────────────┘
                             │
                  downstream is identical ↓
                             │
              tw_get_state → tw_detect_drift
                             │
                    coordinator SOP triage
                             │
                  on each role hop, pick one:
                             │
            ┌────────────────┴─────────────────┐
            │                                   │
   ① Task dispatch (preferred)        ② tw_switch_role (fallback)
   host can open subagents            host cannot open any
            │                                   │
   role spawned as subagent           role switched in same ctx
   each tier-pinned model             no model switch
   pm(sonnet) architect(opus)         one model runs the chain
   sr-engineer(opus) qa(opus)…        review: in a new session
            │                                   │
   ← this is "model-routing"          ← this is "single model"
            │                                   │
            └────────────────┬─────────────────┘
                             │
              same ALLOWED_TRANSITIONS chain throughout
              (tools/transitions.ts, server-enforced)
                             │
                          PASS / done
```

### Axis 1 — entry point (who is the coordinator)

| Start | Coordinator runs on | Context | Watermark |
|---|---|---|---|
| `/teamwork` (slash → MCP prompt) | your current session model (e.g. Opus) | same context, inline | `— @coordinator` |
| `@teamwork` (subagent mention) | pinned Sonnet (`templates/claude-code-agents/teamwork.md` → `model: sonnet`) | fresh, isolated — you get only the final reply | `— @teamwork (sonnet)` |
| `/teamwork-lite` / `@lite` | session model / pinned Haiku | lite — single-shot, no chain, server-read-only | `— @lite` / `— @lite (haiku)` |

Both `/teamwork` and `@teamwork` then run the **same** coordinator SOP, the same `tw_get_state → tw_detect_drift` pre-flight, and the same `ALLOWED_TRANSITIONS` chain. The only difference is which model hosts the coordinator brain and whether it shares your context.

### Axis 2 — role-hop dispatch (does the model switch)

When the coordinator hands off to the next role it picks one of two mechanisms — auto-selected, not configured:

1. **Task subagent dispatch** (preferred) — `Task(subagent_type="<role>")` spawns the role in a fresh context on **its own tier-pinned model**: the handoff's `dispatch_pins` entry for the role when there is one, else the `~/.claude/agents/<role>.md` frontmatter. When that subagent is not registered, a new general-purpose subagent runs the role instead: it loads the same role SOP, on the pinned model or, without a pin, the model the shipped template names. This *is* "auto model-routing": pm on Sonnet, sr-engineer on Opus, etc.
2. **`tw_switch_role` fallback** — same context, **no model switch**; the tool returns the constitution and the role's SOP, and one model runs the chain up to the review. The conversation that built the change never reviews it: the work stops at sr-engineer's hand-off, and the human opens a new session for `code-reviewer`.

Task dispatch changes which model runs the role, not the routing chain itself.

Because the axes are orthogonal, `/teamwork` **also** does model-routing when Task dispatch is available — the single-model path is specifically the `tw_switch_role` fallback, independent of how you started.

**Detection happens at run time, not from a list of clients.** The coordinator falls back to `tw_switch_role` only when the host has no subagent tool or the dispatch call returns a tool error. A role subagent that is not registered is not a reason to fall back: a general-purpose one takes the step. A client that adds a subagent mechanism later gets the first path without a code change here.

### Registering the role subagents (optional)

```bash
mkdir -p ~/.claude/agents
cp -r path/to/agent-governance-mcp/templates/claude-code-agents/*.md ~/.claude/agents/
```

10 templates ship pre-pinned: `pm` and `teamwork` on `sonnet`, `lite` on `haiku`, the rest on `opus`. After install:

- **`@teamwork <task>`** — Sonnet coordinator in a fresh context; dispatches each downstream role at its own tier.
- **`@lite <task>`** — Haiku solo-doer for single-file / doc / Q&A work.
- **`@pm` / `@sr-engineer` / `@qa-engineer` / `@code-reviewer` / …** — invoke one role directly, each at its tier.

Each template carries only `name` + `model` + `description` frontmatter; the SOP body loads at runtime (`tw_switch_role` / Read), so **re-copy after upgrading templates**. The README's *Install* section carries the same copy step.

A role served as agc's core SOP plus your role guide (named by `roleGuides` in `.current/.config.json`; today `pm`, `architect`, `sr-engineer`, `qa-engineer` and `code-reviewer`) gets the core SOP only through `tw_switch_role`, which the templates and every coordinator dispatch brief tell the subagent to call. If you edit a template to carry a role guide of its own, that guide takes precedence over the `roleGuides` one, and the core SOP still wins over both. Do not list the `roleGuides` skill in the template's `skills:`: agc already serves it. See [Upgrading to 6.0.0](install.md#upgrading-to-600) for the host-loading costs.

---

## Round counters

Three counters brake a feature. Each is computed server-side on every accepted write (`tools/transitions.ts`):

| Counter | Cap | Increments on | Resets on | At the cap |
|---|---|---|---|---|
| `review_round` | 4 (`REVIEW_ROUND_CAP`) | `(code-reviewer, FAIL)` (`CHANGES_REQUESTED`) | `(code-reviewer, PASS)` or `(pm, In_Progress)` | only `(pm, In_Progress)` is accepted |
| `hop_count` | 14 (`HOP_CAP`) | every role change (a write whose `agent_id` differs from the previous one) | feature change only (not on pm re-entry) | a role change goes only to pm (`HOP_CAP_EXCEEDED`) |
| `sr_return_count` | 2 (`SR_RETURN_CAP`) | `sr-engineer:In_Progress → qa-engineer:In_Progress` | `(pm, In_Progress)`, feature change | the third return is rejected (`SR_RETURN_CAP_EXCEEDED`); only pm may take it |

code-reviewer is the judge, and there is no qa round (E435) and no visual round (E591): qa-engineer writes the tests and never writes PASS or FAIL.

One cumulative total, `review_rounds_total`, ticks with the FAIL branch of `review_round` but resets only when `active_feature` changes; it feeds the metrics record written at the judge's PASS (`tools/metrics.ts`). In file mode all counters are persisted in `handoff.md`. The SQLite row holds `review_round` and `hop_count` (its `visual_round` and `qa_round` columns are kept, unread); `sr_return_count` and the total are file-mode only, so the SQLite mode does not enforce the `sr_return` cap.

---

## RAG Lifecycle (SQLite mode only)

The server manages PRD-to-RAG indexing and garbage collection automatically:

- **Lazy auto-reindex**: When any specialist role prompt activates, `appendSpecContext` checks the PRD's mtime against the stored invalidation key. If stale or missing, it reindexes inline. The `teamwork` and `teamwork-lite` prompts are skipped (`RAG_SKIP_ROLES`). Concurrent reindexes are coalesced through the in-flight registry in `tools/rag-coalesce.ts`.
- **Auto-discover**: If `state.prd_path` is unset, the server probes `PRD.md` → `docs/PRD.md` → `specs/PRD.md`. Graceful no-op if none found.
- **PASS cleanup**: When `tw_update_state(status=PASS)` succeeds, all `prd_chunks` rows for that workspace are deleted. In-flight reindexing is awaited first to prevent INSERT-after-DELETE races.
- **Tombstone sweep**: On first RAG operation per process, workspaces whose directories no longer exist on disk have their chunks purged.
- **Manual escape hatch**: `tw_clear_prd_chunks(workspace_path)` for ops.

---

## Schema versioning

All four persisted artifacts carry a `schema_version` and are upgraded without a manual step. The three file kinds are migrated when they are read; the SQLite database is migrated when the storage is built at server start:

| Artifact | Where the version lives |
|---|---|
| `handoff.md` | YAML frontmatter `schema_version:` |
| `tasks.md` | Sentinel comment line |
| SQLite | `schema_meta` table, row `kind='sqlite'` |
| `.config.json` | Top-level `schema_version` field |

Migration runners live under `schema/migrations-*.ts`, keyed `from → to`. An artifact whose on-disk version is greater than the server's is refused on read, and `tw_detect_drift` reports it (`Schema version skew: … Workspace was written by a newer server`); an older artifact is not reported, because the read upgrades it.

Authoring a new schema version: see [docs/schema-versions.md](schema-versions.md).

---

## File mode vs HTTP/SQLite mode

| | Stdio (file mode) | HTTP (SQLite mode) |
|---|---|---|
| State location | `.current/<lane>/handoff.md` + `tasks.md` per workspace | SQLite DB (single file) |
| Concurrency | `O_EXCL` lock + mtime check | SQLite transaction + SNAPSHOT_KEY token |
| Multi-machine | No (local fs only) | Yes (one DB shared, one server process per client session) |
| Native deps | None | `better-sqlite3` (npm downloads a prebuilt binary; Python + C++ toolchain only where none exists) |
| Gates | All 27 | Ten of the 27 never fire, four check less (see below) |
| RAG / PRD chunking | Disabled | Enabled |
| Auth | N/A (stdio) | `TW_AUTH_TOKEN` Bearer + `TW_ALLOWED_ORIGINS` |

In SQLite mode the gates differ from file mode:

- **Ten never fire.** Nine run in file mode only: `CUT_APPROVAL_REQUIRED` (with its scope decision), `EXTERNAL_REFS_UNRESOLVED`, `REPRO_MANIFEST_MISSING`, `NON_REVIEWER_VERDICT_REJECTED`, `QA_COMPLETION_EVIDENCE_MISSING`, `PASS_TASKS_INCOMPLETE`, `EXPECTED_RED_DIFF_MISSING`, `AC_EXECUTION_LOG_MISSING` and `MISSING_REVIEW_EVIDENCE`. The tenth, `SR_RETURN_CAP_EXCEEDED`, needs a count that the SQLite row does not hold.
- **Four check less.** `MISSING_EVIDENCE` accepts one PASS row per completed task, even when a later verdict is FAIL, and does not ask for `qa_suite_result`. `REVIEW_VERDICT_STATUS_MISMATCH` compares the verdict with the status, but does not look at the test run. `QA_REVIEW_TARGET_REQUIRED` asks for task ids only when the write carries `qa_review`. `VISUAL_REPORT_INCOMPLETE` does not check that `## Allowed Differences` names every accepted surface.
- **Seven need the workspace on the server's disk.** The visual gates (the `VISUAL_*` codes and `PIXEL_GATE_ATTESTATION_MISSING`) read `design/<feature>.md` and `qa_reports/` there. When the server runs on another machine that does not have these files, they never fire.
- **One is stricter.** `FEATURE_LEASE_HELD` ignores `lease_override`.

Switch by passing `--port <n> [--db <path>]` to the server binary. See [docs/http-mode.md](http-mode.md).

---

## Source layout

What each source file does. `CLAUDE.md` keeps one line for each directory.

```
index.ts                  MCP server entry: iterates the registries, resolves the
                          workspace path, picks stdio or HTTP transport
tools/registry.ts         TOOL_REGISTRY + PROMPT_REGISTRY — ADD NEW TOOLS HERE
tools/handoff-orchestrator.ts  tw_update_state / tw_get_state + the 15-step
                          UPDATE_STATE_GATE_PIPELINE (the write path)
tools/handoff.ts          barrel: re-exports handoff types, parsing and writing
tools/handoff-parse.ts    handoff YAML/markdown parsing (uses js-yaml)
tools/handoff-write.ts    handoff serialize + atomic publish (writeHandoffState)
tools/handoff-types.ts    HandoffState shape
tools/tasks.ts            thin delegator — routes task ops through getActiveStorage()
tools/tasks-file.ts       file-based task operations (markdown checkbox parsing)
tools/tasks-lane-migrate.ts  root tasks.md -> lane-local .current/<lane>/tasks.md migration
tools/sync.ts             tw_sync — ledger -> task list reconcile
tools/drift.ts            tw_detect_drift: handoff vs tasks comparison + drift compression
tools/evidence-lookup.ts  archive-aware QA-evidence lookup for drift.ts
tools/role.ts             tw_switch_role — returns the constitution and the role's SOP
tools/skill-frontmatter.ts  parses recommended_model out of role SOP frontmatter
tools/storage.ts          HandoffStorage interface + getActiveStorage()/setActiveStorage()
tools/storage-sqlite.ts   SQLite implementation of HandoffStorage (HTTP mode)
tools/config.ts           .current/.config.json loader (taskPattern, taskPaths, ...)
tools/transitions.ts      ALLOWED_TRANSITIONS + caps (REVIEW_ROUND_CAP=4,
                          HOP_CAP=14, SR_RETURN_CAP=2)
tools/exemptions.ts       loads .current/exemptions.json, the build-gate exemption manifest
tools/evidence-file.ts    judge-report resolver + parsers; gates/qa-review.ts writes and checks file-mode evidence
tools/stale-notify.ts     stale in-flight dispatch advisory
tools/telemetry.ts        gate-fire telemetry sidecar writer
tools/metrics.ts          metrics record writer: one per feature and version, at the judge's PASS (file mode)
tools/gate-stats.ts       tw_gate_stats — telemetry/metrics sidecar aggregation
tools/usage-accounting.ts .current/<lane>/usage.jsonl token sidecar reader and writer
tools/dispatch-log.ts     append-only per-hop dispatch-mechanism sidecar
tools/rag.ts              PRD chunking + embeddings (SQLite mode)
tools/rag-coalesce.ts     shared registry of the PRD indexing runs in flight
tools/lane-paths.ts       sole owner of the lane-scoped .current/<lane>/ filenames
tools/lane-registry.ts    read-only lane registry from `git worktree list`
tools/lane-status.ts      integrator lane observability + roll-up (scripts/lane-status.mjs)
tools/lane-migrate.ts     flat -> lane-scoped .current/ layout migration
tools/lane-ticket-allocation.ts  collision-free backlog ids for lane findings
                          (<LANE>-NEW-n in .current/<lane>/pending-tickets.md)
tools/lane-launch.ts      lane launcher core: waves, parallel limit, terminal
                          windows, usage-limit pauses (scripts/lane-launch.mjs)
tools/window-tmux.ts      window driver on tmux: one session for each window, on a tmux server of agc's own
tools/conductor.ts        conductor window script core (scripts/conductor.mjs)
tools/conductor-events.ts the conductor's event file: one line for each notice (config key conductorEvents)
tools/unattended.ts       unattended mode: the human's list, the ruling count, the stored replies
                          (list, cap, answer, reply and take-answers of scripts/conductor.mjs)
tools/fanout-*.ts         fan-out manifest parse / render / ownership + cut checks
                          and the wave handoff section (scripts/fanout.mjs)
tools/feature-rollup.ts   feature-level cost roll-up across lane worktrees (reporting only)
tools/join-precondition.ts  join-ticket build-entry self-check (not a pipeline gate)
tools/merge-invariants.ts post-merge ledger/sidecar preservation check (scripts/merge-invariants.mjs)
tools/ticket-file.ts      ticket-file parser + checker core (scripts/check-tickets.mjs)
tools/pr-host.ts          pull-request host resolver (agc pr-host)
tools/trial.ts            agc trial core: scratch copy of a commit, edits, run, remove
tools/hygiene-scan.ts     information-hygiene scan, an advisory of `agc check`
tools/comment-*.ts        scan for added comments, an advisory of `agc check`: scanner,
                          per-language lexers, shared types
gates/registry.ts         GATE_REGISTRY — one GateDefinition per gate (error code, producer, trigger edge, hint, ...)
gates/pipeline.ts         runUpdateStatePipeline() step runner
gates/*.ts                one module per gate predicate
schema/versions.ts        schema_version constants + migration registries
schema/migrations-*.ts    handoff / tasks / sqlite / config migration runners
guards/session.ts         per-(process, workspace) snapshot of "agent read state"
guards/file-lock.ts       cross-process O_EXCL lock with stale-PID detection
transport/http.ts         Streamable HTTP transport + auth / origin guard
lib/                      small shared helpers: render-boundary.ts (renderDataBlock(),
                          the one labelled, fenced path for reported data into prompt
                          text), watermark-check.ts, tsconfig-source-dirs.ts
prompts/build.ts          buildPromptForRole() — composeConstitution() + role SOP + state
prompts/role-guide.ts     composeRoleSop() — the role SOP part both render paths serve;
                          core SOP + roleGuides role guide for registered roles
prompts/text-transforms.ts  stripOriginTags / stripRationale passes
prompts/constitution-manifest.ts  ordered CONSTITUTION_SEGMENTS + includeSegment()
prompts/skill-manifest.ts ordered coordinator SOP segments (coord-*.md), host-tagged
prompts/partials-manifest.ts  shared prompt partials (content/partial-*.md)
prompts/install-root.ts   the agc install serving the prompts, filled into SOP text
prompts/coordinator.ts, prompts/coordinator-lite.ts, prompts/<role>.ts
                          build<Role>Prompt() wrappers the server does not call; the name,
                          description and SOP of a served prompt are set in PROMPT_REGISTRY
bin/agc-init.mjs          the `agc` CLI (init, check, pr-host, trial, feature start/finish, ...)
bin/agent-governance-context.mjs  opt-in SessionStart hook helper (emits additionalContext)
bin/agent-governance-usage-hook.mjs  opt-in SubagentStop token-usage sidecar hook
scripts/                  check, fan-out, lane and capture scripts (see CONTRIBUTING.md)
content/const-*.md        the constitution, 15 fragments composed by dispatch mode
content/constitution-rationale.md  non-normative "why" behind §1/§3.1/§3.2/§5/§6/§7
content/coord-*.md        coordinator SOP fragments (there is NO skill-coordinator.md)
content/skill-*.md        role SOPs, one file per role, plus the reviewer-visual sub-skill
content/partial-*.md      shared prompt partials
content/server-introduction.md  what agc is and which prompt fits which stage; sent on connect
templates/agent-adapters/     CLAUDE.md / AGENTS.md / .antigravityrules stubs for `agc init`
templates/claude-code-agents/ model-pinned Claude Code subagent templates
templates/ticket.md       the ticket-file template
specs/                    fan-out manifests; a lane's specs until `agc feature finish` deletes them
docs/                     user-facing docs (install, config, architecture, ...)
docs/backlog.md           the backlog: open and done tickets
docs/tickets/             one ticket file per ticket
docs/discussions/         discussion records: rulings, wave and approval tables
test/                     node --test suites (test/*.test.mjs); test/eval/ = behavioural eval harness
dist/                     compiled output (committed for npx remote usage)
.claude/skills/           this repo's role guides (roleGuides in .current/.config.json) and its own skills
```

---

## What this server does NOT do

- **Cannot force AI to obey the constitution** — only injects it into context. AI can still hallucinate. Gates stop *state writes*, not bad reasoning.
- **Cannot stop direct `fs.write`** — if an AI bypasses MCP and edits `handoff.md` directly, `tw_detect_drift` catches it on the *next* session, not at write time.
- **`agent_id` is self-declared** — gate blocks empty/misspelled ids but cannot stop deliberate impersonation.
- **Stdio mode is local-fs only** — no cross-machine sync without HTTP+SQLite or Git-committed `.current/`.
- **Never writes to git** — no `tw_*` tool commits, branches, pushes or opens a pull request. Some read git: the lane registry runs `git worktree list`, the lane name comes from the checked-out branch, the tasks migration runs `git check-ignore -q`, and in a lane worktree the task ledger lookup also runs `git ls-files --error-unmatch`. The commit / pull-request workflow belongs to the integrator SOP.
