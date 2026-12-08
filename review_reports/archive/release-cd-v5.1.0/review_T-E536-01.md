# Review — T-E536-01

covers: T-E536-01, T-E536-02, T-E536-03, T-E536-04

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
- Docs-only rewrite of `docs/lane-protocol.md`, `docs/lane-protocol-addendum.md`, `docs/ticket-format.md` (diff `d79f7275...HEAD`), plus the qa expected-red manifest and scenario map; no test file changed.
- S1, S2, S3 Verification commands, run verbatim from the worktree root: all exit 0. The known errors the ticket lists are gone; the ticket ids that remain are format examples (`T-E178A-01`, `E900`, `E899`), not history.
- One fact sr-engineer added to the addendum is false: §5 says this repo's bookkeeping has only the one `check:bookkeeping` step, but the release prepare step also runs `check-bookkeeping.mjs`.
- Verdict: CHANGES_REQUESTED (one `required` finding, implementation defect, T-E536-03).

## AC Completeness
- S1 — implemented — `docs/lane-protocol.md`: sections `1234567`, `### 批次 lane` in §3, none of the forbidden strings; command exit 0.
- S2 — implemented — `docs/ticket-format.md` `### Tests never read documents` + the `check-doc-reads.mjs` paragraph + `(--results … | --run) [--tickets <dir>]` usage; the example ticket passes `check-tickets.mjs` (4 scenarios, 0 problems); command exit 0.
- S3 — partial — `docs/lane-protocol-addendum.md`: the command exits 0 (headings §1–§5, §7; no `\d{3,}/\d{3,}`), but the spec's requirement that every concrete fact the addendum keeps is checked against current code fails at §5 (see Correctness).
- S4 — device-or-person — not run by the judge; after PASS the ticket goes to `stopped — awaiting manual verification`.

## Correctness
- **required** — `docs/lane-protocol-addendum.md:33` (§5): "`npm test` 只拿 fixture repo 測這支腳本，CI 也不跑它，所以本 repo 的記帳只有這一步檢查。" The last clause is false. `scripts/release.mjs:599` runs `node scripts/check-bookkeeping.mjs` in prepare step 7c and stops with `BOOKKEEPING_CHECK` when it fails. `content/skill-release-engineer.md:48` (step 12, "done-mark checks with `check:bookkeeping`") and ruling R20 ("真正的把關留在發版腳本 7c 的 `check-bookkeeping.mjs`") say the same. The first two clauses are true: only fixture-repo tests in `test/e299-check-bookkeeping.test.mjs`/`test/e158-range-subject.test.mjs`, and `.github/workflows/ci.yml` never runs it. Fix: drop "所以本 repo 的記帳只有這一步檢查" and state the true reason to run it here. For example: PR 的 CI（`.github/workflows/ci.yml`）不跑它；下一次跑它是發版 prepare 的 7c（`scripts/release.mjs`），到那時才紅就要回頭修記帳 commit. Naming `ci.yml` also removes the ambiguity of "CI", because the Release workflow is also GitHub Actions and does run it.
- Other kept or changed facts, each checked against code. All true:
  - Addendum §3 receipt description: hash of the index body, `tools/tasks-lane-migrate.ts` `primaryIndexReceiptSha`.
  - Addendum §3 tracked-only examples: `check-md-tables.mjs:159` and `check-doc-reads.mjs:39` use `git ls-files -- *.md`, and `check-bookkeeping.mjs:498` uses `git ls-files -- specs/fanout-*.md`.
  - Addendum §3 SHA example: `test/e130-lane-default.test.mjs` exists and guards with `skipIfHistoryAbsent`.
  - Addendum §5 flake list: `AC1:`, `AC15:`, `AC19:`, `AC20:` and the two `AC7` tests exist in `test/e108-eject.test.mjs`, and `VR-20 (E80): …` exists in `test/verify-release.test.mjs`.
  - Addendum §5 `ci.yml` triggers: `main`, `feat/**`, `integ/**`, `release/**`.
  - Addendum §7 `fanout.mjs check <manifest> <lane> [--base <ref>]`: the usage is in `tools/fanout-manifest.ts`, and `diffNames` takes a three-dot diff (merge-base). No comment-proof script remains in `scripts/`.
  - Rulebook §3 `tasks_role: index` header: `tools/tasks-lane-migrate.ts:25`.
  - ticket-format `--run` description: matches `scripts/check-scenario-tests.mjs:4-10,116-137`.
  - ticket-format `check-doc-reads.mjs` exit codes and document definition: match the script header.
