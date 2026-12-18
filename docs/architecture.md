# Architecture

How the three layers fit together, what gates a state write, and how the routing chain is enforced.

---

## Three layers, one server

```
┌── Layer 1: Prompts ────────────────────────────────────────┐
│  prompts/build.ts assembles per-session via composition:   │
│    content/const-*.md (15 ordered fragments)               │
│  + content/skill-<role>.md                                 │
│    (coordinator: content/coord-01..07-*.md fragments)      │
│  + .current/<lane>/handoff.md state                        │
│  (Fragment selection per dispatch mode via manifest)       │
│                                                            │
│  15 registered prompts (tools/registry.ts):                │
│    teamwork, teamwork-lite, pm, architect, researcher,     │
│    design-auditor, sr-engineer, code-reviewer, qa-engineer,│
│    doc-writer, release-engineer, integrator, spec-workshop │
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
│  guards/file-lock.ts  — O_EXCL cross-process lock          │
│                       + mtime freshness check              │
│                       + atomic tmp+rename publish          │
│  gates/ (14 modules)  — the 16-step gate pipeline below    │
└────────────────────────────────────────────────────────────┘
```

---

## Per-write pipeline

Every `tw_update_state` call runs this **before** `.current/<lane>/handoff.md` (or the SQLite row) is touched. A rejection writes no state and returns text that starts with `⛔ <CODE>`, so the AI can self-correct or escalate. What follows the code depends on the gate's envelope (`GateEnvelope` in `gates/registry.ts`): a transition rejection carries a JSON object `{ error, attempted, allowed, hint }`; an orchestrator gate carries that gate's own JSON envelope; a plain-text gate carries a text message. The guards return `⛔ BLOCKED` (no `tw_get_state` yet) and `⛔ STATE DRIFT` (state changed since the read).

Three guard steps run first, then the **16-step gate pipeline** (`UPDATE_STATE_GATE_PIPELINE`, `tools/handoff-orchestrator.ts`; step bodies in `gates/`), then round accounting and the atomic publish. Each gate is one entry in the array — the order below is the execution order, and it is load-bearing (see `test/e35-pipeline-order.test.mjs`).

