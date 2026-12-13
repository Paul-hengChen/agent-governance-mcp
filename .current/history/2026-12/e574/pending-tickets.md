# Pending tickets — lane e574

## Applied

```pending-ticket
lane_local_id: E577-NEW-1
title: E552's ticket file still describes the busy refusal and the wait that E577 replaced with the request queue
priority: P3
depends_on: [E577]
source: e574 coordinator, E577 qa round (integrator ruling to-lane#5)
body: |
  After E577, a --resume-ruled made while a run of the same manifest holds the
  launch lock is queued, and the lane protocol no longer says to wait for that
  run to end. docs/tickets/E552.md is now stale in three places:
  - S3a's Verification line names the test by its old title ("refuses the
    resume with the existing busy reason"), while the test now expects the
    queued result. Rename the test in test/e552-resume-ruled-ticket.test.mjs to
    the queued behaviour and update the Verification line in the same change.
  - S5's command still requires the lane-protocol resume bullet to contain
    等它結束再重跑, so re-running it exits 1. Drop that requirement.
  - The Then sentences of S3a and S4 still say the resume waits until any live
    launcher run has exited. Reword them to the queued behaviour.
  Allowed paths: docs/tickets/E552.md, test/e552-resume-ruled-ticket.test.mjs.
```
