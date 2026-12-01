# e484-cross-spawn

## Problem Statement
After wave 2 merged into `integ/e480`, `npm audit --audit-level=high` exits 1: the newly published CRITICAL advisory GHSA-ghv9-86vm-4v8m (cross-spawn, command injection on Windows when spawning batch files, vulnerable `>=7.0.0 <7.1.0`, CWE-78) matches the locked `cross-spawn@7.0.6`. The only path is `@modelcontextprotocol/sdk@1.32.1` → `cross-spawn@^7.0.5`, and `docs/dependency-advisories.md` has no disposition for it, so Constitution §6's dependency-audit gate blocks the wave's PR. The human ruled (`specs/fanout-e480.md`, Decisions 2026-12-01) to open wave 3 lane e484: a lockfile-only upgrade inside the declared range plus a disposition section in the advisory record, the same recipe as the record's §3 (ip-address) and §7 (proxy-addr) transitive upgrades. Scope source: the E484 row of `docs/backlog.md` (no ticket file).

## User Stories
- As the integrator, I want `npm audit --audit-level=high` to exit 0 on `integ/e480`, so that the wave's PR can open.
- As a future release-engineer, I want GHSA-ghv9-86vm-4v8m recorded in `docs/dependency-advisories.md` with a decision and a re-review trigger, so that a later audit hit on cross-spawn is classified by the record's *How to use* rules instead of waived ad hoc.

## Acceptance Criteria
No ticket file (`docs/backlog.md` E484 row is the scope). Every AC is verified by a command, not a test file: `test/**` is forbidden to this lane (`specs/fanout-e480.md` Lanes row e484), so qa-engineer adds no test file and records `no new test file — verified by commands` in its `pending_notes` and in its qa report. All commands run from the worktree root; `c2e720a4` is the dispatch base (`.current/e484/base-sha`).

- **AC1** — Given the lockfile on the base locks `node_modules/cross-spawn` at `7.0.6`, when the lane's change is applied, then `package-lock.json` locks `node_modules/cross-spawn` at `7.1.2` (the latest version inside the SDK's declared `^7.0.5`; `8.0.0` is outside that range and not taken), with the `resolved` URL and `integrity` of the `7.1.2` tarball.
  proof: `node -e 'const p=require("./package-lock.json").packages["node_modules/cross-spawn"];console.log(p.version,p.resolved)'` prints `7.1.2 https://registry.npmjs.org/cross-spawn/-/cross-spawn-7.1.2.tgz`.
- **AC2** — Given the scope is lockfile-only, when the branch is diffed against the base, then `package.json` is unchanged and the `package-lock.json` delta is exactly the three lines `version`, `resolved`, `integrity` of the `node_modules/cross-spawn` entry (no other entry, no top-level field, no `overrides`). `7.1.2` declares the same three dependencies as `7.0.6` (`path-key ^3.1.0`, `shebang-command ^2.0.0`, `which ^2.0.1`) and `engines.node >= 8`, so no other entry moves.
  proof: `git diff c2e720a4 --stat -- package.json package-lock.json` prints only `package-lock.json | 6 +++---` and `1 file changed, 3 insertions(+), 3 deletions(-)`; `git diff c2e720a4 -U0 -- package-lock.json | grep '^@@'` prints one hunk at line 1474.
- **AC3** — Given the lockfile locks `cross-spawn@7.1.2`, when `npm audit --audit-level=high` runs in the worktree, then it exits 0 and reports 0 critical and 0 high findings.
  proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"; npm audit --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.stringify(JSON.parse(s).metadata.vulnerabilities)))'` prints `exit=0` and `{"info":0,"low":1,"moderate":6,"high":0,"critical":0,"total":7}`.
- **AC4** — Given the record's existing section format, when `docs/dependency-advisories.md` is read, then (a) it has a new section `### 10. cross-spawn — command injection on Windows when spawning batch files`, placed after §9 and before `## Rejected options`, with the bullets **GHSA**, **Dependency path**, **Reachability**, **Decision** (= **upgrade**, lockfile-only, naming `npm update cross-spawn --package-lock-only`, `7.0.6 → 7.1.2`, no `package.json` change, no `overrides`, no `npm audit fix`), a **Verified** statement inside the Decision bullet as in §7 and §9, and **Re-review trigger**; (b) the `## HIGH advisories (…)` heading counts 10 packages and names `cross-spawn` added 2026-12-01 — see §10; (c) the *Out of scope: residual low/moderate findings* section ends with a dated 2026-12-01 post-E484 totals paragraph in the format of the 2026-10-28 one. Exact strings: Copy / Strings.
  proof: `node -e 'const t=require("fs").readFileSync("docs/dependency-advisories.md","utf8");const i=t.indexOf("### 10. cross-spawn — command injection on Windows when spawning batch files");const j=t.indexOf("## Rejected options");const s=t.slice(i,j);const need=["GHSA-ghv9-86vm-4v8m","**Dependency path**","**Reachability","**Decision**: **upgrade**","npm update cross-spawn --package-lock-only","7.0.6 → 7.1.2","**Verified**","**Re-review trigger**"];console.log(i>t.indexOf("### 9. body-parser")&&i<j, need.filter(n=>!s.includes(n)), t.includes("## HIGH advisories (10 packages,"), t.includes("`cross-spawn` added 2026-12-01 — see §10)"), t.includes("**2026-12-01 — post-E484 totals; the group stays deliberately undecided.**"))'` prints `true [] true true true`.
