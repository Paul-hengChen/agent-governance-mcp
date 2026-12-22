# Tests — e640-stale-test-cleanup-shard

Delete-only cleanup of 29 owned test files per `docs/tickets/E640.md` `## 逐檔動作`. Placement branch: the dispatch
brief's `Test-file placement` line (edit only the 29 named files, create none). Every action was located by test
title and assertion text; the ticket's line numbers still matched (no diff on these files since `110342d0`).

## Scenario → Test Map

| scenario | covered by |
|---|---|
| S1 | command `npm test` (judge runs it) |
| S2 | command: the ticket's `! grep -nE …` over the 28 non-canonical owned files |
| S3 | command: `test "$(grep -cE … test/e466-prompt.test.mjs)" = 1` |
| S4 | command: `! grep -n "BASE_SOP" test/e445-spec-workshop-questioning.test.mjs` |

## Per-file changes (ticket item → what was removed)

### T-E640-01
- `test/e435-remove-old-path.test.mjs` — :196 `CURRENT_VERSIONS.handoff, 18` and its E591 re-pin comment removed (R4); :326 `CURRENT_VERSIONS.sqlite, 2` removed and "; no SQLite version added" dropped from the AC9 title (R4). Orphan: `CURRENT_VERSIONS` dropped from the import.
- `test/e438-origin-fenced-labels.test.mjs` — site 35 test and its E433 comment, site 36 test, site 45 test removed (R12 5.5). The section comment "sites 17, 36, 39, 40, 42, 45" now reads "sites 17, 39, 40, 42".
- `test/e440-current-rule-wording.test.mjs` — site 1 test and its E433 re-pin comment removed (R12 5.5). `dispatch`/`count` still used by other sites.
- `test/e441-tool-description-contracts.test.mjs` — AC6 removed (R12 5.9). `EXPECTED` still used by AC1.
- `test/e443b-config-ancestry.test.mjs` — `CURRENT_VERSIONS.config, 2` and its import removed; ", schema 2" dropped from the A2-24 title (R4). The fixture's `schema_version: 2` stays (input, not an assertion).

### T-E640-02
- `test/e443b-served-text.test.mjs` — :66–67 own-constant `COPY.launcher` check and comment; (裁定 15) :75–77 loop and :98–100 A2-21 test (own `COPY` vs `BARE_TICKET_RE`). Orphans: `COPY.lpStep1`, `COPY.lpS3`; header A2-21 references. `BARE_TICKET_RE` stays (still used at A2-20 :95, not on the list).
- `test/e443b-window.test.mjs` — A2-17: E477 re-pin comment, the `slashLines` comparison, the "one Unknown command, then accepted" subtest removed. Kept: the resend limit, start-failed, 10 s gap and ready subtests. `SLASH_NEW` stays (10 s gap and driver setup use it).
- `test/e445-spec-workshop-questioning.test.mjs` — the AC1 short-form comparison with the base removed and "short form byte-identical to base" dropped from its title; `BASE_SOP` (with its E428 comment) and the re-pin notice on line 2 removed; AC10 removed whole, both halves (see Open Interface Details). Orphans: `stripRationale`, `stripOriginTags`, `ALL_GATE_CODES`, `dispatchView`, `REPO_ONLY`, `WRITE_TOOLS`, `TASK_SKIP_STARTS`, `taskAliasCount`, `NUMBERED`; the header text about the frozen base and AC10.
- `test/e448-judge-evidence-checks.test.mjs` — :339 `GATE_REGISTRY.length, 27`; :232–235 gate 27, pipeline names, step-15 name/codes; the AC3 title now reads "AC3: SQLite judge PASS with no code-review rows is accepted". Orphans: `PIPELINE_NAMES` and comment, `UPDATE_STATE_GATE_PIPELINE` import.
- `test/e449-verify-before-asserting.test.mjs` — AC5 removed (R12 5.9). Orphans: `BASE_SEC7_BEFORE`, `BASE_EXTREF_FULL`/`_LEAN`, `expectedSec7`, `MODES`, `count`, `SEC7_HEAD` (not used by AC6), `makeWorkspace`/`buildText`/`hookText`/`FEATURE`/`LITE`/`CHAIN`, their imports, and the header's AC5/BASE_SEC7 text. Kept: `C_E449` (AC6).

