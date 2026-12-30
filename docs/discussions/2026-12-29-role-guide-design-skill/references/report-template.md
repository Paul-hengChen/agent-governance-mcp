# The report to the person

Write it in the person's language. It is what they decide from, so it leads with what they have to do, says plainly what is proven and what is not, and never asks them to take a claim on trust that you could have checked.

Keep it to what fits on a screen or two. The detail is in the README of the staged folder; the report points there.

## Template

```markdown
## Role guides for <repository>: ready for your review

**Where:** <staging folder>. Nothing has been written to the repository.

**What I need from you**
1. Read <the two or three guides most worth their time, and why those>.
2. Rule on <n> open points (below).
3. <A step that is yours before I can install, if there is one: for example turning on local
   knowledge files with `agc init --knowledge=local`, and what that changes for the repository.>
4. Say when I may install. Installing writes <n> files to `<destination>/` and adds
   <the keys> to `.current/.config.json`; every other key stays as it is.
   <For files that go into git: on which branch, and that they take effect after the merge.>

**What was made**
| File | Lines | Holds |
|---|---|---|
| `<prefix>-pm/SKILL.md` | … | … |
| … | | |

**Where the rules come from**
<n> rules in all: <n> from this repository's own review findings and history, <n> from its code and
documents, <n> from public references (<the main ones>), <n> from what you told me. The full table is
in the README.

**Proven** (in a throwaway clone at commit <short sha>, agc <version>, on <date>)
| Check | Result |
|---|---|
| Agent Skills format | <n> of <n> guides valid |
| Content scan | <n> files, <n> findings; <n> notes, each looked at |
| Every path a guide names exists | <n> looked up, <n> missing; <n> local, matched by ending or found only in agc, each looked at |
| agc serves each guide | <n> of <n> roles, no warning |
| Every command, run as written | <n> commands; each passed once and failed once on purpose |
| A new lane gets the files | <n> of <n> guide files and <n> of <n> other named paths, from `<base>`; not checked: <none, or each path and why> |
| Independent review | <n> rounds; <n> findings, <n> confirmed and fixed |

**Not proven**
- <for example: no role has used these guides in a real run yet>
- <for example: the full check was timed on this machine only>

**Open points for your ruling**
1. <The question in one sentence.>
   Example: <a concrete case with names from this repository, step by step>.
   Option A: <what happens>. Option B: <what happens>.
   The draft follows <A>, because <reason; say so when it is the option that agrees with the texts
   above the guide>. <Where your ruling will be written down.>

**What I noticed besides**
- <a real problem found in the repository while verifying; stated, not fixed>
- <a candidate improvement for agc itself>

**After installing**
The guides apply to role prompts started from then on and to new lanes. <What a running lane needs.>
<The default base of `agc feature start` and what that means here.> The staged folder stays as the
source copy.

**Waiting on:** <you, for points 1 to 4 | nothing>. Meanwhile I <what goes on, or "do nothing further">.
```

## Rules for the report

- **Numbers come from runs.** Every count in the "Proven" table is one you can show the output for. When a check was not run, it goes under "Not proven", not into the table with a softer word.
- **One example per ruling.** A person rules well on a case and badly on a principle. Use a file, a ticket or a command of their own repository, and say what each option would have done in that case.
- **Say what installing changes, exactly.** Which files, which keys, and that nothing else is touched. Then do exactly that.
- **Problems you met are reported, not repaired.** A failing test on the base branch, a stale lock file, a document that contradicts the code: name it with the command that shows it. The person decides who fixes it.
- **Say who is waiting on whom.** A person who hears nothing assumes work is going on. When the next step is theirs, the last line says so.
- **No private detail leaves the report's audience.** The report goes to the person. If they ask for a version to share, strip internal addresses, tracker numbers and names first.

## After installation, a second short message

```markdown
## Installed

- <n> files in `<destination>/`, identical to the staged copy.
- `.current/.config.json`: added <keys>; nothing else changed.
- `git status` in the repository: <clean | the expected paths>.
- A test lane cut from `<base>` in a scratch clone got <n> of <n> guide files and <n> of <n> other
  named paths, and agc served all <n> guides from it.
- Not done: <anything the person has to do, for example reseeding a running lane file by file>.
```
