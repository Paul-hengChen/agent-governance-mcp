# Review — T-E475-01

covers: T-E475-01, T-E475-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Batched round: T-E475-01 (qa: `test/e475-init-clean.test.mjs`, expected-red manifest, tests report) and T-E475-02 (sr: `bin/agc-init.mjs`).
- Fix: on a fresh scaffold whose `.current/_primary/tasks.md` is not git-ignored, `agc init` writes the three files the server's E125a `_primary` forward migration would write (v2 index `tasks.md`, `.current/_primary/tasks.md`, `.current/tasks-index-receipt.json`). Otherwise it writes the same plain `tasks.md` as before, skipping files that already exist.
- Scope: only `bin/agc-init.mjs`, `test/e475-init-clean.test.mjs`, `specs/e475-init-clean.md`, `qa_reports/`, `.current/e475/**`, and the two Verification lines in `docs/tickets/E475.md`. All of these are owned paths.
- Verdict: APPROVED.

## AC Completeness
S1 — implemented — bin/agc-init.mjs:737-739 (`primaryLayoutWanted` / `primaryLayoutFiles`, bin/agc-init.mjs:817-861); test S1 green.
S2 — implemented — skip-if-exists is unchanged (bin/agc-init.mjs:740-748). `primaryLayoutWanted` returns false when any of the three files exists. Test S2 green.

## Correctness
- **S1 interpretation is honest to the ticket.** The ticket says "the first `tw_get_state`". The test checks that literal case first (a fresh server, `tw_get_state` alone, porcelain empty). It then checks the Pre-Flight sequence an agent actually runs (`tw_get_state`, then `tw_detect_drift`, then `tw_get_next_task`), which is the read that wrote the files the ticket's Context names. The spec records this reading. The test does not weaken the ticket; it is strictly stronger.
- **The tests prove the scenarios.** S1 uses the real stdio server and real git repos, with `--untracked-files=all`, in both `repo` and `local` modes. Negative control: I ran the same test file against a `git archive` of the base 437661ac (outside the worktree, using this lane's `dist/`). S1 failed there and S2 passed, which matches the manifest. At HEAD both pass. S2 compares the path set and the bytes of `tasks.md` plus everything under `.current/`, for repo mode, local mode and a rewound pre-E475 v1 workspace.
- **Bytes are derived from the migration, not equal by coincidence.** The `TASKS_INDEX_NOTICE` text matches tools/tasks-lane-migrate.ts:24-25 exactly. The layout matches `migratePrimaryForward` (tools/tasks-lane-migrate.ts:271-277): `sentinel + body` for the ledger (no Closed Lanes section, so the body is copied verbatim), `sentinel + notice + "\n" + body` for the index, and `{"bodySha256":sha256(body)}\n` for the receipt. `normalizeIndexBody` is the identity on the canonical template. The receipt is computed with `node:crypto`, not hard-coded. I checked this directly too: init at HEAD compared with init at base followed by a server `tw_get_next_task` migration gave IDENTICAL bytes for all three files.
- **Predicate parity.** `primaryLedgerIgnored` copies `isLanePathIgnored` (tools/tasks-lane-migrate.ts:318-336): the same `git check-ignore -q --` call, relative path, cwd = workspace, 5 s timeout, and any error counts as not ignored. It runs after init's own info/exclude step (bin/agc-init.mjs:733 follows the exclude blocks), so `--artifacts=local` sees `.current/` as ignored and keeps the old v1 scaffold.
- **Edge cases I ran (scratchpad harness, real server):**
  - Subdirectory init (`repo/pkg`, `--artifacts=repo`): trio written relative to the subdirectory, and porcelain is empty after the read sequence.
  - Non-git directory: trio written in both repo and default modes. The server's predicate also treats a directory with no git as "not ignored" and would migrate, so this is consistent. Reads changed no file.
  - HEAD on `feat/e999-x` (the server resolves lane `e999`, not `_primary`): tree clean after reads, and the `tw_detect_drift` and `tw_get_next_task` output is the same as at base. No regression.
  - Partial pre-existing state (only `.current/_primary/tasks.md` present): the plain v1 `tasks.md` is written, no receipt and no overwrite. This matches the spec's "skip-if-exists otherwise".
- `recommended`: in a non-git directory with the default `--artifacts=local`, init now writes the v2 trio instead of the v1 `tasks.md`. This is correct by the spec's predicate rule (the server would migrate there too). It contradicts the dispatch brief's loose wording "local-mode scaffold unchanged", which only holds inside a git repo. A one-line CHANGELOG mention at release would help adopters. Not a defect.
- `optional`: S1 cannot detect a wrong receipt hash, because reads never re-check the receipt. The byte-equality check above covers this for this round. A future test could pin the trio against a server-migrated copy.

## Quality
- `Created:` ordering keeps `.current/.config.json, tasks.md` adjacent (the p0-onboarding test pins this and passes). The new paths follow.
- Naming and structure match the surrounding helpers (`execFileSync` argv discipline, `path.join` rel constants).
- Comment check (5d): `agc check — comments` reports two `long-block` warnings, both in the test file and none in `bin/agc-init.mjs`:
  - test/e475-init-clean.test.mjs:1 (12 lines): kept. This header states the public-interface-only harness contract (CLI plus real stdio server, no `dist/` import), which a maintainer needs before changing the harness.
  - test/e475-init-clean.test.mjs:169 (9 lines): kept. It records why a "first `tw_get_state`" scenario calls three tools, and a reader of the assertion would otherwise take that for scope creep.
  - `recommended`: trim both to 7 lines or fewer in a later touch, since these are the only two `long-block` warnings under `test/`.
- The bin comments are short WHAT/WHY lines citing the source function. No information-hygiene concern: no secrets, no personal data, no adopter-irrelevant paths in shipped `content/**`.

## Architecture
No architecture spec (single-module bugfix, no architect hop). The fix stays in the CLI scaffold, as the ticket's Out-of-scope requires (no `.ts` or `dist/` change). The duplicated notice and sentinel literals are the spec-sanctioned option, guarded by S1.

## Security
`git check-ignore` runs through `execFileSync` with an argv array (no shell) and a constant relative path, with stdio ignored and a timeout. Files are written only under the init cwd. No new input crosses a trust boundary.

## Performance
Adds one `git check-ignore` spawn (5 s cap) and three `existsSync` calls per init. This is a CLI path run once, not a hot path. No regression.

## Verdict
APPROVED. Both scenarios are proven by real-server and real-git tests that were red at base and are green now. The scaffold bytes match the server's migration exactly, and the full suite is 5010/5013 with 0 failures and 3 skipped.
