# e574-e574-trial

## Problem Statement
The constitution's §6 *Sanctioned git operations* bullet (`content/const-15-core-tail.md:12`, one line) forbids `git checkout -- <file>` but names no way to try an edit and throw it away, so in wave 1 lane e566 ran `git checkout --` four times, three of them pm or qa-engineer probing an edit. `agc trial` already runs a command in an edited scratch copy and removes the copy. This ticket appends one sentence to the end of that bullet that names `agc trial` for that case (rulings R4, R15 of `docs/discussions/2026-12-12-wave1-observations.md`), recaptures the eleven compose goldens that hold the bullet, and re-baselines the four context-budget caps that include const-15.

## User Stories
- As any chain role that wants to probe an edit, I want the constitution to say how to try it and discard it, so that I do not reach for a forbidden `git checkout --` or a `git stash` that sweeps up uncommitted `tw_update_state` writes.

## Acceptance Criteria
Ticket: docs/tickets/E574.md

- S1 — the served constitution's bullet, still one line, ends with the `agc trial` sentence and does not name `git stash` in it.
  proof: `node --test --test-name-pattern="E574 S1" test/e516-spec-workshop-git-grant.test.mjs`
- S2 — the goldens match a fresh capture.
  proof: `npm run build && node scripts/capture-constitution-golden.mjs && git diff --exit-code -- test/fixtures/compose-golden/`
- S3 — every cap that includes const-15 equals its live measure, each with an E574 re-baseline history comment.
  proof: `node --test test/context-budget.test.mjs test/e516-spec-workshop-git-grant.test.mjs test/e517-coord-batch-stop-lease.test.mjs test/e269-budget-title-sync.test.mjs`

Scenario-to-test map (qa-engineer writes S1 first, red; S2 and S3 are command scenarios run as written):

| scenario | test | where |
|---|---|---|
| S1 | one new test titled `E574 S1: …` appended to the owned `test/e516-spec-workshop-git-grant.test.mjs` (a new `test/e574-*.test.mjs` is out of bounds: the lane row's 禁止 cell forbids 其他 `test/**`, `fanout check --cut` exit 1; e516 already imports `composeConstitution` and tests const-15 §6; follow its resident-test hygiene — no line number, no cap value, no whole-golden pin) — for each dispatch mode `composeConstitution({chain, design})` over chain ∈ {true,false} × design ∈ {true,false}, plus the raw `content/const-15-core-tail.md`: the bullet matched by the single-line regex `/- \*\*Sanctioned git operations \(ALL roles\)\*\*:.*$/m` ends with the exact sentence below; the sentence names `agc trial` and does not contain `git stash`; the sentence sits after "… never a local branch or the working tree)." (the bullet's current last sentence). qa-engineer then rewrites S1's `Verification:` line to `test test/e516-spec-workshop-git-grant.test.mjs — <title>` (ticket-format allows the lane to edit `Verification:` lines). | `test/e516-spec-workshop-git-grant.test.mjs` |
| S2 | command (ticket line) — sr-engineer runs `scripts/capture-constitution-golden.mjs` after the build; no hand edit of any golden and no hand-inserted `<AGC_INSTALL_ROOT>` stand-in | `test/fixtures/compose-golden/**` (11 files move; `skill-coordinator-monolith.txt` does not hold the bullet and must not move) |
| S3 | command (ticket line) — qa-engineer re-measures and moves the four caps (title `≤ N` and the `<= N,` assertion together) and adds one `E574 re-baseline:` history comment per cap, no absolute path in it | `test/context-budget.test.mjs`; e516 (beyond the S1 addition), e517, e269 are run, not edited (they compare caps to the live measure and read their own history lines) |

### Exact sentence (appended after the bullet's last sentence, one space before it, same line)

`To try an edit and discard it, use \`agc trial\`, which runs a command in an edited scratch copy and then removes the copy.`