### T-E640-03
- `test/e453-served-text-v5.test.mjs` — AC25 (incl. the `!existsSync` check) and AC27 removed; `BASE_GATE_CODES`, `BASE_CONTENT_FILES`, `BASE_CODE_SETS`, `DISPATCH_TIERS`, `BASE_TOOL_SHAPE`, `E592_GONE`, `E592_CODE_SETS`, `E612_GONE_CODES`, `E612_GONE_FILES` and their comments removed (each confirmed unused elsewhere). The header AC range drops AC25/AC27.
- `test/e465-config.test.mjs` — S1 `CURRENT_VERSIONS.config, 2` and its import removed (R4). The S1 title has no schema wording, so it stays unchanged. S7: the script-header comment comparisons removed, the usage-line check kept, and the title now reads "S7: the launcher's usage line names --wake-weekly and --close-finished" (R7). Orphans: `HEADER_USAGE`/`_OPTIONS`/`_RELAUNCH`/`_RESUME` and their comments, the header WHY's script-header clause.
- `test/e466-prompt.test.mjs` — :156 `prompts/conductor.ts` header-comment check removed (R7); :109 title now reads "the prompt list holds conductor tenth, followed by ticket-reviewer" (R9); :132 now compares with `PROMPT_REGISTRY.length` (R4). :118 canonical `PROMPT_REGISTRY.length, 11` untouched.
- `test/e476-origin-main-reads.test.mjs` — the duplicate checks from :187–189 (sop.reads appears once, no ticket id, no Task) removed (R12 5.9); the title now reads "…from the primary checkout or origin/<target>, never from the working tree" (R9). Kept: the anchor order (:184–186) and the composed-prompt checks. Orphan: `BARE_TICKET_RE`.
- `test/e481-ticket-reviewer.test.mjs` — the prompt count and its re-pin comments removed; "fifteenth and" dropped from the title (R4); the `prompts/ticket-reviewer.ts` header-comment check removed (R7).

### T-E640-04
- `test/e489-pr-host.test.mjs` — S5 `CURRENT_VERSIONS.config, 2` and its import removed, "; config schema_version stays 2" dropped from the title (R4). Orphan: `VERSIONS_JS`.
- `test/e492-stage6-any-host.test.mjs` — S4: the E516 swap-back comment, the `BEFORE_CONST15` fixture check, the byte-identical-sentence check and the whole-line freeze removed; the title now reads "…as its integrator clause, before the namespace sentence". Kept: :208–209 and :213. `CONST_OLD` and `BEFORE_CONST15` removed. `swapE516Clause` kept (see Open Interface Details).
- `test/e497-raw-text-tests.test.mjs` — :108 and :128 frozen guards removed; `SW_STEP2_BEFORE` and `TR_CHECK3_BEFORE` removed; S3 :144 is now `check3.endsWith(" " + SOP_TR)` (the `count(text, SOP_TR)` check is kept). Orphans: `SW_TAIL`; the header and section comments about frozen pre-change lines.
- `test/e498-pr-auto-merge.test.mjs` — S1 `CURRENT_VERSIONS.config, 2` and its import removed, the title's schema clause dropped (R4). Orphan: `VERSIONS_JS`.
- `test/e499-batch-rebaseline.test.mjs` — S2 removed whole; the S4 skill-pm line count and the S6 const-08 line count removed, with the line-count clauses dropped from both titles and WHY comments. Orphans: `LP_PARA_BEFORE`, `LP_STOP_BEFORE`, `LP_OVERRIDE_CLAUSE` (S2-only), `PM_LINES_BEFORE`, `CONST08_LINES_BEFORE` and their re-pin comments, `lineCount`.

### T-E640-05
- `test/e509-batch-stop-lease.test.mjs` — the R3 gate-count subtest removed (R4). `GATE_REGISTRY` still used.
- `test/e516-spec-workshop-git-grant.test.mjs` — :113 release-engineer check and :114–122 `BEFORE_LINE` freeze removed; "and is otherwise unchanged" dropped from the S1 title. `BEFORE_LINE`, `E615_OLD_HEAD`, `E615_NEW_HEAD`, `E610_WAS` removed. `OLD_CLAUSE` kept: `OLD_ENDING` uses it, and S2 still uses `OLD_ENDING` (the ticket says "確認無他用").
- `test/e517-coord-batch-stop-lease.test.mjs` — the :34–35 re-baseline comment, `OLD_PAREN`/`OLD_TAIL`, the :68, :69 and :80 absence checks and the :65 fixture check removed; "and the old parenthesis nowhere" dropped from the S1 title. S3's :100 bundle cap untouched (保留).
- `test/e543-coord-lease-pm-path-rule.test.mjs` — :83 and :100 release-engineer checks removed; (裁定 15) :82 and :99 removed-clause checks too. Orphans: `COORD_CLAUSE`, `count`, the S2 WHY comment.
- `test/e557-short-review-report.test.mjs` — the :211 byte-for-byte schema freeze and the :237 sha256 freeze removed, with `AC_BULLET_SHA256` and the `crypto` import. :290 (`SIZE_AFTER = 16466` cap) untouched. `CR_SCHEMA` stays (used at :221 and :293).

### T-E640-06
- `test/e562-agent-map-index.test.mjs` — `BASE_LINE_COUNTS`, its re-pin comments and the line-count assertion removed (R4); :364 now finds the line by content (`lines.filter(l => l.endsWith(...)).length === 1`). `PLACEMENT[].line` stays (S7 :396–397 use it, not on the list).
- `test/e591-retire-visual-round.test.mjs` — (裁定 15) S1 removed whole (covers :88); :123 `CURRENT_VERSIONS.handoff, 18` and :279 `CURRENT_VERSIONS.sqlite, 2` removed. Orphans: `sourceFiles`, `ALL_GATE_CODES`, `TRANSITION_GATE_CODES`, `CURRENT_VERSIONS`, the namespace-import comment about `VISUAL_ROUND_CAP_EXPORTED`; the header now reads "S2-S7".
- `test/e592-fold-lease-scope-codes.test.mjs` — (裁定 15) S6 removed whole (covers :259 and :261). Orphans: `scannedFiles`, the `GATE_REGISTRY`/`ALL_GATE_CODES`/`TRANSITION_GATE_CODES` import, `UPDATE_STATE_GATE_PIPELINE`, the header's registry/pipeline-shrink sentence. `GONE` kept (S2 :113 uses it).
- `test/e607-pm-core.test.mjs` — :264 `next_role="design-auditor"` check removed (R10), with the matching title clause and WHY clause.