- Expected-red: the three manifest entries (S1–S3 command checks) are now green, and the suite shows no red (see the judge report).
- The tests (qa, T-E536-01) are sound. No test file was added, which is right under R11/R13. The manifest and the scenario map cover S1–S4. qa writes "Base: bf3cf476" where the dispatch base is `d79f7275`. `bf3cf476` is PM's spec commit on top of `d79f7275`, so the claim is consistent (optional).
- The two rule lines sr-engineer added to `docs/ticket-format.md` `### Tests never read documents`:
  - (a) "a test of code that takes a document as input gives the code a stand-in file in a temporary directory": R11 states this verbatim ("改用暫存目錄的假檔案"). Faithful.
  - (b) "the rule covers test files only: a `command` or `device-or-person` verification may read a document": a faithful consequence. R11/R13 define the rule over tests ("沒有測試讀取…", the guard scans `test/*.test.mjs`), `check-doc-reads.mjs` takes test files only, and R18 itself prescribes one-off command checks that read the documents (this ticket's S1–S3). Not an unauthorized rule.

## Quality
- optional — `docs/ticket-format.md` (the `--run` paragraph): one rewrapped line ends "…as `--results` does. In `.github/workflows/ci.yml` the" and runs longer than the surrounding wrap width. This is cosmetic and does not change the rendered output.
- History grep (`E\d{2,}`, "since", 之後, Wave): every remaining hit is a format example or current-state wording. One example is "`NEW-TICKETS.md` 已退役", which states the file's current status that the integrator SOP relies on. No history told by ticket id or by version remains.

## Architecture
- No architecture spec. The rulebook still names no repo-only path or command: S1 checks this, and a manual read found only `node <agc 安裝位置>/bin/agc-init.mjs`.
- §1–§7 keep their numbers and meanings. §5/§6/§7 are untouched by the diff.
- Citations into the three docs still resolve: `content/const-08-chain-31-mid.md:5`, `content/coord-03-core-fallback.md:29,40`, `content/skill-integrator.md:107,111,120,133,143`, `content/skill-spec-workshop.md:31`, `tools/lane-status.ts:391`, `tools/fanout-manifest.ts:103,121,198`, `scripts/check-tickets.mjs`, `scripts/batch-summary.mjs` (*Batch summary*), `scripts/mailbox-watch.mjs` (§5).
- No ticket-format heading was renamed; *Batch summary* and *Tracker mirror* are kept.
- The addendum stays a separate file (R17).

## Security
No findings. Docs only. The added lines carry no absolute local path and no internal URL.

## Performance
No findings. Docs only.

## Verdict
CHANGES_REQUESTED — the addendum's new §5 clause claims `check:bookkeeping` is this repo's only bookkeeping check, contradicting `scripts/release.mjs` step 7c and ruling R20; everything else holds.

## Round 2 — APPROVED — by code-reviewer

## Summary
- Round-1 fix is commit `73141f08`. It touches only `docs/lane-protocol-addendum.md` (one line, §5) and `docs/ticket-format.md` (one rewrapped paragraph).
- The §5 line now says `npm test` only uses fixture repos for the script, and `.github/workflows/ci.yml` does not run it. It says the next run is release prepare step 7c (`scripts/release.mjs`), which stops with `BOOKKEEPING_CHECK` when the check fails. The false "only check" clause is gone.
- S1, S2 and S3 Verification commands, run verbatim from the worktree root: each exits 0. The full suite exits 0.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — unchanged since round 1; command exit 0.
- S2 — implemented — command exit 0; the example ticket passes `check-tickets.mjs` (4 scenarios, 0 problems).
- S3 — implemented — command exit 0, and the round-1 §5 fact defect is fixed (see Correctness).
- S4 — device-or-person — not run by the judge; listed for manual verification.

## Correctness
- Round-1 required finding: resolved. `docs/lane-protocol-addendum.md:33` now matches the code:
  - `scripts/release.mjs:588-603` (`step7c`) runs `node scripts/check-bookkeeping.mjs` and throws `ReleaseStop("BOOKKEEPING_CHECK", …)` on a non-zero exit. `step7c` is in the `prepare` step list (`scripts/release.mjs:1614`).
  - `.github/workflows/ci.yml` has no reference to `check-bookkeeping`/`check:bookkeeping`. `.github/workflows/release.yml:124` runs `release.mjs prepare`, so naming `ci.yml` rather than "CI" is accurate.
- `docs/ticket-format.md` rewrap: I compared the whole file before and after `73141f08` with whitespace collapsed, and the two versions are byte-identical. The wording is unchanged.
- `git show --stat 73141f08`: 2 files, +5/−4, both inside the allowed paths. No other file changed. The round-1 findings on everything else in `git diff d79f7275...HEAD` still hold.

## Quality
- The round-1 optional note (overlong line) is fixed by the rewrap. The paragraph's last line ("when `Test` failed. It prints one line per problem") is now short, but this is cosmetic. Optional.

## Architecture
No change since round 1. The rulebook names no repo-only path, and the addendum keeps §-numbered headings.

## Security
No findings. Docs only. No absolute local paths or internal URLs were added.

## Performance
No findings. Docs only.

## Verdict
APPROVED — the one required finding is fixed exactly as asked, the fix commit changes nothing else, S1–S3 exit 0 and the full suite is green.
