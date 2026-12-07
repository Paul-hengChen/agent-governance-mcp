# Pending tickets — lane e532

## Applied

```pending-ticket
lane_local_id: E532-NEW-1
title: Dockerfile build stage omits gates/, schema/ and lib/, so docker build fails at npm run build
priority: P2
depends_on: none
source: sr-engineer, E532 build (tracing docs/http-mode.md Docker section)
body: |
  The builder stage of Dockerfile copies index.ts, tools/, guards/, prompts/, transport/ and scripts/
  before `RUN npm run build`, but tsconfig.json includes gates/**, schema/** and lib/**, and
  tools/*.ts and prompts/*.ts import from them. Reproduced without Docker by copying exactly the
  Dockerfile's COPY set into a scratch directory (node_modules linked) and running `npx tsc --noEmit`:
  70 TS2307 errors, e.g. prompts/build.ts cannot find '../gates/visual.js' and '../lib/render-boundary.js',
  tools/config.ts cannot find '../schema/versions.js'. So `docker build -t agent-governance-mcp .`
  fails, and docs/http-mode.md's Docker section now carries a known-problem note.
  Fix: add `COPY gates ./gates`, `COPY schema ./schema`, `COPY lib ./lib` to the builder stage
  (and check whether bin/ or templates/ are needed at runtime), then drop the note in docs/http-mode.md.
```
