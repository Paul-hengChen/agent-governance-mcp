# Tests — e527-doc-reads-lane-b (T-E527-01)

Deletion-only ticket (docs/tickets/E527.md, spec specs/e527-doc-reads-lane-b.md @ 17d1ec51). Test-file placement
branch acted on: the dispatch brief's line — the 11 owned test files only, no new test file.

## Scenario → Test Map

| scenario | verification | test |
|---|---|---|
| S1 | command (check-doc-reads.mjs over the 11 files) | none — command scenario, judge runs it |
| S2 | command (node --test over the 11 files) | none — command scenario, judge runs it |
| S3 | command (check-tickets + check-scenario-tests --run) | none — command scenario; needs T-E527-02 (sr-engineer) first |

## Per-file changes

| file | tests before -> after | deleted | retitled (exact new title) |
|---|---|---|---|
| test/e329-integrator-sop-followups.test.mjs | 10 -> 8 | AC-E334-1, AC-E334-2; in AC-E334-3 the LP finish-sentence assert; in AC-E327-2 `s3`, `b`, the §3-exception and addendum asserts; consts LP, ADD, S4, LP_TEMPLATE, LP_TARGET, LP_COMMIT; header "lane-protocol §3/§4," | `AC-E334-3: Stage 6 findings sub-bullet; e246-pinned fragments intact`; `AC-E327-2: qa SOP within byte cap` |
| test/e349-integrator-repo-facts.test.mjs | 2 -> 2 | in AC-E349-2 everything but `called` and the six-tool `called.has` loop; consts ADD, addLines; header read-target | `AC-E349-2: the SOP calls fanout, mailbox-watch, lane-status, merge-invariants, test-lock and batch-summary through the install path` |
| test/e351-lane-protocol-gaps.test.mjs | 8 -> 3 | AC-E352-2, AC-E351-2, -3, -4, -6(d); in AC-E352-1 `s1`, the line-count and S1_OLD asserts; in AC-E351-1 `s3`, commit-bullet and nextLine asserts; GENERIC, LINES, count, sec, nextLine, S1_OLD, S3_COMMIT_KEPT, S3_HARVEST, S4_COMMIT_KEPT, S4_LOCAL; WHY header rewritten | `AC-E352-1: the §1 agc fallback line still defers the build command (見補充規則)`; `AC-E351-1: the local-mode bullet names artifacts: local, .current/, root tasks.md, qa_reports/, review_reports/, git add -f and specs/`; `AC-E351-5: the path lists match bin/agc-init.mjs constants` |
| test/e355-integrator-generic-wording.test.mjs | 4 -> 3 | AC-E355-3; in AC-E355-4 the three count(ADD) asserts, `list`/`named` and their asserts; const ADD; header two phrases | `AC-E355-4: the load-sensitive bullet says the E238 sites are off the list` |
| test/e383-lane-ledger-worktree.test.mjs | 7 -> 6 | AC-E383-7; header "and AC-E383-7" | — |
| test/e385-worktree-evidence.test.mjs | 7 -> 6 | AC-E385-8 and its banner; header "and AC-E385-8" | — |
| test/e416-filing-bar.test.mjs | 8 -> 6 | lane-protocol §4 test; CLAUDE.md fix-spec test | — |
| test/e430-mailbox-outside-lane.test.mjs | 5 -> 5 | in AC2 everything but LEAD, RULES, the C-LP1 comment and loop; consts LP, LP_RULE6; header two phrases | `AC2: the C-LP1 Copy holds the block lead and the four rule sentences` |
| test/e471-ticket-bookkeeping.test.mjs | 10 -> 8 | S6 (and banner), E479 S4; header S-ranges and the boundary line | — |
| test/e499-batch-rebaseline.test.mjs | 6 -> 5 | S1; in S2 `lane`..`LP_REBASELINE` count (guards kept); TF_REBASELINE, LP_REBASELINE, TF_BEFORE, TF_AFTER, SUMMARY_ITEMS, norm; header Copy list / read sentences | `S2 — The batch-lane frozen guards hold: both lp.override anchors are in the cut-base paragraph and the cut-base stop bullet ends with 不停。` |
| test/e508-fresh-session.test.mjs | 11 -> 11 | in S9 the lane-protocol half; const LP; WHY trimmed | `S9: the texts say one session per ticket — the served integrator SOP Lifecycle row 4, launcher sentence and 5a` |

Total: 93 -> 78 tests (15 deleted). No file deleted. Every kept assertion byte-unchanged (per the spec's [S2-literal] rule).

## Command results (at the qa-engineer commit)

- S1 (verbatim from docs/tickets/E527.md): exit 0.
- S2 (verbatim from docs/tickets/E527.md): exit 0 — tests 78, pass 78, fail 0.
- `node scripts/check-doc-reads.mjs <file>` per file: exit 0 for each of the 11.
- S3: not run here — needs T-E527-02's Verification-line edits (sr-engineer).

## Open Interface Details

None (deletion-only).

## Red Reasons

None — nothing red. See qa_reports/no-new-test_e527-doc-reads-lane-b.txt.
