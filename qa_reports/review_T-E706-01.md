# Review — T-E706-01

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-24T18:04:11.900Z — FAIL — by code-reviewer

suite-result: 5344/5344 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs)

One round over T-E706-01 to T-E706-05. One required finding, in T-E706-05 and in Text 3 of the spec that it pastes: the documented command for the allowed paths, git diff --name-only <base>...<full commit id>, does not list every path that the merge changes when a file was renamed on either side. Tried in scratch repositories, and with the real ownership check in a clone (exit 1, the old name out of bounds). Everything else is sound: the five texts equal the spec byte for byte, every citation of the changed files in docs/agent-map.md points at its text, the git behaviour that section 6 relies on was confirmed, and ten single-clause changes to the texts each turned their scenario's test red. No coverage figure: no source code changed.

## Expected-Red Diff

- manifest entries: 17
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e706-named-merge.test.mjs S1, in the full suite — passed — pass
- S2 — test/e706-named-merge.test.mjs S2, in the full suite — passed — pass
- S3 — test/e706-named-merge.test.mjs S3, in the full suite — passed — pass
- S4 — test/e706-named-merge.test.mjs S4, in the full suite — passed — pass
- S5 — the command of S5 from docs/tickets/E706.md — exit 0; the command does not look at the path listing that the required finding is about — pass
- S6 — test/e706-named-merge.test.mjs S6, in the full suite — passed — pass

## 2026-12-24T18:22:01.877Z — PASS — by code-reviewer

suite-result: 5344/5344 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs)

Second review, whole feature.

covers: T-E706-01, T-E706-02, T-E706-03, T-E706-04, T-E706-05, T-E706-06

The one required finding of the first review is resolved: the two commands that docs/ticket-format.md now names were compared with the real merge in 399 random scratch repositories (renames of files and directories on either side, edits, deletions, binary files, a file against a directory; 167 with conflicts, each resolved three ways). The only path left out was the new name git gives a file that collides with a directory, which the text names as its exception. The five texts equal the spec byte for byte, the moved citations in docs/agent-map.md point at their texts, and content, tests, pins and golden files are unchanged since the first review found them sound. The ownership check reports 28 files, 0 out of bounds. The scenario check exits 0. No coverage figure: no source code changed.

## Expected-Red Diff

- manifest entries: 17
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e706-named-merge.test.mjs S1, in the full suite — passed — pass
- S2 — test/e706-named-merge.test.mjs S2, in the full suite — passed — pass
- S3 — test/e706-named-merge.test.mjs S3, in the full suite — passed — pass
- S4 — test/e706-named-merge.test.mjs S4, in the full suite — passed — pass
- S5 — the command of S5 from docs/tickets/E706.md, and the two documented path commands in 400 scratch repositories — exit 0; no path of a merge left out but the documented exception — pass
- S6 — test/e706-named-merge.test.mjs S6, in the full suite — passed — pass

