# Review — T-E489-01 (feature e489-pr-host, ticket E489)

covers: T-E489-01, T-E489-02, T-E489-03, T-E489-04, T-E489-05, T-E489-06

## Round 1 — APPROVED — by code-reviewer

## Summary
- Adds the `prHost` config key and a shared resolver `resolvePrHost(primary, config, git)` in `tools/pr-host.ts`: the key wins when set, otherwise the host part of `git remote get-url origin` is looked up in the ticket's host table. Also adds `agc init --pr-host=<value>` (records the key; without the flag init only prints what it detected) and a read-only `agc pr-host`. The new `prHost` section in `docs/config.md`, the `--pr-host` subsection in `docs/install.md` and one `CLAUDE.md` Layout row (250 to 251 lines) complete the change.
- Tests (qa): one new file `test/e489-pr-host.test.mjs` (14 tests: S1–S9, S11, plus Copy and interface rows) and five pin moves (e447 usage line; e436, e432 AC14, e481 S7, e443b A2-25 for the `CLAUDE.md` line numbers and count).
- Scope: `fanout.mjs check --cut` reports 0 tokens out of bounds. Every changed path is in the lane's owned set, its implicit bookkeeping, or the lane's own ticket file. No `content/**`, README, CHANGELOG, package, template, script or other `dist/` / `test/` file is touched.
- Full suite on the committed tree, under the shared lock: 5106/5108 passed, 0 failed, 2 skipped, exit 0. The prebuild left no `dist/` diff. Expected-red diff: all 19 manifest entries are green, and nothing is red off the manifest (details in `qa_reports/review_T-E489-01.md`).
- Verdict: APPROVED.

## AC Completeness
- AC (S1) — implemented — tools/pr-host.ts:69 (`config.prHost` returns `source: "config"` before git is read)
- AC (S2) — implemented — tools/pr-host.ts:32-50 (scheme form and scp-like form; user-info and port stripped; lower-cased), :56
- AC (S3) — implemented — tools/pr-host.ts:57-59 (`dev.azure.com`, `ssh.dev.azure.com`, `*.visualstudio.com` suffix)
- AC (S4) — implemented — tools/pr-host.ts:70-77 (a non-zero git status or a throwing runner returns `none`), :60 (`unknown` with the origin host)
- AC (S5) — implemented — tools/config.ts:133-134, :488-494 (exact three-value filter, no default); `CURRENT_VERSIONS.config` unchanged at 2
- AC (S6) — implemented — bin/agc-init.mjs:532-541 (probe only when there is no flag and no usable key), :494-504 (`init.*` text), :666 (sent through `notices`, which go to stdout)
- AC (S7) — implemented — bin/agc-init.mjs:486-487 (`init.bad-value` is a usage error raised in `parseInitArgs` before any write), :689-718 (upsert plus `init.recorded`)
- AC (S8) — implemented — bin/agc-init.mjs:5141-5151 (`runPrHost`: four `pr-host.*` lines; reads the config raw, no heal-write)
- AC (S9) — implemented — docs/config.md:290-324 (section after the `waveDoneAt` closing `---`, with its own closing `---`); CLAUDE.md:79 (row after `tools/conductor.ts`), 251 lines
- AC (S10) — implemented — full suite exit 0 (judge report)
- AC (S11) — implemented — bin/agc-init.mjs:644 (`"prHost"` in the new-config template), :681 (`init.recorded` on the template path)

## Correctness
Tests:
- Each scenario S1–S9 and S11 has one test, named exactly as its `Verification:` line, that drives the public interface: `dist/tools/pr-host.js`, `dist/tools/config.js`, or the `agc` CLI run in real scratch git repos. Each assertion fails on a wrong outcome:
  - exact `host` / `source` / `originHost` values;
  - exact Copy lines matched as whole stdout lines;
  - `Object.hasOwn` checks for "no key";
  - before/after tree snapshots, including `.git/info/exclude` and `.git/config`, for "writes nothing" (S7 bad value, S8 read-only);
  - exit codes 0 / 2 / 1.
- S3 and S2 also assert `originHost` with the user-info removed. S6 covers all four sub-cases (detected, no-remote, unknown, key already set). S7 also covers overwriting an existing key. A fake git runner keeps the resolver tests independent of the machine's git state.
- The S10 re-pins move only the pinned numbers and titles. Test logic is unchanged and the new values match the tree: `CLAUDE.md` is 251 lines; the moved e436 lines 221/222 and 196 hold the asserted text.
- S9's check of "the no-key rule" is a `body.includes("origin")` substring. That is loose on its own, but the same test also requires every host-table entry, the three values, `agc init --pr-host` and `agc pr-host`, and I read the prose (docs/config.md:309-322): it states the no-key rule and "the key always wins". Optional, not blocking.
- The qa report's open interface details are internally consistent and match no conflicting existing interface. They are: the git seam is the existing `GitRunner` from `tools/lane-launch.ts`; the export names; and `agc pr-host` exits 1 naming `dist/tools/pr-host.js` when the module cannot load. I accept them.

Implementation:
- Host parsing (tools/pr-host.ts:32-50):
  - `file://` and Windows drive paths read as `local path`.
  - Port, user-info and case are normalised.
  - Look-alike hosts (`github.com.evil.example`, `evilvisualstudio.com`) correctly fall to `unknown`, because the match is an exact host or a `.visualstudio.com` suffix.
