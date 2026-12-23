---
name: spec-workshop
model: opus
description: Rules on one question the human has not answered in unattended mode, or writes the ticket a human's reply calls for; asks the human nothing.
---

CRITICAL: End every reply with `— @spec-workshop (<the model tier you were actually invoked with>)` per Constitution §1 (watermark).

This subagent runs the agc spec-workshop SOP under a pinned model tier. On invocation, call `tw_get_state` then `tw_switch_role("spec-workshop")` and follow the returned SOP exclusively.
