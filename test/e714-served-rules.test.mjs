import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { markStateRead, resetSession } from "../dist/guards/session.js";
import { buildPromptForRole } from "../dist/prompts/build.js";
import { conductorReadSide, conductorRun, launcherRefusals } from "../dist/tools/conductor.js";
import { encodeEvidenceId } from "../dist/tools/evidence-file.js";
import { integrationBranchOf, runHandoff } from "../dist/tools/fanout-handoff.js";
import { DECIDERS, isManifestClosed, parseManifest, runCheckCut } from "../dist/tools/fanout-manifest.js";
import { writeHandoffState } from "../dist/tools/handoff.js";
import { OUT as LAUNCHER, WAKE_WEEKLY_FLAG, hostRefusals } from "../dist/tools/lane-launch.js";
import { PROMPT_REGISTRY, TOOL_REGISTRY } from "../dist/tools/registry.js";
import { FileHandoffStorage, setActiveStorage } from "../dist/tools/storage.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";
import * as launching from "./fixtures/e443b/harness.mjs";
import * as conducting from "./fixtures/e466/harness.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC = path.join(ROOT, "bin", "agc-init.mjs");
const FEATURE = "e714-demo";
const NO_HOST_FILES = { claudeJson: "", userSettings: "", managedSettings: "", managedDropInDir: "" };

const made = [];
after(() => {
  for (const dir of made) fs.rmSync(dir, { recursive: true, force: true });
  launching.cleanup();
  conducting.cleanup();
});

function put(dir, files) {
  for (const [rel, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), body);
  }
}
function folder(files = {}) {
  const dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "e714-"));
  made.push(dir);
  put(dir, files);
  return dir;
}
const git = (cwd, ...args) => execFileSync("git", args, { cwd, stdio: "pipe" });
function repository(files = {}) {
  const primary = path.join(folder({ "primary/README.md": "x\n" }), "primary");
  put(primary, files);
  git(primary, "init", "-q", "-b", "main");
  fs.appendFileSync(path.join(primary, ".git", "config"), "[user]\n\tname = qa\n\temail = qa@example.invalid\n[commit]\n\tgpgsign = false\n");
  git(primary, "add", "-A");
  git(primary, "commit", "-q", "-m", "init");
  return primary;
}
function agc(cwd, ...args) {
  const r = spawnSync(process.execPath, [AGC, ...args], { cwd, encoding: "utf8" });
  assert.equal(r.status, 0, `agc ${args.join(" ")}: ${r.stdout}${r.stderr}`);
}

const sop = (file) => fs.readFileSync(path.join(ROOT, "content", file), "utf8");
function served(name, workspace = folder({ ".current/.keep": "" })) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, workspace).messages[0].content.text;
}
function says(text, ...sentences) {
  for (const sentence of sentences) assert.ok(text.includes(sentence), `the text says: ${sentence}`);
}
const neverSays = (text, words) => assert.ok(!text.includes(words), `the text no longer says: ${words}`);

async function call(name, args) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(args.workspace_path);
  markStateRead(args.workspace_path);
  const r = await TOOL_REGISTRY.find((t) => t.name === name).run(args);
  return { refused: Boolean(r.isError), text: r.content[0].text };
}
async function underReview(files = {}) {
  const ws = folder({ ".current/.keep": "", "review_reports/review_T-1.md": "# Code review\n", ...files });
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: FEATURE, status: "In_Progress", completedTasks: [], pendingNotes: ["seed"],
    lastAgent: "code-reviewer", cutApproved: true, evidenceSchema: 4,
  });
  forceSeedStamp(ws);
  return ws;
}
const write = (ws, fields) =>
  call("tw_update_state", { workspace_path: ws, active_feature: FEATURE, status: "In_Progress", pending_notes: ["e714"], ...fields });
const pass = (ws, fields = {}) =>
  write(ws, { status: "PASS", agent_id: "code-reviewer", review_verdict: "APPROVED", completed_tasks: ["T-1"], review_task_ids: ["T-1"], ...fields });
const CLEAN = { passed: 3, total: 3, failed: 0, exit_code: 0, command: "npm test" };
const EVIDENCE = { qa_review: "ok", qa_suite_result: CLEAN };
const accepted = (r, why) => assert.equal(r.refused, false, `${why}: accepted; got ${r.text}`);
const refused = (r, code, why) => assert.ok(r.refused && r.text.startsWith(`⛔ ${code}`), `${why}: refused ${code}; got ${r.text}`);

