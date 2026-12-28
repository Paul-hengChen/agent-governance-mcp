# Tests — e731-tool-error-text

Placement: new file `test/e731-tool-error-text.test.mjs`, pre-authorized by the dispatch brief. No existing file covers the answer to a thrown error.

## Scenario → Test Map

| scenario | test (all in `test/e731-tool-error-text.test.mjs`) | now |
|---|---|---|
| S1 | E731 S1: a refused call is answered with the refusal alone | red |
| S2 | E731 S2: a message of several lines arrives whole | red |
| S3 | E731 S3: the stack is on the standard error of the server, with the name of the tool | red |
| S4 | none: verified by the `command` in the ticket, which the judge runs | — |
| S5 (added during build) | E731 S5: rejected arguments and an unknown tool are answered as before | green: it pins behaviour that must not change |

## Open Interface Details

- Wording of the line on standard error: S3 fixes only what it holds, so the test does not pin the form. The spec gives it (`stderr-line`, `agc tool <name> threw: <stack>`); the judge compares it with the source.
- End of S2 message: the test also asks that the text ends with the caret line of the YAML parser, because the Context says that a message of several lines keeps every line.
- Not tested: the answer to a thrown value that is not an `Error` (`String(value)`). No tool throws one, so no public call reaches it; the judge reads the code for it.

## Red Reasons

- S1: the answer begins with `Error: ` and ends with stack lines.
- S2: the answer begins with `Error: ` and ends with stack lines.
- S3: the standard error of the server holds only its start line.

## Checked against stand-in changes

In a scratch copy of the built server, the change the ticket describes turned all four tests green. These wrong changes each turned a test red: no log and a log to standard output (S3), a log to both streams (S3), the first line of the message alone and the message without its last line (S2).