```
caller: tw_update_state({ agent_id, status, completed_tasks, qa_review?, ... })
                                          │
                                          ▼
┌─────────────────────────────────────────────────────────────────┐
│ GUARDS (pre-pipeline)                                           │
├─────────────────────────────────────────────────────────────────┤
│ G1 Pre-Flight Check (guards/session.ts)                         │
│    hasReadState(workspace)? ─ no → ⛔ BLOCKED                    │
├─────────────────────────────────────────────────────────────────┤
│ G2 File Lock (guards/file-lock.ts)                              │
│    O_EXCL .current/<lane>/.handoff.lock + stale-PID detection   │
├─────────────────────────────────────────────────────────────────┤
│ G3 Freshness Check                                              │
│    file mode: current mtime == snapshot mtime?                  │
│    SQLite mode: SNAPSHOT_KEY token unchanged?                   │
│    drift → ⛔ STATE DRIFT (caller must re-read)                  │
╞═════════════════════════════════════════════════════════════════╡
│ UPDATE_STATE_GATE_PIPELINE — 16 steps, in order                 │
├─────────────────────────────────────────────────────────────────┤
│  1 TRANSITION_VALIDATION          (tools/transitions.ts)        │
│      (prev_agent, prev_status) → (next_agent, next_status) must │
│      be in ALLOWED_TRANSITIONS, or qualify for the same-agent   │
│      In_Progress→In_Progress self-loop fast path. Also applies  │
│      the cap overrides:                                         │
│        review_round ≥ 4 (REVIEW_ROUND_CAP): matrix collapses    │
│          to (pm,In_Progress)                                    │
│        sr_return_count ≥ 2 (SR_RETURN_CAP): sr→qa return → pm   │
│        hop_count ≥ 14 (HOP_CAP_EXCEEDED): role change → pm      │
│  2 FEATURE_LEASE                  (gates/feature-lease.ts)      │
│  3 CUT_APPROVAL_REQUIRED          (gates/cut-approval.ts)       │
│      + a scope decision when the design file is armed           │
│  4 EXTERNAL_REFS_UNRESOLVED       (gates/external-refs.ts)      │
│  5 SOURCE_CREDIBILITY_UNVERIFIED                                │
│  6 REPRO_MANIFEST_MISSING                                       │
│  7 REVIEW_VERDICT_STATUS_MISMATCH (gates/code-review.ts)        │
│  8 NON_JUDGE_COMPLETED_TASKS_REJECTED                           │
│  9 QA_REVIEW_RECORD               (gates/qa-review.ts)          │
│ 10 QA_COMPLETION_EVIDENCE_MISSING (gates/evidence-schema.ts)    │
│ 11 PASS_TASKS_INCOMPLETE          (gates/open-tasks.ts)         │
│ 12 PASS_MISSING_EVIDENCE          — qa_reports/review_<id>.md   │
│      must exist per completed task (file mode) or `reports` row │
│      Evidence schema v4 (file mode, code-reviewer PASS) adds    │
│      field rules inside steps 7, 12, 14 and 15: qa_suite_result │
│      exit_code + failed (12), a clean run or every failure in   │
│      expected_red_diff.red_off_manifest (7), expected_red_diff  │
│      counting the manifest (14), ac_execution_log when armed    │
│      (15). Step 9 writes the judge report from these fields.    │
│ 13 PASS_VISUAL_SUBGATES           (gates/visual.ts)             │
│ 14 PASS_EXPECTED_RED_DIFF         (gates/expected-red.ts)       │
│ 15 PASS_AC_EXECUTION_LOG          (gates/ac-execution.ts)       │
│ 16 MISSING_REVIEW_EVIDENCE                                      │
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
│ P2 Atomic Write                                                 │
│      tmp file + fs.renameSync → refreshSnapshotFor              │
│      next same-session write won't self-trip freshness check    │
└─────────────────────────────────────────────────────────────────┘
                                          │
                                          ▼
                                  handoff state updated
```

Gate metadata (error code, owning role, exemptions) is declared once per gate in `gates/registry.ts` — 30 entries covering the pipeline gates plus the read-path and task-tool gates. `tw_gate_stats` aggregates fire counts per gate from the telemetry sidecar.

---

## Routing chain

```
USER → coordinator
         ├─ "research / compare / feasibility"        → researcher
         ├─ "design source detected (Figma / 設計稿)"  → design-auditor → pm
         ├─ "plan / spec / create tasks"              → pm
         ├─ "design / architecture / contract"        → architect
         ├─ "implement / fix / refactor"              → sr-engineer
         ├─ "review / verify / rollback"              → code-reviewer
         ├─ "test / write tests"                      → qa-engineer
         └─ "Q&A / 1-file edit / status check"        → direct reply

specialist chain (full mode):
  researcher? → design-auditor? → pm → architect? → qa-engineer → sr-engineer → code-reviewer → PASS

side-channel roles (post-PASS, manual):
  doc-writer       — updates README / CHANGELOG / docs
  release-engineer — version bump / tag / build / release

prompt-only roles (registered prompts, not agent_ids in the chain):
  spec-workshop    — turns an idea into ticket files with the human
  integrator       — splits approved tickets into lanes, merges them
  conductor        — opens a fresh integrator window per wave
  ticket-reviewer  — challenges spec-workshop's ticket files before the
                     human approves; also loaded by tw_switch_role

lite mode (/teamwork-lite):
  single-shot direct execution; server-read-only (no agent_id in the chain).
```

