# The shape of a role guide

Contents: The form every guide shares · What makes a rule worth a line · Per role: pm, architect, qa-engineer, sr-engineer, code-reviewer · The README · Mistakes that reviews of earlier guides found

The section names below are the ones agc's own five guides use (`.claude/skills/agc-*/SKILL.md` in the agc install). Read one or two of them before you write: they are 40 to 50 lines each and show the tone. Keep the section names unless the repository needs another one; a reader who knows one repository's guides then finds things in the next.

## The form every guide shares

```markdown
---
name: <prefix>-<role>
description: The <role> role guide of <what the repository is, in a few words>, served through agc's roleGuides. It holds <the two or three things it holds>. Use when <doing what> as agc's <role> here.
---
# <role> in this repository

<Two to four sentences: what is built here, in which language and with which tools, and which document
says where things are. Then one sentence on what this guide adds.>

## <sections of the role, see below>

## Checks <before hand-off | on the spec | on the blueprint | on the tests and the diff>

<For checks that run commands: one sentence saying that they are run on a committed tree, and how to tell.>

1. <one command, or one question with a yes-or-no answer> — <what a failure means and what to do then>
2. …
```

- The front matter holds `name` and `description` and nothing agc does not read or the format does not know. `name` equals the folder name. The description says which work the guide covers, in the third person.
- The first paragraph orients a reader who has never seen the repository. It is the only general text; everything after it is a rule, a table or a check.
- Tables for "when X, then Y" material: they are read faster than sentences and reviewed more easily. A cell must not contain a `|`.
- Commands in code spans, one plain command each, typed from the repository root, with every placeholder explained where it first appears. A script is called through its interpreter (`python3 <path>`), never as `./<path>`: the execute bit does not survive agc's copy into a lane.
- Checks are numbered, at the end, and complete in themselves. The core tells each role to run every check the guide lists, so this is the part that is certain to be acted on.
- Checks that run commands open by saying they are run on a committed tree: a check script judges the last commit, so a file the role forgot to commit makes the check pass or fail for the wrong reason. agc's own sr-engineer guide opens its checks with: "Run them on a committed tree, where `git status --short` shows no `??` line for a file of yours: some checks read tracked files only and pass over the rest without a word."
- Write in the language the repository's specs and reviews use. Leave commands, paths, identifiers and agc's own field names as they are.

## What makes a rule worth a line

A line stays when all five hold:

1. **It is local.** It names a file, a command, a module or a convention of this repository. "Write clear tests" fails this; "a test of a settings screen builds the screen through `<helper file>`, never by calling the constructor" passes.
2. **It has a source** that you can write into the README's table: a file, a past finding, a public reference with a version, or the person's word.
3. **It is not already said.** The role has the constitution, its core SOP and the repository's own instruction files above the guide. A rule that one of them states stays out, however important it is; a rule that contradicts one of them is not obeyed.
4. **A role can act on it with what it has.** The role has those texts, the ticket, the repository and your guide. It does not have this conversation, the history you read, or the person at hand.
5. **Its failure can be seen.** Either a check at the end decides it, or a reviewer could point at the line that broke it.

Prefer the reason to the order. "Run the lock check before hand-off, because CI regenerates the lock file and fails the build when it differs" lets the role handle the case you did not foresee; a bare "always run the lock check" does not.

State a rule once, in the guide of the role that can prevent the problem, and let the reviewer's guide hold the check that catches it.

## pm

The pm turns an approved ticket into a spec and cuts it into tasks. Its guide answers: what does a spec here need beyond agc's schema, and where does this code base cut cleanly?

| Section | Holds |
|---|---|
| The spec | Sections this repository adds to a spec and where they go (the core allows added sections before, between or after its own). Typical: the commit the work starts from; a table that maps each scenario to how it is verified and where it is built; what has to be updated together with the code (a design document, release notes) and which task owns it. |
| The cut | Where tasks are split here: along which module borders, what always stays in one task (a change and the document that has to move with it), what must not be split across lanes (shared generated files). |
| Checks on the spec | A few questions the pm answers before hand-off: does every scenario have a verification; is every shared file named with its owner; does the spec name the start commit. |

The later roles start with a clean context and read the spec, not the ticket discussion. What the sr-engineer and the code-reviewer need and cannot find in the repository (where the work started, who owns a document that several tasks touch, which scenario needs a device) reaches them only when this guide makes the pm write it down. Several findings against the first guides were gaps of this kind.

The core already covers: the spec schema, the gates and their order, the task format, the cut approval, routing. Do not restate them.

## architect

The architect writes the blueprint between spec and tests. Its guide answers: what does a design here have to pin down so that the tests can be written before the build?

| Section | Holds |
|---|---|
| What a blueprint here has to name | A table: for each kind of change in this code base, what the blueprint states (the public interface and its module, threading or lifecycle, persistence and migration, the error path, the seam through which a test reaches it). |
| Decisions | How a design decision is recorded here: the situation, the options looked at, the choice, what follows from it. One short block per decision. |
| Limits to design within | The fixed facts: language and library versions, platform levels, dependencies that may not be added, interfaces that outside users rely on. Each with the file that fixes it. |
| Checks on the blueprint | Questions such as: is every interface that the tests need named with its signature; does any decision contradict a limit above. |