test("S1: a PASS names the evidence the server asks for, and says that a report written by hand does not count", async () => {
  refused(await pass(await underReview({ "qa_reports/review_T-1.md": "# Review\n\n## Verdict: PASS\n" })), "MISSING_EVIDENCE", "only a report written by hand");
  refused(await pass(await underReview(), { qa_review: "ok" }), "MISSING_EVIDENCE", "qa_review without a suite result");
  refused(await pass(await underReview(), { qa_review: "ok", qa_suite_result: { passed: 3, total: 3 } }), "MISSING_EVIDENCE", "a suite result without exit_code and failed");
  const ws = await underReview();
  accepted(await pass(ws, EVIDENCE), "both fields");
  assert.ok(fs.existsSync(path.join(ws, "qa_reports", "review_T-1.md")), "the server writes the report from the fields");

  says(served("code-reviewer"), "PASS requires evidence: attach `qa_review`", "also attach `qa_suite_result` with `exit_code` and `failed`", "one written by hand does not count");
});

test("S2: the constitution's example of a task id in a report's file name is the name the server reads, and both review SOPs point to it", async () => {
  const id = "T-csv_1";
  const name = `review_${encodeEvidenceId(id)}.md`;
  const fields = { ...EVIDENCE, completed_tasks: [id], review_task_ids: [id] };
  refused(await pass(await underReview({ [`review_reports/review_${id}.md`]: "# Code review\n" }), fields), "MISSING_REVIEW_EVIDENCE", "the id as it is");
  accepted(await pass(await underReview({ [`review_reports/${name}`]: "# Code review\n" }), fields), "the id written out");

  says(served("code-reviewer"), `\`${id}\` → \`${name}\``);
  for (const file of ["skill-code-reviewer.md", "skill-reviewer-visual.md"]) assert.match(sop(file), /written (in the file name )?as Constitution §3\.1 says/, file);
});

test("S3: the suite-run rule asks for at least one failure, all of them listed, and fires with or without a verdict", async () => {
  const row = { test: "a.test.mjs | a", disposition: "known flaky" };
  const unclean = (failed, rows, review_verdict) => ({
    review_verdict,
    qa_suite_result: { ...CLEAN, failed, exit_code: 1 },
    expected_red_diff: { manifest_entries: 0, still_red: [], red_off_manifest: rows },
  });
  for (const verdict of ["APPROVED", undefined]) {
    refused(await pass(await underReview(), unclean(0, [], verdict)), "REVIEW_VERDICT_STATUS_MISMATCH", `exit code 1 with no failure and no row, verdict ${verdict}`);
    refused(await pass(await underReview(), unclean(2, [row], verdict)), "REVIEW_VERDICT_STATUS_MISMATCH", `two failures, one listed, verdict ${verdict}`);
    accepted(await pass(await underReview(), unclean(1, [row], verdict)), `one failure, listed, verdict ${verdict}`);
  }

  says(served("code-reviewer"), "`failed` is at least 1 and equals the number of `red_off_manifest` rows", "breaks the suite-run rule of `skill-code-reviewer` step 7 fires it too, verdict or not");
});

test("S4: tw_complete_task asks for no evidence, and the completion gate is not called the PASS evidence check", async () => {
  const ws = await underReview({ "tasks.md": "# Tasks\n\n- [ ] T-1 demo\n" });
  accepted(await call("tw_complete_task", { workspace_path: ws, task_id: "T-1", agent_id: "code-reviewer" }), "tw_complete_task with no report");
  const completing = { agent_id: "code-reviewer", completed_tasks: ["T-1"] };
  refused(await write(await underReview(), completing), "QA_COMPLETION_EVIDENCE_MISSING", "a completed id with no report");
  accepted(await write(await underReview({ "qa_reports/review_T-1.md": "# Review\n" }), completing), "a report written by hand, which a PASS refuses");

  const text = served("code-reviewer");
  says(text, "`tw_complete_task` asks for no evidence");
  neverSays(text, "PASS evidence check");
});

