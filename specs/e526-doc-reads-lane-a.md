# e526-doc-reads-lane-a

## Problem Statement
Nine test files read repository documents (`docs/lane-protocol.md`, `docs/lane-protocol-addendum.md`, `docs/config.md`, `specs/d2-*.md`, `specs/fanout-*.md`, the e296 spec) or run a checker over the real tree, so editing a document turns them red. The human rulings R11, R12 and R20 (`docs/discussions/2026-12-07-install-pins-e521.md`) remove those reads with nothing in their place, except that a `fanout.mjs render` test which reads the lane protocol to prove the prompt does not copy it is rewritten on a fake lane-protocol file under a temporary install root (`installRoot` option). This lane makes those changes in the nine owned test files and leaves every other assertion unchanged.

## User Stories
- As a maintainer editing the lane protocol, its addendum or the config reference, I want no test to read those documents, so that a wording change never turns the suite red.
- As a maintainer of `fanout.mjs render`, I want the render tests to keep proving that the prompt points at the lane protocol and never copies it, using files the test writes itself, so that the guarantee survives without reading the real document.
- As a reviewer, I want every assertion that read no document to stay byte-unchanged, so that the change removes no coverage of code or served `content/**` text.

## Acceptance Criteria
Ticket: docs/tickets/E526.md

- S1 — The owned test files read no document.
- S2 — Every assertion that read no document still runs and passes.
- S3 — The render tests still prove the prompt copies no lane-protocol text.
- S4 — A missing lane-protocol file is still reported.

Each scenario carries its own verification line in the ticket; the judge runs them verbatim. S3 is `Verification: automated test` (the rewritten tests listed below); S4 names the existing test `AC-E289-9 LANE_PROTOCOL_ABSENT only while the key is set; never when unset`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | test-only change; no user-facing string added or changed |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Rewriting any document (E532–E537).
- The test that runs `scripts/check-doc-reads.mjs` on all of `test/` (E538).
- Wording-lock tests on `content/**`, `templates/**` or code, and stale tests unrelated to documents (R15).
- Any change to `tools/fanout-manifest.ts` or other code: the `installRoot` option already exists (`tools/fanout-manifest.ts:1536-1540`).
- Any file outside the owned set, including other tickets' files (see the R14 finding below).

## Dependencies / Prerequisites
- E522 (`scripts/check-doc-reads.mjs`) is merged on this branch's base (`735d77ea`); the script runs here.
- Baseline at `735d77ea`: `node scripts/check-doc-reads.mjs <the nine files>` exits 1 and names all nine files; `node --test <the nine files>` reports 110 tests, 110 pass.
- Existing pattern for the rewrites: `test/e469-install-path.test.mjs:41,200` and the `installRoot()` helper in `test/e289-render-addendum.test.mjs:56`.
- No external references (Resource Audit: the ticket cites only in-repo paths).
- No design file; mode = no-design. Visual Structural Assertions omitted.

## Change List (survey of the current files at `735d77ea`)

Script output at base, per file: `e177a` → `docs/lane-protocol.md`; `e246` → `docs/lane-protocol.md`; `e262` → `docs/lane-protocol.md`; `e286` → `docs/lane-protocol-addendum.md, docs/lane-protocol.md`; `e289` → `docs/lane-protocol.md`; `e290` → `docs/lane-protocol-addendum.md, docs/lane-protocol.md, docs/tickets/*.md`; `e294` → `docs/lane-protocol.md`; `e295` → `docs/lane-protocol-addendum.md, docs/lane-protocol.md, specs/d2-server-brake-accounting-architecture.md, specs/d2-server-brake-accounting.md`; `e296` → `docs/config.md, docs/lane-protocol.md, specs/*.md, specs/e296-manifest-tier-cut-approval.md`.

**Survey finding beyond the ticket's per-file list:** `test/e296-manifest-tier.test.mjs` `AC15 own spec: …` reads `specs/e296-manifest-tier-cut-approval.md` (via `OWN_SPEC`) and feeds it to `check --cut`. The ticket's list names only AC4, AC8 and AC9 for e296, but its general rule ("Delete each assertion that reads a document") and S1 (the script reports that file) both cover it, so it is deleted with `OWN_SPEC`. No new behaviour is decided; no scenario is added.

