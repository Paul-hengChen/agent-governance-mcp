# Tests — e489-pr-auto-merge (qa-engineer, T-E498-01)

Ticket: `docs/tickets/E498.md` (S1–S6). Spec: `specs/e489-pr-auto-merge.md`. Test-file placement branch acted on:
the dispatch brief's `Test-file placement` line (new `test/e498-*.test.mjs` pre-authorized; re-pin in
`test/e447-init-knowledge.test.mjs`; in `test/e489-pr-host.test.mjs` only the two re-pins of ruling R33). One new file,
`test/e498-pr-auto-merge.test.mjs`.

## Base Suite (before any test change)

`node scripts/test-lock.mjs -- npm test` on the clean committed tree at `9c1350c4` (the cut approval commit), under the
shared test lock: **5106/5108 passed, 0 failed, 2 skipped, 0 cancelled, exit 0**. No pre-existing red on the base.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e498-pr-auto-merge.test.mjs | S1: loadConfig surfaces prAutoMerge false and true, drops the string "false" and adds no key when absent; config schema_version stays 2 |
| S2 | test/e498-pr-auto-merge.test.mjs | S2: agc init --pr-auto-merge=false then --pr-auto-merge=true records false then true and prints init.auto-merge-recorded each time |
| S3 | test/e498-pr-auto-merge.test.mjs | S3: agc init --pr-auto-merge=yes exits 2 with init.auto-merge-bad-value and leaves .current/.config.json unchanged |
| S4 | test/e498-pr-auto-merge.test.mjs | S4: agc init without --pr-auto-merge keeps prAutoMerge false and prints no prAutoMerge line |
| S5 | test/e498-pr-auto-merge.test.mjs | S5: docs/config.md holds the prAutoMerge section right after the prHost section's closing --- |
| S6 | (command) | `npm test` exits 0 — run by the judge; no test. Re-pins below. |

Copy / Strings and interface rows (not scenarios, same file):

| row | exact test name |
|---|---|
| loadConfig filter (Copy bullet 1: any other value is dropped) | Copy loadConfig filter: null, 0, 1, "true", [] and {} are dropped — only a JSON boolean is surfaced |
| new-config template writes `false` | Interface: agc init --pr-auto-merge=false on a fresh repo creates a config holding the JSON boolean false |
| space form + re-run with the same value | Interface: --pr-auto-merge true (space form) records true; a re-run with the value already recorded prints init.auto-merge-recorded again |
| boundary values (security smoke) | Interface: an empty value, TRUE, 1 and a bare trailing --pr-auto-merge exit 2 with init.auto-merge-bad-value and write nothing |
| malformed config warning | Interface: a malformed config warns could not add "prAutoMerge", prints no recorded line and stays byte-identical |

S6 re-pins (pinned values only; test logic unchanged):