Auto-routing in full mode: after each role's handoff, the coordinator dispatches the role named in the `next_role` field (a subagent, or `tw_switch_role(<next_role>)` as the fallback). It yields to the human on `Blocked`, on `PASS`, when the `next_role` field is absent, and when `hop_count` reaches the `hop` cap (14 per feature). Opt-out via `AGC_AUTO_ROUTE=0`.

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
 ┌──────────────────┐                          ┌──────────────────────┐
 │ COORDINATOR brain │                          │ COORDINATOR brain     │
 │ = your session    │                          │ = Sonnet subagent     │
 │   model (e.g Opus)│                          │   (pinned sonnet)     │
 │ same context      │                          │ fresh, isolated ctx   │
 │ — @teamwork       │                          │ — @teamwork (sonnet)  │
 └────────┬─────────┘                           └──────────┬───────────┘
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
   host advertises Task tool          host has no Task tool
            │                                   │
   role spawned as subagent           role switched in same ctx
   each tier-pinned model             no model switch
   pm(sonnet) architect(opus)         one model runs the chain
   sr-engineer(opus) qa(opus)…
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
| `/teamwork` (slash → MCP prompt) | your current session model (e.g. Opus) | same context, inline | `— @teamwork` |
| `@teamwork` (subagent mention) | pinned Sonnet (`templates/claude-code-agents/teamwork.md` → `model: sonnet`) | fresh, isolated — you get only the final reply | `— @teamwork (sonnet)` |
| `/teamwork-lite` / `@lite` | session model / pinned Haiku | lite — single-shot, no chain, server-read-only | `— @lite` / `— @lite (haiku)` |

Both `/teamwork` and `@teamwork` then run the **same** coordinator SOP, the same `tw_get_state → tw_detect_drift` pre-flight, and the same `ALLOWED_TRANSITIONS` chain. The only difference is which model hosts the coordinator brain and whether it shares your context.

### Axis 2 — role-hop dispatch (does the model switch)

When the coordinator hands off to the next role it picks one of two mechanisms — auto-selected, not configured:

1. **Task subagent dispatch** (preferred) — `Task(subagent_type="<role>")` spawns the role in a fresh context on **its own tier-pinned model** (`~/.claude/agents/<role>.md` frontmatter). This *is* "auto model-routing": pm on Sonnet, sr-engineer on Opus, etc.
2. **`tw_switch_role` fallback** — same context, **no model switch**; one model runs the whole chain.

Task dispatch changes which model runs the role, not the routing chain itself.

Because the axes are orthogonal, `/teamwork` **also** does model-routing when Task dispatch is available — the single-model path is specifically the `tw_switch_role` fallback, independent of how you started.

**Detection is runtime trial-and-fallback, not a hardcoded client list.** The coordinator attempts the Task dispatch once; on tool-error or unknown-subagent-type it falls back to `tw_switch_role`. So model-routing happens iff **both** hold:

- the host advertises a `Task` tool — Claude Code does; Cursor / Continue / Anti-Gravity / plain MCP clients currently do not — **and**
- the `<role>` subagent is registered (templates copied to `~/.claude/agents/`).

Miss either and the chain degrades gracefully to single-model `tw_switch_role`; behavior is otherwise identical. A client that later adds a subagent mechanism gets model-routing for free — no code change here.

### Registering the role subagents (enables model-routing)

```bash
mkdir -p ~/.claude/agents
cp -r path/to/agent-governance-mcp/templates/claude-code-agents/*.md ~/.claude/agents/
```

13 templates ship pre-pinned: `pm` and `teamwork` on `sonnet`, `doc-writer` and `lite` on `haiku`, the rest on `opus`. After install:

- **`@teamwork <task>`** — Sonnet coordinator in a fresh context; dispatches each downstream role at its own tier.
- **`@lite <task>`** — Haiku solo-doer for single-file / doc / Q&A work.
- **`@pm` / `@sr-engineer` / `@qa-engineer` / `@code-reviewer` / …** — invoke one role directly, each at its tier.

Each template carries only `name` + `model` + `description` frontmatter; the SOP body loads at runtime (`tw_switch_role` / Read), so **re-copy after upgrading templates**. The README's *Install* section carries the same copy step.

