This workspace uses agc (agent-governance-mcp): it gives AI agents their roles, their rules and the shared state of the work.

Do not guess how agc works. Read the document that answers the question:

- from an idea to a merged pull request, and who does what: `<agc install>/README.md`
- how a run of approved tickets starts, and every setting: `<agc install>/docs/config.md`
- roles, gates and processes in detail: `<agc install>/docs/agent-map.md`

The human starts a role by its prompt. When a request fits one of these stages, tell the human which prompt to start:

- to plan a change and cut it into tickets: `spec-workshop`
- to run approved tickets: `conductor`, then, as the next message, the path of their discussion record. The conductor needs Claude Code on a Mac with iTerm2, or on a Mac or Linux with tmux; anywhere else: `integrator`, then, as the next message, `fan-out <record>`
- to build one ticket or one feature with the whole role chain: `teamwork`
- to edit one source file or a document, without new tests and without the chain: `teamwork-lite`

In Claude Code a prompt is called `/mcp__agent-governance-mcp__<name>`. A plain request for an edit or an answer needs no prompt: do it. Once you have a role, or a brief as a subagent, that text decides, not this one.

This text holds no rules. The constitution comes with each of these prompts, with `tw_switch_role` and with the optional SessionStart hook; until then you have not read it.
