# Test report — e717-user-guides

Ticket: `docs/tickets/E717.md`. Author: qa-engineer, 2026-12-25, task T-E717-01.

## Scenario → Test Map

S12 is the only scenario with an automated test. Each other scenario is verified by the command of its *Verification* line, copied
here word for word. Run the commands from the worktree root; S22 needs the git history, S23 the index. The exit codes before the
change were measured in the worktree with `bash -c`.

- **S1** — Every install command works with npm 12: command, exit 1 before the change.

  ~~~sh
  awk '/agent-governance-mcp#v/{n++; if (($0 a b) !~ /--allow-git=root/) bad=1} {b=a; a=$0} END{exit !(n && !bad)}' docs/install.md && grep -q 'EALLOWGIT' docs/install.md && grep 'Requirements' docs/install.md | grep 'npm 10.1+' | grep -q 'and git' && grep 'Install via tagged ref' CHANGELOG.md | grep -q -e '--allow-git=root'
  ~~~

- **S2** — The first download does not run into a time limit: command, exit 1 before the change.

  ~~~sh
  s=$(sed -n '/^## Claude Code (CLI)/,/^## Claude Desktop/p' docs/install.md | grep -E '^(npx|claude)'); printf '%s\n' "$s" | sed -n 1p | grep -q 'agc init --help' && printf '%s\n' "$s" | sed -n 2p | grep -q 'claude mcp add' && grep 'only 30 seconds' docs/install.md | grep 'npx clear-npx-cache' | grep -q 'MCP_TIMEOUT=' && ! grep -Eq 'instant from the npx cache|leaves headroom' docs/install.md
  ~~~

- **S3** — A reader can type every `agc` command of the guide: command, exit 1 before the change.

  ~~~sh
  a=$(grep -n 'alias agc=' docs/install.md | head -1 | cut -d: -f1); b=$(grep -n '^agc ' docs/install.md | head -1 | cut -d: -f1); test "${a:-0}" -gt 0 && test "$a" -lt "$b" && head -"$b" docs/install.md | grep -q '"host": "claude-code"' && head -"$b" docs/install.md | grep 'AGENTS.md' | grep -q '.current/_primary/tasks.md' && ! grep -q 'is picked only on a first install' docs/install.md
  ~~~

- **S4** — Each client's section fits the client: command, exit 1 before the change.

  ~~~sh
  ! grep -Eq '"path": "npx"|codeium/windsurf|Settings → Features → MCP|Cline: Open MCP Settings' docs/install.md && sed -n '/^## Windsurf/,/^## Cline/p' docs/install.md | grep '\*\*Customize\*\*' | grep '\*\*This computer\*\*' | grep -q 'devin/mcp_config.json' && grep -q 'Configure MCP Servers' docs/install.md && sed -n '/^## Zed/,/^## Gemini/p' docs/install.md | grep -q '"command": "npx"' && sed -n '/^## Claude Desktop/,/^## Cursor/p' docs/install.md | grep -q 'workspace_path'
  ~~~

- **S5** — The way from files outside git to files in git works: command, exit 1 before the change.

  ~~~sh
  ! grep -Eq 'is a single .git add|no effect on tracked files' docs/install.md && grep 'three steps' docs/install.md | grep -q 'agc init --artifacts=repo.*delete the four rules.*git add' && grep 'any rules an earlier' docs/install.md | grep -q 'delete them' && grep 'agc init --artifacts=repo' docs/http-mode.md | grep -q 'delete the'
  ~~~

- **S6** — The lane section says what a lane gets and what `finish` needs: command, exit 1 before the change.

  ~~~sh
  grep 'override files and exemptions' docs/install.md | grep 'exemptions.json' | grep 'config.md#override-files-in-current' | grep -q 'snapshot' && grep -q 'Step 6 can still stop' docs/install.md && ! grep -q 'Every refusal below runs before' docs/install.md && grep 'starts with .| id | desc | priority |' docs/install.md | grep -q 'six cells'
  ~~~

- **S7** — The guides name everyone who reads a setting and what the setting needs: command, exit 1 before the change.

  ~~~sh
  grep -q '^The conductor, the integrator, spec-workshop and the coordinator need' docs/install.md && grep -q '^The integrator, spec-workshop and the coordinator need' docs/install.md && grep -q 'spec-workshop and the coordinator arm auto-merge' docs/install.md && ! grep -q '# the integrator arms' docs/install.md && sed -n '/^## 3\./,/^## 4\./p' docs/arming.md | grep -q 'refuse to start a wave' && sed -n '/^## 1\./,/^## 2\./p' docs/arming.md | grep -q '"host": "claude-code"' && grep -A2 'not a package bin' docs/install.md | grep -q 'clone'
  ~~~

- **S8** — A role starts in the right project, also through a short command: command, exit 1 before the change.

  ~~~sh
  sed -n '/^## Invoke roles/,/^## Upgrade/p' docs/install.md | grep -q 'request as the next message' && grep 'commands/teamwork.md' docs/install.md | grep -q 'tw_switch_role' && ! grep -q 'one line invoking the namespaced command' docs/install.md
  ~~~

