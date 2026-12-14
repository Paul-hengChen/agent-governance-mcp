<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E583-01 [P0] qa-engineer: write docs/tickets/E583.md S1–S5 as tests in new file test/e583-launcher-queue-recovery.test.mjs; record qa_reports/expected-red_e583-launcher-queue-recovery.txt | depends_on: none
- [x] T-E583-02 [P0] sr-engineer: E583 S1 — runLaneLaunch holds an error thrown in the lock loop, releases, re-takes and handles queued requests once, prints later errors to stderr, then throws the original error (tools/lane-launch.ts + dist/tools/lane-launch.*) | depends_on: T-E583-01
- [x] T-E583-03 [P1] sr-engineer: E583 S2 — on taking the lock, remove request-dir .<time>-<pid>-<seq>.json.tmp files whose pid is dead; keep live-pid and no-pid ones (tools/lane-launch.ts + dist/tools/lane-launch.*) | depends_on: T-E583-01
- [x] T-E583-04 [P1] sr-engineer: E583 S3 — print `lane-launch: handling a request queued at <ISO time>, before this run started` to stdout before handling a request whose name time is strictly before the invocation's first lock (tools/lane-launch.ts + dist/tools/lane-launch.*) | depends_on: T-E583-01
- [x] T-E583-05 [P0] sr-engineer: E583 S4, S5 — acquireLaunchLock treats a no-pid lock with now - mtime <= 10 s (injected now) as held (pid -1, no manifest, nothing queued) and removes it only when older (tools/lane-launch.ts + dist/tools/lane-launch.*) | depends_on: T-E583-01
- [x] T-E583-06 [P2] qa-engineer: E583 S6 — shorten test/e577-launcher-request-queue.test.mjs opening comment to at most 7 lines pointing at docs/tickets/E577.md, no qa_reports path; test bodies unchanged | depends_on: none
