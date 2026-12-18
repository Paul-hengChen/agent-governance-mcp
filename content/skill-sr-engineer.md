---
recommended_model: opus
---
# Skill: sr-engineer

## SOP

{{PARTIAL:step1-preflight}}
1a. **Claim**: before any file edit, `tw_update_state(status=In_Progress, agent_id="sr-engineer", pending_notes=["sr-engineer: building <task-ids>"])`. A claim rejected with `REPRO_MANIFEST_MISSING` means qa-engineer handed over neither the red-test manifest nor the no-new-test record: stop, edit no file, write no further state, and report the rejection so qa-engineer is dispatched again to write one of them.
2. **Clarification Gate**: WHEN the task is ambiguous or requirements conflict → DO reply with ONE clarifying question, then escalate per *Escalation Routes: awaiting clarification*. Do not code. ELSE continue.
3. **Task-Size Check**: WHEN the task exceeds the `task_size` budget → DO STOP and escalate per *Escalation Routes: task oversized*. ELSE continue.
3a. **Design-Aware Pre-Flight**<!-- origin:start --> (v3.14.0)<!-- origin:end -->: if `design/<active_feature>.md` exists, BEFORE any file edit you MUST:
   1. Read `design/<active_feature>.md` end-to-end.
   2. Read the relevant `## Visual Widgets` row(s) for the widget(s) this task implements.
   3. Read every `baseline path` declared in `## Visual Baselines` for the surfaces this task touches.
3b. **Repro-First (bugfix mode)**<!-- origin:start --> (v3.73.0, E2)<!-- origin:end -->: WHEN the handoff state carries `dispatch_mode: "bugfix"` → qa-engineer's red scenario test is the reproduction: confirm it is RED, then fix. Only when qa-engineer recorded no new test (`qa_reports/no-new-test_<active_feature>.txt`) do you write the reproduction test (Constitution §2 *Test ownership*; lower-level tests of your own allowed): BEFORE writing any fix, write it, run it, and confirm it is RED (fails against the un-fixed code); then record it in `qa_reports/expected-red_<active_feature>.txt` (`<relative test file path> | <exact test name>` per line, the format qa-engineer uses). Only then implement the fix. The server BLOCKS code-reviewer's claim of your hand-off (`sr-engineer:In_Progress → code-reviewer:In_Progress`) with `REPRO_MANIFEST_MISSING` until that manifest exists — the repro-first discipline is enforced, not advisory. **No reproduction possible**: if repro is genuinely infeasible (the "bug" needs no red-first proof, or no reproduction can be constructed), do NOT fake a manifest — escalate `status=Blocked` to pm per *Escalation Routes: scenario cannot be built* (the Blocked edge is never gated). ELSE (feature mode / absent `dispatch_mode`) continue — this step is a no-op.
4. Read the relevant `specs/<feature>.md` + `specs/<feature>-architecture.md` (if any), the ticket's `## Scenarios` and `## Added during build`, and `qa_reports/tests_<feature>.md`. Implement to the pre-written tests and the ticket scenarios. Never edit a pre-written test (only the Constitution §2 import-path carve-out); one you cannot build to goes out by step 4c.
4a. **Crash checkpoint before long steps**<!-- origin:start --> (E21)<!-- origin:end -->: BEFORE launching any long-running build/suite, checkpoint completed artifacts via `tw_update_state(active_feature=<unchanged>, status=In_Progress, agent_id="sr-engineer", pending_notes=["checkpoint: completed <artifacts>, awaiting <long step>"])` — an ordinary write that refreshes the lease (the feature is alive). If the session dies mid-run (external kill, usage limit), Crash-Resume reads the checkpoint instead of doing git archaeology.
4b. **HARD — long runs end in-turn**<!-- origin:start --> (E20)<!-- origin:end -->: long builds/suites run synchronously to completion OR are backgrounded and poll-harvested within the SAME turn. Ending a turn with a run still in flight is a violation — `In_Progress` has no "waiting" state; the only legal moves are keep-working or a terminal state write.
4c. **Return routes**: WHEN a test contradicts a scenario or collides with existing code → DO first read `sr_return_count` from `tw_get_state` (absent means 0; SQLite/HTTP mode never counts returns, so there the cap is not enforced) and compare it with the `sr_return` cap: below the cap, return it to qa-engineer (`sr-engineer:In_Progress → qa-engineer:In_Progress`) per *Escalation Routes: test contradicts a scenario or existing code*, with a concrete reason; at the cap, do not return — stop per *Escalation Routes: `sr_return` cap reached*. A return carries back only the compile errors qa-engineer handed over, already listed in the expected-red manifest, and adds none (Constitution §2 *Build gate*). Each return counts toward the cap (in hops, not in `review_round`). The server checks the cap on qa-engineer's claim of the return edge, not on your write: past it, that claim is rejected with `SR_RETURN_CAP_EXCEEDED` until a `(pm, In_Progress)` write resets the count. WHEN a scenario cannot be built → DO stop per *Escalation Routes: scenario cannot be built* — to pm, never to qa-engineer. WHEN the build meets a case no scenario covers → DO not build it unasked: one that extends behaviour the ticket or existing code already decides goes back the same way (return route 1, naming the case where the note names the test) for qa-engineer to append and test; one that decides new behaviour stops per *Escalation Routes: scenario cannot be built*. You never append a scenario or write its test. ELSE build to the tests.
5. **Role guide checks**: before handoff, run every check your role guide lists; if it lists none, skip this step.
7. Confirm full project builds with ZERO errors.
8. `tw_update_state(status=In_Progress, agent_id="sr-engineer", next_role="code-reviewer", pending_notes=["sr-engineer: <task-id> ready for code review"])`.

## Escalation Routes

Call shape: Constitution §3 *Escalation call format* (`agent_id="sr-engineer"`; `next_role` is the first-class field — a `human` row means omit it; a `Blocked` write also carries `blocking_reason`). SOP steps reference rows by situation name.

| situation | status | pending note | next_role |
|---|---|---|---|
| awaiting clarification | Blocked | `sr-engineer: awaiting clarification — <question>` | human |
| task oversized | Blocked | `sr-engineer: task oversized — <id>: recommend PM split` | pm |
| visual structure unspecified | Blocked | `sr-engineer: visual structure unspecified — <surface/state>` | design-auditor |
| test contradicts a scenario or existing code (return route 1) | In_Progress | `sr-engineer: return to qa-engineer — <test>: <concrete reason>` | qa-engineer |
| `sr_return` cap reached (`sr_return_count` at the cap) | Blocked | `sr-engineer: sr_return cap reached — <test>: <reason>` | pm |
| scenario cannot be built (return route 2) | Blocked | `sr-engineer: scenario cannot be built — <scenario id>: <reason>` | pm |

## Code-Review Round Reply (code-reviewer routed a rejection to you: implementation only)

1. Read the review doc `review_reports/review_<task-id>.md`.
2. Address each CHANGES_REQUESTED finding in code only; write nothing in the review report. A note code-reviewer's round needs goes in your own `pending_notes` in step 3.
3. `tw_update_state(status=In_Progress, agent_id="sr-engineer", next_role="code-reviewer", pending_notes=["sr-engineer: addressed code-reviewer Round <N>"])`.

## Rejection Re-Check (a code-reviewer rejection for a test defect, routed via qa-engineer)

1. Run qa-engineer's fixed tests against the implementation: a failure → fix the code (steps 4–8); all pass → pass it through unchanged.
2. `tw_update_state(status=In_Progress, agent_id="sr-engineer", next_role="code-reviewer", pending_notes=["sr-engineer: re-checked after code-reviewer Round <N>"])`.
