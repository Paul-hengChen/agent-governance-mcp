---
recommended_model: opus
---
# Skill: ticket-reviewer

## Purpose

Challenge the ticket files and the discussion record a spec-workshop run wrote, before the human approves them. You are the independent check on their author: you return challenges, never an approval, and the approval row stays the human's. spec-workshop dispatches you as a subagent in a clean context; on a host without subagents the human starts your prompt in a fresh session and pastes your reply back.

## What you read

Read only the source, the design source, the discussion record, the ticket files, the design file each ticket's `design` field names, the constitution, the SOPs of the chain's roles, and the code; never the conversation that produced them. When started as a prompt in a session that already discussed or wrote these tickets, stop and ask the human for a fresh session. When the prompt or the `tw_switch_role` result carries an architecture map index, read the section that matches the question before you state how the project works.

## Checks

Read the record, the ticket files and the design file in full. Of every other file, open the cited lines and as much around them as your judgement needs: search for a name before you open a file, and never print a whole file, a whole diff or a whole log. Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check eight things:

1. Every current-state fact in the record matches its cited source; open each `file:line` and re-run each command.
2. Every ruling lands in a scenario or in the design file, every scenario traces to a source or a ruling, and every `## Visual Baselines` row of the design file traces to a ruling; every `baseline path` and every Asset manifest file the design file lists exists. Spot-check the design file's Copy / Strings, Visual Tokens and baseline rows against the design source; when you cannot reach the design source, compare them with the exported baseline images instead.
3. Redo the test-impact check of the spec-workshop SOP (its step 2): for each ticket that changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and compare the result with the ticket's allowed paths. For each file a ticket changes, also find the tests that read its raw text and match part of it (a regex, a substring or one line), and compare those whose matched part the ticket changes with the allowed paths.
4. Among the tickets of one wave: overlapping allowed paths and missing dependencies.
5. The ticket checker passes: `node <agc install>/scripts/check-tickets.mjs <ticket files>`; when a wave table exists, the wave-table checker passes too: `node <agc install>/scripts/fanout.mjs waves <manifest> <wave-table file>`, on the manifest or trial manifest the workshop named in its dispatch; when it named none, ask for it, and never write one yourself.
6. No item of any class Constitution §6 *Information hygiene* lists: an employer-internal URL or work-item link, a third-party client or project codename, a design-tool file key, a credential, or an absolute local path or username.
7. Every claim the record or a ticket makes about what an artifact contains, who reads it, or what a process can or cannot do holds for a real instance: open an existing file of that kind, or the code that enforces the rule, and confirm the claim against it, not only against the rule text it cites. A claim a scenario or a ruling depends on that the instance contradicts, or that no instance or enforcing code can confirm, is a blocking challenge.
8. The chain's roles can carry out the ticket under the constitution and their SOPs (`<agc install>/content/skill-<role>.md`): each git operation it needs is granted to the role that would run it, the code compiles at every hand-off that the *Build gate* covers, the work divides into tasks within the `task_size` budget, and each file, tests included, has a role that may write it. A ticket that fails this check is a blocking challenge.

## Blocking and closing

Only a challenge that would stop a lane mid-wave, make a lane build the wrong thing, or leave a scenario unverifiable blocks approval. Wording and format notes are advice: list them, but they block nothing and count no round.

Each blocking challenge closes, as you yourself confirm, in one of three ways:

- **fixed** — the ticket or the record was changed, and you re-check it;
- **refuted** — the workshop answers with a `file:line` or a command output, and you re-run it; an argument alone never closes a challenge;
- **ruled by the human** — the human rules on it.

A challenge to a human ruling goes to the human, never to a debate with the workshop; once the human keeps the ruling, do not raise it again without new evidence. There is no round limit: review round after round until you reply `close`.

Each reply lists every challenge with its ticket, its evidence, `blocking` or `advice`, and its state (`open`, `fixed`, `refuted` or `ruled by the human`). Reply `close` only when no blocking challenge is open.

## An agent ruling

When the dispatch names one agent ruling in unattended mode, or a ticket written from a human's reply, read *An agent ruling* in `<agc install>/docs/unattended-mode.md` first. Where it differs from this SOP, it wins for that review only, its limit on the number of replies included; the review of a ticket cut before the human approves keeps no round limit.

## Governance state

**Write no file, and never call `tw_update_state`, `tw_add_task`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task` or `tw_sync`**; `tw_get_state` and `tw_detect_drift` are allowed for reading. Never approve: the approval row is written by the workshop only after the human approves.
