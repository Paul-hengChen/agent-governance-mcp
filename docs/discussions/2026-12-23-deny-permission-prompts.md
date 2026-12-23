# Permission prompts in windows that the conductor and the launcher open

Status: approved (2026-12-23)

Numbers go on from `docs/discussions/2026-12-22-unattended-mode.md` (Q1–Q23). Q24, how E697 and E700 verify what a document
says, was ruled in the integrator's session and stands in the Decisions table of `specs/fanout-e694-e700.md`.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q25 | 2026-12-23 | Claude Code still shows a Yes / No box for some commands in bypass mode, and in a background subagent the box waits without a time limit: shall a ticket make every window that the conductor and the launcher open deny such a command instead of asking? | Yes, always, whether or not `unattendedAfterMinutes` is set. The refused agent finds another way; a menu question becomes a text question. Built after E694–E700 | — |

## What was checked

- `launchCommand` (`tools/lane-launch.ts:574`) builds the command for a lane, an integrator and a fresh conductor
  (`tools/lane-launch.ts:896`, `tools/conductor.ts:493`, `:728`); nothing else starts Claude Code. Lines as of `92278e3d`.
- Claude Code 2.1.357, tried in scratch directories: the table in `docs/tickets/E701.md`. The two-minute limit is in the
  changelog of 2.1.281, the setting in that of 2.1.319 and in the settings reference.
- A trial of the change in a clone, with the pinned commands updated: the 43 test files on the launcher and the conductor
  pass; the whole suite was not run.

## Ticket review

2026-12-23 — short form, ticket-reviewer subagent, one round: `close`, no blocking challenge, six points of advice. All six
were taken into the ticket's Context and this record; no scenario changed.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-23 | human | Ruling Q25 and ticket E701, built after E694–E700 | this session |