const BASELINES = "## Visual Baselines\n\n| surface | baseline path |\n|---|---|\n| home | design/home.png |\n\n";
const ASSERTIONS = "## Visual Structural Assertions\n\n| assertion | expected |\n|---|---|\n| a | b |\n\n";
const VISUAL_REPORT = [
  "# Visual", "## Widget Shape Verification", "- [x] home — ok", "## Canonical State Verification", "- [x] home — ok",
  "## Structural Assertions", "| assertion | result |", "|---|---|", "| a | pass |",
  "## Region Diff", "| surface | result |", "|---|---|", "| home | pass |",
  "## Allowed Differences", "_None._", "## Verdict", "PASS", "",
].join("\n");
const design = (mode, body = "") => ({ [`design/${FEATURE}.md`]: `# Design\n\n${mode === "" ? "" : `## Mode\n${mode}\n\n`}${body}` });

test("S5: the visual gates arm as described, and a failed or unlisted Region Diff row makes the report incomplete", async () => {
  const judge = async (files) => pass(await underReview(files), EVIDENCE);
  accepted(await judge(design("no-design")), "no-design without baselines");
  for (const mode of ["no-design", ""]) refused(await judge(design(mode, BASELINES)), "VISUAL_EVIDENCE_MISSING", `baselines with mode "${mode}"`);
  refused(await judge(design("sketchy")), "VISUAL_BASELINES_REQUIRED", "an unknown mode word");
  const reported = (text) => ({ ...design("figma", BASELINES + ASSERTIONS), "qa_reports/visual_T-1.md": text });
  accepted(await judge(reported(VISUAL_REPORT)), "a complete report");
  for (const result of ["fail", "accepted"]) {
    refused(await judge(reported(VISUAL_REPORT.replace("| home | pass |", `| home | ${result} |`))), "VISUAL_REPORT_INCOMPLETE", `Region Diff row "${result}"`);
  }

  const text = served("code-reviewer", await underReview(design("figma")));
  says(text, "a design file with `## Mode` = `no-design` or with no mode value, unless it has a `## Visual Baselines` H2, which always requires the visual reports", "an unknown mode word arms the gate");
  says(text, "a failed or unverified canonical-state, structural or Region Diff row, an `accepted` surface not named under `## Allowed Differences`");
  neverSays(text, "(not on `## Visual Baselines` H2 presence)");
  neverSays(text, "Visual checks arm only when");
  says(sop("skill-reviewer-visual.md"), "`accepted` surface not under `## Allowed Differences`");
  const why = sop("constitution-rationale.md").replace(/\s+/g, " ");
  says(why, "*not only* on the presence of a `## Visual Baselines` section", "whatever the mode", "`## Mode = no-design` without that section");
  says(why, "an `accepted` surface not named under `## Allowed Differences`");
});

test("S6: a routing rejection returns the object and an evidence rejection is plain text, and the server lists build exemptions without applying them", async () => {
  const ws = await underReview();
  const routing = await write(ws, { agent_id: "architect" });
  refused(routing, "TRANSITION_REJECTED", "a write with no such edge");
  assert.deepEqual(Object.keys(JSON.parse(routing.text.slice(routing.text.indexOf("{")))), ["error", "attempted", "allowed", "hint"]);
  put(ws, { ".current/exemptions.json": JSON.stringify({ exemptions: [{ path: "src/a.ts", reason: "generated", expires_when: "never" }] }) });
  assert.match((await call("tw_get_state", { workspace_path: ws })).text, /"path":"src\/a\.ts"/, "tw_get_state lists the entry");
  const evidence = await pass(ws, { qa_suite_result: { ...CLEAN, failed: 1, exit_code: 1, command: "tsc" } });
  refused(evidence, "REVIEW_VERDICT_STATUS_MISMATCH", "an exemption clears no failing run");
  assert.doesNotMatch(evidence.text, /"allowed":/, "this rejection is plain text");

  const text = served("sr-engineer");
  says(text, "returns `⛔ <ERROR_CODE>` with a hint; a routing rejection also returns `{ error, attempted, allowed, hint }`");
  says(text, "The server only lists the entries; the role that runs the build leaves out the errors in manifest-exempted paths itself");
});

test("S7: the document order names every file agc init writes its block to, and every data block a prompt can carry", () => {
  const written = [repository(), repository({ "CLAUDE.md": "# Mine\n" })].flatMap((repo) => {
    agc(repo, "init");
    return fs.readdirSync(repo).filter((name) => fs.statSync(path.join(repo, name)).isFile() && fs.readFileSync(path.join(repo, name), "utf8").includes("agc-version"));
  });
  assert.deepEqual([...new Set(written)].sort(), [".antigravityrules", "AGENTS.md", "CLAUDE.local.md", "CLAUDE.md"], "the files that carry the block");
  const text = served("pm", folder({ ".current/.config.json": JSON.stringify({ schema_version: 2, architectureMap: "map.md" }), "map.md": "# Map\n\n## Roles\n\nx\n" }));
  assert.match(text, /^## Architecture Map Index$/m, "this prompt carries the block");
  const fields = TOOL_REGISTRY.find((t) => t.name === "tw_update_state").inputSchema.properties;

  const first = /^Workspace (.+?) > Constitution/m.exec(text)?.[1] ?? "";
  for (const name of new Set(written)) assert.ok(first.includes(`\`${name}\``), `${name} stands on the first level: ${first}`);
  says(text, "any Architecture Map Index block");
  assert.ok("scope_decision_why" in fields && !("covers" in fields));
  neverSays(text, "Note tokens that remain");
  says(text, "`scope_decision_why` (PM scope attestation, a `tw_update_state` field)", "`covers:` (batched evidence, a line in a report file)");
});

test("S8: the coordinator's lane start, hop-cap row and manifest-tier date hold in any workspace", () => {
  const repo = repository();
  put(repo, { "README.md": "changed, not committed\n" });
  agc(repo, "feature", "start", "e1-demo", "--path", path.join(path.dirname(repo), "lane"));
  const cut = folder({
    "fanout.md": `${launching.manifestText({ base: "abc1234", lanes: [{ lane: "t1", tickets: ["T1"] }] })}| 2026-12-24 | 代理 | 裁決 T1：核准切票；依據：x；改回：x；起因：x；檢查：無 | unattended ruling 1 |\n`,
    "spec.md": "# Spec\n\n## Cut\n\n| id | desc | depends_on | est. files | touches |\n|---|---|---|---|---|\n| T-1 | x | none | 1 | `src/t1.ts` |\n",
  });
  assert.match(runCheckCut([path.join(cut, "fanout.md"), "t1", path.join(cut, "spec.md")]).stdout, /human-decisions: 1 row\(s\); latest 2026-11-27/, "the date of the later 代理 row is not printed");

  const text = served("teamwork");
  neverSays(text, "dirty tree");
  const protocol = /under the conditions in `([^`]+)` §3/.exec(text)?.[1] ?? "";
  assert.ok(path.isAbsolute(protocol) && fs.existsSync(protocol), `the hop-cap row's path opens from any workspace: ${protocol}`);
  says(text, "the `日期` of the Decisions row that approves the cut; the printed `human-decisions:` line shows the latest `人類` row only");
});

test("S10: the conductor opens another record after a finished run, and three config keys come from the primary checkout", async () => {
  const C = await conducting.loadConductor();
  const env = conducting.makeEnv({ waves: 1 });
  const h = conducting.makeDeps();
  const conductor = (...argv) => conducting.cli(C, env, argv, h);
  assert.equal(await conductor("open", "--record", env.record), 0, conducting.dump(h));
  assert.equal(await conductor("open", "--record", env.record), 1, "a run whose integrator is open refuses");
  conducting.sendWaveDone(env, { wave: 1, pr: 7 });
  assert.equal(await conductor("wave-done"), 0, conducting.dump(h));
  assert.equal(conducting.readState(env).step, "done", conducting.dump(h));
  const next = path.join(env.primary, "docs", "discussions", "next.md");
  fs.copyFileSync(env.record, next);
  assert.equal(await conductor("open", "--record", next), 0, conducting.dump(h));
  assert.deepEqual(h.driver.win(h.driver.opens.at(-1).id).writes.at(-2), ["fan-out docs/discussions/next.md", false]);

  const primary = folder({ ".current/.config.json": JSON.stringify({ schema_version: 2, artifacts: "local", knowledge: "local", cutApprovalAutoTier: { manifest: true } }) });
  const run = conductorRun(primary, "main");
  assert.deepEqual([".current/.config.json", "specs/fanout-x.md"].map((key) => conductorReadSide(key, run)), ["primary", "primary"]);
  const refusesTier = (dir) => launcherRefusals(dir, { windowFacts: () => launching.MAC_WITH_ITERM2, itermInstalled: () => true, host: NO_HOST_FILES }).includes(LAUNCHER.refusedTier);
  assert.deepEqual([refusesTier(primary), refusesTier(folder())], [false, true], "open reads cutApprovalAutoTier in the primary checkout");

  const text = served("conductor");
  says(text, "the recorded run is at step `done` and the human gave another record → `conductor.mjs open --record <discussion record>`", "Any other recorded run → continue from its step");
  says(text, "the config keys `artifacts`, `knowledge` and, for `open`, `cutApprovalAutoTier` come from the primary checkout", "the hand-over check and the close-finished run of `wave-done` use the manifest in this checkout");
});

test("S11: every example write in the pm and architect SOPs names the role that writes", async () => {
  refused(await write(await underReview(), {}), "AGENT_ID_REQUIRED", "a write without agent_id");
  for (const role of ["pm", "architect"]) {
    const examples = sop(`skill-${role}.md`).match(/tw_update_state\([^`]*\bstatus=[^`]*\)/g) ?? [];
    assert.ok(examples.length > 0, `${role}: the SOP shows a write`);
    for (const example of examples) assert.ok(example.includes(`agent_id="${role}"`), example);
  }
});

const SHA = "0123456789abcdef0123456789abcdef01234567";
const HEADER = [`base: ${SHA}    integration branch: integ/demo`, "target: main", "mailbox: ../lanes/_mailbox"];
const MERGE_COMMIT = ["--no-ff", "-m", "merge the wave"];
const CLOSED = "**狀態：已結案 2026-12-25。**";
function manifest(header, status) {
  const [title, , , ...rest] = launching.manifestText({ base: SHA, lanes: [{ lane: "t1", tickets: ["T1"] }] }).split("\n");
  return [title, ...header, status, ...rest].join("\n");
}
function checkAfterMerge(header, how) {
  const primary = repository({ ".gitignore": ".current/\n", "specs/fanout-demo.md": manifest(header, "**狀態：人類核准 2026-12-20。**") });
  const file = path.join(primary, "specs", "fanout-demo.md");
  const push = () => git(primary, "update-ref", "refs/remotes/origin/main", "main");
  push();
  git(primary, "checkout", "-q", "-b", "integ/demo");
  put(primary, { "src/t1.ts": "export {};\n" });
  git(primary, "add", "-A");
  git(primary, "commit", "-q", "-m", "wave work");
  const section = runHandoff([file, "--closing"]);
  assert.equal(section.exitCode, 0, section.stderr);
  fs.writeFileSync(file, `${manifest(header, CLOSED)}\n${section.stdout}`);
  git(primary, "commit", "-q", "-a", "-m", "close the wave");
  git(primary, "checkout", "-q", "main");
  git(primary, "merge", "-q", ...how, "integ/demo");
  if (how.includes("--squash")) git(primary, "commit", "-q", "-m", "the wave, squashed");
  push();
  git(primary, "branch", "-q", "-D", "integ/demo");
  return runHandoff(["--check", file]);
}

test("S12: the header of a first manifest can be written from the integrator SOP alone", async () => {
  const text = served("integrator");
  const header = ["base", "target", "mailbox"].map((key) => {
    const line = new RegExp(`\`(${key}: [^\`]+)\``).exec(text)?.[1];
    assert.ok(line, `the SOP gives the manifest's ${key} line`);
    return line.replace("<sha>", SHA).replace("<feature>", "demo").replace("<branch>", "main").replace("<repo>", "shop");
  });
  const parsed = parseManifest(header.join("\n"));
  assert.deepEqual([parsed.base, integrationBranchOf(header.join("\n")), parsed.target, parsed.mailbox], [SHA, "integ/demo", "main", "../shop-lanes/_mailbox"]);

  assert.equal(checkAfterMerge(header, MERGE_COMMIT).exitCode, 0, "with every header line");
  assert.match(checkAfterMerge([`base: ${SHA}`, ...header.slice(1)], MERGE_COMMIT).stdout, /^DIFF {2}/m, "without the integration branch");
  const env = launching.makeEnv({ lanes: [{ lane: "t1", tickets: ["T1"] }] });
  fs.writeFileSync(env.manifest, fs.readFileSync(env.manifest, "utf8").replace(/^mailbox: .*\n/m, ""));
  const launch = launching.makeDeps(env, { maxPolls: 1 });
  await launching.runCli(await launching.loadLaunch(), [env.manifest], launch.deps);
  assert.deepEqual(launch.driver.opens, [], "without the mailbox no lane starts");
  says([...launch.out, ...launch.err].join("\n"), "MAILBOX_ROOT_ABSENT");
  says(text, "without the first, `handoff --check` prints `DIFF` once the pull request has merged", "the lane launcher starts no lane (`MAILBOX_ROOT_ABSENT`)");

  assert.equal(isManifestClosed(manifest(header, CLOSED)), true);
  assert.equal(isManifestClosed(["# Fan-out: demo", ...header, "", "## Lanes", CLOSED].join("\n")), false);
  says(text, "counts only above the manifest's first `## ` heading");

  const deciders = [...text.matchAll(/Decisions row decided by `([^`]+)`/g)].map((m) => m[1]);
  assert.ok(deciders.length > 0);
  for (const decider of deciders) assert.ok(DECIDERS.includes(decider), `the manifest check knows the decider ${decider}`);
});

test("S13: with local artifacts and local knowledge the integrator SOP says what stays on primary and what goes with the worktree", () => {
  const repo = repository();
  agc(repo, "init", "--artifacts=local", "--knowledge=local");
  assert.equal(spawnSync("git", ["check-ignore", "-q", "review_reports/review_merge-0123456.md"], { cwd: repo }).status, 0, "git ignores the merge review");
  put(repo, { "docs/backlog.md": "# Backlog\n\n| id | desc | priority | status |\n|---|---|---|---|\n| E10 | x | P2 | open |\n", "specs/known.md": "# Known\n" });
  const lane = path.join(path.dirname(repo), "lane");
  agc(repo, "feature", "start", "e9-demo", "--path", lane);
  put(lane, {
    "specs/e9-demo.md": "# Spec\n",
    "specs/known.md": "# Known, changed by the lane\n",
    ".current/e9/pending-tickets.md": "```pending-ticket\nlane_local_id: L1\ntitle: found in the lane\npriority: P3\ndepends_on: []\nbody: |\n  b\n```\n",
  });
  agc(repo, "feature", "finish", "e9", "--shipped");
  assert.match(fs.readFileSync(path.join(repo, "docs", "backlog.md"), "utf8"), /^\| E11 \|.*found in the lane/m, "finish numbers the finding");
  assert.deepEqual(fs.readdirSync(path.join(repo, "specs")), ["known.md"], "the spec the lane created is gone");
  assert.match(fs.readFileSync(path.join(repo, "specs", "known.md"), "utf8"), /changed by the lane/);

  const text = served("integrator");
  says(text, "a lane's design, research and ticket edits, and its changes to specs it was started with, reach the primary checkout only through that finish; a spec the lane created directly under `specs/` is deleted with the worktree");
  says(text, "finish does number them, into primary's untracked `docs/backlog.md`, so hand-file none");
  says(text, "git ignores `review_reports/`: it stays on primary, uncommitted", "(under `artifacts: \"local\"`: written on primary)");
  const review = served("code-reviewer");
  says(review, "left uncommitted for the integrator");
  neverSays(review, "for the integrator to commit");
});

