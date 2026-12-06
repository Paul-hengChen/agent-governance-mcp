# Pending tickets — lane e509

```pending-ticket
lane_local_id: E509-NEW-1
title: Coordinator SOP still says a Blocked feature always holds the feature lease
priority: P3
depends_on: [E509]
source: e509 lane, PM cut and integrator pre-review
body: |
  content/coord-03-core-fallback.md line 11 (the Feature-Scope Gate paragraph) says the
  incumbent feature holds the lease while non-terminal, "`Blocked` counts as held". After
  E509 a Blocked handoff whose blocking_reason starts with "stopped — " (a batch-lane
  ticket stop) holds no lease, so the sentence is wrong for batch stops and tells a
  coordinator to wait on a lease that is already free. Update the sentence to name the
  batch-stop exception. Shared generated output (compose goldens, context budget) moves
  with it.
```

## Applied
