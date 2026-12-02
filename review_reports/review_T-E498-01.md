# Review — T-E498-01

covers: T-E498-01, T-E498-02, T-E498-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- Feature `e489-pr-auto-merge` (ticket E498): a repository-level `prAutoMerge` boolean config key. `loadConfig` surfaces it only as a JSON boolean (tools/config.ts:497-500, no default, schema_version 2); `agc init --pr-auto-merge=true|false` writes or overwrites it (bin/agc-init.mjs:475-503, 661, 699, 710-748); the init usage line names the flag (bin/agc-init.mjs:41); `docs/config.md` documents it right after the `prHost` section (docs/config.md:326-350).
- Diff `9c1350c4..HEAD`: qa commit 38ae8801 (T-E498-01), sr commits 4161c17b (T-E498-02) and 73fea6fb (T-E498-03), plus lane-state commits. All paths inside E498's allowed paths plus lane bookkeeping; `node scripts/fanout.mjs check --cut specs/fanout-conductor-precheck.md e489 specs/e489-pr-auto-merge.md` exit 0, 0 out of bounds.
- Ruling R33 respected: `test/e489-pr-host.test.mjs` changes 3 lines / 3 lines, exactly `COPY.usageInit` (line 136) and the S9 heading-after-prHost assertion plus its message (lines 397-398). Nothing else in that file moved.
- Full suite on committed HEAD c8284c6a (`node scripts/test-lock.mjs -- npm test`): 5116/5118 passed, 0 failed, 2 skipped (pre-existing history-dependent skips), exit 0; all 11 expected-red entries green, no off-manifest red (qa_reports/review_T-E498-01.md).
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — tools/config.ts:497-500 (`typeof prAutoMerge === "boolean"`), WorkspaceConfig field tools/config.ts:113-115; `CURRENT_VERSIONS.config` unchanged (2). Test: `S1: loadConfig surfaces prAutoMerge false and true, …` plus the `Copy loadConfig filter` test (null, 0, 1, "true", [], {} dropped).
- S2 — implemented — bin/agc-init.mjs:710-714 (upsert via `upsertArtifactsKey(configAbs, <boolean>, "prAutoMerge")`), 746-748 (recorded notice on stdout). Test `S2: …` checks false then true as JSON booleans, other keys intact, line on stdout and not stderr.
- S3 — implemented — bin/agc-init.mjs:495-497: validation in `parseInitArgs`, before any write, through the existing usage-error path (exit 2). Test `S3: …` snapshots the whole repo plus `.git/info/exclude` and `.git/config` and asserts byte-identical.
- S4 — implemented — every write and notice is behind `requestedPrAutoMerge !== undefined` (bin/agc-init.mjs:661, 699, 711, 746); the key is never read without the flag. Test `S4: …` checks the key stays `false` and neither stream mentions `prAutoMerge`.
- S5 — implemented — docs/config.md:326 heading verbatim, directly after prHost's closing `---` and a blank line; own `---` at docs/config.md:351 before `### Conductor — what it reads`. Test `S5: …` checks position, single occurrence, the following Conductor section and the ticket's listed facts.
- S6 — implemented — full suite exit 0 (see Summary); `npm run build` on HEAD leaves no diff in tracked files.

## Correctness
No findings.
- Tests (T-E498-01): each automatable scenario S1–S5 has exactly the named test (titles match the ticket's `Verification:` lines byte for byte), on the public interface (CLI via `spawnSync`, `loadConfig` from `dist/`), with assertions that fail on a wrong outcome: S1 uses `Object.hasOwn` so a filled default or a surfaced string would fail; S2 asserts the JSON boolean (not the string) and the stdout line; S3 is a whole-repo byte snapshot. The four `Interface:` tests cover the open details recorded in `qa_reports/tests_e489-pr-auto-merge.md` (space form, re-run with an unchanged value, case-sensitive bad values and a bare trailing flag, malformed-config warning); none contradicts a scenario or the `--pr-host` precedent. S6 is a command, run here.
- `false` handling: template (bin/agc-init.mjs:661), new-config notice (699), upsert (711) and existing-config notice (746) all test `!== undefined`, not truthiness, so `false` is written and announced. Covered by the `Interface: … fresh repo creates a config holding the JSON boolean false` test.
- `upsertArtifactsKey` with a boolean value: the equality short-circuit (bin/agc-init.mjs:333) compares booleans by `===`, the splice writes `JSON.stringify(value)` (`true`/`false`), `JSON_SCALAR_SRC` (line 281) matches an existing `true|false|null|number|string` value, and the post-splice reparse guard (348) compares the boolean. Correct reuse; no new upsert helper needed.
- Judgement call reviewed — the recorded line is printed even when the value was already recorded (`has-artifacts` result): matches `--pr-host`'s existing behaviour in the same function (bin/agc-init.mjs:738) and the qa interface detail; the ticket says "each run prints" the line and does not condition it on a change. Accepted.
- Judgement call reviewed — a bare `--pr-auto-merge` consumes the next argv entry (or reads as empty), the same as `--pr-host`; `--pr-auto-merge --other` therefore fails as a bad value with exit 2 and nothing written, which is the safe direction.
- E489 not broken: the `prHost` tests in `test/e489-pr-host.test.mjs` other than the two R33 re-pins are unchanged and green in the suite run; `PR_HOST_INIT_PREFIXES` does not match the new `prAutoMerge` line.

## Quality
- optional — test/e498-pr-auto-merge.test.mjs:1-10: `agc check — comments` reports a 10-line header block (limit 7). Kept: it has the same shape as every sibling scenario test header (e.g. test/e489-pr-host.test.mjs:1-11), states the ticket's WHAT/WHY and points at the ticket and spec; no sensitive content.
- optional — bin/agc-init.mjs:2-12: `long-block 11 lines` warning. Pre-existing (the header was already 10 lines at 9c1350c4); the diff adds one line because the spec's build contract asks the header to name the new flag. Kept.
- tools/config.ts `high-ratio` warning is pre-existing (file-level); the diff adds a two-line WHAT/WHY comment on the new field, in the style of the `prHost` field above it. Kept.
- Naming follows the `prHost` precedent (`requestedPrAutoMerge`, `prAutoMergeResult`); the malformed warning mirrors the `prHost` one word for word with the key swapped.

## Architecture
No architecture spec (spec states no architect hop). Layering unchanged: the filter sits in `loadConfigEntry` next to the `prHost` filter; the CLI keeps its raw-JSON upsert path and never goes through `loadConfig`. No server, gate, pipeline, tool, schema or `content/**` change, as the spec's Out of Scope requires. `dist/tools/config.*` matches a fresh `npm run build`.

## Security
No findings. The only new input is one CLI flag value, validated against two exact literals before any filesystem write; the bad value is echoed through `JSON.stringify`, so it cannot inject into the message. The config value is written as `JSON.stringify(<boolean>)`. No secrets, no absolute local paths, no usernames and no full `https://` URL on an Azure DevOps host in the diff; `docs/config.md` wording is platform-neutral (no host-specific command or behaviour).

## Performance
No findings. One extra in-memory typeof check in `loadConfigEntry`; at most one extra read-and-atomic-write of a small JSON file in `agc init`, only when the flag is given. No regression vs base.

## Verdict
APPROVED — every scenario S1–S6 is built and tested on the public interface, Copy strings are verbatim, the R33 limit and the allowed paths hold, and the full suite is green with every expected-red entry turned green.
