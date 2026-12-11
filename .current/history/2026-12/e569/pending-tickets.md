## Applied

```pending-ticket
lane_local_id: E569-NEW-1
title: The agent map's lane-lifecycle line says finish --abandoned moves the evidence to abandoned/<ticket-id>/
priority: P3
depends_on: [E569]
source: pm, E569 cut, 2026-12-12
body: |
  docs/agent-map.md (Process state machines, Lane lifecycle) says `agc feature finish --abandoned`
  "moves the evidence to `abandoned/<ticket-id>/`". Since E565 (ruling R11) --abandoned deletes the
  lane's tracked reports and added specs with git rm in one commit on the kept branch
  (bin/agc-init.mjs applyAbandonEvidence). E569 re-points only that clause's citation, because the
  ticket rules out other map text. Rewrite the clause.
```

```pending-ticket
lane_local_id: E569-NEW-2
title: The agent map's fan-out manifest Instance names a closed manifest the next fan-out deletes
priority: P3
depends_on: [E569]
source: pm, E569 cut, 2026-12-12
body: |
  The Artifact genealogy entry for the fan-out manifest gives the Instance
  `specs/fanout-agent-architecture-map.md`. Its status line reads 狀態：已結案, so the integrator's
  Stage 1 deletes it at the next fan-out (E568). Replace it with a history instance
  (`git show <sha>:specs/fanout-agent-architecture-map.md`) or a manifest that is still open.
  It is outside E569's scope ("other map text").
```
