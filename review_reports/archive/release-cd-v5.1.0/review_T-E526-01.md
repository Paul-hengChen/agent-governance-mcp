# Review — T-E526-01

## Round 1 — APPROVED — by code-reviewer

## Summary
- Test-only change to the nine owned files in `docs/tickets/E526.md` (diff `735d77ea...HEAD`, commits 46e13482, ba43f3bd, b8921ef1): 16 document-reading tests deleted, the document halves of e295 AC4/AC9/AC10/AC12 removed with titles trimmed, six render tests rewritten on a temporary install root, sole-use helpers removed.
- No source file changed; `dist/` untouched. The diff touches only owned test files plus this feature's spec, qa report, expected-red record and lane ledger.
- S1 (verbatim) exit 0; S2 (verbatim) 94/94 pass, exit 0 (base 110 − 16).
- Verdict: APPROVED.

## AC Completeness
AC1 (S1) — implemented — `scripts/check-doc-reads.mjs` over the nine files exits 0.
AC2 (S2) — implemented — `node --test` over the nine files: 94 tests, 94 pass. Second half (byte-unchanged survivors) confirmed by reading the diff: every hunk either deletes a document read, trims a title per the spec table, or rewrites one of the six S3 tests; no other assertion line changed.
AC3 (S3) — implemented — test/e177a-manifest.test.mjs:288 (AC7, key unset), test/e289-render-addendum.test.mjs:164-211 (AC-E289-6, key unset and set), test/e290-lane-protocol-generic.test.mjs AC-E290-8 / AC-E290-9 (key unset and set), test/e294-lane-enterworktree.test.mjs both AC-E294-5 tests (key unset). Each writes its own `docs/lane-protocol.md` with lines over 20 chars under a temp install root, passes it as `installRoot`, asserts the prompt contains `<install>/docs/lane-protocol.md`, asserts none of the written lines appears, and removes its temp dir (`finally` or `after`).
AC4 (S4) — implemented — test/e289-render-addendum.test.mjs:218 `AC-E289-9 LANE_PROTOCOL_ABSENT only while the key is set; never when unset` is outside every diff hunk (unchanged) and passes.

## Correctness
- Deletions match the spec's Change List one for one (e246 mailbox-lifecycle; e262 AC-E262-2; e286 AC5, AC6; e290 AC-E290-2, -3; e294 AC-E294-1/-2/-3 and the 60-char test; e295 AC3, AC5; e296 AC4, AC8, AC9, AC15 own spec). Each read a tracked `.md` outside `content/` and `templates/`, or (e296 AC9, e295 AC12) ran a checker over the real tree (R20).
- e296 `AC15 own spec`: it fed `specs/e296-manifest-tier-cut-approval.md` to `check --cut`; that is a document read under R11 and the script reports it, so the deletion follows the ticket's general rule. Accepted; no behaviour newly decided. The frozen-manifest AC15 tests that cover `check --cut` parsing (CRLF, bare CR, etc.) remain.
- Sole-use helpers removed and nothing else: e262 `LP` (`W2`, `count`, `rd`, `SOP` still used); e286 `LANE`, `ADD` (`sec`, `need` still used by AC1-AC3, AC7-AC9); e290 `GENERIC`, `ADDENDUM`, unused `PROMPT_TEMPLATE_3B` import (`longLines`, `read` still used); e294 `PROTOCOL`, `sec1`, `S1`, `E289_CANDIDATE`, `PROMPT_TEMPLATE_3B`; e295 `LANE`, `execFileSync`; e296 `OWN_SPEC` (`outLines`, `grepC` still used).
- e289: the shared `installRoot()` helper (line 56) is outside every hunk — default output `# generic rules\n` byte-identical. The new `fakeProtocolInstallRoot()` is a separate helper, as the spec asked.
- Qa decision (1), e290 `renderHere()`: the helper now builds a temp primary from `fs.copyFileSync` of `.current/.config.json` and `docs/lane-protocol-addendum.md`, keeping `installRoot: ROOT`. Ruling: not an R11 violation. No assertion depends on the addendum's text — render only checks the file exists (the same fact AC-E290-5 already checks with `existsSync`, which the ticket calls a path check, not a read); rewording the addendum cannot turn AC-E290-7 red, which is the harm R11 removes. AC-E290-7 counts as unchanged: its test block and assertions are byte-unchanged and it still proves this repo's config yields the two-layer pointer, the same claim, through a helper whose only change is where the primary lives.
- Qa decision (2), S3 `Verification: automated test`: a valid form (`docs/ticket-format.md` *Verification forms*), but the format says it is replaced by a named test once the test exists. AC-E289-6 alone covers S3's full When (key unset and set) and Then, so on closing the ticket the judge names it on S3's line; the other five tests stay as additional coverage listed in the qa report. Not a defect in the tests.
- No loose assertion: each S3 test asserts the fixture holds the long lines it checks (`>= 4` / `>= 2`), so an empty or short fixture cannot pass vacuously, and asserts the path is named before checking for leaks.

## Quality
- recommended — test/e290-lane-protocol-generic.test.mjs `renderHere()`: since render only checks the addendum exists, writing a placeholder file (as `renderFake` and e289 do) would avoid touching the real document's bytes at all and make the existence-only intent explicit. Non-blocking; the current copy is not inspected.
- Comment check (5d): added comments are one-to-three-line WHY notes citing E526/R11 and the seam used; each states a reason not visible from code. Kept.

## Architecture
No architecture spec for this feature. No code changed; tests use the existing `RenderOptions.installRoot` seam (`tools/fanout-manifest.ts`), as the ticket directs.

## Security
No findings. Temp directories via `fs.mkdtempSync` under `os.tmpdir()`, removed with `rmSync({ recursive, force })` in `finally` / `after`; no writes into the repo.

## Performance
No findings. The deleted e296 AC9 sweep (validate over every `specs/fanout-*.md`) and e295 AC12 checker run were the only costly parts; the rewrites add a handful of small temp-file writes.

## Verdict
APPROVED — every document read in the owned files is gone, every surviving non-document assertion is byte-unchanged, S1–S4 pass, and both flagged qa decisions are sound.
