# Review — T-E708-01

covers: T-E708-01, T-E708-02, T-E708-03

## Summary
Over stdio the server sends a short introduction as the `instructions` of its answer to `initialize`, only in a workspace with `.current/`; one new text, one new loader, nine tests and six documents (24 files, `c83b6ef4...HEAD`, all inside the lane's owned files).

## AC Completeness
S1 — implemented — index.ts:70-84, prompts/build.ts:53-65
S2 — implemented — prompts/build.ts:55
S3 — implemented — index.ts:71
S4 — implemented — content/server-introduction.md
S5 — implemented — content/server-introduction.md
S6 — implemented — prompts/build.ts:56-57, prompts/build.ts:64
S7 — implemented — prompts/build.ts:59-63, index.ts:75-78
S8 — implemented — README.md, CLAUDE.md, docs/install.md, docs/config.md, docs/architecture.md, docs/agent-map.md:220
S9 — implemented — index.ts:72-78
S10 — implemented — prompts/build.ts:57-63

## Correctness
optional — prompts/build.ts:57 — a `.current/server-introduction.md` that is a dangling symbolic link counts as absent, so the shipped text is sent instead of a reason on stderr; the loader of the other texts treats it the same way.
optional — test/e708-server-introduction.test.mjs — S3 needs the optional dependency `better-sqlite3` and fails without it instead of being skipped; the test report says so.

## Quality
optional — README.md:139-142 — the sentence does not say that the introduction is sent over stdio only; the setup described there is stdio, and docs/config.md, which it links to, says it.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario is met, its test fails when the outcome is wrong, and no finding blocks it.

## Checks by hand
- `content/server-introduction.md` equals the ticket's `text` block byte for byte (1,428 bytes), and the lane did not change that block.
- Every citation in `docs/agent-map.md` of a file this lane changed was read against the final file: index.ts:70-84 and 92-97, prompts/build.ts:53-65, 148 and 398, CLAUDE.md:215 (two places) and 222-236, docs/config.md:21, docs/install.md:265 and 380-382. All are right.
- The statements of the six documents match the code: stdio only, `.current/` only, own file first, an empty file switches it off, read once at the start.
- The last paragraph of the introduction is true for the five prompts it covers: spec-workshop, conductor, integrator, teamwork and teamwork-lite each deliver the constitution in an empty workspace.
- Ten single faults in a scratch copy each turned the matching test red (S1–S7, S9 and S10 each at least once); the unchanged copy was green.
- Line coverage is not measured: the repository has no coverage tool. The scenarios run every branch of both new functions.
- All roles of this chain ran on the same model tier, so shared blind spots are possible.