### Tests to delete (16)
| file | test (title prefix) | why |
|---|---|---|
| `test/e246-mailbox-teardown.test.mjs` | `lane-protocol names mailbox lifecycle` | reads `docs/lane-protocol.md` (R11) |
| `test/e262-architect-hop-order.test.mjs` | `AC-E262-2: lane-protocol §5 rule 2 carries W2…` | reads `docs/lane-protocol.md` |
| `test/e286-integrator-trust-and-git.test.mjs` | `AC5: lane-protocol section 7 occurs exactly once…` | reads lane protocol and addendum |
| `test/e286-integrator-trust-and-git.test.mjs` | `AC6: section 7 carries the E282 merge-base scope sentence` | reads lane protocol and addendum |
| `test/e290-lane-protocol-generic.test.mjs` | `AC-E290-2: generic file keeps the eight base ## headings…` | reads `docs/lane-protocol.md` |
| `test/e290-lane-protocol-generic.test.mjs` | `AC-E290-3: repo-only strings are absent from the generic file…` | reads lane protocol and addendum |
| `test/e294-lane-enterworktree.test.mjs` | `AC-E294-1: section 1 switches in with EnterWorktree…` | reads `docs/lane-protocol.md` §1 |
| `test/e294-lane-enterworktree.test.mjs` | `AC-E294-2: section 1 ties the cd fallback…` | reads §1 |
| `test/e294-lane-enterworktree.test.mjs` | `AC-E294-3: section 1 records the git-guard finding…` | reads §1 |
| `test/e294-lane-enterworktree.test.mjs` | `AC-E294-5: every §1 line naming EnterWorktree is at least 60 chars…` | reads §1 (the 60-character test) |
| `test/e295-hop-cap-and-sop-halves.test.mjs` | `AC3: d2 specs end with the E295 amendment section…` | reads two `specs/d2-*.md` |
| `test/e295-hop-cap-and-sop-halves.test.mjs` | `AC5: lane-protocol carries the hop rule…` | every assertion reads `docs/lane-protocol.md`; left with none |
| `test/e296-manifest-tier.test.mjs` | `AC4: lane-protocol §5-2 names check --cut…` | reads `docs/lane-protocol.md` |
| `test/e296-manifest-tier.test.mjs` | `AC8: docs/config.md has the manifest field row…` | reads `docs/config.md` |
| `test/e296-manifest-tier.test.mjs` | `AC9: every manifest's validate exit is unchanged from base…` | runs `validate` over every committed `specs/fanout-*.md` (R11/R20) |
| `test/e296-manifest-tier.test.mjs` | `AC15 own spec: no exit-2 error…` | reads `specs/e296-manifest-tier-cut-approval.md` (survey finding above) |

