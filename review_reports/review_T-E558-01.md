# Review — T-E558-01

covers: T-E558-01, T-E558-02, T-E558-03, T-E558-04, T-E558-05, T-E558-06, T-E558-07

## Round 1 — APPROVED — by code-reviewer

## Summary
E558 adds the agent-map generator (`scripts/agent-map.mjs`) and checker (`scripts/check-agent-map.mjs`), the generated `docs/agent-map.md` with the five E560 headings, the `ROLE_SKILL_MAP` export, `pretest` and CI wiring, the addendum §2 rule, scenario tests S1–S8 and the e427 pin move. Diff `a418a0d7...HEAD`, 24 files; fan-out check e558 reports 0 out of bounds.

## AC Completeness
S1 — implemented — scripts/agent-map.mjs:56-95 (five blocks from dist/ registries; loadability from exported ROLE_SKILL_MAP)
S2 — implemented — scripts/agent-map.mjs:163-175 (only marker inner text is rewritten; unchanged text is not rewritten)
S3 — implemented — scripts/agent-map.mjs:85-94 (names and order only; real map has no `file.ext:N` in any block)
S4 — implemented — scripts/check-agent-map.mjs:32-60
S5 — implemented — scripts/check-agent-map.mjs:62-119 (citations read only outside closed blocks)
S6 — implemented — scripts/check-agent-map.mjs:121-178 (escaped `\|` kept in cells; id `—` rejected)
S7 — implemented — scripts/check-agent-map.mjs:206-208 (cap inclusive)
S8 — implemented — package.json pretest, .github/workflows/ci.yml last step; postbuild unchanged
S9 — implemented — docs/agent-map.md (8883 bytes; five generated blocks, five empty headings including `## Rulings index`)
S10 — implemented — docs/lane-protocol-addendum.md §2

## Correctness
ok — tests: each of S1–S8 has one test on the public CLI (`--map`/`--root`, stand-ins in a temp root or `test/fixtures/e558/`, never `docs/agent-map.md` or `docs/discussions/**`). Negative control on a scratch copy outside the worktree: dropping the first prompt entry reds S1, and moving the cap to 40,961 reds S7.
recommended — scripts/check-agent-map.mjs:80 — any backticked `word:N` outside the blocks is read as a file citation, so a non-path span such as `node:20` fails with "names a file that does not exist" (probed). The failure is loud and fails closed, which matches R4's literal "a cited `path:N`", so it does not block. E560 authors should know about it: either have the message say "backticked `x:N` is read as a file citation", or tell E560 to keep such spans out of backticks.
optional — scripts/check-agent-map.mjs:147-177 — every non-blank line under `## Rulings index` must be an index line, so intro prose there is reported (probed). This matches the ticket ("a line of the rulings index"); E560 should put any intro above the heading.
optional — scripts/check-agent-map.mjs:24-30 — the stale-block comparison ignores blank lines and trailing whitespace inside a block (the pinned interface detail). A hand-inserted blank line is not reported, which is harmless.

## Quality
ok — checker imports the block builder from the generator, so the two cannot disagree. Header comments: `agc check — comments` flags the 11- and 13-line file headers (scripts/agent-map.mjs:2, scripts/check-agent-map.mjs:2). Kept: they are the CLI contract (usage, failure list, exit codes) that E560 authors read, the same pattern as the other `scripts/*.mjs` headers.

## Architecture
ok — `tools/role.ts` diff is exactly `export` before `ROLE_SKILL_MAP` (dist role.js the same; role.d.ts drops the now-redundant `export {}`, which tsc emits). No role name added. Forbidden files e408, e446, e178a, e423, e466, e539, e538, plus Dockerfile, package-lock.json and `content/**`: no diff. Paths that resolve outside `--root` are reported (R4 resolves citations under the root). The generator only warns, with exit 0, on an absent marker pair, which matches "exits 0 after writing"; the checker reports the missing block (exit 1), so the gap cannot pass silently.

## Security
ok — no absolute paths in tracked files or evidence. Rulings-record file names cannot contain `/`, so `..` traversal is rejected as a malformed line. `npm audit --audit-level=high` exits 0.

## Performance
ok — line counts are cached per cited file; registries are loaded once per run.

## Verdict
APPROVED — S1–S10 hold, the tests catch the defects they target (negative control), the suite is clean, and nothing blocks.