A role served as agc's core SOP plus your role guide (named by `roleGuides` in `.current/.config.json`; today `sr-engineer`) gets the core SOP only through `tw_switch_role`, which the templates and every coordinator dispatch brief tell the subagent to call. If you edit a template to carry a role guide of its own, that guide takes precedence over the `roleGuides` one, and the core SOP still wins over both. Do not list the `roleGuides` skill in the template's `skills:`: agc already serves it. See [Upgrading to 6.0.0](install.md#upgrading-to-600) for the host-loading costs.

---

## Round counters

Three counters brake a feature. Each is computed server-side on every accepted write (`tools/transitions.ts`):

| Counter | Cap | Increments on | Resets on | At the cap |
|---|---|---|---|---|
| `review_round` | 4 (`REVIEW_ROUND_CAP`) | `(code-reviewer, FAIL)` (`CHANGES_REQUESTED`) | `(code-reviewer, PASS)` or `(pm, In_Progress)` | only `(pm, In_Progress)` is accepted |
| `hop_count` | 14 (`HOP_CAP`) | every role change (a write whose `agent_id` differs from the previous one) | feature change only (not on pm re-entry) | a role change goes only to pm (`HOP_CAP_EXCEEDED`) |
| `sr_return_count` | 2 (`SR_RETURN_CAP`) | `sr-engineer:In_Progress → qa-engineer:In_Progress` | `(pm, In_Progress)`, feature change | the third return is rejected (`SR_RETURN_CAP_EXCEEDED`); only pm may take it |

code-reviewer is the judge, and there is no qa round (E435) and no visual round (E591): qa-engineer writes the tests and never writes PASS or FAIL.

One cumulative total, `review_rounds_total`, ticks with the FAIL branch of `review_round` but resets only when `active_feature` changes; it feeds the release-time metrics. In file mode all counters are persisted in `handoff.md`. The SQLite row holds `review_round` and `hop_count` (its `visual_round` column is kept, unread); `sr_return_count` and the total are file-mode only, so the SQLite mode does not enforce the `sr_return` cap.

---

## RAG Lifecycle (SQLite mode only)

The server manages PRD-to-RAG indexing and garbage collection automatically:

- **Lazy auto-reindex**: When any specialist role prompt activates, `appendSpecContext` checks the PRD's mtime against the stored invalidation key. If stale or missing, it reindexes inline. The `teamwork` and `teamwork-lite` prompts are skipped (`RAG_SKIP_ROLES`). Concurrent reindexes are coalesced via `_indexingInFlight`.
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
| Multi-machine | No (local fs only) | Yes (one DB shared) |
| Native deps | None | `better-sqlite3` (Python + C++ toolchain on install) |
| RAG / PRD chunking | Disabled | Enabled |
| Auth | N/A (stdio) | `TW_AUTH_TOKEN` Bearer + `TW_ALLOWED_ORIGINS` |

Switch by passing `--port <n> [--db <path>]` to the server binary. See [docs/http-mode.md](http-mode.md).

---

## What this server does NOT do

- **Cannot force AI to obey the constitution** — only injects it into context. AI can still hallucinate. Gates stop *state writes*, not bad reasoning.
- **Cannot stop direct `fs.write`** — if an AI bypasses MCP and edits `handoff.md` directly, `tw_detect_drift` catches it on the *next* session, not at write time.
- **`agent_id` is self-declared** — gate blocks empty/misspelled ids but cannot stop deliberate impersonation.
- **Stdio mode is local-fs only** — no cross-machine sync without HTTP+SQLite or Git-committed `.current/`.
- **Never writes to git** — no `tw_*` tool commits, branches, pushes or opens a pull request. Some read git: the lane registry runs `git worktree list`, the lane name comes from the checked-out branch, and the tasks migration runs `git check-ignore -q`. The commit / pull-request workflow belongs to the release-engineer and integrator SOPs.
