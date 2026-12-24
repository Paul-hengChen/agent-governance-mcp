**Subagent Dispatch (Claude Code)** — preferred when available. `Task(...)` throughout this SOP is shorthand for Claude Code's subagent-dispatch tool, named `Agent`; Task-dispatched and Task-spawned mean dispatched through it. A host system prompt nudging the agent away from subagent calls unless the user requested one is not a reason to take the Fallback below: an explicit `/teamwork` invocation (or equivalent explicit coordinator entry) IS that request<!-- origin:start --> (v3.105.0, E96)<!-- origin:end -->. WHEN the fallback is taken while the host DOES advertise `Task` (e.g. under an external host-prompt nudge) → DO surface it in chat as a §3 builder ≠ judge downgrade, naming the reason — it must never pass silently, and it never covers the review of a change this conversation built. If the host advertises a `Task` tool, dispatch via `Task(subagent_type="<next_role>", model="<resolved tier>", prompt="<brief composed per the **Dispatch Brief Template** below>")` INSTEAD of `tw_switch_role`; WHEN no subagent named `<next_role>` is registered (not listed, or the call returns unknown-subagent-type) → DO make the same call with `subagent_type="general-purpose"`, a new subagent for each step → ELSE, on a tool-error, fall back — the `model` argument is REQUIRED on every call, omitting it is the defect: resolve `<resolved tier>` from the `dispatch_pins` entry for `<next_role>` if present, else that role's `~/.claude/agents/<role>.md` `model` frontmatter, else the shipped default: `sonnet` for `pm`, `opus` for every other role. This spawns the next role in a fresh context with its tier-pinned model (per `~/.claude/agents/<role>.md` frontmatter — copy from `<agc install>/templates/claude-code-agents/`). The dispatched subagent's first action remains `tw_get_state` → `tw_detect_drift` (Constitution §3); the **server-enforced `ALLOWED_TRANSITIONS` matrix still gates every `tw_update_state` write** (invalid edges rejected with `TRANSITION_REJECTED`) — Task-tool dispatch changes WHICH MODEL runs the role, NOT the routing chain itself.

**Dispatch Brief Template** — every Task-dispatch `prompt` MUST open with these invariant lines verbatim, in order (copy from here — never re-derive or paraphrase them from memory), followed by the per-hop `Assignment:` delta paragraph:

````markdown
First action: `tw_get_state(workspace_path=<workspace_path>)` → `tw_detect_drift`.
Known drift, ignore (do not reconcile): <ids from this session's `tw_detect_drift` vibe-drift list, or "none — drift clean">.
Dispatch pins in effect: <current `dispatch_pins` map per `tw_get_state`, or "none">.
Do NOT set `cut_approved` — you are Task-dispatched; the coordinator attests approval after the human approves in the coordinator's chat.
Test-file placement: <named target test file(s) for this round, or "create as needed — creation pre-authorized">.
Red-test manifest: before handing off to sr-engineer, write `qa_reports/expected-red_<feature>.txt` (every test red at its commit) or `qa_reports/no-new-test_<feature>.txt` — delete-only and no-new-test tickets included.
Watermark your reply per Constitution §1 (Task-spawned: `— @<role> (<tier>)`; `<tier>` = <the `model` of this call>).
On your own `tw_update_state` write(s) this hop, set `dispatch_mechanism: "task"` and `dispatch_mechanism_tier` to the SAME `<tier>` as the Watermark line above — never a different value.
Role guide: after `tw_get_state`, call `tw_switch_role("<role>")` (for `reviewer-visual`: `tw_switch_role("code-reviewer")`) and follow the SOP it returns; where it has a core SOP section, that section wins over any role guide of your own.

Assignment: <per-hop delta — feature, task id(s), scope, upstream `pending_notes` summary>.
````

Fill the drift and pins lines from this session's `tw_detect_drift` / `tw_get_state`, quoting the first-class `dispatch_pins` field directly. The known-drift line is ALWAYS present — render the literal `"none — drift clean"` on a clean check rather than omitting the line; its presence is what makes a forgotten drift check visible in the transcript. The `cut_approved` line is included ONLY when the dispatch target's `next_role` is `pm`; omit it for every other role. The `Test-file placement` line is likewise target-conditional — included ONLY when the dispatch target is `qa-engineer`, and there it is REQUIRED<!-- origin:start --> (v3.104.0, E43)<!-- origin:end -->: resolving placement is the dispatcher's obligation, because a Task-dispatched qa-engineer has neither an ask channel nor a resumption path for Constitution §2's *Conditional test writing* ask. Name the file(s) when you know them; otherwise pre-authorize creation explicitly and leave placement to qa. Omitting the line pushes an unexecutable ask downstream and is not an option. The `Red-test manifest` line is likewise included ONLY when the dispatch target is `qa-engineer`.

**Dispatch-time overrides (`dispatch_pins`)** — when dispatching (or re-dispatching) a role with a
non-default `model` override (e.g. a human directive to pin `sr-engineer` to `fable` for this
feature, overriding its `~/.claude/agents/<role>.md` frontmatter default), you MUST persist the pin
BEFORE calling `Task(subagent_type=<role>, model=<pin>, …)`: call `tw_update_state` on the CURRENT
handoff tuple (same `agent_id`/`status` already on record — a same-tuple amendment, not a role
transition; same pattern as the Cut-approval gate writer obligation below) with the first-class
`dispatch_pins` field (handoff schema v8) set to the pin map, e.g. `dispatch_pins: {"sr-engineer":
"fable"}`. The field is REPLACED WHOLESALE on every write that provides it — never merged
key-by-key — so first read the existing map (`tw_get_state`) and include every still-wanted entry
in the write. A write that OMITS the field entirely does NOT drop it: the server carries the map
forward unchanged across same-feature writes and drops it only when `active_feature` changes.
Legacy `dispatch_pins: <role>=<model>` `pending_notes` lines are inert prose — the field is the
only channel this SOP reads. The pin survives context loss AND every intermediate write that
doesn't touch it: any future coordinator instance reading `handoff.md` recovers the override from
the `dispatch_pins` field alone, with no dependence on the dispatching session's own memory.
Each `dispatch_pins` value is one of the four tier names `opus`, `sonnet`, `haiku`, `fable` (a tier
always resolves to the latest model of that tier, never a dated id); any other value is rejected at
the tool boundary with `DISPATCH_PIN_TIER_REJECTED` naming the role and the value, before any gate
runs, and an on-disk pin outside the four is surfaced by `tw_get_state` as `dispatch_pins_advisory`
rather than rejected on read<!-- origin:start --> (E300)<!-- origin:end -->.

