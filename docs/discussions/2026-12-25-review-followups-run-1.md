# Follow-ups of the project review, run 1: usage records, window models, integrator and ticket-reviewer cost

Spec-workshop run, 2026-12-25 and 2026-12-26. Source: a scope draft the human named in this session,
`docs/drafts/2026-12-25-project-review-followups.md` (untracked, in the primary checkout only): its items A9, A1 with B2
and B5, A10 and A11. This record keeps the draft's item numbers and repeats every fact and figure it relies on, because a
lane cannot read the draft. Not in this run: A2 to A8, B3, B6, B8 and B9 (the next run); B7 and C1 to C7 (a later
discussion). Line numbers are those of `main` @ `d10315a7`; Claude Code is version 2.1.358.

Figures marked *transcripts* come from Claude Code's session records on the machine that ran the sessions, not from this
repository. Method: one request is one assistant message id, counted once; its cache-read, cache-write and output tokens
are the `usage` fields of that message; the context of a request is its input, cache-read and cache-write tokens
together. These figures leave out the requests with which Claude Code compacts a conversation: it writes them to a file
of their own, `<session id>/subagents/model-calls/calls.jsonl.record`, which the ticket-reviewer found in its review of
this record. Over this repository's records they are 168 requests with 52.4 million cache-read tokens (0.6% of all) and
2.64 million output tokens (5.3% of all). In the tables below they would add 322 thousand cache-read tokens to the
integrator's window of wave 1, which was compacted once, and the most to the ticket-reviewer rows, whose 9 compactions
are in the files of the two spec-workshop sessions that dispatched them (together 68 such requests on 2026-12-25, 21.5
million cache-read and 1.4 million output tokens, the sessions' own compactions included). No ruling rests on the difference. Figures marked *probe* come from headless sessions (`claude -p`) run for this record on 2026-12-25 in an empty
directory; those on permissions and hooks ran with `--permission-mode bypassPermissions` and the settings passed with
`--settings`.

## Survey

### What one run costs

The run of E710–E717 (8 tickets, 2 waves, 2026-12-25), every session on `claude-opus-5-6`, in thousand tokens
(*transcripts*; the cache-read of the integrator and ticket-reviewer rows was measured again for this record, with the
same totals):

| sessions | count | cache-read | cache write | output |
|---|---:|---:|---:|---:|
| lanes (main session and subagents) | 8 | 116,345 | 7,780 | 741 |
| ticket-reviewer subagents | 3 | 95,745 | 4,212 | 575 |
| integrator windows | 2 | 72,236 | 809 | 141 |
| conductor windows | 2 | 3,897 | 145 | 9 |

- By volume, cache-read is 96% of these tokens. At list prices it is not the largest part. Prices per million tokens
  (Claude API pricing page, read 2026-12-25): Opus 5.6 input 4 USD, cache write 5 (five-minute) or 8 (one-hour), cache
  read 0.20, output 20; Sonnet 5.6 2, 2.50 or 4, 0.10, 10; Fable 5.2 8, 10 or 16, 0.20, 40. No higher price applies
  above 200 thousand tokens of input on these three models.
- Claude Code keeps the cache of a main conversation for one hour on a subscription within its included usage, and that
  of a subagent for five minutes (Claude Code documentation, *Prompt caching*).
- The table at Opus 5.6 list prices, the lanes' cache writes priced between all five-minute and all one-hour: lanes 77
  to 100 USD, ticket-reviewers 52, integrator windows 24, conductor windows 2; 155 to 178 in all, 19 to 22 per ticket.
  Lanes are 50 to 56% of it, ticket-reviewers 29 to 33%, integrator windows 13 to 15%. By token kind, with five-minute
  lane writes: cache writes 44%, cache reads 37%, output 19%. How a subscription counts usage is not known; these are
  list prices.

### A9 — usage records

- No lane has ever written a usage record: `find .current -name usage.jsonl` prints nothing. Both switches are off: no
  hook is registered in the user's or this repository's Claude Code settings, and `.current/.config.json` has no
  `tokenBudgetPerFeature`.
- The hook acts only on `SubagentStop` (`bin/agent-governance-usage-hook.mjs:95`), writes nothing without a positive
  `tokenBudgetPerFeature` (`:111`), sums the subagent's own transcript (`:126`) and appends one line to the lane's
  `.current/<lane>/usage.jsonl` (`tools/usage-accounting.ts:30-34`). No main session is recorded: not a lane's, an
  integrator's, a conductor's or a spec-workshop's.
- In the run above the main sessions hold 110,264 of the 192,478 thousand cache-read tokens of the fan-out, 57%: the
  eight lanes' main sessions 34,131, the integrator windows 72,236, the conductor windows 3,897 (*transcripts*).
- The key also arms the coordinator's brake: at 80% of the budget it stops and hands to the human
  (`content/coord-06-host-token.md:9`, `content/coord-03-core-fallback.md:30`). Neither `docs/lane-protocol.md` nor
  `docs/unattended-mode.md` says what a batch lane does at that stop
  (`grep -n -i -E 'budget|brake' docs/lane-protocol.md docs/unattended-mode.md` prints nothing).
- *Probe*: the input of a `Stop` hook and of a `SessionEnd` hook both carry `session_id`, `transcript_path` (the main
  session's record) and `cwd`; `Stop` also carries `model`, and it fires at the end of every turn. The input of
  `SubagentStop` carries `transcript_path` (the parent's) and `agent_transcript_path`. An environment variable set in
  front of `claude` reaches the hook. A window name given with `-n` is written into the session record, not into the
  hook input. Whether `SessionEnd` fires when a window is closed was not tested.
- A lane commits its whole `.current/<lane>/` directory (`docs/lane-protocol.md:43`), and the hook appends when a
  subagent ends, which is after that subagent's last commit. `agc feature finish` removes the worktree without `--force`
  (`bin/agc-init.mjs:2540-2548`), and git removes only a clean worktree (`git help worktree`, *remove*). So a line
  appended after the lane's last commit would stop the finish, unless the integrator's clean-tree check on the final
  report (`content/skill-integrator.md:144`) catches it first. Not run: reasoned from these facts; whether a lane's last
  commit comes before or after its last subagent ends was not checked.
- Claude Code keeps the record of a session in a folder named after the session's directory, so each lane worktree has
  its own: 175 such folders for this repository's lanes on this machine. The oldest record in them is 30 days old
  (2026-11-25 on 2026-12-25); the user settings have no `cleanupPeriodDays`.
- In the primary checkout the same file would be `.current/_primary/usage.jsonl`, which git does not ignore
  (`git check-ignore .current/_primary/usage.jsonl` prints nothing); the hand-over's `git status` fact lists every
  changed path but the manifest (`tools/fanout-handoff.ts:276-284`).
- The record has one reader, and it is prose: the coordinator sums the file itself for the brake
  (`content/coord-06-host-token.md:7`). `sumUsageForFeature` (`tools/usage-accounting.ts:39`) has no caller in `tools/`,
  `bin/`, `scripts/` or `content/`, and `tw_gate_stats` does not add the file up (`tools/gate-stats.ts:116-117`). The
  key that starts the record also arms the brake (`docs/config.md:128`).
- `test/context-budget.test.mjs:12` counts a token as four characters. *Probe*: the served `teamwork` prompt (79,072
  characters) is 29,876 tokens and the served `ticket-reviewer` prompt (42,473 characters) 15,896 tokens, the same count
  on `claude-opus-5-6`, `claude-sonnet-5-6`, `claude-fable-5-2` and `claude-haiku-5-5`: 2.65 and 2.67 characters per
  token, so each cap allows 1.5 times the tokens it names. Counted as the context of a headless session of one request,
  tools off, with the text as its message, less the context of the same session without the text.

### A1, B2, B5 — the windows the launcher opens

- One function builds the command of every window, and it passes no model: `launchCommand`
  (`tools/lane-launch.ts:681-682`). Its three callers: every lane session, first start, relaunch and resume alike
  (`tools/lane-launch.ts:1193`), the integrator's window, first and replacement (`tools/conductor.ts:517`), and the next
  conductor window (`tools/conductor.ts:800`). The first conductor window is opened by hand, with the command of
  `content/skill-spec-workshop.md:59` and `docs/config.md:396`.
- No config key names a model (`tools/config.ts:23-44`). A SOP's `recommended_model` (coordinator `sonnet`,
  `content/coord-01-core-head.md:2`; integrator and conductor `opus`, `content/skill-integrator.md:2`,
  `content/skill-conductor.md:2`) only becomes a sentence of the prompt (`tools/role.ts:76-80`, `prompts/build.ts:447-449`).
- So a window runs on the user's default model. The 12 lane main sessions, 3 integrator windows and 4 conductor windows
  of 2026-12-24 and 2026-12-25 ran on `claude-opus-5-6` (*transcripts*). Since 2026-12-25 the user's settings on this
  machine name `fable` as the default: the human switched with `/model` at the start of a session that day (the human's
  account, 2026-12-25), and `/model` writes the `model` key of the user settings. So the next windows would run on
  Fable 5.2: a window's model is whatever the human last chose in any session.
- `claude --model` takes an alias (`fable`, `opus`, `sonnet`, `haiku`) or a full model name (`claude --help`; the *probe*
  resolved `haiku` to `claude-haiku-5-5`); it wins over the `ANTHROPIC_MODEL` variable and over the settings key (Claude
  Code documentation, *Model configuration*).
- `claude --effort <level>` sets the effort of one session: `low`, `medium`, `high`, `xhigh` or `max` (`claude --help`).
  *Probe*: with `--effort low` the session's record says `"effort":"low"`, with `xhigh` it says `"xhigh"`, and with no
  option `"high"`, the `effortLevel` of the user settings, which the probes left unchanged; an unknown level is ignored
  with a warning. The records of two lanes of the run above (e712, e716) say `high`; thinking is 13% and 22% of their
  output tokens (*transcripts*).
- A lane window's main session is the coordinator: the launcher starts it with the `teamwork` prompt
  (`tools/lane-launch.ts:1478`). The subagents it dispatches take their model from the manifest's dispatch pins, else
  from the subagent template (`content/coord-02-host-dispatch.md:1`); the manifest of the run above pins all five chain
  roles to `opus` (`specs/fanout-e710-e717.md:91`). Without a pin, pm would run on `sonnet` and the other four on
  `opus`: the templates say so (`templates/claude-code-agents/pm.md:3` and its siblings), and the files installed on
  this machine are the same. The integrator writes the pins and starts from the latest manifest
  (`content/skill-integrator.md:79`); manifests have pinned pm to `opus` since 2026-10-19 (`git log -S'pm=opus' --
  'specs/fanout-*.md'`). The 8 pm subagents of that run: 126 requests, 12.9 USD at Opus 5.6 list prices, 6.4 USD at
  Sonnet 5.6 prices for the same tokens (*transcripts*). This run changes nothing about pins.
- What the coordinator did in the main sessions of the 8 lanes of the run above (*transcripts*): 221 requests; 35
  dispatches (pm 8, qa-engineer 9, sr-engineer 9, code-reviewer 9), each brief 3,792 characters on average; 37 mails
  sent; 105 git commands that only read, 9 that commit; 16 state writes, all as pm (8 to enter the feature, 8 with
  `cut_approved`); no call of an edit tool. Output 156 thousand tokens, 8 thousand of them thinking. At list prices
  these main sessions cost 20.8 USD on Opus 5.6 and would cost 10.4 USD on Sonnet 5.6 for the same tokens.
- The 30 days of session records on this machine (*transcripts*), for this repository and for a second repository that
  uses agc: no lane, integrator or conductor window ran on a model other than `claude-opus-5-5` or `claude-opus-5-6`
  (here 215, 103 and 84 sessions; there 26, 12 and 13). Their effort was `medium` with the first model, then `high`
  and, on 18 sessions here and 9 there, `xhigh`: it followed the user's setting.
- The weight of a window differs between the two repositories. At list prices (cache writes of a main session at the
  one-hour price, of a subagent at the five-minute price) the runs of the second one on 2026-12-24 and 2026-12-25 come
  to about 209 USD: conductor windows 7%, integrator windows 22%, lane main sessions 17%, lane subagents 54%. One conductor window there stayed open for 40 hours: 266 requests, 39.7 million cache-read
  tokens, its context from 59 to 241 thousand, nearly every request a wake-up at an expiry of its mailbox watch. Here
  a conductor window lasts 1 to 3 hours and uses 1.1 to 2.5 million.
- *Probe*: with a model name that does not exist, Claude Code still starts, and its first request fails with `There's an
  issue with the selected model`. agc cannot tell a valid name from a wrong one: the set depends on the Claude Code
  version and the account.
- A new optional config key needs no new schema version: the config is at version 2 (`schema/versions.ts:7`), whose
  history names only `artifacts` (`docs/schema-versions.md:75-80`), while `tools/config.ts:23-44` holds 20 keys. An
  invalid `waveDoneAt` is reported, not ignored (`tools/config.ts:336-340`, `tools/config.ts:388-391`).
- B2. The windows run with `--permission-mode bypassPermissions` and `denyInsteadOfPrompting`
  (`tools/lane-launch.ts:682`); which role may merge or push is prompt text only (`docs/agent-map.md:177`).
- *Probe*: a `permissions.deny` rule `Bash(touch:*)` refused `touch x` in the main session, inside `cd . && touch x`,
  and in a subagent, each with `Permission to use Bash with command … has been denied.`; a rule matches whole words
  (`Bash(echo deny-probe:*)` did not refuse `echo deny-probe-2`). A `PreToolUse` hook also ran in bypass mode, in the
  main session and in a subagent, and its exit 2 stopped the command. Claude Code's documentation says such a rule is no
  security boundary: another spelling of the command is not matched.
- *Probe*, in a scratch repository, with deny rules of two forms, a prefix (`Bash(git reset:*)`) and a wildcard
  (`Bash(git commit * --amend*)`, `Bash(git push * --force*)`, `Bash(git checkout -- *)`). Refused: `git reset --soft
  HEAD`, `git clean -n`, `git rebase HEAD`, `git stash drop`, `git commit --amend --no-edit`, `git commit --no-edit
  --amend`, `git push --force`, `git push origin main --force`, `git push -f`, `git push origin main -f`, `git checkout
  -- f.txt` and `git checkout --force main`. Run: an ordinary commit and `git checkout --ours f.txt`. Three limits:
  `git -C . reset --soft HEAD` ran, since a rule matches one spelling; `git push --force-with-lease` ran, since no rule
  named it; a commit whose message holds ` --amend` was refused.
- `test/e701-launch-setting.test.mjs:33` pins the options of the launch command to `--permission-mode`, `--settings`
  and `-n`, and `:36` pins the settings to the one key.
- What the roles of a window may run: a lane never pushes (`content/skill-integrator.md:137`); in a lane sr-engineer may
  run the one merge a ticket names, and `git merge --abort` for it (`content/const-15-core-tail.md:16`); the conductor
  calls four scripts (`content/skill-conductor.md:10`); the operations forbidden to every role are listed in
  `content/const-15-core-tail.md:12`.
- B5. `content/skill-integrator.md:62` calls the recommended model "advice to the human opening the session"; a window
  the conductor opens has no human at its start.
- Tests that name the launch command or its settings, 13 files
  (`grep -l -E 'launchCommand|bypassPermissions|denyInsteadOfPrompting' test/*.mjs`): `test/e443b-window.test.mjs`,
  `test/e466-rotation.test.mjs`, `test/e466-window-state.test.mjs`, `test/e468-close-window.test.mjs`,
  `test/e477-slash-fallback.test.mjs`, `test/e550-relaunch-after-sendback.test.mjs`,
  `test/e552-resume-ruled-ticket.test.mjs`, `test/e575-relaunch-accepted.test.mjs`,
  `test/e577-launcher-request-queue.test.mjs`, `test/e583-launcher-queue-recovery.test.mjs`,
  `test/e698-helpers.test.mjs`, `test/e701-launch-setting.test.mjs`, `test/e705-role-check-and-start.test.mjs`.

### A10 — the integrator's window

Three windows (*transcripts*): W1, wave 1 of E710–E717 with 7 lanes; W2, its wave 2 with 1 lane; W0, the E709 run with
1 lane. A wake-up is an entry that starts a run of requests: a mail, a line of a watch, the end of a background command,
or a message of the human. A wake-up is idle when the window then called no tool, or only re-armed a watch.

| | W1 | W2 | W0 |
|---|---:|---:|---:|
| requests | 259 | 47 | 68 |
| cache-read, thousand tokens | 63,813 | 8,423 | 12,490 |
| wake-ups | 118 | 15 | 25 |
| idle wake-ups / their cache-read | 55 / 16,398 | 8 / 1,413 | 11 / 2,467 |
| context at the first request | 90,183 | 91,643 | 89,968 |
| largest context | 366,701 | 222,548 | 229,882 |
| requests above 200,000 tokens of context | 187 | 17 | 25 |

- The mailbox watch runs as the Monitor command (`content/skill-integrator.md:90`), and in the three windows the status
  watch (`content/skill-integrator.md:98`) ran the same way (*transcripts*), so every line they print wakes the window.
  Both expire after 29 minutes (`scripts/mailbox-watch.mjs:6`, `tools/lane-status.ts:1013`). Expiry is not what wakes it: of W1's 55 idle wake-ups, 44 were a line of the status
  watch for an ordinary step of a lane's chain (for example qa-engineer handing to sr-engineer; 11,047 thousand), 4 an
  expiry.
- The status watch prints a line when one of `feature`, `status`, `last_agent`, `next_role`, `hop`, `review_round` or
  the state of the cut's pre-review changes (`tools/lane-status.ts:1019-1020`, `tools/lane-status.ts:1307`): every hop
  of a lane prints. The SOP gives it for "handoff state transitions that arrive without mail"
  (`content/skill-integrator.md:98`).
- The mailbox watch counts the messages of each file and prints a line for every new one, whatever its type
  (`scripts/mailbox-watch.mjs:272`, `scripts/mailbox-watch.mjs:356`). The lane rules ask for a mail of `type: ack` in
  one place, the pause for a mid-wave base fix (`docs/lane-protocol.md:175`), and the integrator waits for that one
  (`content/skill-integrator.md:119`).
- The cut's pre-review as lane e716 ran it on 2026-12-25 (*transcripts*, UTC). 11:21:53 the coordinator dispatches pm,
  a subagent, which ends with the draft cut and writes no approval (`content/skill-pm.md:66`). 11:29:50 the coordinator
  writes the cut to the integrator's mailbox as a `proposal` (`docs/lane-protocol.md:119`). 11:30:27, the integrator's
  `close` being in its own mailbox, the coordinator writes `cut_approved` on pm's state
  (`content/coord-03-core-fallback.md:43`), 11:30:29 it sends an ack, 11:30:37 it dispatches qa-engineer. The 37
  seconds between mail and approval are short because the integrator had read the draft at a line of the status watch
  before the mail came. Of this lane's 8 mails, 5 are acks: one for the `close`, one for a reply, three notes of
  progress after a role had finished.
- Of W1's 22 status-watch wake-ups that led to work, 14 were about a lane's cut: its mail was already in the mailbox or
  came 2 seconds to 10 minutes later. Two did work that no mail would have started (1,608 thousand) and found nothing.
- Mail in W1: 35 messages, 20 of them `type: ack`. An ack woke the window 19 times (46 requests, 12,304 thousand, 19% of
  W1); in 13 of them it only read the mail and wrote a line. Of the 20 acks, 8 answered a `close`, 2 a `reply`, and 10
  no message of the integrator: a lane's own progress note. One ack led to the one problem the integrator found itself
  and sent back (in lane e715 qa-engineer had changed an approved verification command).
- By phase, W1: planning until the launcher started 5.5% of its cache-read; cut pre-reviews 16.4%; checking the final
  reports 13.9%; merge until the end 10.6%; idle 25.0% (without the two wake-ups for a subagent's notice, which the
  table above counts as idle); ack mail 19.3%; checks on a lane's state between mails 6.5%; the rest 2.9%.
- Checks on final reports (Stage 5a) found no problem in the 9 lanes of the three windows. No window used the optional
  verifier subagent for them (`content/skill-integrator.md:159`).
- W1 was compacted once, at request 144: its context fell from 366,701 to 127,509. Claude Code put the role prompt back
  cut to 60,000 of its 101,527 characters, with the note `skill content truncated for compaction`; the cut falls inside
  Stage 4, so Stage 5, Stage 6, *Decision rights*, *Rotation* and *Take-over* were gone. The window read the rest of its
  SOP again 48 minutes later, after it had checked the final reports of three lanes. Built from `dist/` in this checkout
  today, the `integrator` prompt has 104,583 characters and `teamwork` 79,072; every other prompt is under 60,000 (the
  largest, `pm`, 57,438).
- In both prompts the SOP starts at character 34,233, after the constitution, so a compaction keeps the first 25,767
  characters of a SOP. In today's build the `integrator` prompt loses everything from *Mid-wave base fix* on, and the
  `teamwork` prompt everything from *Backlog Intake Loop* on (among it *Crash-Resume Protocol*, *Drift Reconcile after
  out-of-band execution* and *Token Budget Brake*). Of the 215 lane main sessions of the last 30 days, 4 were compacted;
  the largest context among them was 331,396 tokens (*transcripts*).
- Rotation has no threshold (`content/skill-integrator.md:249`) and is closed in wave 1
  (`content/skill-integrator.md:255`, `content/skill-conductor.md:21`); 7 of the 8 lanes of that run were in wave 1.
- The context at the first request, repeated in every request, is 37% of W1's cache-read, 51% of W2's and 49% of W0's.

### A11 — ticket-reviewer

Four reviews (*transcripts*): R0 of E709 (1 ticket), and R1, R2, R3 in parallel on E710–E717 (8 tickets).

| | R0 | R1 | R2 | R3 |
|---|---:|---:|---:|---:|
| requests | 63 | 150 | 148 | 163 |
| cache-read, thousand tokens | 12,297 | 31,064 | 30,043 | 34,638 |
| rounds | 2 | 3 | 2 | 2 |
| cache-read of round 1 | 9,620 | 21,571 | 25,467 | 27,034 |
| compactions | 1 | 3 | 3 | 2 |
| tool results, calls / thousand characters | 129 / 959 | 296 / 1,877 | 309 / 1,847 | 316 / 1,521 |
| of these, files read through the shell | 629 | 1,483 | 1,325 | 785 |
| of these, test runs and their logs | 41 | 19 | 23 | 6 |

- Round 1 is 77% of the 108,042 thousand cache-read tokens; all later rounds are 23%.
- What they found: 10 challenges on E709 (1 blocking) and 44 on E710–E717 (6 blocking), as the two records say. Of the 7
  blocking ones, 6 were fixed in a ticket or a patch, 1 was ruled by the human and none was refuted. One came from a
  later round (E714, scenario S15): a defect that a fix of round 1 had created.
- Where the tokens go: files read through the shell are 25 to 42% of a review's cache-read, test output 0.1 to 2.2%,
  the context of the first request 18 to 20% (estimate: each result weighted by the requests it stayed in context for).
  After the 9 compactions the reviewers read again files they had already read: 1.2 million characters, 19% of all tool
  results.
- A later round in the same context started with a cold cache each time: its first request wrote 181 to 307 thousand
  tokens. Started in a new context with only the open challenges, the later rounds would have used an estimated 15.7 to
  21.2 million cache-read tokens in place of 24.3 million: 3 to 8% of the four reviews.
- Since 2026-12-17, 36 other ticket-reviewer subagents used 413 million cache-read tokens. The largest review, of
  E694–E700, ran 18 rounds: 711 requests, 147.9 million, 64 blocking challenges; the replies of 6 of its rounds say that
  some new blocking challenges came from the reviewer's own earlier wording.
- The SOP has it open every cited `file:line` and run every cited command again (`content/skill-ticket-reviewer.md:18`),
  with no round limit (`content/skill-ticket-reviewer.md:37`), except five replies on an agent ruling
  (`content/skill-ticket-reviewer.md:43`). Its subagent template pins `opus`
  (`templates/claude-code-agents/ticket-reviewer.md:3`).

### Open issues on the same files

- #236 — Stage 6 step 4 reads as an unconditional wait for the merge under `"waveDoneAt": "pr-open"`
  (`content/skill-integrator.md:205`). Same file as B5 and as any change of A10 to the SOP.
- #503 — with a conductor, `pr-open` still waits for the merge (`tools/conductor.ts:705`,
  `tools/fanout-handoff.ts:459-466`). Same file as A1 (`tools/conductor.ts`), other functions.
- #506, third point — a hand-over written while the mailbox watch runs records that watch, and
  `fanout.mjs handoff --check` then exits 1 once the window is closed (`tools/fanout-handoff.ts:339-350`; the issue's
  account, not reproduced). It stands before any change that makes the integrator rotate more often.

### Earlier rulings this run touches

- ticket-reviewer has no round limit (`docs/discussions/2026-12-17-post-split-process-review.md` R100; `docs/agent-map.md:276`).
- The usage hook writes on `SubagentStop`, once per message id (`docs/discussions/2026-12-20-doc-staleness-sweep.md`
  R26; `docs/agent-map.md:277`); without the hook the brake does not run
  (`docs/discussions/2026-12-21-token-brake-and-review-leftovers.md` R1).
- Every window that the launcher or the conductor opens refuses a command that needs a Yes / No answer
  (`docs/discussions/2026-12-23-deny-permission-prompts.md` Q25; `docs/agent-map.md:286`).

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-25 | Does this run leave the ruling that ticket-reviewer has no round limit as it is, so that A11 takes only changes that need no new ruling on it? | Yes. No round limit is added. | — |
| Q2 | 2026-12-25 | With no model set for a window in the workspace config, does the launch command stay as it is today, with no `--model`, and does a SOP's `recommended_model` stay advice? | Yes. A window's model changes only where the workspace config names one. For B5, the sentence of `content/skill-integrator.md:62` then says that a window the launcher opens takes the model of the config, and that the recommended model is for a session a human opens. | — |
| Q3 | 2026-12-25 | Which changes does A10 make to the integrator's window in this run? | Three. (a) The status watch no longer wakes the window for an ordinary step of a lane's chain. (b) A mail of `type: ack` no longer wakes it; it is read with the next mail of another type, or when the watch expires. (c) After a compaction the integrator reads its SOP again before its next step. | — |
| Q4 | 2026-12-25 | Which changes does A11 make to ticket-reviewer in this run? | One: reading rules in its SOP. It opens the cited lines and the context its judgement needs, and never prints a whole file, diff or log. | — |
| Q5 | 2026-12-25 | Does this run take in #236, #503 or the third point of #506? | None. #236 and #503 belong in one ticket about `"waveDoneAt": "pr-open"`: with the wording of #236 alone, the SOP would say not to wait for the merge while `conductor.mjs wave-done` still refuses. The third point of #506 no longer overlaps, since Q3 takes no change to rotation. | — |
| Q6 | 2026-12-25 | How does A9 measure the usage of a run? | A report script reads Claude Code's session records after the run: main sessions and subagents, every kind of window. No hook is added or changed, the usage hook and the brake stay as they are, and the human sets neither the hook nor `tokenBudgetPerFeature` for it. | — |
| Q7 | 2026-12-25 | Does every window that the launcher or the conductor opens get deny rules in its start-up settings, with no switch? | Yes. Every window: the git operations the constitution forbids to every role. Lane and conductor windows also: `git push`, `gh pr create`, `gh pr merge`. `git merge` is not denied. The first conductor window, which the human opens by hand, keeps its command. No `PreToolUse` hook. | Scenario S1 of E701, "nothing else is set" in the `--settings` JSON (`docs/tickets/E701.md:60`) |
| Q8 | 2026-12-25 | What is the config key of A1? | An optional `launchModels` with three optional fields, `lane`, `integrator` and `conductor`. Each value goes to `claude --model` as it is; a kind of window without a field gets no `--model`. A value that is not a non-empty string is not used and is named on standard error. agc does not check that the model exists. The documentation says that the first conductor window is opened by hand and needs its own `--model`. | — |
| Q9 | 2026-12-25 | Does the key also set the effort of a window, and in what shape? | Yes. The key is `launchOptions`: one optional object for each of `lane`, `integrator` and `conductor`, with two optional fields, `model` and `effort`, passed as they are to `claude --model` and `claude --effort`. A field that is absent adds no option. The other rules of Q8 stand, for both fields. | The name `launchModels` and its string values, in Q8 |
| Q10 | 2026-12-26 | Which changes of a lane's state does the status watch still print, and so wake the window for? | Three: `status` becomes `Blocked`; the lane's state cannot be read; the lane has left the pm step while its cut has not reached the mailbox. No other change is printed. The line at expiry stays, and adds each lane's current state and the time since its last change. | — |
| Q11 | 2026-12-26 | Which mail of `type: ack` still wakes the window? | Only one that answers a `proposal` of the integrator, which is the pause for a mid-wave base fix (`docs/lane-protocol.md:175`). Every other ack is listed with the next mail of another type, or at expiry. | — |
| Q12 | 2026-12-26 | Which SOPs get the rule of Q3 (c), and where? | `integrator` and `teamwork`, the two prompts over 60,000 characters, at the start of the SOP: after a compaction, read the SOP file from the section you are in to its end, before the next step. | — |
| Q13 | 2026-12-26 | In what unit does `test/context-budget.test.mjs` state its caps? | In characters: each cap times 4, which is the same threshold. No conversion to tokens is kept. | — |
| Q14 | 2026-12-26 | How is the work cut into tickets and waves? | Four tickets in one wave. E718: the launch command (A1, B2). E719: the integrator's window (Q10, Q11, Q12 and the sentence of B5) together with the unit of the budget test (Q13), because both change `test/context-budget.test.mjs`. E720: ticket-reviewer's reading rules (A11). E721: the usage report (A9). | — |
| Q15 | 2026-12-26 | Is each upper cap of `test/context-budget.test.mjs` its old number times 4, or the size measured today, in characters? | The measured size, for all seven upper caps. The three lower bounds stay at their number times 4. | "Each cap times 4" in Q13, for the seven upper caps |
| Q16 | 2026-12-26 | Do lane and conductor windows also refuse the pull-request commands of Azure DevOps? | Yes: `az repos pr create` and `az repos pr update`, beside the three commands of Q7. An integrator window refuses none of the five. | — |
| Q17 | 2026-12-26 | Is the scope draft committed with this run? | No. `docs/drafts/2026-12-25-project-review-followups.md` stays untracked in the primary checkout: the repository is public, the draft holds opinions that were not checked, and this record repeats every fact that the run relies on. | — |

## Not taken

- **A round limit for ticket-reviewer** (A11, Q1). The later rounds are 23% of the measured cache-read, and one of the 7
  blocking challenges came from a later round.
- **A SOP's `recommended_model` as the default model of a window** (A1, Q2). At the upgrade every adopter's windows would
  change model with nobody having decided it, and no lane's main session was measured on `sonnet`.
- **The checks on final reports always in a verifier subagent** (A10, Q3). They are 13.9% of W1 and found nothing in 9
  lanes; the SOP already allows the subagent.
- **A threshold for rotation, and rotation in wave 1** (A10, Q3). Needs changes to the conductor and to the hand-over
  check, and the third point of #506 first.
- **Less reading at the start of the integrator's window** (A10, Q3). Most of it waits for the prompt work of the next
  run (A4).
- **A new context for ticket-reviewer from round 2 on** (A11, Q4). An estimated 3 to 8%, and a new reviewer may raise
  again what an earlier round closed.
- **A script that prints every cited line** (A11, Q4). Not measured.
- **Only the conclusion of a command's output** (A11, Q4). Test output is 0.1 to 2.2% of a review's cache-read.
- **A hook that writes each session's usage as it runs** (A9, Q6). Every machine has to register it, the lines still
  need a script to add them up, and the ruling that the hook writes on `SubagentStop` only would have to change.
- **A `PreToolUse` hook for the git rules** (B2, Q7). It matches every spelling of a command, but it is a program that
  parses commands, to write and to keep.

## Settled while cutting

Points that the rulings left open and that were settled when the tickets were written. The approval covers them.

### E718 — the launch command

- **Values that cannot be used.** A field of `launchOptions` is usable when it is a string with something other than
  white space in it. Anything else is left out and named on standard error by its name in the file: `launchOptions`,
  `launchOptions.<kind>` or `launchOptions.<kind>.<field>`. A kind or a field that the key does not define is ignored
  without a line. The window always opens.
- **Who reads the key from where.** The launcher from the primary checkout, like its other keys
  (`tools/lane-launch.ts:1358`). The conductor as it reads `waveDoneAt` (`tools/conductor.ts:298-314`): from
  `origin/<target>`, or from the primary checkout under `"artifacts": "local"`. This repository tracks its config
  (`git ls-files .current/.config.json` prints the file), so here a change of the key has to be on `main` before the
  windows that the conductor opens follow it.
- **The order.** `--model` and `--effort` stand after `--settings` and before `-n`.
- **The rules.** Every window, 14 rules for the nine operations of `content/const-15-core-tail.md:12-13`:
  `Bash(git reset:*)`, `Bash(git clean:*)`, `Bash(git rebase:*)`, `Bash(git stash drop:*)`, `Bash(git stash clear:*)`,
  `Bash(git commit --amend:*)`, `Bash(git commit * --amend*)`, `Bash(git push --force*)`, `Bash(git push -f:*)`,
  `Bash(git push * --force*)`, `Bash(git push * -f)`, `Bash(git checkout -- *)`, `Bash(git checkout --force:*)` and
  `Bash(git checkout -f:*)`. `--force-with-lease` and `-f` count as a forced push. A lane's and a conductor's window,
  five more (Q7, Q16): `Bash(git push:*)`, `Bash(gh pr create:*)`, `Bash(gh pr merge:*)`, `Bash(az repos pr create:*)`
  and `Bash(az repos pr update:*)`. No rule names `git merge`.
- ***Probe* of these two lists**, 2026-12-26, in scratch repositories. With the 14: refused `git push --force`, `git push
  --force-with-lease`, `git push origin main --force-with-lease`, `git push -f origin main`, `git checkout -f main` and
  `git stash clear`; run `git push`, `git push origin main`, `git checkout main`, `git stash`, `git stash pop`, `git
  merge --no-ff HEAD` and an ordinary commit. With all 19: refused `git push`, `git push origin main`, `git push
  --dry-run`, `cd . && git push`, `GIT_TRACE=0 git push`, `git log --oneline -1 && git reset --soft HEAD`, `gh pr create`,
  `gh pr merge 1 --auto --merge`, `az repos pr create` and `az repos pr update --id 1 --auto-complete true`; run `gh pr
  view 1`, `gh pr list`, `az repos pr show --id 1`, `git fetch`, `git merge --no-ff HEAD` and an ordinary commit. The
  limits of the survey stand: another spelling runs, and a commit message that holds ` --amend` is refused.
- **Which tests read the command.** The survey lists 13 files by a search for three names. Tried on a copy, the deny
  rules turn four of them red: `test/e443b-window.test.mjs`, `test/e468-close-window.test.mjs`,
  `test/e701-launch-setting.test.mjs` and, through `test/fixtures/e466/harness.mjs`, `test/e515-handover.test.mjs`. Eight
  more call `launchCommand` and compare a window's command with what it returns; they change only if its parameters do.
  `test/e477-slash-fallback.test.mjs` feeds a text of its own to a driver, and `test/e705-role-check-and-start.test.mjs`
  reads the command that the human types, which stays: neither is in the ticket.
- **The done ticket E701.** The title of the test of its scenario S1 says that the settings hold one key only. The test
  is deleted, the test of E718's S5 takes its place, and the verification line of E701's S1 names that test (rulings 19
  and 20 of `docs/discussions/2026-12-03-stale-test-audit.md`). The words "and nothing else is set" of E701's S1 stay
  as they were written; Q7 replaces them.
- **The map.** `docs/agent-map.md:177` names the deny rules beside the prompt, and the citations into the three code
  files are pointed again at the lines they meant. The new words cite no line of a file that the ticket changes:
  `scripts/check-no-comments.mjs --cites` pairs the citations into a changed file with those at the base, one by one.
- **No file under `content/`.** The sentence of B5 is in E719, which owns the integrator SOP in this wave. The command
  that the human types for the first conductor (`content/skill-spec-workshop.md:59`, `docs/config.md:396`) stays.

### E719 — the integrator's window

- **The three cases of Q10.** A lane is printed when a case begins: it holds at this reading and did not at the lane's
  reading before. (a) `status` is `Blocked`. (b) The state cannot be read and could be read before; a lane that appears
  without a readable state has not written one yet and prints nothing. (c) With `--mailbox-root`, the cut's pre-review is
  `missing` or `no-mailbox` (`tools/lane-status.ts:347-405`) and the lane has left the pm step: `cut_approved` is `true`,
  or `last_agent` is not `pm`. A lane that appears and a lane that is gone print nothing while the watch runs. The lines
  at the start, the re-arm command and the exit codes stay. At expiry one line for each lane, with the whole minutes
  since the handoff's `last_updated`.
- **The acks of Q11.** Only in a watched file named `to-integrator.md`: the conductor watches a `to-lane.md`
  (`content/skill-conductor.md:15`) and writes only `type: reply` to the integrator (`tools/conductor.ts:398`), and a
  lane waits with a shell loop (`docs/lane-protocol.md:124-126`). An ack answers a proposal when its `re:` is
  `to-lane#<n>` and message `<n>` of the `to-lane.md` beside it is a `proposal` or cannot be found, or when its `re:` is
  other text that holds the whole `re:` of a `proposal` there. When that file cannot be read, no ack is held. A held ack
  keeps the file's baseline, so the next line for the file covers it; held acks of other files are listed in the same
  reading, and all of them before the line at expiry. So that the one ack that matters names its message, item 1 of the
  mid-wave base fix in `docs/lane-protocol.md:175` has the lane write the pause request's `to-lane#<n>` into `re:`.
- **Where the rule of Q12 stands.** In the integrator SOP on line 5, the empty line after the title, so that no line
  moves: the map cites 29 places of that file by line. In the coordinator SOP as a paragraph of its own after the title
  of `content/coord-01-core-head.md`, which the map does not cite by line. The coordinator's rule names the seven files
  by their pattern, the three that only Claude Code is served, and the two ways a workspace replaces them
  (`docs/config.md:660`, `:673`). `tw_switch_role` is not the way to read a SOP again: an MCP tool result has a token
  limit (Claude Code documentation), and the two SOPs are the long ones.
- **Sentences that follow from Q10 and Q11.** The two-hour idle stop (`content/skill-integrator.md:99`) counted "the
  last lane state change (a `lane-status.mjs --watch` transition)"; it now counts every lane's last state write, from
  the minutes at expiry. The bullet on a message unacknowledged for 20 minutes (`:110`) has the integrator read the
  lane's `to-integrator.md` first, since an ack may be held.
- **The sentence of B5** names `launchOptions.integrator`, which E718 builds. The two tickets are in one wave and reach
  `main` in the wave's one pull request; neither needs the other's code for its tests, so there is no dependency. If
  E718 is stopped and E719 merges, the sentence names a key that does not exist until E718 is done.
- **The budget test** (Q13, Q15). Sizes in characters at `d10315a7`, measured with the test's own method: lean bundle
  26,962; `skill-pm` 20,054; `skill-spec-workshop` 16,469; `skill-sr-engineer` 7,394; design-arm constitution 41,145;
  teamwork bundle 84,009, and 84,489 with the paragraph of Q12; non-design constitution 34,198. The cap of
  `skill-sr-engineer` (3409 tokens of four characters, 13,636 characters) had room for 6,242 characters. Lower bounds:
  960, 6,628 and 7,136 characters, against 1,463, 6,947 and 7,453 measured. Two tests read the numbers of that file and
  measure in characters after the change, under their old titles: S5 of `test/e516-spec-workshop-git-grant.test.mjs`
  and S3 of `test/e517-coord-batch-stop-lease.test.mjs`. `test/e269-budget-title-sync.test.mjs` needs no change. Not in
  the ticket: `scripts/measure-context-cost.mjs` with its `~tokens` column, and the two caps of 550 tokens in
  `test/e610-post-split-wording.test.mjs:178` and `test/feature-scope-gate.test.mjs:53`.

### E720 — ticket-reviewer

- **Where the rule of Q4 stands.** At the start of `content/skill-ticket-reviewer.md:16`, before the question that opens
  the checks. The paragraph under *What you read* cannot take it (three tests of done tickets want its sentences next to
  each other and its last sentence last), and a paragraph of its own would move lines that the map cites 13 times.
- **What is read whole.** The record, the ticket files and the design file. Everything else is opened where a citation
  points or a search finds a name.

### E721 — the usage report

- **One script, no module.** `scripts/usage-report.mjs` imports only Node's own modules, like
  `scripts/mailbox-watch.mjs`; nothing under `tools/` or `dist/` changes, so `CLAUDE.md`, whose line 226 the map cites,
  needs no new line.
- **Which sessions.** Those whose first `cwd` is the workspace, inside it, or inside the lanes root, whose default is
  where `agc feature start` puts worktrees (`bin/agc-init.mjs:1947-1950`). A lane's records outlive its worktree, so
  `git worktree list` is not the source.
- **Kinds.** `lane` by the directory; otherwise the first agc prompt in the record; otherwise `other`. Subagents are
  listed under their session by the `agentType` of their meta file.
- **Three files.** A session's record, the records of its subagents, and the file of model calls beside them, which
  holds the requests that compact a conversation (the note on *transcripts* at the top of this record). Such a request
  is the line whose `attachment.came` has a `usage`; its model is on the `sent` line that two steps of `parentUuid` lead
  to, since the calls of a session can overlap. The file does not say whose conversation was compacted, so the report
  lists these requests under their session as a part of their own, `call:compact`.
- **A request** is one message id, counted once, the first line of it; a message of the model `<synthetic>` is none.
  Measured on this machine's records of this repository: 66,087 requests, each with an id and a time, 15 of them
  `<synthetic>` with no tokens; where an id has several lines (4,499 requests in 221 records) their numbers are the
  same; no id is in two files; each of its 1,204 subagent records has a meta file. A window opened by hand carries
  no name in its record, one opened by the launcher the name given with `-n`, so the kind comes from the prompt.
- **Figures.** Requests, input, cache write and its one-hour part, cache read, output, for each model; for a main
  session also the context of its first request and its largest. Tokens only: prices change and differ by plan.
- **Documented in `docs/install.md`**, in a new last section, which moves no line that the map cites.

### For the human, not a ticket

- A9's first step in the draft, registering the usage hook and setting `tokenBudgetPerFeature`, is not taken (Q6): the
  report needs neither.
- Which model and effort each kind of window gets is the human's setting, after E718 is merged. This run sets none.
- Until E718 is merged, a window that the launcher or the conductor opens runs on the user's default model, which on
  this machine is `fable` since 2026-12-25.

## Trial

Done on copies of `main` @ `d10315a7` that are no git checkouts. In such a copy eight tests fail without any change:
`test/e178a-integrator-role.test.mjs` (1), `test/e522-check-doc-reads.test.mjs` (4), `test/e538-no-doc-reads.test.mjs`
(2) and `test/release-staging.test.mjs` (1).

- **E718**, the deny rules only: 5,398 tests, 21 failed, 13 of them from the change, in the four files named above.
- **E719**, the wording, and trial code for the quiet status watch and the held acks: 5,398 tests, 20 failed, 12 of them
  from the change: six in `test/e178b-lane-watch.test.mjs`, one in `test/e223-watch-rearm-gone.test.mjs`, the teamwork
  cap of `test/context-budget.test.mjs`, the two tests that re-measure it, and two that compare the composed coordinator
  SOP with its golden. A new capture changed `test/fixtures/compose-golden/skill-coordinator-monolith.txt` and no other
  golden. No test of the mailbox watch and no test that reads a sentence of the two SOPs failed.
- **E720**: 5,398 tests, 9 failed, one of them from the change, S4 of `test/e481-ticket-reviewer.test.mjs`. Two other
  places for the sentences were tried first and broke tests of done tickets.
- **Line numbers.** On a scratch clone with the texts of E719 and E720 applied, every sentence that the tickets quote
  as the old text was found once, on the line the ticket names; `scripts/check-no-comments.mjs --cites` exited 0 against
  `d10315a7`, with one note to check by hand (`content/skill-ticket-reviewer.md:16-39`, whose first line changes and
  still opens the checks); `npm run check:agent-map` exited 0.
- **Commands.** Each `command` verification that asks for a change exits 1 on the unchanged tree. Those of E718 S7,
  E719 S11 and E721 S9 exited 0 on a copy with the text filled in. The three that only compare citations exit 0 before
  and after.
- **E721** was not built. Its rules were run as a throwaway script over this machine's records, 1.29 GB, in 13
  seconds. For 2026-12-25 it gives the three integrator windows 84,726 thousand cache-read tokens, the sum of W1, W2
  and W0 in the survey, and the requests that compact a conversation as stated at the top of this record.
- **The command of E718** is 661 bytes for a lane of this repository where it is 178 today, and 708 with a model and an
  effort. It was not typed into a real window; the ticket states the limit of a typed line.

## Tickets

| ticket | what it does | rulings |
|---|---|---|
| E718 | a window that the launcher or the conductor opens takes its model and effort from `launchOptions`, and refuses the git operations its roles may not run | Q2, Q7, Q8, Q9, Q16 |
| E719 | the integrator's watches wake it only for what it must act on; the two long SOPs are read again after a compaction; the context budget counts characters | Q2 (the sentence of B5), Q3, Q10, Q11, Q12, Q13, Q15 |
| E720 | ticket-reviewer opens the cited lines and what its judgement needs, never a whole file, diff or log | Q1, Q4 |
| E721 | a report script adds up the tokens of a run from Claude Code's session records | Q6 |

Q5 and Q14 need no scenario: Q5 takes nothing in, and Q14 is the cut itself.

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E718 | — |
| 1 | E719 | — |
| 1 | E720 | — |
| 1 | E721 | — |

No file is in the allowed paths of two tickets. Of the files that lanes share in this repository, `docs/agent-map.md`
is E718's alone, and `content/skill-integrator.md`, `content/coord-01-core-head.md`, the golden of the coordinator SOP
and `test/context-budget.test.mjs` are E719's alone; `content/skill-ticket-reviewer.md` is E720's.

## Review

2026-12-26, ticket-reviewer as a subagent, in the full steps, 2 rounds, 4 challenges (1 blocking, 3 advice), all closed by
changes. The blocking one: E721 read a session's record and the records of its subagents, while Claude Code writes the
requests that compact a conversation to a third file; the ticket now reads that file and lists those requests as a part
of their own, with a scenario for it. The advice: the *transcripts* figures of this record have the same gap, now stated
in its method paragraph with the measured size; the teamwork bundle with the paragraph of Q12 has 84,489 characters,
not 84,485; and the longer command of E718 was never typed into a real window, so the ticket now gives its length and
the limit of a typed line. Each was measured again by spec-workshop before the change. Round 2 replied `close`. The
reviewer did not run the whole suite, and it took the *probe* and *transcripts* figures as this record states them.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-26 | human | The ticket files E718–E721, the wave table (wave 1: E718, E719, E720 and E721, no dependency), the rulings Q1–Q17, which the human confirmed as their own after accepting every recommendation unchanged, and the points under *Settled while cutting*. | this spec-workshop session ("Q17 照建議, 裁決是我的, 核准") |
