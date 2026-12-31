# js-yaml 4.3.3 for the advisory GHSA-2xrw-5p2q-h55j

Spec-workshop run in the short form, 2027-01-01. One ticket, E751. The human approved the
cut (*Approval*).

Source: the human's request in this session. Line numbers are those of `main` at `98dbe2b9`.

## Survey

- **The advisory** (`gh api /advisories/GHSA-2xrw-5p2q-h55j`): CVE-2026-162278, high, CVSS 7.5, published 2026-12-30.
  Vulnerable are js-yaml `>=3.0.0 <3.15.3` and `>=4.0.0 <4.3.3`; fixed in `3.15.3` and `4.3.3`. A mapping key that is a
  sequence is joined into one string, and a flat sequence may repeat one alias any number of times; about 1 MB of YAML
  fills the heap and ends the process.
- **Here**: `package.json:44` declares `^4.3.2`, the lock file has `4.3.2`, and nothing else depends on js-yaml
  (`npm ls js-yaml`). `npm audit --audit-level=high` exits 1, with js-yaml as its one high finding. The record of the
  advisories had no entry for the id, and the re-review trigger of its js-yaml entry has fired
  (`docs/dependency-advisories.md:90`), so the build gate of every ticket fails, that of this ticket's own lane included: qa-engineer builds
  (`package.json:25`) before sr-engineer upgrades. Q1 answers this.
- **It is reachable**: the YAML block of a handoff file goes to `yaml.load` (`tools/handoff-parse.ts:91`, `:263`,
  `tools/drift.ts:173`, `tools/lane-registry.ts:46`), and so does that of a ticket file (`tools/ticket-file.ts:243`). The `try` around the call at `:263` does not help, because the process ends.
- **What 4.3.3 changes** (`diff -r` of the two npm packages): only `lib/loader.js` among the sources. The string of a
  sequence key is cut after 20 items or 256 characters, and a binary key is refused.
- **The lock file** has to be written with npm 10 (`.claude/skills/agc-sr-engineer/SKILL.md`, the row on a dependency).

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| B1 | 2027-01-01 | What to do about the advisory | Upgrade js-yaml to 4.3.3: the floor in `package.json` becomes `^4.3.3`, and `package-lock.json` is updated with npm 10, because this machine has npm 12 | — |
| B2 | 2027-01-01 | What the record of the advisories gets | `docs/dependency-advisories.md` gets this advisory and its re-review trigger | — |
| B3 | 2027-01-01 | Which release holds it | v6.6.0 | — |
| Q1 | 2027-01-01 | How the lane of E751 passes the build gate before the upgrade is in | `docs/dependency-advisories.md` gets a temporary decision to accept the advisory, in the pull request of this record. It ends when E751 is merged, at the latest when the release gate of v6.6.0 starts; E751 removes it | — |

B1 to B3 are the human's own words in the request. Q1 came from the review and was taken as recommended (the human's
reply: "是"). Its cost was named with the question: until E751 is merged, other tickets pass the gate with 4.3.2 too, and
a hostile handoff file can still end the server.

## Settled while cutting

1. The advisory gets a row in the js-yaml entry that exists, not an entry of its own. The heading, the decision and the
   trigger of that entry move to 4.3.3, and so does the row in the table of current versions.
2. The trigger is the one the entry has today with the new version: a new js-yaml advisory against `>=4.3.3`, or a
   dependency that pins js-yaml below `4.3.3`.
3. No new test. The four scenarios are commands. S1 needs the change committed, because its scratch copy is made from the
   commit; S3 needs `npm ci` first.
4. Priority P1, as E710 had.
5. The release script only matches ids, so the temporary decision would let a release pass without E751. That E751 is
   merged before the release gate of v6.6.0 is a check by a person, as every trigger in that file is.
6. No line in the rulings index of `docs/agent-map.md`: nothing here changes the architecture.

## Trial

2027-01-01, in scratch clones of `98dbe2b9`; the checkout was not changed.

- `npx -y npm@10 install --package-lock-only` (npm 10.9.11) after the new floor changes four lines of the lock file, all
  of them js-yaml's; a second run changes nothing.
- The document of the advisory (1.15 MB) with a heap of 512 MB: 4.3.2 ends the process with exit 134, 4.3.3 loads it in
  36 ms.
- The four commands of the ticket fail on `main` and pass on the prototype; there `npm audit --audit-level=high` exits 0
  and `check-md-tables` reports nothing.
- The whole suite with 4.3.3 installed: 5,615 tests, 0 failed, 0 skipped, 343 seconds; the build changes no file under
  `dist/`.

## Tickets

- `docs/tickets/E751.md` — js-yaml 4.3.3, with its entry in the record of the advisories. P1, 4 scenarios, none for a
  device or a person.

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E751 | — |

## Cases without a scenario

One fresh subagent read `docs/tickets/E751.md` and the section *Every decided case has a scenario* of
`docs/ticket-format.md`, and nothing else (2027-01-01). It went through 28 points of the prose and listed seven cases.

- Five are parts of the js-yaml entry that S4 did not ask for: the place of the new row, the fixed version of 3.x, the
  description in the row, the rest of the heading and the rest of the decision. Answered in S4, whose command now
  compares the row, the heading, the decision and the trigger with the text in the ticket. Six wrong versions of the
  record were tried, and the command refuses each.
- One is the lock file, for which S1 asked only that it has no `libc` field. Answered in S1: npm 10, run in a scratch
  copy, finds nothing to change.
- One needs no scenario: that the audit as a whole exits 0. A high finding in another package would be a decision of its
  own; S2 checks js-yaml.

## Review

2027-01-01, `ticket-reviewer` as a subagent, two rounds: 1 challenge that blocked, 3 pieces of advice, all closed. It
replied `close` in the second round.

- Blocking: the lane of E751 would stop at the build gate before sr-engineer upgrades. Closed by the human's ruling Q1.
- Advice, all taken: the ticket says that the primary checkout needs `npm ci` and the MCP server a restart after the
  merge; it says that S1 is checked on committed files; the Survey names two more calls that load YAML.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2027-01-01 | human | The ticket file E751; the wave table (one wave: E751, no dependency); the rulings B1 to B3 and Q1, Q1 taken as recommended and confirmed by the human as their own; and the temporary decision in `docs/dependency-advisories.md`, committed with this record. The request named by themselves: a person has to check that E751 is merged before the release gate of v6.6.0, because the release script only matches ids; and the primary checkout needs `npm ci` and the MCP server a restart after the merge. | the human's reply "核准，Q1 是我的裁定" to the request for approval, in this session |