- **S9** — The upgrade steps work in the order they are given: command, exit 1 before the change.

  ~~~sh
  sed -n '/^## Upgrade/,/^### Upgrading/p' docs/install.md | tr '\n' ' ' | grep -q 'claude mcp remove -s user agent-governance-mcp.*claude mcp add.*agc init. with the new tag' && ! grep -Eq 'Then clear the npx cache|older npm 9|allowed-tools|Three costs' docs/install.md && grep 'AGENTS.md' docs/install.md | grep -q 'exits 1 until'
  ~~~

- **S10** — The commands of the HTTP guide work in the order they are given: command, exit 1 before the change.

  ~~~sh
  n=$(grep -c 'npx -y' docs/http-mode.md); test "$n" -gt 0 && test "$n" = "$(grep -c -e 'npx -y --allow-git=root --allow-scripts=better-sqlite3,sharp ' docs/http-mode.md)" && grep 'allow-scripts=better-sqlite3' docs/http-mode.md | grep 'npm 12.0' | grep -q '11.16 to 11.19' && awk '/Build from a checkout/{c=NR} /^docker build/{d=NR} END{exit !(c && c<d)}' docs/http-mode.md && grep 'Bearer hunter2' docs/http-mode.md | grep -q 'if they send an .Origin. header'
  ~~~

- **S11** — The limits of HTTP mode are named before a team relies on it: command, exit 1 before the change.

  ~~~sh
  grep 'Pick HTTP mode when' docs/http-mode.md | grep -q 'one process per client' && grep -q 'One client session per process' docs/http-mode.md && grep -q 'architecture.md#file-mode-vs-httpsqlite-mode' docs/http-mode.md && grep 'cut_approved' docs/http-mode.md | grep -q 'dropped' && grep -q 'No lanes and no conductor' docs/http-mode.md && grep -q 'same absolute path' docs/http-mode.md && grep 'mounted workspace' docs/http-mode.md | grep -q 'design/<feature>.md' && ! grep -q 'needs no workspace filesystem' docs/http-mode.md
  ~~~

- **S12** — The agc block names a guide that its reader can find: automated test, `test/e717-adapter-guide-path.test.mjs`, test `S12: the files agc init writes say that docs/install.md is in the agent-governance-mcp repository`.
- **S13** — A person who overrides a text knows what a lane gets: command, exit 1 before the change.

  ~~~sh
  f=docs/config.md; ! grep -q 'apply to every lane of the workspace' $f && grep '^\*\*Lanes\*\*' $f | grep 'agc feature start. copies the override files' | grep 'snapshot' | grep -q 'does not reach a running lane' && grep 'always the bundled ones' $f | grep 'code-reviewer' | grep -q 'skill-reviewer-visual.md' && grep '^- \*\*Re-read on change' $f | grep -q 'lane worktree reads its own copy'
  ~~~

- **S14** — A person can exempt a path from the build gate with the guide alone: command, exit 1 before the change.

  ~~~sh
  node -e 'const t = require("fs").readFileSync("docs/config.md", "utf8"); const s = (t.split(/^## (?=.*exemptions\.json)/m)[1] ?? "").split(/^## /m)[0]; const json = /\x60{3}json\n([^\x60]+)\x60{3}/.exec(s)?.[1] ?? "{}"; const list = JSON.parse(json).exemptions ?? []; const whole = (e) => ["path", "reason", "expires_when"].every((k) => typeof e[k] === "string" && e[k].trim() !== ""); process.exit(/^- \*\*\x60\.current\/exemptions\.json\x60\*\*/m.test(t) && list.length > 0 && list.every(whole) && /tw_get_state.*file mode only/.test(s) && /exempts nothing/.test(s) && /Lanes.*snapshot/.test(s) ? 0 : 1)'
  ~~~

- **S15** — A person knows before the first run what the conductor needs: command, exit 1 before the change.

  ~~~sh
  f=docs/config.md; awk '/^### The conductor/{on=1;next} /^##/{on=0} on{s=s" "$0} END{exit !(s~/invoke the .conductor. prompt/ && s~/cutApprovalAutoTier.manifest/ && s~/iTerm2/ && s~/Linux and Windows/ && s~/fan-out <record>/ && s~/\.claude\.json/ && s~/autoContinueAtUsageLimit/ && s~/fallbackModel/)}' $f && ! grep -q 'Two prompts at the start of a session remain' $f && grep '^- \*\*What can still wait' $f | grep -q 'warning about bypass permission mode'
  ~~~

- **S16** — A person knows what a finished lane leaves behind: command, exit 1 before the change.

  ~~~sh
  f=docs/config.md; ! grep -q 'except that on .--shipped. a spec' $f && grep '^- \*\*Lanes see a snapshot' $f | grep 'finish --shipped. copies back' | grep 'finish --abandoned. copies' | grep 'abandoned/<ticket-id>/' | grep -q 'nothing under .specs/.'
  ~~~

