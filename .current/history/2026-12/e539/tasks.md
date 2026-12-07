<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E539-01 [P0] qa-engineer: write E539 S1 as test/e539-dockerfile-sources.test.mjs — every tsconfig.json include entry (dirs via getTsConfigSourceDirs + no-/ single files like index.ts) and specs/qa-flow-enforcement-architecture.md copied by builder-stage COPY lines before RUN npm run build; red until T-E539-02 | depends_on: none
- [x] T-E539-02 [P0] sr-engineer: Dockerfile builder stage adds COPY of gates/, schema/, lib/ and specs/qa-flow-enforcement-architecture.md before RUN npm run build (keep build + checks, runtime stage unchanged); delete the "Known problem" note from docs/http-mode.md, docker build/run example unchanged | depends_on: T-E539-01
- [x] T-E539-03 [P0] code-reviewer: judge E539 — S1 test green + full suite, run S2 command verbatim; S3 is device-or-person (lane stops at stopped — awaiting manual verification after PASS) | depends_on: T-E539-02 (note: S3 pending manual verification (person with Docker))