- **AC5** — Given the lockfile and record changes, when the full suite runs after commit on a clean tree, then it reports 0 failing tests.
  proof: `node scripts/test-lock.mjs -- npm test` exits 0 with `# fail 0` (PM probe on the base: `# tests 5094`, `# pass 5091`, `# skipped 3`, `# fail 0`).

### How verification sees the new version (the worktree's `node_modules` is a symlink to primary's)
Facts, measured 2026-12-01 by the PM:
- `npm audit` reads the lockfile, not `node_modules`. npm `12.0.1`'s `audit` command calls Arborist `audit()`, which builds the ideal tree with `loadVirtual` from `package-lock.json` whenever a lockfile exists (`lib/commands/audit.js` → `@npmcli/arborist` `build-ideal-tree.js`). PM probe on a scratch copy of `package.json` + `package-lock.json` with no `node_modules`: before the update `npm audit --audit-level=high` exit 1 (`critical: 1`); after `npm update cross-spawn --package-lock-only` exit 0 (`critical: 0`, totals as in AC3). So AC3 sees `7.1.2` in the worktree although primary's `node_modules/cross-spawn` stays `7.0.6`.
- `npm update cross-spawn --package-lock-only` writes only `package-lock.json` and does not touch `node_modules`, so it is safe with the symlink (addendum §1 forbids `npm ci` / `npm install` in the lane; neither is needed).
- The full suite does not exercise cross-spawn at all, in either version. The SDK imports `cross-spawn` only from `client/stdio.js` (`StdioClientTransport`); this project imports no SDK client module, and `grep -rn "cross-spawn\|sdk/client\|StdioClientTransport"` over `index.ts tools transport lib bin scripts test` has zero hits. AC5 is therefore a regression check that the lockfile and doc change break nothing the suite reads (for example `test/check-version.test.mjs` reads only the lockfile's root version fields), not a run of `7.1.2`.
- Refreshing `node_modules` is not needed for any AC. The first install of `7.1.2` is CI's `npm ci` on the lane push (integrator 5a) and on `integ/e480` after merge.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| adv.section.heading | `### 10. cross-spawn — command injection on Windows when spawning batch files` | authored-here — numbered after §9 per the record's convention; the title follows the advisory's own title `cross-spawn: Command injection on Windows when spawning batch files` (npm audit advisory record for GHSA-ghv9-86vm-4v8m) |
| adv.high.heading | `## HIGH advisories (10 packages, all closed; \`fast-uri\` re-dispositioned 2026-09-04 — see §2 *Second round*; \`js-yaml\` and \`sharp\` re-dispositioned 2026-09-14 — see §1 and §4 *Second round*; \`sharp\` re-dispositioned again and \`@modelcontextprotocol/sdk\` / \`proxy-addr\` added 2026-10-07 — see §4 *Third round*, §6, §7; \`zod\` and \`body-parser\` added 2026-10-28 — see §8, §9; \`cross-spawn\` added 2026-12-01 — see §10)` | authored-here — the existing heading (`docs/dependency-advisories.md:34`) with `9` → `10` and the new clause appended, the same pattern E364 used for §8/§9 |
| adv.residual.note | `**2026-12-01 — post-E484 totals; the group stays deliberately undecided.**` followed by: after the §10 upgrade `npm audit` reports 7 findings: 1 low, 6 moderate, 0 high, 0 critical, `npm audit --audit-level=high` exits 0, the flagged packages (`@hono/node-server`, `esbuild` (low), `fast-uri`, `hono`, `ip-address`, `protobufjs`, `qs`) are the same set as on 2026-10-28, E484 was cut for the one CRITICAL advisory only, and the table above stays as filed | authored-here — same shape as the 2026-10-28 paragraph; package list measured by the PM probe (identical to the base's 7 non-cross-spawn findings) |

Required content of the §10 bullets (sr-engineer writes the prose; code-reviewer checks every point):
- **GHSA**: link `https://github.com/advisories/GHSA-ghv9-86vm-4v8m`; severity **critical** (CWE-78); vulnerable `>=7.0.0 <7.1.0`, fixed in `7.1.0`; one sentence on the bug (command injection when cross-spawn spawns a batch file on Windows). Do not invent a CVE id or CVSS score: npm's advisory record carries none (`cvss.score: 0`).
- **Dependency path**: transitive — `@modelcontextprotocol/sdk@1.32.1` → `cross-spawn@^7.0.5`, installed `7.0.6`; the only path (`npm ls cross-spawn`).
- **Reachability — unreachable; recorded as context only**: inside the SDK only `client/stdio.js` (`StdioClientTransport`) imports cross-spawn; this project is only an MCP server and imports no SDK client module (same import list as §6); the bug also needs Windows and a batch-file target. The human ruled upgrade, so reachability is not used as an accept rationale.
- **Decision**: **upgrade by lockfile refresh — no override**; `npm update cross-spawn --package-lock-only`; `7.0.6 → 7.1.2`, the latest in `^7.0.5`; no `package.json` change, no `overrides`, no `npm audit fix` (it would drag the SDK / hono stack, see *Rejected options*); lockfile delta is the one entry's three fields; `7.1.2` keeps the same dependencies and `engines.node >= 8` (fits the CI Node matrix). **Verified**: the AC1–AC3 results, and how audit sees the lockfile while primary's `node_modules` stays `7.0.6` until the next `npm ci`.
- **Re-review trigger**: the SDK lowering its cross-spawn range below `7.1.0`, or a new cross-spawn advisory against `>=7.1.0` (both mechanical through `npm audit --audit-level=high`); this project starting to import an SDK client module such as `client/stdio.js` (attention-dependent); a move to cross-spawn `8.x` through an SDK range change, which does not carry this row over automatically.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `npm audit fix` in any form; any `package.json` change, including `overrides`.
- The 7 remaining low/moderate findings (`@hono/node-server`, `esbuild`, `fast-uri`, `hono`, `ip-address`, `protobufjs`, `qs`) and re-deriving the residual table.
- `npm ci` / `npm install` in the lane or refreshing primary's `node_modules` (addendum §1).
- `docs/backlog.md` done-marking for E484 (release bookkeeping: integrator 5c).
- Any test file (`test/**` forbidden) and any source or `dist/**` change.

## Dependencies / Prerequisites
- Base: `integ/e480` @ `c2e720a4`, branch `feat/e484-cross-spawn`, wave 3 of `specs/fanout-e480.md`; pins all opus (human 2026-12-01).
- Chain: v5 — qa-engineer (verification set, no test file) → sr-engineer → code-reviewer (judge, PASS, `tw_complete_task`). Not bugfix mode; no architect (two files, no module, no data model).
- PM probe (full suite on the base, `node scripts/test-lock.mjs -- npm test`): exit 0, `# tests 5094`, `# pass 5091`, `# skipped 3`, `# fail 0`. Red tests per file: none. No forbidden-column file is red.
- Test impact of the change: no test reads `docs/dependency-advisories.md`'s content (`test/e394-release-sop.test.mjs:91` and `test/e405-release-docs.test.mjs:69` match only the path string in SOP text; `test/e405-release-runner.test.mjs` uses its own fixture). No test reads the cross-spawn lockfile entry.
- External references (Resource Audit): `https://github.com/advisories/GHSA-ghv9-86vm-4v8m` — fetched (title, CWE-78, severity, range from the npm audit advisory record).
- No open question, no option for the human to choose, no needs-human-ruling item.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E484-01 | qa-engineer: turn AC1–AC5 into the verification set (proof commands verbatim), run each on the base and record red/green in `qa_reports/tests_e484-cross-spawn.md` and `qa_reports/expected-red_e484-cross-spawn.txt` (AC1, AC2, AC3, AC4 red on the base; AC5 green); no new test file — record `no new test file — verified by commands` in `pending_notes` and the qa report | none | 2 (qa_reports only) | — | — |
| T-E484-02 | sr-engineer: `npm update cross-spawn --package-lock-only` (no `npm ci` / `npm install`), commit; AC1, AC2, AC3 green | T-E484-01 | 1 | `package-lock.json` | — |
| T-E484-03 | sr-engineer: add §10 cross-spawn, update the HIGH heading, add the 2026-12-01 residual paragraph per Copy / Strings, commit; then AC4 and AC5 (full suite after commit, clean tree) green | T-E484-02 | 1 | `docs/dependency-advisories.md` | — |
