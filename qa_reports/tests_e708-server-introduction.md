# Tests — e708-server-introduction

Placement: the brief's line, a new file `test/e708-server-introduction.test.mjs`. No existing test changed.

## Scenario → Test Map

All in `test/e708-server-introduction.test.mjs`; every test is at the top level and has the scenario's own title.

| scenario | test | before the build |
|---|---|---|
| S1 | S1 — A session of a workspace that uses agc gets the introduction | red |
| S2 | S2 — A workspace that does not use agc gets nothing | green |
| S3 | S3 — Over HTTP nothing is sent | green |
| S4 | S4 — Everything the introduction names exists | red |
| S5 | S5 — The introduction stays short | red |
| S6 | S6 — A workspace can replace the text or switch it off | red |
| S7 | S7 — A text that cannot be read does not stop the server | red |
| S8 | none: a command, code-reviewer runs it | — |
| S9 | S9 — A workspace that cannot be looked up does not stop the server | red |
| S10 | S10 — An introduction missing from agc's install directory is not sent as an error text | red |

S2 and S3 describe what the server does today; they keep the build from sending the text too widely.

## Open Interface Details

- White space at the ends of the text is not compared: whether the server trims the text before it sends it is free.
- The stderr line starts with `agc introduction not sent: ` at the start of the line, exactly once, as the spec's strings table gives it. In S7 and S10 the path of the file follows directly. In S7 the rest must hold the reason (`EISDIR` or the word directory), in S9 the reason must hold `ENOENT`.
- S6 also covers two points of the spec: the install directory is filled in in a workspace's own text, and a file with only white space counts as empty.
- S2 also checks that a directory named by `CLAUDE_PROJECT_DIR` wins over a working directory that uses agc.
- S4 takes names in backticks: words of small letters and hyphens are prompts, names that start with `tw_` are tools, names that end with `.md` are documents. From the block it takes the names under *Agent Governance*.
- S1 compares the sent text with `content/server-introduction.md`. No test compares that file with the wording in the ticket; code-reviewer does.

## Red Reasons

- S1, S4, S5, S6: the answer to `initialize` has no `instructions`.
- S7, S9, S10: the server starts and answers, but no line on stderr starts with `agc introduction not sent: `.

## Check that the tests can pass

A throwaway build of the spec's design in a scratch copy of the last commit, since removed: all nine green. Sixteen single faults put into that copy, one at a time; each turned at least one test red:

| fault | red |
|---|---|
| a `tasks.md` alone counts as using agc | S2 |
| the working directory wins over `CLAUDE_PROJECT_DIR` | S1, S2 |
| only `CLAUDE_PROJECT_DIR` is looked at | S1, S4, S5, S6, S7, S9, S10 |
| sent over HTTP | S3 |
| install directory not filled in | S1, S4, S5, S6 |
| a file with only white space is sent | S6 |
| an empty own file falls back to the shipped text | S6, S7 |
| reason without the path | S7, S10 |
| a failure ends the server | S7, S9, S10 |
| a failure is silent | S7, S9, S10 |
| the loader's error text is sent for a missing file | S10 |
| the workspace's own text is ignored | S6, S7 |
| a prompt name misspelled | S4 |
| a prompt of the block not named | S4 |
| a document that does not exist | S4 |
| the text too long | S5 |

## Notes

- S9 deletes a directory one level below its temporary directory, on purpose. On the macOS machine used here, whose temporary directory holds about 775,000 entries, every Node process started in a deleted direct child of that directory failed to start in the time allowed (4 to 100 seconds), a one-line script included; one level deeper it started normally. This is not caused by the server.
- S3 needs `better-sqlite3`, an optional dependency, and fails without it instead of being skipped.
- The tests run without a person and take about 3 seconds.

## Full run

`npm test`: 5353 tests, 5346 passed, 7 failed (the seven of the expected-red list), 0 skipped.
