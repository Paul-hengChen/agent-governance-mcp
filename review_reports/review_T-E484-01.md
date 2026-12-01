# Review — T-E484-01

covers: T-E484-01, T-E484-02, T-E484-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- Lockfile-only upgrade of the transitive `cross-spawn` from `7.0.6` to `7.1.2` (GHSA-ghv9-86vm-4v8m, critical, CWE-78), plus a new §10 disposition, an updated HIGH heading and a 2026-12-01 residual paragraph in `docs/dependency-advisories.md`.
- Scope: `package-lock.json` (one hunk, 3+/3-), `docs/dependency-advisories.md`, and lane bookkeeping (`specs/e484-cross-spawn.md`, `qa_reports/*e484*`, `.current/e484/**`). `package.json` is unchanged. `node scripts/fanout.mjs check specs/fanout-e480.md e484 --base c2e720a4`: 8 files changed, 0 out of bounds.
- qa-engineer added no test file (`test/**` is forbidden to the lane); every AC is a command scenario. The judge re-ran all five proof commands.
- Verdict: APPROVED.

## AC Completeness
AC1 — implemented — `package-lock.json:1474-1476` locks `7.1.2`; the integrity value matches `npm view cross-spawn@7.1.2 dist.integrity`.
AC2 — implemented — `git diff c2e720a4 --stat -- package.json package-lock.json` shows `package-lock.json | 6 +++---` only, one hunk `@@ -1474,3 +1474,3 @@`.
AC3 — implemented — `npm audit --audit-level=high` exit 0; totals `{"info":0,"low":1,"moderate":6,"high":0,"critical":0,"total":7}`; flagged set `@hono/node-server, esbuild, fast-uri, hono, ip-address, protobufjs, qs`.
AC4 — implemented — `docs/dependency-advisories.md:34` (heading), `:173-179` (§10), `:213` (residual paragraph); proof prints `true [] true true true`.
AC5 — implemented — `node scripts/test-lock.mjs -- npm test` exit 0, `# tests 5094`, `# pass 5091`, `# skipped 3`, `# fail 0`; no `dist/` diff after prebuild.

## Correctness
No required findings.
- Tests (no test file): the no-new-test record (`qa_reports/no-new-test_e484-cross-spawn.txt`) maps each AC to its verbatim spec proof command, and each command fails on a wrong result (base run red for AC1-AC4, recorded in `qa_reports/tests_e484-cross-spawn.md`). No expected-red manifest; its absence is justified there (no red test files exist) and the chain is not bugfix mode.
- §10 content against the spec's required points: GHSA link, severity critical, CWE-78, range `>=7.0.0 <7.1.0`, fixed `7.1.0`, no invented CVE/CVSS — present. Dependency path (SDK `1.32.1` → `^7.0.5`, `7.0.6`, only path) — present. Reachability (only `client/stdio.js`; SDK import list matches §6 and the repo's actual imports, which I grepped: `server/index.js`, `server/stdio.js`, `server/streamableHttp.js`, `types.js`; Windows + batch file; human ruled upgrade) — present. Decision (command, `7.0.6 → 7.1.2`, latest in range, no `package.json` / `overrides` / `npm audit fix`, three-field delta, same deps and `engines.node >= 8`, Verified with AC1-AC3 results and the lockfile-vs-node_modules note) — present; `7.1.2`'s dependencies and engines confirmed with `npm view`. Re-review trigger (three conditions) — present.
- Known deviation, judged acceptable: the spec's required-content line reads `**Decision**: **upgrade by lockfile refresh — no override**`, but AC4's machine-checked needle is `**Decision**: **upgrade**`. The two strings cannot both appear literally, so the spec contradicts itself. The sr-engineer's wording `**Decision**: **upgrade**, by lockfile refresh — no override` satisfies the AC needle and keeps every word of the required content. This is not a Copy / Strings entry, so it is not copy drift.
- Copy / Strings audit: `adv.section.heading` and `adv.high.heading` match byte-for-byte (AC4 needles plus a visual diff of line 34 against the spec's text). The `adv.residual.note` lead matches; its body carries every listed point (7 findings, 1 low / 6 moderate / 0 high / 0 critical, exit 0, the same seven packages as 2026-10-28, E484 cut for the one CRITICAL only, table stays as filed).

## Quality
No findings. §10 follows the record's section format: the same bullet set and order as §7 and §9, an inline **Verified** inside Decision, and a mechanical-vs-attention-dependent split in the re-review trigger. The heading was edited in the same way E364 edited it for §8/§9. The residual paragraph mirrors the 2026-10-28 one.
- optional: the spec's internal inconsistency (required-content wording vs AC4 needle) could be avoided in future cuts by deriving the needle from the required wording.

## Architecture
No architecture spec (none needed: two files, no module). No layering change.

## Security
No findings. The change closes a critical advisory. It stays inside the declared range, with no `overrides` and no `npm audit fix`. The integrity hash was checked against the registry. Information hygiene (Constitution §6): the doc additions hold no absolute paths, no internal URLs and no secrets. The only external link is the public GHSA advisory. The one ticket id (`E484`) sits in a sentence that explains it, as the spec's Copy / Strings requires and as the existing `E364` paragraph does; it is never a bare id.

## Performance
No findings. No code change. `cross-spawn` is not on any import path the project uses.

## Verdict
APPROVED — all five ACs re-run green by the judge, the lockfile delta is confined to the one entry, the advisory record matches the spec and the existing format, and lane containment is clean.
