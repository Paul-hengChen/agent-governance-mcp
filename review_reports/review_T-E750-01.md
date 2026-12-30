# Review — T-E750-01

covers: T-E750-01, T-E750-02, T-E750-03, T-E750-04, T-E750-05

## Summary
Adds `conductor.mjs record-of --ticket <id>`, which names the approved record that holds a ticket and starts nothing, with its tests, a part of the contract document for a person who names a ticket, the title rule for a created tracker item, one sentence in the config document and the map entry.

## AC Completeness
S1 — implemented — tools/conductor.ts:1782
S2 — implemented — tools/conductor.ts:1782
S3 — implemented — tools/conductor.ts:1781
S4 — implemented — tools/conductor.ts:1790
S5 — implemented — tools/conductor.ts:1791
S6 — implemented — tools/conductor.ts:1777
S7 — implemented — tools/conductor.ts:1801
S8 — implemented — tools/conductor.ts:1654, tools/conductor.ts:1805
S9 — implemented — tools/conductor.ts:1784, tools/conductor.ts:1813
S10 — partial — tools/conductor.ts:1756 — the records of the working tree are read, but not once the list of Markdown files is longer than 1 MiB (first finding under Correctness)
S11 — implemented — tools/conductor.ts:1788
S12 — implemented — tools/conductor.ts:1818
S13 — implemented — tools/conductor.ts:1822
S14 — implemented — docs/bridge-contract.md:114
S15 — implemented — docs/bridge-contract.md:38
S16 — implemented — docs/ticket-format.md:211
S17 — implemented — docs/config.md:661
S18 — implemented — docs/agent-map.md:157
S19 — implemented — tools/conductor.ts:1781
S20 — implemented — docs/bridge-contract.md:186
S21, S22, S23 (added during build) — implemented — tools/conductor.ts:1822, tools/conductor.ts:1756, tools/conductor.ts:1773

## Correctness
required — tools/conductor.ts:1760 (with the git runner at tools/conductor.ts:1903) — implementation defect: under `"knowledge": "local"` the command lists every Markdown file with `git ls-files` through a runner that keeps the 1 MiB default output limit of `spawnSync`. Past that limit the call ends with a null status, and the answer is `not ready — exit 1`, although one approved record holds the ticket. Measured in a scratch repository through `scripts/conductor.mjs`: 10,000 Markdown files (597,932 bytes of paths) give exit 0 and the record; 20,000 files (1,206,932 bytes) give exit 1 with `not ready — exit 1`; the same repository with only a larger `maxBuffer` in the runner gives exit 0 and the record in 2.6 s. The ticket says that the records are the Markdown files of the primary checkout that git does not ignore, without a limit, and the reason that is printed helps nobody. The repository's other whole-tree listings set a larger limit (`tools/fanout-manifest.ts:1345`, `tools/fanout-handoff.ts:74`).
required — test/e750-record-of.test.mjs — test defect: no test has a listing that git answers with a failure instead of a thrown error. S21 only makes calls throw. With the check at tools/conductor.ts:1764 taken out, S21, S22 and S23 stay green, and with it weakened so that a failed `git grep` counts as "nothing found", S6 and S21 stay green: the command would then say `no approved record holds ticket <id>` for a search that failed. The Context tells these two apart (an unexpected error is one line with the error's text). Needed: a scenario under `## Added during build` for a listing that git ends with an error, on the target branch and under `"knowledge": "local"`, and one for local knowledge files whose list of paths is longer than 1 MiB. The second must go through the script's own git runner, not a replaced one.
recommended — tools/conductor.ts:1748 — a ticket file whose status the ticket format does not know, for example `in progress` or `stopped - vendor late` with a hyphen, is answered with `ticket <id> has no status`. This is accepted: the ticket format lists the only three status values and calls no other valid, the parser that `start` uses drops such a value, the exit code is right, and the contract document says so. The sentence still sends a person to a file that does show a status. No scenario holds the behaviour that the document now promises; one line in an added scenario would.
optional — tools/conductor.ts:1760 — under `"knowledge": "local"` a symbolic link to a record counts as a second record: tried with `latest.md` pointing to `r1.md`, the answer is exit 1 with both paths. The ticket does not decide it, both paths are named, and nothing wrong is started.

## Quality
optional — tools/conductor.ts:1766 — the later `endsWith(".md")` filter repeats what the `*.md` pathspec does already.

The two expressions that moved into the shared helpers `oneLine` and `isTicketId` are the same expressions as before; `start` and `reply` behave as they did. The diff adds no comment.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — with local knowledge files the look-up fails in a repository with a long list of Markdown files, and no test holds what the command answers when git's listing fails.

## Round 2 — APPROVED — by code-reviewer

covers: T-E750-01, T-E750-02, T-E750-03, T-E750-04, T-E750-05

### Summary
Since the first review: the call that lists the records has no output limit any more (tools/conductor.ts:1762, with the git runner at tools/conductor.ts:1902), and two scenarios with their tests came in, S24 and S25. Every changed line outside `dist/` was read again.

### AC Completeness
S1 to S9, S11 to S23 — implemented — as in the first review
S10 — implemented — tools/conductor.ts:1762 — the list of the working tree's Markdown files is read to its end
S24 (added during build) — implemented — tools/conductor.ts:1763
S25 (added during build) — implemented — tools/conductor.ts:1762

### Correctness
Both required findings of the first review are closed. S25 runs the script itself with its own git runner on a list of 1.5 MiB and turns red when the limit comes back. S24 turns red when the error check is taken out, when a failed listing counts as "nothing found" on the target branch or with local knowledge files, and when a list printed before the error is used. The runner's default stays 1 MiB, the default of Node, so every other git call of the conductor does what it did.
recommended — tools/conductor.ts:1763 — when a record's object is missing from git's own store, `git grep` prints an error and does not end with one, and the command passes over it. Tried in scratch repositories: with the only approved record's object gone the answer is `no approved record holds ticket T1`; with one of two gone the command exits 0 and names the other, where it should name both and ask. It does not block: it needs a store that `git fsck` calls damaged, the readers that `start` uses treat an object that cannot be read as an absent file in the same way (tools/conductor.ts:372, and a missing ticket file's object gives `has no file in`), and the cases that a sound clone can meet are right: in a partial clone the objects are fetched, and when that fetch fails git ends with 128, which S24 holds. A later change could treat an `error:` line of the search as a failed search.
recommended — tools/conductor.ts:1748 — still open from the first review: a status that the ticket format does not know is answered with `has no status`; the contract document says so and no scenario holds it.
optional — tools/conductor.ts:1773 — no test holds the part of this line that keeps a record under `.current/` on the side that the key `knowledge` names: with the key `artifacts` in its place every test stays green. No record is kept there.
optional — tools/conductor.ts:1760 — still open from the first review: with local knowledge files a symbolic link to a record counts as a second record.

### Quality
optional — tools/conductor.ts:1766 — still open from the first review: the `.md` filter repeats the pathspec.
optional — qa_reports/tests_e750-record-of.md:91 — the test author read the look-up code while writing S24 and S25, which the rules of that role forbid, and says so. The two tests do not lean on it: S24 finds the listing by the record's path in git's output and not by the git command, S25 goes through the script, and both follow from the Context.

The diff adds no comment.

### Architecture
ok

### Security
ok

### Performance
ok

### Verdict
APPROVED — both required findings are closed, each held by a test that turns red without its fix, and no other finding blocks the feature.
