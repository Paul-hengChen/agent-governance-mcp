# Test report: e637-ticket-format-scenario-never

T-E637-01, ticket `docs/tickets/E637.md`. No test was written or changed. All three scenarios have a `command`
verification, S1 and S2 check documents, which a test may not read (`docs/ticket-format.md`, *Tests never read
documents*), and S3 is the suite itself. Test-file placement in the brief: none, `test/**` is outside this lane.
Record with the full commands: `qa_reports/no-new-test_e637-ticket-format-scenario-never.txt`.

## Scenario → Test Map

The judge runs each command from the repository root as the ticket writes it.

| scenario | test | before the change | expected after the change |
|---|---|---|---|
| S1 | none, command | exit 1 | exit 0 |
| S2 | none, command | exit 0 | exit 0 |
| S3 | none, command `npm test` | exit 0 (5144 pass, 0 fail, at `4b4aa322`) | exit 0 |

## Open Interface Details

None: the ticket fixes the wording, the position and the citation.

## Red Reasons

- S1 (a command, not a test): the subsection `### Scenarios state the change only` is not in `docs/ticket-format.md` yet.

## Checks of the commands

Run on a scratch copy of the two documents, outside the repository:

| copy | S1 | S2 |
|---|---|---|
| the ticket's subsection inserted and the map citing `docs/ticket-format.md:276-278` | exit 0 | exit 0 |
| the subsection inserted, the map left at `:268-270` | not run | exit 1 |

So S1 and S2 can both pass with the spec's two edits, and S2 catches a map that was not re-pointed.

S1's command checks the heading's position and one sentence. The rest of the paragraph is compared word for word with
the spec's `tf.state-change-only` by the reviewer.

## Missing cases

None added under `## Added during build`. The map's other two citations of the file (`:8-10`, `:49`) are above the
insertion and do not move; a scenario requiring them to stay as they are would be the kind the new rule forbids.
