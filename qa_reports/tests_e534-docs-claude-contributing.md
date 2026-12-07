# Tests — e534-docs-claude-contributing (T-E534-01)

Ticket: `docs/tickets/E534.md` (S1–S3). Spec: `specs/e534-docs-claude-contributing.md`.

## Test-file placement

Branch acted on: the dispatch brief's `Test-file placement` line — no new or changed `test/` file (ticket ruling R11: no test reads `CLAUDE.md` or `CONTRIBUTING.md`). S1 and S2 are `Verification: command` scenarios; the judge runs each command verbatim. No `test/` file was added or edited, so the regression suite is unchanged by this hop and was not re-run.

## Scenario → Test Map

| Scenario | Verification | Run on unchanged files (HEAD `2992ddb5`) | Expected after build |
|---|---|---|---|
| S1 — adapter block unchanged | command (ticket S1 line, verbatim) | exit 0 (green) | exit 0 (green) — must stay green |
| S2 — known errors gone | command (ticket S2 line, verbatim) | exit 1 (red) | exit 0 (green) |
| S3 — human accepts the two guides | device-or-person | not run | the human reads both files on the PR after code-reviewer PASS |

### S1 command (run from the worktree root)

```
node -e "const cp=require('child_process'),fs=require('fs');const blk=t=>t.slice(t.indexOf('<!-- BEGIN agc-adapter -->'),t.indexOf('<!-- END agc-adapter -->'));const before=cp.execFileSync('git',['show','fd387d58:CLAUDE.md'],{encoding:'utf8'});if(blk(before)!==blk(fs.readFileSync('CLAUDE.md','utf8')))process.exit(1)"
```

Result now: exit 0. Baseline `fd387d58` resolves (`git rev-parse --verify fd387d58^{commit}` → `fd387d588932776fd796f4a420a3fc208e950a37`); markers sit at `CLAUDE.md:238` and `:252`. Intent: R19 — the managed adapter block is owned by `agc init`, so the rewrite must leave it byte-for-byte. Removing either marker makes the command fail (the sliced text differs from the baseline block), so it does not pass vacuously.

### S2 command (run from the worktree root)

```
node -e "const fs=require('fs');const c=fs.readFileSync('CLAUDE.md','utf8');const out=c.slice(0,c.indexOf('<!-- BEGIN agc-adapter -->'))+c.slice(c.indexOf('<!-- END agc-adapter -->'));const k=fs.readFileSync('CONTRIBUTING.md','utf8');const bad=[];if(!c.includes('AGC_SERVER_ROOT'))bad.push('AGC_SERVER_ROOT');for(const [n,t] of [['CLAUDE',out],['CONTRIBUTING',k]]){if(t.includes('.current/handoff.md'))bad.push(n+' flat handoff');if(/\bv[34]\.\d+/.test(t))bad.push(n+' version label')}if(/twelve|\b12 \x60?tw_/i.test(k))bad.push('twelve tools');if(bad.length){console.error(bad);process.exit(1)}"
```

Result now: exit 1, stderr:

```
[ 'AGC_SERVER_ROOT', 'CLAUDE version label', 'CONTRIBUTING flat handoff', 'CONTRIBUTING version label', 'twelve tools' ]
```

Intent: R1/R6/R27 — the living guides describe only the current tool: the main override name, the lane-scoped handoff path, no version labels, and the true tool count. Note: `CLAUDE flat handoff` does not fire today (CLAUDE.md already writes `.current/<lane>/handoff.md`); the rewrite must keep it that way.

## Open Interface Details

None. Both commands are fixed verbatim by the ticket.

## Red Reasons

- S2 (command) — red: `CLAUDE.md` and `CONTRIBUTING.md` are not yet rewritten; CLAUDE.md lacks `AGC_SERVER_ROOT` and carries `v3.`/`v4.` labels outside the adapter block; CONTRIBUTING.md names `.current/handoff.md`, carries version labels and says twelve tools.

## CI Runnability

Both commands are headless one-liners (node + git), no human interaction. S3 is device-or-person by design.