| file | test | exact change |
|---|---|---|
| test/e447-init-knowledge.test.mjs | Copy e447.usage-init / e447.usage-feature: usage names --knowledge, the start snapshot and feature reseed | the pinned init usage line gains ` [--pr-auto-merge=true\|false]` after `[--pr-host=github\|azure-devops\|none]` (the ticket's exact line) |
| test/e489-pr-host.test.mjs (R33, 1 of 2) | Copy usage.init / usage.pr-host: the usage text names --pr-host and the pr-host subcommand | `COPY.usageInit` gains ` [--pr-auto-merge=true\|false]` before `\n` (the ticket's exact line). No other `COPY` entry changed. |
| test/e489-pr-host.test.mjs (R33, 2 of 2) | S9: docs/config.md has a prHost section right after the waveDoneAt closing ---; CLAUDE.md lists tools/pr-host.ts after tools/conductor.ts and has 251 lines | the first non-empty line after the `prHost` section's closing `---` is matched by `startsWith` (as before) against ``### `prAutoMerge` — whether the integrator arms auto-merge (optional)`` instead of `### Conductor — what it reads`; the assertion message changed from `the Conductor section follows the prHost section` to `the prAutoMerge section follows the prHost section`. Test title unchanged (it does not name Conductor). |

`git diff test/e489-pr-host.test.mjs` is exactly those three changed lines (one in `COPY`, two in the S9 assertion);
nothing else in that file changed.

## Open Interface Details

1. **Bare-flag form** — `--pr-auto-merge <value>` (space form) is accepted like `--pr-auto-merge=<value>`, mirroring
   `--pr-host`'s `--name value` handling in `parseInitArgs`; a bare trailing `--pr-auto-merge` with nothing after it reads
   as the empty value and fails `init.auto-merge-bad-value` with `(got "")`. Reason: every other init flag works this way.
2. **Value match** — case-sensitive: only `true` and `false`; `TRUE`, `1` and the empty value are bad values (exit 2,
   nothing written, checked by a whole-repo snapshot including `.git/info/exclude` and `.git/config`, on an existing
   config and on a fresh repo). Reason: the Copy string names exactly `"true"` or `"false"`.
3. **`<value>` in `init.auto-merge-bad-value`** — the raw argument in double quotes (`(got "yes")`), the same
   `JSON.stringify` rendering `--pr-host`'s bad-value message uses; printed on stderr through the existing usage-error
   path.
4. **Re-run with the value already recorded** — still prints `init.auto-merge-recorded` (E489's `--pr-host` prints its
   line either way). The config keeps the value.
5. **New-config template** — `agc init --pr-auto-merge=false` on a repo with no config creates the config with the JSON
   boolean `false` and prints the recorded line (the build contract's `!== undefined`, not truthiness).
6. **Malformed config** — mirrors the `prHost` warning: stderr carries
   `agc init — warning: .current/.config.json: could not add "prAutoMerge" — left untouched (not valid JSON, or the "prAutoMerge" key could not be rewritten unambiguously)`,
   no `init.auto-merge-recorded` line is printed, and the file stays byte-identical. Exit status is not asserted (the
   existing malformed-config path exits 0 with warnings).
7. **Recorded-line channel** — stdout (Copy); S2 also checks stderr does not mention `prAutoMerge` on a successful run.
8. **S4 output check** — neither stdout nor stderr contains the string `prAutoMerge`.
9. **S5 section body** — checked by the literals the ticket fixes (`true`, `false`, `waveDoneAt`, `"merged"`,
   `agc init --pr-auto-merge`, `.current/.config.json`, `primary checkout`, `schema`); the prose around them is free
   (spec: `authored-here`). The heading is matched exactly, the section must close with its own `---`, and the next
   non-empty line after it must start `### Conductor — what it reads` (build contract); exactly one `prAutoMerge` heading.

## Red Reasons

| test | why red now |
|---|---|
| S1 | `loadConfig` has no `prAutoMerge` filter: the key is never surfaced, so `false` reads as absent |
| S2 | `--pr-auto-merge` is ignored: no key recorded, no `init.auto-merge-recorded` line |
| S3 | `--pr-auto-merge=yes` is ignored: exit 0 instead of 2 |
| Interface: fresh repo `false` | the new-config template has no `prAutoMerge` key |
| Interface: space form / re-run | the flag is ignored: nothing recorded |
| Interface: boundary values | bad values are ignored: exit 0 instead of 2 |
| Interface: malformed config | no `could not add "prAutoMerge"` warning (the flag is ignored) |
| S5 | no `prAutoMerge` section in `docs/config.md`; the Conductor heading follows the `prHost` section |
| e447 usage re-pin | the init usage line has no `[--pr-auto-merge=true\|false]` yet |
| e489 `Copy usage.init / usage.pr-host` (R33) | same: `COPY.usageInit` now carries the E498 line |
| e489 S9 (R33) | the line after the `prHost` section is still the Conductor heading |

Green on the base, kept (the behaviour already exists):
- **S4** — `agc init` without the flag already leaves an unknown key alone and prints nothing about it. The test pins
  that the build keeps it so.
- **Copy loadConfig filter** — `loadConfig` builds its result from known keys only, so no `prAutoMerge` value is
  surfaced today; the test pins that only booleans get through once the filter exists.

## Post-change Run

`node scripts/test-lock.mjs -- npm test` with the new and re-pinned tests (same tree as the commit):
**5105/5118 passed, 11 failed, 2 skipped, 0 cancelled, exit 1**. 5118 = base 5108 + 10 new tests. The 11 failing
titles equal the 11 entries of `qa_reports/expected-red_e489-pr-auto-merge.txt` exactly (sorted diff empty); every
other test is as it was on the base (5106 passed there = 5105 now - 2 new tests green on the base (S4, Copy loadConfig
filter) + 3 re-pinned tests now red). Build gate: `npm run build` (prebuild) succeeded; no compile error anywhere.

## Notes

- Scratch repos are created under `os.tmpdir()` and removed in `after()`; the GitHub origin URL is assembled from parts
  (same convention as the E489 test). No absolute local path in the test or in this report.
- CI runnability: headless, no human interaction; needs only `git` and `node`.
- Nothing was added under the ticket's `## Added during build`. Each tested scenario's `Verification:` line in
  `docs/tickets/E498.md` now names its test (`node scripts/check-tickets.mjs docs/tickets/E498.md`: 0 problems).
- Touched files alone (`node --test` on the new file, `test/e489-pr-host.test.mjs` and `test/e447-init-knowledge.test.mjs`):
  34 tests, 23 pass, 11 fail — exactly the 11 manifest entries.

## Amendment 1 — T-E498-04 (S1 test title without double quotes)

Branch acted on: `Test-file placement` line of the dispatch brief — `test/e498-pr-auto-merge.test.mjs` only (S1 title
rename), plus the S1 `Verification:` line of `docs/tickets/E498.md`.

### Change

- `test/e498-pr-auto-merge.test.mjs`: S1 title loses its two `\"` escapes; no assertion, body or other title changed.
  New title, exact:
  `S1: loadConfig surfaces prAutoMerge false and true, drops the string false and adds no key when absent; config schema_version stays 2`
- `docs/tickets/E498.md`: the S1 `Verification:` line now reads
  `- Verification: test test/e498-pr-auto-merge.test.mjs — <title above>`, byte for byte. Status (`not started`),
  front matter and every other line unchanged.

### Scenario → Test Map (delta)

| scenario | test file | exact test name |
|---|---|---|
| E498 S1 | `test/e498-pr-auto-merge.test.mjs` | `S1: loadConfig surfaces prAutoMerge false and true, drops the string false and adds no key when absent; config schema_version stays 2` |

### Red Reasons

None. The rename does not change behaviour: the S1 test is green before and after, so this amendment adds no
entry to `qa_reports/expected-red_e489-pr-auto-merge.txt` and sr-engineer has nothing to build.

### CI named-tests check reproduction (scratch tickets only)

`<S>` = a fresh `mktemp -d` directory under `$TMPDIR`; `<S>/tickets` holds copies of `docs/tickets/E489.md` and the
edited `docs/tickets/E498.md`, with only the E498 copy's front-matter line changed to `status: done`
(`diff` of repo vs copy: line 8 `status: not started` → `status: done`, nothing else). The repo ticket is not changed.
Node v22.22.3.

```
node --test --test-reporter=dot --test-reporter-destination=/dev/null \
  --test-reporter=./scripts/scenario-results-node.mjs --test-reporter-destination=<S>/res.xml \
  test/e489-pr-host.test.mjs test/e498-pr-auto-merge.test.mjs; echo "suite=$?"
suite=0

node scripts/check-scenario-tests.mjs --results <S>/res.xml --tickets <S>/tickets; echo "check=$?"
check-scenario-tests: ok — 15 named test(s) in 2 done ticket(s) passed
check=0

node scripts/check-tickets.mjs docs/tickets/E498.md
check-tickets: ok docs/tickets/E498.md (6 scenarios)
check-tickets: 1 file(s), 6 scenario(s), 0 problem(s)
```

Before the rename the same check reported `1 problem(s) in 15 named test(s) from 2 done ticket(s)` (E498 S1:
test not found; recorded in `specs/e489-pr-auto-merge.md` *Amendment 1*). After it: 0 problems.

Full suite not run by qa-engineer for this amendment (title-only change; the judge runs it).