- **S17** — The guide names who reads each key, and from where: command, exit 1 before the change.

  ~~~sh
  f=docs/config.md; ! grep -q 'The lane launcher and the conductor, from the primary checkout' $f && awk '/^### .waveDoneAt/{on=1;next} /^##/{on=0} on&&/Who reads it/&&/origin\/<target>/{ok=1} END{exit !ok}' $f && grep '^The conductor (the' $f | grep -q 'and .prHost. from' && awk '/^### .knowledge/{on=1;next} /^##/{on=0} on&&/Who reads it/&&/lane launcher/&&/finish record/{ok=1} END{exit !ok}' $f && grep 'read it as raw JSON' $f | grep 'the two hooks' | grep -q 'check --cut' && grep '^| .taskPattern. |' $f | grep -q 'tw_detect_drift' && grep '^| .artifacts. |' $f | grep -q 'agc eject' && grep '^| .laneProtocolAddendum. |' $f | grep -q 'the lane launcher' && test $(grep -cE '^[|] .(knowledge|ticketDir|prAutoMerge). [|].*the conductor' $f) -eq 3
  ~~~

- **S18** — A person knows what happens to a config file or a value that cannot be used: command, exit 1 before the change.

  ~~~sh
  f=docs/config.md; ! grep -q 'Bad values are dropped, not reported' $f && grep '^- \*\*Most bad values are dropped silently' $f | grep 'taskPattern' | grep 'laneProtocolAddendum' | grep 'nodeModulesLinks' | grep 'waveDoneAt' | grep -q 'roleGuides' && grep '^- \*\*Never blocks the server' $f | grep 'In file mode' | grep -q 'in HTTP mode'
  ~~~

- **S19** — Four single facts are right: command, exit 1 before the change.

  ~~~sh
  f=docs/config.md; ! grep -q 'Least-urgent bound' $f && grep '^| .maxPriority. |' $f | grep -q 'Most-urgent bound' && ! grep -qE 'is not documented by Claude Code|allowed-tools. caveat above' $f && grep '^- \*\*Loaded by Claude Code' $f | grep -q 'allowed-tools. applies when the agent invokes it' && grep '^| .CLAUDE_PROJECT_DIR. |' $f | grep -q 'the usage hook' && grep 'tw_add_task. creates' $f | grep -q 'outside a lane worktree'
  ~~~

- **S20** — A person who sets `"pr-open"` knows that a conductor waits for the merge: command, exit 1 before the change.

  ~~~sh
  awk '/^### .waveDoneAt/{on=1;next} /^##/{on=0} on&&/^- \*\*A conductor waits for the merge/&&/handoff --check/&&/under both values/{ok=1} END{exit !ok}' docs/config.md
  ~~~

- **S21** — The lane protocol and the agent map say what a new lane gets: command, exit 1 before the change.

  ~~~sh
  grep '開 lane 當下的快照' docs/lane-protocol.md | grep '覆寫檔' | grep 'exemptions.json' | grep -q '不會\*\*自動傳到' && grep '^- \*\*`.config.json`\*\*' docs/agent-map.md | grep -q 'like the override files and `exemptions.json`'
  ~~~

- **S22** — The agent map cites the lines it means: command, exit 1 before the change.

  ~~~sh
  b=$(git log -1 -E --format=%H --merges --grep="^Merge (lane e713 |branch 'feat/e713-|feat/e713-)") && test -n "$b" && node scripts/check-no-comments.mjs --cites "$b^2" docs/agent-map.md && npm run -s check:agent-map
  ~~~

- **S23** — The ready patches are gone, and the record stays: command, exit 1 before the change.

  ~~~sh
  ! git ls-files -- docs/discussions/2026-12-25-doc-check-and-readme-highlights | grep -q . && git ls-files --error-unmatch docs/discussions/2026-12-25-doc-check-and-readme-highlights.md
  ~~~

## Test placement

The dispatch brief names the new file `test/e717-adapter-guide-path.test.mjs` and pre-authorizes its creation. It comes from the ready tests
patch, applied once and unchanged.

The test was read against S12. It runs the real `agc init` in a fresh git repository, once per adapter that S12 names (`shared`
writes `CLAUDE.md`, `local` writes `CLAUDE.local.md`), and asks that each line naming the guide also names its repository. The
Claude file must name the guide, so the test cannot pass by the sentence being deleted. It covers `AGENTS.md` and
`.antigravityrules` too, which do not name the guide today. No input is taken, so no boundary-input case applies. It runs headless.

## Open Interface Details

- The wording: S12 does not fix it. The test asks for the words `agent-governance-mcp repository` on the line that names
  `docs/install.md`, taken from the scenario's own Then line.

## Red Reasons

- S12: the agc block of `CLAUDE.md` says `see docs/install.md` without naming the repository, so the match fails. The loop stops at
  the first adapter; a separate run of `agc init --adapter=local` in a scratch repository shows the same sentence in
  `CLAUDE.local.md`.

## Full Suite

`node scripts/test-lock.mjs -- npm test`, after the test commit and on a clean tree: 5398 tests, 5397 pass, 1 fail, 0 skipped,
exit 1. The one red test is that of S12, the only entry of `qa_reports/expected-red_e717-user-guides.txt`.