It names `agc trial`, names no `git stash`, cites no repo-only path (content/** ships to every adopter), carries no origin fence or rationale fence (so it survives every strip pass and appears in every mode), and keeps line 12 one line.

### Facts verified at HEAD `9649ed25` (read, not inferred)
- `content/const-15-core-tail.md:12` is the bullet, one line (1136 bytes); its last sentence is "Read-only git (`diff`, `log`, `status`, `show`) is always permitted, as is `git fetch` (updates only remote-tracking refs, never a local branch or the working tree)." Line 13 is the `git commit --amend` sub-bullet, so appending at the end of line 12 adds no line.
- Pinned spans the sentence must stay out of — all earlier in the line, untouched by an append: `test/e297-main-protected-sop.test.mjs:108-118` (the "only sanctioned git mutations …" sentence and the `git reset` … FORBIDDEN span); `test/e178a-integrator-role.test.mjs:216-223` (same first sentence and `git checkout -- <file>`); `test/e438-origin-fenced-labels.test.mjs:33` (anchor "isolation/set-aside tool", fence "; E25"); `test/release-staging.test.mjs:1000-1027` reads the bullet with `/…:.*$/m` (single line).
- `scripts/capture-constitution-golden.mjs` writes 12 fixtures through `writeFixture`, which applies `standInInstallRoot` (`<AGC_INSTALL_ROOT>`) before every write (E573 is in), so a plain run produces the stand-ins. 11 of the 12 hold the bullet (8 `build-*`, `hook-full.txt`, `hook-lite.txt`, `constitution-monolith.txt`); `skill-coordinator-monolith.txt` does not.
- The four const-15 caps in `test/context-budget.test.mjs`: AC2 lean always-on `:190` (≤ 6222), AC8 design-arm `:604` (≤ 9697), AC8 teamwork bundle `:636` (≤ 20103), AC8 non-design `:991` (≤ 7785), all zero headroom. `test/e516-spec-workshop-git-grant.test.mjs:270-276` asserts its listed caps equal the live measure (its fifth, AC21 spec-workshop, does not read const-15 and does not move); `test/e517-coord-batch-stop-lease.test.mjs:105-117` asserts the teamwork cap equals the measure and keeps exactly one E517 history line; `test/e269-budget-title-sync.test.mjs:54` checks title cap = asserted cap.
- `content/skill-code-reviewer.md:82` forbids `git stash` for a probe (R15) — the reason the sentence avoids it; `bin/agc-init.mjs:13` documents `agc trial`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| const15.trial | `To try an edit and discard it, use \`agc trial\`, which runs a command in an edited scratch copy and then removes the copy.` | docs/tickets/E574.md Context (rulings R4, R15) — wording authored-here within the ticket's "to try an edit and discard it, use `agc trial`" |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- A hook or deny rule; any other §6 text; skill SOPs (ticket *Out of scope*).
- Editing e516 beyond the one added E574 S1 test; editing e517, e269, e297, e178a, e438 or release-staging tests.

## Dependencies / Prerequisites
- E573 merged (wave 1, PR #352) — the capture script writes the stand-in itself. Verified above.
- No external references (Resource Audit: the ticket cites only repo paths and the discussion record).
- No design file; mode = no-design.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E574 | T-E574-01 — qa-engineer: write S1 red as a new `E574 S1` test in `test/e516-spec-workshop-git-grant.test.mjs`, name it on S1's Verification line; sr-engineer: append the sentence to `content/const-15-core-tail.md:12` and recapture the 11 goldens; qa-engineer: re-baseline the four const-15 caps with E574 history comments (S1–S3) | none | 3 (+11 goldens, regenerated) | `content/const-15-core-tail.md`, `test/fixtures/compose-golden/**`, `test/context-budget.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs` | — |

## Probe

- Base sha: `d599fe884895cae0571bf5fd5d425ce303fd4295` (this spec's commit; content identical to `9649ed25` outside `specs/` and `.current/e574/`).
- Form: `agc trial` (the worktree's tracked files untouched). Command: `node bin/agc-init.mjs trial --file content/const-15-core-tail.md --ref HEAD -- node <scratchpad>/run.mjs edit <log>`. Since trial has no in-line edit, `run.mjs` (outside the repo) runs inside the scratch copy: `git init` + one commit of the copy (so git-reading tests see a work tree), appends the exact sentence above to line 12 of `content/const-15-core-tail.md`, then runs `npm test` (pretest build + `node scripts/test-lock.mjs -- node --test test/*.test.mjs`).
- Control: the same trial and script with no edit → `npm test` exit 0, 5372/5382 passed, 0 failures, 10 skipped. So every red below comes from the sentence.
- With the sentence: `npm test` exit 1, **5354/5382 passed, 18 failed, 10 skipped**.

| file | red tests | kind |
|---|---|---|
| `test/compose-equivalence.test.mjs` | 11 golden byte-identity tests: `build-lite-{nondesign,design,nondesign-fd,design-fd}.txt`, `build-full-{nondesign,design,nondesign-fd,design-fd}.txt`, `hook-lite.txt`, `hook-full.txt`, and `cat(15 manifest fragments in order) === the pre-refactor constitution.md monolith` | expected re-baseline — goldens (S2); green after the recapture, no test edit |
| `test/e573-capture-stand-in.test.mjs` | `S1: a capture on a scratch copy of the checkout leaves every committed golden byte-identical` | expected re-baseline — goldens (S2); green once the committed goldens are the recapture, no test edit |
| `test/context-budget.test.mjs` | `AC2: lean always-on bundle … (<= 6222 ~tok)`; `AC8/AC-P2-7: rationale-stripped (design-arm) constitution … (≤ 9697 ~tok)`; `AC8/AC-P2-7: teamwork coordinator bundle … (≤ 20103 ~tok)`; `AC8/AC-P2-7: non-design … constitution … (≤ 7785 ~tok)` | expected re-baseline — the four caps (S3) |
| `test/e516-spec-workshop-git-grant.test.mjs` | `S5: The context caps move by the measured amount only — …` | expected — cap-sync (S3); green after the four caps move |
| `test/e517-coord-batch-stop-lease.test.mjs` | `E517 S3: the coordinator bundle cap moves by the measured amount only — …` | expected — cap-sync (S3); green after the teamwork cap moves |

Unexpected reds: 0. The tests that pin spans of the bullet (`test/e297-main-protected-sop.test.mjs`, `test/e178a-integrator-role.test.mjs`, `test/e438-origin-fenced-labels.test.mjs`, `test/release-staging.test.mjs`) stay green, and `test/e269-budget-title-sync.test.mjs` stays green. No test file outside the owned set needs an edit; `test/compose-equivalence.test.mjs` and `test/e573-capture-stand-in.test.mjs` turn green from the owned goldens alone.
