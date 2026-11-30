# Pending tickets — lane e469

## Applied

```pending-ticket
lane_local_id: E469-NEW-1
title: tw_switch_role serves role SOPs with the literal <agc install> placeholder
priority: P2
depends_on: [E469]
source: pm, e469-install-path cut (2026-11-30)
body: |
  E469 replaces `<agc install>` with the serving install root only in prompts/build.ts
  buildPromptForRole. tools/role.ts switchRole (behind tw_switch_role) composes the same
  skill text through applyTextTransforms but is outside E469's allowed paths, so a role loaded
  by the tw_switch_role fallback still reads the bare placeholder and can resolve it to the
  wrong checkout (the failure E469 fixes for prompts). The SessionStart hook
  (bin/agent-governance-context.mjs) is excluded from E469 by the integrator's cut.
```