- Manual probes in scratch repos all behaved as the ticket and spec say:
  - `--pr-host github`, the space-separated form, records the key.
  - A bare `--pr-host` exits 2 with `(got "")`.
  - A non-git directory gives `init.no-remote` and `none (no origin remote; prHost not set)`.
  - A re-run after recording prints no `init.*` line.
- `runInit` is now async, and the dispatch moved from try/catch to `.catch` with the same FeatureError, usage and exit-code handling (bin/agc-init.mjs:5157-5166). No caller depends on synchronous completion.

Judgement call (4) — the `All files already exist — nothing to do.` line on a re-run. Ruling: **acceptable, not a regression**. The detection line now goes through `notices`, and the "nothing to do" line prints only when `notices` is empty (bin/agc-init.mjs:905-914). So a re-run on an already-initialised workspace with no `prHost` key no longer prints "nothing to do". Reasons this is acceptable:
- (a) The ticket requires init without the flag to print the detection line and the command that records it. Printing "nothing to do" right after "run agc init --pr-host=… to record it" would contradict it.
- (b) The re-run still prints `Skipped (already exists): …`, so the user still sees that no file changed.
- (c) Once the key is recorded, the Copy rule makes init print no `init.*` line, and "nothing to do" comes back. I confirmed this in a scratch repo.
- (d) No scenario, spec line or existing test pins that line on a re-run. The spec's planning grep says so, and the full suite is green.
- Residual effect (recommended, not blocking): a workspace whose origin is not GitHub or Azure DevOps keeps seeing the `init.unknown` nudge on every re-run until a value is recorded. That is the behaviour the ticket decides (R11), not a defect in this diff.

The other sr judgement calls are each consistent with the ticket or the surrounding code:
- (1) async init.
- (2) init skips the detection line silently when `pr-host.js` cannot load. Init must never fail on the probe (spec build contract), and this adds no uncatalogued string.
- (3) An unusable configured value counts as unset, as `loadConfig` treats it.
- (5) Two usage description lines.
- (6) `JSON.stringify` for `<value>`, as the sibling flags do. It matches the Copy text for every plain value.
- (7) Control characters are replaced with `?` in the printed host.

No required findings.

## Quality
- `isPrHostSetting` is duplicated in bin/agc-init.mjs:371 and tools/config.ts:134. This is the established pattern: `isArtifactsMode` mirrors the server filter in the same way, because the CLI reads the config raw and avoids loading `dist/` on every path. The comment names the mirror. No finding.
- The existing-config upsert reuses `upsertArtifactsKey(configAbs, value, "prHost")`, as the spec's build contract requires. The function is named for its first key, but the `key` parameter already serves `knowledge`. Optional rename, out of scope.
- docs/config.md:321: the bullet "Where the default is applied." heads a sentence saying no default is filled. It follows the neighbouring sections' bullet pattern. Optional wording.

Comment check (`agc check` comment advisories that touch the diff), each kept with a reason:
- bin/agc-init.mjs:2, long block of 10 lines: the warning already fired on main (8 lines). The spec's build contract requires the header to name the new flag and subcommand.
- tools/pr-host.ts, comment ratio 31.1% (limit 30%): each comment is a one-line WHAT or WHY on a public export, or on a parsing rule that is not obvious (Windows drive vs scp-like form, control-character replacement). There is no rationale essay.
- tools/config.ts, ratio 40.4%: already 40.3% on main. The diff adds one field comment and one filter comment in the file's existing style.
- test/e489-pr-host.test.mjs:1, 11-line header: it maps titles to scenarios and explains the URL-from-parts rule needed by e234 AC16.

## Architecture
- There is no `specs/e489-pr-host-architecture.md`; the spec records that no architect hop was needed.
- The spec's build contract is met:
  - `dist/tools/pr-host.js` has no runtime import (type-only imports).
  - `bin/agc-init.mjs` loads it only on the `init` and `pr-host` paths, by dynamic `import()`. `check`, `feature` and `eject` never load it.
  - `agc pr-host` loads the module before anything else and reads the config raw, with no `loadConfig` heal-write.
  - The default-case usage keeps `Usage: agc <command>` and the existing subcommands.
  - `tools/pr-host.ts` contains no gate-code-suffixed token.
  - No server, gate, pipeline, MCP tool or schema change.
- One resolver serves both future callers (E490 conductor, `agc pr-host`), which is the ticket's purpose.

## Security
- The origin URL comes from local git config and is only parsed and printed. Control characters in the printed host are replaced, which prevents terminal or line injection.
- git runs through `execFileSync` with an argv array (no shell). Its stderr is captured and never echoed.
- No secrets. No full `https://` URL on an Azure DevOps host in any tracked file (grep of the diff is clean; tests build such URLs from parts). No absolute local path or username in the diff.
- `--pr-host` is validated against the three values before any write. The recorded value goes through `JSON.stringify`, with a reparse guard in the upsert helper.

## Performance
- `agc init` without the flag and with no key adds one `git remote get-url origin` spawn and one dynamic import. `agc pr-host` does the same. There are no loops and no hot path, and `check`, `feature` and `eject` are unaffected. `loadConfig` adds one constant-time check. No regression.

## Verdict
APPROVED — every scenario S1–S11 is tested through the public interface and satisfied by the build, all Copy strings are verbatim, scope is clean, and the full suite is green with the expected-red manifest fully discharged.