test("S14: a human who merges a wave is asked for a merge commit, because the handoff check finds a wave only by its commits", () => {
  assert.equal(checkAfterMerge(HEADER, MERGE_COMMIT).exitCode, 0);
  const squashed = checkAfterMerge(HEADER, ["--squash"]);
  assert.equal(squashed.exitCode, 1);
  assert.match(squashed.stdout, /^DIFF {2}/m);

  const text = served("integrator");
  const requests = text.match(/(is theirs to merge|ask the human to open)[^;.]*/g) ?? [];
  assert.ok(requests.length > 0);
  for (const request of requests) assert.match(request, /with a merge commit/);
  says(text, "`handoff --check` knows a merged wave only by its commits");
  says(text, "the remote branch goes too only where the host deletes merged branches by itself", "otherwise it stays");
});

test("S15: a lane at the weekly limit wakes only on request, and an abandoned lane counts as finished for the lanes after it", async () => {
  const L = await launching.loadLaunch();
  const paused = launching.makeEnv({ lanes: [{ lane: "t1", tickets: ["T1"], wave: 1 }] });
  const first = launching.makeDeps(paused, { onPoll: () => first.driver.show("t1", launching.SIG.weekly) });
  await launching.runCli(L, [paused.manifest], first.deps);
  const line = LAUNCHER.pausedWeekly("t1");
  says(first.out.join("\n"), line);
  const wakes = async (...flags) => {
    const again = launching.makeDeps(paused, { driver: first.driver, maxPolls: 1 });
    await launching.runCli(L, [paused.manifest, ...flags], again.deps);
    return again.out.some((l) => l.startsWith("woken t1"));
  };
  assert.deepEqual([await wakes(), await wakes(WAKE_WEEKLY_FLAG)], [false, true]);

  const abandoned = launching.makeEnv({ lanes: [{ lane: "t1", tickets: ["T1"], wave: 1 }, { lane: "t3", tickets: ["T3"], wave: 2, deps: ["t1"] }] });
  launching.historyRecord(abandoned, "t1");
  const next = launching.makeDeps(abandoned, { maxPolls: 1 });
  await launching.runCli(L, [abandoned.manifest], next.deps);
  assert.deepEqual(next.driver.opens.map((o) => o.lane), ["t3"], "t3 starts although nothing of t1 merged");

  const text = served("integrator");
  says(text, `\`${line.replace("t1", "<lane>")}\` only when re-run with \`${WAKE_WEEKLY_FLAG}\`, once the human says the limit has reset`);
  says(text, "The same ruling settles every lane whose `相依` names it, before the lane launcher runs again", "set its tickets at `stopped — waiting on <id>` back to `not started`", "Or it waits for the lane that takes over the work", "Or it is abandoned too", "starts its dependents, although nothing merged");
});

