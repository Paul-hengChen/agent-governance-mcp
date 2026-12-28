# e731-tool-error-text

## Acceptance Criteria

Ticket: docs/tickets/E731.md

S1, S2, S3, S4

| scenario | tested by | built by |
|---|---|---|
| S1, S2, S3 | T-E731-01 | T-E731-02 |
| S4 | `command` | T-E731-03 |

## Copy / Strings

The ticket changes the wording of no message. It adds these two strings.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| guide-sentence | `A tool call that ends in a thrown error, as these two checks do, is answered with the message of the error and nothing else; the server writes the name of the tool and the stack of the error to its standard error.` | ticket E731, Context, *The guide* |
| stderr-line | `agc tool <name> threw: <stack>` | `authored-here`: log text the ticket asks for without wording it; it follows the form of `agc introduction not sent: …` in `index.ts`. `<stack>` is the message when the error has no stack. |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literal |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- Batch lane `e731` of `specs/fanout-e731-e733.md`, wave 1; it waits for no other lane.
- Line numbers in the ticket are of `main` @ `74d41fe0`.
- Add no line above line 97 of `index.ts`, an import included: `docs/agent-map.md` cites lines of it and this lane does not edit the map.
- The guide sentence goes at the end of the existing paragraph of `docs/architecture.md`, adding no line.
- Out of this lane: the wording of any message, errors of a prompt, a test over HTTP.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E731-01 | qa-engineer: tests for S1, S2, S3 against the built server over stdio | none | 1 | `test/e731-tool-error-text.test.mjs` |
| T-E731-02 | sr-engineer: a thrown `Error` is answered with its message alone, tool name and stack go to standard error; build | T-E731-01 | 3 | `index.ts`, `dist/index.*` |
| T-E731-03 | sr-engineer: add the guide sentence (S4) | T-E731-02 | 1 | `docs/architecture.md` |
