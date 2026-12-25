# Review — T-E716-01 and T-E716-02

covers: T-E716-01, T-E716-02

## Summary
The README is rewritten from the approved ready patch and the repository gets an ISC licence file (2 files, 146 lines added, 42 removed); besides them only the lane's own bookkeeping changed, and the ticket file is untouched.

## AC Completeness
S1 — implemented — README.md:187,193,196-205
S2 — implemented — README.md:87-155; the tenth paragraph (README.md:154) is there, but its lead is not true as written (see Correctness)
S3 — implemented — README.md:70-81
S4 — implemented — README.md:177-180,261-269
S5 — implemented — README.md:165
S6 — implemented — LICENSE:1-15, README.md:280

## Correctness
required — README.md:154-155 — The paragraph says "Try it without leaving a trace" and names two commands for it, `agc init --knowledge=local` and `agc eject --yes`. Run one after the other in a new scratch repository, they leave seven rules in `.git/info/exclude`: `/specs/`, `/design/`, `/research/`, `/docs/tickets/`, `/docs/backlog.md`, `/AGENTS.md` and `/.antigravityrules` (six when the project already had an `AGENTS.md`). The rules have an effect after agc is gone: an `AGENTS.md` written by hand after the eject does not show in `git status`, and `git check-ignore -v` names the left-over rule. The output of eject does not mention them; it only says that it removes "4 artifact exclude line(s) and the /CLAUDE.local.md line". Source of the correct fact: docs/install.md:368, which says that with `"knowledge": "local"` the knowledge exclude rules are kept and are removed by hand. The ticket allows a changed sentence without the human when a fact in it is wrong. Smallest correction: keep the lead, which S2 looks for, and both sentences, and add one that names the remainder, for example: "The exclude rules that `--knowledge=local` adds stay in `.git/info/exclude` until you delete them by hand." No scenario and no `Verification:` line has to change.

## Quality
optional — README.md:151-152 — "the Claude Code subagent templates pin one per role" is loose: `integrator` and `conductor` have no template, because they are never opened as subagents. The sentence stood in the README before this change.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — one paragraph promises that nothing is left behind, and the two commands it names leave rules that keep hiding the user's own files from git; one added sentence corrects it.

## Round 2 — APPROVED — by code-reviewer

Reviewed: commit 3a265014, which adds one line to README.md and one section to docs/tickets/E716.md. Every other line of the README and the whole licence file are the same as in round 1.

- **Round 1 finding (README.md:154-155)**: closed. README.md:156 now says that the exclude rules `--knowledge=local` adds stay in `.git/info/exclude` until they are deleted by hand. Tried again in three scratch repositories: `agc init` without the flag adds five rules and `agc eject --yes` removes all five; with the flag, init adds seven more (six when the project already has an `AGENTS.md`), and exactly these are left after the eject. So the sentence covers every rule that stays and names none that goes.
- **Approved text**: the lead and the two approved sentences are unchanged; the added sentence is the one correction of a wrong fact that the ticket allows.
- **Ticket file**: the new section *Decisions made during the work* stands between the field block and *Scenarios*, with one entry in the form that docs/ticket-format.md:281 gives. Context, scenarios, `Verification:` lines and status line are unchanged.
- **AC Completeness**: S1 to S6 — implemented; the six ticket commands and the five stricter ones exit 0.
- Correctness, Quality, Architecture, Security, Performance: ok. The optional note of round 1 on the subagent templates stays a note.

Verdict: APPROVED — the wrong promise is corrected and no finding blocks the change.
