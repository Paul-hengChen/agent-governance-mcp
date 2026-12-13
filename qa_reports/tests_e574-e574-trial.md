# Tests — e574-e574-trial (T-E574-01)

Ticket `docs/tickets/E574.md` (S1–S3), spec `specs/e574-e574-trial.md`.

## Placement

Brief's `Test-file placement` line acted on: S1 appended to the owned `test/e516-spec-workshop-git-grant.test.mjs`
(it already imports `composeConstitution` and tests const-15 section 6); caps moved in `test/context-budget.test.mjs`.
`test/e517-coord-batch-stop-lease.test.mjs` and `test/e269-budget-title-sync.test.mjs` needed no edit (they read the
caps and the measure; e269 stays green, e517 S3 is red until the sentence lands). No other test file edited.

## Scenario → Test Map

| scenario | kind | test |
|---|---|---|
| S1 | automated | `test/e516-spec-workshop-git-grant.test.mjs` — `E574 S1: The served constitution names the way to try an edit — in every dispatch mode the one-line Sanctioned git operations bullet ends with const15.trial, after its existing sentences, and that sentence names no git stash` |
| S2 | command (judge runs) | `npm run build && node scripts/capture-constitution-golden.mjs && git diff --exit-code -- test/fixtures/compose-golden/` |
| S3 | command (judge runs) | `node --test test/context-budget.test.mjs test/e516-spec-workshop-git-grant.test.mjs test/e517-coord-batch-stop-lease.test.mjs test/e269-budget-title-sync.test.mjs` |

S1 checks the raw `content/const-15-core-tail.md` and `composeConstitution({chain, design})` for chain, design in
{true, false}, each raw and `stripRationale(stripOriginTags(…))`: one bullet; found by the single-line regex; ends with
" " + const15.trial; the sentence appears once and follows "… never a local branch or the working tree)."; the
`git checkout -- <file>` sentence precedes it; the sentence names `agc trial` and not `git stash`. No line number,
cap value or golden is pinned (e516 hygiene).

## Cap re-baselines (S3)

Measured with `agc trial` (`node bin/agc-init.mjs trial --file content/const-15-core-tail.md --ref HEAD -- node <scratch>/measure.mjs edit|control`):
the script appends the spec's exact sentence to line 12 of the scratch copy, builds, and measures each cap the way
context-budget does. Control (no edit) reproduced the old caps exactly.

| cap | was | now | delta |
|---|---|---|---|
| AC2 lean always-on | 6222 | 6253 | +31 |
| AC8 design-arm constitution | 9697 | 9727 | +30 |
| AC8 teamwork bundle | 20103 | 20134 | +31 |
| AC8 non-design constitution | 7785 | 7815 | +30 (design-only saving stays 1912) |

Each title `≤ N` / `<= N` and its `<= N,` assertion moved together; one `// E574 re-baseline:` history comment per cap,
no absolute path.

## Open Interface Details

- None. The sentence is fixed by the spec's Copy / Strings (const15.trial); placement fixed by the ticket (after the
  bullet's last sentence, same line).

## Red Reasons

- E574 S1 — const-15 line 12 does not yet end with const15.trial.
- e516 S5 and e517 S3 — the caps already equal the post-change measure; the live measure is 30–31 ~tok lower until the
  sentence lands.
- The four context-budget cap tests are green now (raised `<=` caps) and stay green after the change, so they are not on
  the manifest.
- compose-equivalence ×11 and e573 S1 are green now; they go red only between sr-engineer's const-15 edit and the golden
  recapture (S2) and are listed in the manifest under that reason.

## Regression run

`npm test` (headless): 5383 tests, 5377 pass, 3 fail, 3 skipped, exit 1. The 3 failures are exactly E574 S1, e516 S5,
e517 S3. CI-runnable: yes.