## Open Interface Details

- **e445 AC10, added-lines half.** The ticket says "265–287 — 刪整支 AC10" and "27–86 — 刪 `BASE_SOP`" (S4: no `BASE_SOP`). The AC10 added-lines test (old :318–343) diffs the SOP against `BASE_SOP`, so it cannot survive the removal of `BASE_SOP`. I read "整支 AC10" as both AC10 tests (the file header itself said AC10 was split into two halves) and removed both. I did not rewrite the added-lines scan against the live SOP: that would be new test logic, which the ticket does not ask for.
- **e492 S4 `swapE516Clause`.** The ticket range 204–207 covers the `const line = swapE516Clause(const15Line())` line, but kept line 209 needs `TWO_NAMESPACES`, which exists only on the swapped line, and the ticket keeps `swapE516Clause`. So I kept the swap call, removed only the swap-back comment and the `BEFORE_CONST15` checks, and kept 208–209 working.
- **e443b-served-text :95** (`!BARE_TICKET_RE.test(COPY.coord03)`) is the same kind of check as :75–77 and :98–100, but it is not on the list, so it stays.

## Red Reasons

None. This is a delete-only change with no expected-red test; see `qa_reports/no-new-test_e640-stale-test-cleanup-shard.txt`.

## Results

- Each owned file passes on its own with `node --test` (see the hand-off note); all 29 together: 237/237 pass, 0 fail.
- S2: exit 0 (no match). S3: exit 0 (one match, `test/e466-prompt.test.mjs:118`). S4: exit 0 (no match).
- Full suite (`npm test`): exit 0, 5256 tests, 5254 pass, 0 fail, 2 skipped.

## Round 2 — T-E640-08..10: done-ticket Verification lines (R19–R21)

After the round-1 FAIL (check-scenario-tests named done-ticket lines whose tests E640 renamed or deleted), the 19
lines listed in `docs/tickets/E640.md` "已完成票的 Verification 行（R19–R21）" were updated, nothing else in
those tickets. Commit `acfb8ae2` (its own commit; the test edits stay as committed, no history rewrite).

- Renamed (15 lines): new title copied verbatim from HEAD — E466 S1, E476 S3, E481 S1, E489 S5, E492 S4, E498 S1,
  E499 S4, E499 S6, E516 S1, E517 S1, E550 S5, E552 S6, E592 S9, E607 S4, E615 S13.
- Deleted, pointed at a kept canonical test: E592 S8 (the E591 count pin follows the registry) →
  `test/error-code-contract.test.mjs — AC-1/AC-5 (E612): GATE_REGISTRY has exactly 27 entries (…)`, the R4
  canonical gate-count test (in no E63x lane's allowed paths).
- Deleted, command form (each run, exit 0 now; none uses rm/rmdir):
  - E499 S2 → `grep -qF '<lp.override paragraph text>' docs/lane-protocol.md && grep -qE '^- \*\*只在兩種情況停票\*\*.*不停。例外：只因本票改動而紅.*不算越界。$' docs/lane-protocol.md`
  - E591 S1 → `! grep -rnE 'VISUAL_ROUND_EXCEEDED|VISUAL_ROUND_CAP' gates tools schema guards lib prompts transport index.ts dist --include='*.ts' --include='*.js'`
  - E592 S6 → `! grep -rnE 'LEASE_OVERRIDE_AUDIT_MISSING|SCOPE_DECISION_REQUIRED' gates tools schema guards lib prompts transport index.ts dist content --include='*.ts' --include='*.js' --include='*.md'`
  - The 32-entry (E591 S1) and 30-entry / 16-step (E592 S6) counts in those Thens were superseded by later
    re-baselines (now 27 / 15, pinned by the R4 canonical tests); the commands reproduce the absence facts.
  - Sanity: the same grep args do find a live code (FEATURE_LEASE_HELD: 13 files), so the commands can fail.
- Not used for E591/E592: `test/e35-pipeline-order.test.mjs` "nine removed codes are in no step" — lane e639
  deletes that loop and renames the title.

### Round 2 results

- `node scripts/check-tickets.mjs` on each of the 15 changed tickets: exit 0 each.
- `npm run pretest`: exit 0. Full suite under test-lock with the scenario reporter: exit 0, 5256 tests, 5254 pass,
  0 fail, 2 skipped.
- `node scripts/check-scenario-tests.mjs --results $TMPDIR/e640-results.json`: exit 0 —
  "485 named test(s) in 154 done ticket(s) passed".
