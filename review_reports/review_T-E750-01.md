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