test("S16: the integrator's CI check names a full sha and a run that exists, and the SOP points only to what its reader has", () => {
  const text = served("integrator");
  const shas = [...text.matchAll(/gh run list --commit ([^`]+)`/g)].map((m) => m[1]);
  assert.ok(shas.length > 0);
  for (const sha of shas) assert.match(sha, /^<full 40-character sha>/);
  says(text, "when a push to that branch starts no CI run, after its pull request is open");
  const pointer = text.indexOf("The recommended model named after this SOP");
  assert.ok(pointer >= 0 && text.indexOf("Recommended model for this role") > pointer, "the prompt names the model after the SOP");
  neverSays(text, "§8b");
});

test("S17: the introduction names iTerm2 on a Mac or tmux, which is what the launcher checks", () => {
  const refusals = (facts) => hostRefusals({ primary: folder(), laneWorktrees: [] }, { windowFacts: () => ({ setting: "", ...facts }), host: NO_HOST_FILES });
  const machines = {
    "a Mac with iTerm2": { system: "darwin", iterm2: true, tmux: false },
    "a Mac with tmux": { system: "darwin", iterm2: false, tmux: true },
    "Linux with tmux": { system: "linux", iterm2: false, tmux: true },
  };
  for (const [machine, facts] of Object.entries(machines)) assert.deepEqual(refusals(facts), [LAUNCHER.refusedTrust], machine);
  const withoutBoth = ["darwin", "linux"].map((system) => refusals({ system, iterm2: false, tmux: false }));
  assert.deepEqual(withoutBoth.map((reasons) => reasons.length), [2, 2], "without either program the launcher refuses for the windows too");

  const { CLAUDE_PROJECT_DIR, ...env } = process.env;
  const hello = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "e714", version: "0" } } };
  const session = spawnSync(process.execPath, [path.join(ROOT, "dist", "index.js")], { cwd: folder({ ".current/.keep": "" }), env, input: `${JSON.stringify(hello)}\n`, encoding: "utf8", timeout: 30_000 });
  const { instructions } = JSON.parse(session.stdout).result;
  const line = instructions.split("\n").find((l) => l.includes("to run approved tickets"));
  says(line, "The conductor needs Claude Code on a Mac with iTerm2, or on a Mac or Linux with tmux");
  neverSays(instructions, "on macOS with iTerm2 installed");
});
