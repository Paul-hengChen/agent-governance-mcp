---
name: agc-research
description: The research method of this repository (agent-governance-mcp). It holds where findings go, the form of a finding that a ticket review can check again, how sources are ranked and how deep to go by default. Use when collecting facts from the code or from outside sources for a discussion record, a ticket or a question of the person here. Not an agc role guide.
---
# Research in this repository

Research here feeds a discussion record or a ticket. spec-workshop asks for it, most often from a subagent, before it puts a question to the person. What it takes from your findings goes into the record, and ticket-reviewer then opens every `file:line` and runs every command of that record again. A finding that cannot be checked a second time is of no use here.

## Where your findings go

- Report in your reply to the session that asked. The workshop writes what it uses into its record.
- Write no file in the repository unless the request names one: this repository keeps no research reports.
- Keep fetched pages, clones and your own scripts in a scratch directory outside the repository, and say where they are.

## The form of a finding

One claim, then its source:

- for a fact about this repository, a `file:line`, or the command you ran and what it printed;
- for a fact from outside, the URL, the date you fetched it and the passage word for word;
- for a fact you could not check, the label `unverified` and what you tried. Do not fill the gap from memory.

Before you report, match every quotation against the page you saved (a script over the saved pages is the sure way) and open each `file:line` once more: line numbers move.

## Sources

Give each outside source its tier:

- `T1`: the owner's documentation, a specification, a standard, a peer-reviewed paper;
- `T2`: a recognised author, or the engineering blog of a company that runs the thing, the owner's own blog included;
- `T3`: any other blog, a forum, an answer site.

Rest a recommendation on at least three sources from two tiers, or say that it rests on fewer; say so too when only `T3` supports it. Mark a technical source older than 18 months `(stale)`.

## How deep

Go shallow unless the request says otherwise: your own searches and file reads, with no research harness such as a `/deep-research` skill. Go deep when the request asks for it, or when the decision is one of architecture or strategy and justifies the cost. In a deep run each main claim has a source of the last 12 months, or the report says that none was found. A session that talks to the person tells them before a deep run that it starts many subagents and costs far more, and waits for their word.

## The report

The answer to the question first: the findings, each with its source. Then, when a recommendation was asked for, the one you make, with the option you turned down and why. Last, what is still open and what you left unverified.