### Assertions to delete inside surviving tests (e295)
| test (title prefix) | delete | new title |
|---|---|---|
| `AC4 [E418 re-pin]: coord-03 HOP_CAP_EXCEEDED row…` | the `LANE` half: the comment `// E418 moved conditions…` and the `bullet` lookup with its five assertions | drop `, which carries the continuation conditions` (it named a document the test no longer reads); the coord-03 row assertions, including the one that the row contains `` `docs/lane-protocol.md` §3 ``, stay byte-unchanged |
| `AC9: CI fallback Decisions row wording and the flake rule…` | the `addendumList` read and its two assertions (and the comment's addendum clause if it then describes nothing) | drop ` (the load-sensitive list lives in the addendum)` |
| `AC10: 5c names the repo's bookkeeping check exactly once…` | the `rd("docs/lane-protocol-addendum.md")` assertion and its `// E226/E349…` comment | drop `; the addendum names npm run check:bookkeeping (add.5-bookkeeping)` |
| `AC12: Evidence-Citation Convention says write-time path…` | the `execFileSync(… check-bookkeeping.mjs …)` run on the tree (R20) | drop `; the checker exits 0 on this tree` |

### Tests to rewrite on a temporary install root (S3)
Each rewrite writes its own `docs/lane-protocol.md` (lines longer than 20 characters) under a temporary install root, passes it as `installRoot`, and asserts the prompt names `docs/lane-protocol.md` by path and contains none of those lines. Where a test renders with the key set, the fake addendum is a file the test writes in its temporary primary. Exact fixture text, helper names and the per-test form are qa-engineer's choice; temporary directories are removed after the run.
| file | test | current read | rewrite |
|---|---|---|---|
| `test/e177a-manifest.test.mjs` | `AC7 no lane-protocol text in prompt` | real `docs/lane-protocol.md`, default install root | fake file under a temp install root; key unset (primary `/p` has no config) |
| `test/e289-render-addendum.test.mjs` | `AC-E289-6 the rendered prompt (key unset and key set) leaks no lane-protocol.md line` | real file; the unset render also uses the default install root | both renders get a temp install root holding a fake file with long lines. Keep the shared `installRoot()` helper's default output (`# generic rules\n`) byte-identical, since other tests use it: add an optional argument or a separate helper |
| `test/e290-lane-protocol-generic.test.mjs` | `AC-E290-8: no long line of either lane-protocol file is copied into the prompt` | real generic and addendum | fake generic (temp install root) and fake addendum (temp primary with `laneProtocolAddendum` set), key set; may also cover key unset |
| `test/e290-lane-protocol-generic.test.mjs` | `AC-E290-9: no trimmed line of either file equals a PROMPT_TEMPLATE_3B line` | real generic and addendum compared with the template; no render | on the same fake files: render and assert that no non-blank trimmed line of either fake file equals a trimmed prompt line (this covers lines of 20 characters or fewer, which -8 does not) |
| `test/e294-lane-enterworktree.test.mjs` | `AC-E294-5: no §1 line (trimmed, over 20 chars) is a substring of PROMPT_TEMPLATE_3B or E289_CANDIDATE` | real §1 | fake lane-protocol with a `## 1.` section of EnterWorktree prose lines over 20 characters; render with it as `installRoot`; assert no such line appears in the prompt |
| `test/e294-lane-enterworktree.test.mjs` | `AC-E294-5: the template-clause fragments never form a whole §1 line` | real §1 | fake §1 that holds the two fragments as whole lines; render; assert neither fragment is a whole trimmed prompt line |

A rewritten title must not name `§1` or "either lane-protocol file" as if it read the real document; naming `docs/lane-protocol.md` as the file the test writes is fine.

### Already on a temporary root, stays unchanged (S4)
- `test/e289-render-addendum.test.mjs` `AC-E289-9 LANE_PROTOCOL_ABSENT only while the key is set; never when unset` uses `installRoot(false)` (no `docs/lane-protocol.md`) and temp primaries; it reads no document and is S4's named test. No change.

### Constants / helpers / imports used only by deleted reads (delete with them)
- e262: `LP`. (`W2` stays: AC-E262-3 uses it; `rd`, `count`, `SOP` stay.)
- e286: `LANE`, `ADD`. (`sec`, `need`, `countLines`, `lineIdx`, `read`, `SOP` have other uses.)
- e290: `GENERIC`, `ADDENDUM`; `longLines` only if the rewrite no longer uses it. `read` stays (AC-E290-5 reads `.current/.config.json`; `renderHere` reads the fixture).
- e294: `PROTOCOL`, `sec1`, `S1`; `E289_CANDIDATE` only if the rewrite drops it.
- e295: `LANE`; the `execFileSync` import. (`rd` stays: AC1 reads `tools/transitions.ts`.)
- e296: `OWN_SPEC`; `outLines` only if no other test uses it after the deletion. `read` stays (content tests).
- e177a, e246: no helper loses its last use beyond the inline reads (qa-engineer confirms).
- Header and section comments that describe only a deleted read may be trimmed; no surviving assertion changes.

### Stays unchanged
- Every other test and assertion in the nine files, byte-unchanged, including: e246's 14 mailbox behaviour tests and `integrator SOP names mailbox reset…` (`content/**`); e262 AC-E262-1 and -3 (`content/skill-integrator.md`); e286 AC1–AC3 and AC7–AC9 (`content/skill-integrator.md`); e290 `AC-E290-5` (config checks; `existsSync` on the addendum is a path check, not a read) and `AC-E290-7` (render with this repo as install root; reads no document text); e295 AC1, AC2, AC4b, AC6–AC8, AC11 and the surviving halves above; e296's content, config, CLI and frozen-manifest tests; e289's other 11 tests.

### Expected counts after the change
`node --test <the nine files>`: 94 tests (110 − 16), 0 fail. Per file: e177a 10, e246 14, e262 2, e286 8, e289 12, e290 4, e294 2, e295 11, e296 31. No file is deleted.

## R14 finding
No done ticket's Verification line names a test this lane deletes. `grep -rn` over `docs/tickets/` for the nine file names, Verification lines only (other than E526's own): `E500.md` (done) S14 runs `node --test … test/e296-manifest-tier.test.mjs …` as a whole file; `E511f.md` (done) S1 runs `test/e286-…` and `test/e290-…` as whole files under `agc trial`. Neither names a test, and both commands still pass after the change, so R14 does not apply. `E511f.md` Context (lines 48–49) describes rewriting e286 AC5 and e290 AC-E290-2, which this lane deletes; that is prose, not a Verification line. `E469.md` line 36 mentions `test/e177a-manifest.test.mjs` in Context prose. All outside the owned set and left untouched; flagged here for the integrator only.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E526 | delete the 16 document-reading tests and the document halves of four e295 tests, rewrite six render tests on a temporary install root, remove sole-use helpers, in the nine owned test files | — | 9 | `test/e177a-manifest.test.mjs`, `test/e246-mailbox-teardown.test.mjs`, `test/e262-architect-hop-order.test.mjs`, `test/e286-integrator-trust-and-git.test.mjs`, `test/e289-render-addendum.test.mjs`, `test/e290-lane-protocol-generic.test.mjs`, `test/e294-lane-enterworktree.test.mjs`, `test/e295-hop-cap-and-sop-halves.test.mjs`, `test/e296-manifest-tier.test.mjs` | — |