The core already covers: the document's sections, the gate on open questions, routing to the qa-engineer.

## qa-engineer

The qa-engineer writes each ticket scenario as a test before anything is built. Its guide answers: how is a test written here so that it fails for the right reason, on any machine?

| Section | Holds |
|---|---|
| House rules for a test file | Where tests live and how they are named; the framework and its version; how a scenario maps to a test name; the helpers and fakes to use, each with its file. |
| Independent of this machine and of other test files | What a test here must not depend on: order, clock, locale, network, a device, leftover state; and the local way to control each. |
| Assertions that reviews here have sent back | The concrete loose assertions that past reviews rejected, each as "this passes on a wrong result because …; assert … instead". This section is the one most worth mining history for. |
| Checks before hand-off | The command that runs the new tests only; how to show that a test which is green before the build can fail (change what the test expects, in a scratch copy); what the test report has to add for this repository. |

The core and the constitution already cover: reading the ticket, not reading the implementation, red before the build, the expected-red list and its format, the test report file, mocking external dependencies only, routing.

## sr-engineer

The sr-engineer builds to the tests. Its guide answers: what else has to change when I change this, what must stay true, and which commands prove it?

| Section | Holds |
|---|---|
| What moves with your change | A table "you change … → you also do, in the same task": generated files, lock files, registries, documents that mirror the code, version stamps. Each row came from a real omission or from a check that fails without it. |
| Rules this code keeps | The invariants a newcomer breaks: who may call what, what may not block, what is never logged, which interface is frozen. Each with its reason. |
| Commands in this repository | Build, one test, one module's tests, the scoped check, the full check; with what each prints when it passes. |
| Checks before hand-off | Numbered commands and questions, cheapest first, ending with the diff of the task against its start so that nothing unrelated goes out. Where the toolchain has a dependency-audit command, one check names it and the file that records accepted advisories. |

The core and the constitution already cover: reading spec, blueprint and tests; never editing a pre-written test; the return and escalation routes; building with zero errors; the audit duty itself; no comments in code; the hand-off write.

## code-reviewer

The code-reviewer judges the tests and the diff and writes PASS or sends it back. Its guide answers: what exactly do I read, what do I run, and where does this code hide its mistakes?

| Section | Holds |
|---|---|
| What you read of the diff | How `<base>` is found here, including after the target branch was merged into the lane; the commands that list the lane's own commits and files. |
| The full suite before PASS | The one command; a table from its output to the fields of the PASS write (`qa_suite_result`, `expected_red_diff`); what counts as green. |
| Checks on the tests and the diff | Numbered checks, each with its tier (`required`, `recommended`, `optional`) and the command or question that decides it. |
| Where to look hard in this code | The places where past defects sat: a module with hidden state, an interface outside users depend on, a file two teams edit. Each with what to look for. |
| Your reports | What this repository wants in which field or section of the review report. |

The core already covers: what the reviewer may read (the diff, the ticket's scenarios, the spec, the blueprint, the qa-engineer's records; not the sr-engineer's notes), the review report's schema, the tiers and what blocks, the fields of the PASS and rejection writes, the execution log of the scenarios, the negative control, routing.

## The README

Not served to any role. It is for whoever maintains the guides, and it is where your work can be checked:

1. **Status**, in the first lines: staged only, or installed on which date at which commit of the repository, and with which agc version.
2. What the folder holds, and the three config keys.
3. How to install and how a lane gets the files.
4. How to change a guide later.
5. **Sources**: a table rule → source, for every rule in every guide. Public links here, never in a guide's body unless a role has to open them.
6. **How it was verified**: date, the commit of the repository, the agc version, each check and its result.
7. **What is not verified**, the rulings the person made, and the rulings that are still open.

## Mistakes that reviews of earlier guides found

Read your draft against this list before you send it to review.

- A check that asks a role to do what a text above the guide forbids (see `agc-contract.md`, section 4). The commonest: a qa-engineer told to touch product code; a reviewer told to mark a scenario as manual; a rule that "waives" a rule of the constitution.
- A statement that a rule above cannot be met here, written without reading that rule to its end. Some rules carry their own exception.
- A rule that only one lane can satisfy. "The design document is updated in the same task" fails for a lane that does not own that document; say who owns it and what the others do instead.
- A command that was never run as written: an option that needs another option, a path from another branch, a glob the shell expands differently.
- A check script that sits in the work tree but is not on the lanes' base branch and not copied into a lane: the check works for you and for nobody else.
- A word with two meanings in two guides (the base, the start, the feature).
- A check with no stated consequence: the role runs it, sees a failure, and does not know whether to fix, stop or report.
- A rule lifted from a public guide that the version in use does not support, or that no file here needs.
- A long paragraph of background where a table row would do. The guide is pasted into every dispatch.
- Text about how the guide came to be ("after the review of ticket 12 we decided …"). The source goes into the README; the guide states the rule.
