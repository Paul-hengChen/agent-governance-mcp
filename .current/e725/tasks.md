<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E725-01 [P0] qa-engineer: write the S1 test test/e725-integrator-stop-mail.test.mjs (named as in docs/tickets/E725.md S1), red first, listed in qa_reports/expected-red_e725-integrator-stop-mail.txt (1 file, at most 150 lines) | depends_on: none
- [x] T-E725-02 [P0] sr-engineer: S1 — add the ticket's quoted stop bullet verbatim to content/skill-integrator.md directly after line 278; lines 1-278 unchanged (1 file, 1 line) | depends_on: T-E725-01
- [x] T-E725-03 [P0] sr-engineer: S2, S3 — the three statements in docs/unattended-mode.md (Asking and waiting: question timed subject and mailed notice; Questions left to the human: mail once more), all below line 205; run the S2 and S3 commands after the commit (1 file, at most 30 lines) | depends_on: T-E725-01
