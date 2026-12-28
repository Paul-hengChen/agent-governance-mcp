# Preparing a release

What a session does between the human's question "can we release?" and the start of the release gate. The result is three things: the human's rulings, a draft of the entry of the change log, and the brief for the gate.

Contents: 1 Rule with the human · 2 Check the tree · 3 Write the entry · 4 Check the entry · 5 Have the entry read against the code · 6 Give the brief · 7 After the gate · 8 After the release

In the commands, `<version>` is the new version without `v`, `<last>` the version of the newest tag, `<kind>` the kind of bump, `<ids>` the list of tickets with commas and no spaces, `<draft>` the file of the draft.

## 1. Rule with the human

Put these to the human, each with your recommendation and its reason. Nothing below starts before they are ruled.

- **The tickets.** They are the rows of `docs/backlog.md` that begin with the pre-mark:

  ```bash
  grep -E '^\| [A-Za-z0-9-]+ \| \*\*DONE — not yet released' docs/backlog.md | awk -F'|' '{gsub(/ /,"",$2); print $2}' | paste -sd, -
  ```

  Two old rows, E71 and E299, hold the words "not yet released" in running text; the pattern does not match them.
- **The kind of bump.** Recommend one with its reason: what the release adds, and whether it removes or changes a tool, a prompt, a role, a parameter or a gate that an adopter relies on, or the version of a stored file (`schema/versions.ts`). A `major` needs the human's explicit word: a pushed tag cannot be taken back.
- **What the release ships without.** Anything the tickets left untried or unchecked, for example a path that no real run has taken. The human rules whether to release with it; the entry says so under `### Upgrading`.

## 2. Check the tree

Run the proofs of AC1 to AC6 of `references/release-gate-spec.md` with the numbers of this release, but for the suite of AC5, which step 6 runs. Each has to hold before the brief is given; a proof that fails is a finding for the human, not something to work around.

Then run the script's own dry run:

```bash
node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump <kind> --tickets <ids> --work-dir "$(mktemp -d)" --dry-run
```

Its last line has to begin `RELEASE_STOP CHANGELOG_ENTRY_MISSING`: the entry is not on `main` yet, and nothing before it stopped the script. When the line begins `RELEASE_STOP PRECONDITION_NOT_PASS` instead, the state of the primary checkout is not a judge's PASS; say so to the human and go on, because the gate writes that state. Any other stop is a finding for the human. The script stops there before it looks for a ticket at `stopped — awaiting manual verification`; the second proof of AC2 looks for one.

## 3. Write the entry

Write it as the newest entry of `CHANGELOG.md` is written, without the heading of the version (the release adds it).

- **First paragraph**: the kind of bump in capitals and its reason, the number of tickets as `<N> backlog tickets`, what the release is in one or two sentences, and the path of the gate's spec, `specs/release-cd-v<version>.md`, in backticks.
- **Sections**: those of the newest entries (`### Added — <what> (<ids>)`, `### Changed — <what> (<ids>)`, `### Fixed`, `### Internal`), each only when it has content, and last `### Upgrading`: what an adopter has to do, and what the human ruled to ship without.
- **The tickets**: the entry names every ticket of the release and no other. A range such as `E727–E730` names each ticket in it.
- **Write from the code.** Take each sentence from the diff of the range and from the code as it is now, not from a document that the range changed: a document can say more than the code does. Before a sentence of the kind "nothing changes for X", follow X's own path through the diff.
- **Paths.** A code span that looks like a path is a citation: it has a `/`, or it ends in `.md`, `.mjs`, `.js`, `.ts`, `.json`, `.yml` or `.txt`. A cited path has to be a file that changed between the last tag and the release. A file that did not change is named without backticks, or with `(context, not changed)` right after the code span; then it only has to exist. A code span with a space, a `<` or a `*` in it is no citation.

Keep the draft in a file that git does not track, and do not stage it. Ask the human where they want it.

## 4. Check the entry

```bash
node .claude/skills/agc-release-engineer/scripts/check-entry.mjs --file <draft> --tickets <ids> --also specs/release-cd-v<version>.md --has '<KIND>' --has '<N> backlog tickets' --has 'specs/release-cd-v<version>.md' --has '### Upgrading'
```

`<KIND>` is the kind of bump in capitals. `--also` names the gate's spec, which the entry cites and which does not exist yet. The last line has to be `check-entry: OK`. For each line before it, change the draft and run the command again.

## 5. Have the entry read against the code

The command checks the form of the entry. It cannot tell whether a sentence is true. Dispatch one subagent that reads and writes nothing, with this brief:

- the sources of truth: `git diff v<last>..HEAD`, the ticket files of the release, the code as it is now;
- the questions: is each sentence true of the code; does a sentence say more than the code does; does a "nothing changes" sentence hold along the path it speaks of; is a limit or a condition left out; is anything an adopter has to do missing under `### Upgrading`;
- the form of the answer: at most 15 findings, each with the sentence, the `file:line` that contradicts or limits it, and a proposed wording.

Check each finding against its source yourself, change the draft where the finding is right, and run step 4 again. For release 6.4.0 this reading found eleven points, each of them right; the gate does not repeat it.

## 6. Give the brief

Run the suite once in the primary checkout, with the draft and every other untracked file in place (`npm test`): the gate runs it there.

Then give the human two messages for a new session. The first is the `teamwork` prompt alone. The second is the brief, in the human's language; say that pasting it makes its rulings theirs. It holds:

- the name of the gate, `release-cd-v<version>`, and that its spec is made from `.claude/skills/agc-release-engineer/references/release-gate-spec.md`;
- the rulings of step 1, each as the human's: the kind of bump with its reason, the list of tickets, what the release ships without;
- the entry: that the coordinator puts the whole text of the draft under `## [Unreleased]` before the judge is dispatched, changes no character of it, deletes the draft, and writes "the draft the human supplied" wherever a file would name its path;
- the untracked files of the checkout that are not to be staged, changed or deleted, and that the pull request adds named files only;
- the end: one `docs/*` pull request with the PASS state, the entry and the spec; after its merge the dry run on `main` and a report; then a stop until the human says to release; then the real run with `-f dry_run=false` and a report; on a failed run the `RELEASE_STOP` line, or the name of the failed step, and whether `origin` has the branch `release/v<version>`, and no second run.

## 7. After the gate

The dry run comes after the gate's pull request, because the script starts from the PASS state and the entry on `main` (`references/release-cd.md`, *What a dry run covers*). When it fails, nothing has reached GitHub: the cause is fixed on `main` through a pull request and the dry run is dispatched again. Whether the gate is run again after such a fix is the human's ruling.

## 8. After the release

- `git ls-remote --tags origin v<version>` prints the tag, and the entry of the version in `CHANGELOG.md` is the draft, word for word.
- About every five releases the gates are reviewed: `docs/gate-retro-procedure.md`.
