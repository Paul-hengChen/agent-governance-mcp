// Coded by @qa-engineer
// Shared steps for test/e518-*.test.mjs (docs/tickets/E518.md S1–S6, S8; specs/e518-close-stopped-lane.md).
// WHY: E518 is a two-run story. Run 1 finishes a lane by a batch stop, so its worktree ticket reads
// `stopped — awaiting manual verification`. A person then verifies the scenario and the integrator marks the ticket
// `done` on the integration branch only (or, under `"knowledge": "local"`, in the primary checkout). Run 2 is
// `--close-finished`, which must read that second copy and close the window only when every ticket reads `done`
// there. Every step runs over the E443b stand-ins (test/fixtures/e443b/harness.mjs: scripted window driver, fake
// clock, temp git primary under os.tmpdir(), removed with fs.rmSync by its cleanup). Branch reads are real git:
// the integration branch is a real local branch of the temp primary, and `origin/<name>` is a real remote-tracking
// ref made by pushing to a real bare repository beside it.

import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadLaunch,
  makeEnv,
  makeDeps,
  runCore,
  runCli,
  cleanup,
  laneRecord,
  laneStatus,
  postMessage,
  setTicketStatus,
  gitOk,
  git,
  EXIT_LINE,
} from "../e443b/harness.mjs";

export { loadLaunch, makeEnv, makeDeps, runCore, runCli, cleanup, laneRecord, laneStatus, gitOk, git, EXIT_LINE };

/** The integration branch every E443b fixture manifest names on its base line. */
export const INTEG = "integ/e443b-fixture";
export const WAITING_MANUAL = "stopped — awaiting manual verification";
export const NOT_STARTED = "not started";
/** Copy out.kept (docs/tickets/E518.md Copy / Strings): em dash with a space on each side. */
export const KEPT = (l) => `kept ${l} — ticket stopped`;
/** Copy out.closed (existing, unchanged). */
export const CLOSED = (l, id) => `closed ${l} — window ${id}`;

export const laneOf = (id, tickets) => ({ lane: id, tickets, wave: 1, deps: [] });
const ticketFile = (root, id) => path.join(root, "docs", "tickets", `${id.toLowerCase()}.md`);

/** Rewrite one `status:` line of a ticket file under `root` (a checkout). */
export function writeStatus(root, id, status) {
  const file = ticketFile(root, id);
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^status: .*$/m, `status: ${status}`));
}

/**
 * Run 1: lane `laneId` with tickets `ids` is started; on the first poll every ticket settles as stopped in the
 * worktree and the lane posts its batch-stop report, so the launcher records it `finished` with a live window.
 * Returns the stand-in handles (the driver carries the window into run 2).
 */
export async function runToStoppedFinish(L, env, laneId, ids) {
  let h;
  h = makeDeps(env, {
    onPoll: (n) => {
      if (n !== 1) return;
      for (const id of ids) setTicketStatus(env, laneId, id, WAITING_MANUAL);
      postMessage(env, laneId, { re: "batch stop", body: `batch stop: ${ids.join(", ")} ${WAITING_MANUAL}` });
    },
  });
  const r = await runCore(L, env, h.deps);
  if (r.code !== 0) throw new Error(`run 1 ended with ${r.code}: ${h.out.join("\n")} ${h.err.join("\n")}`);
  if (laneStatus(env, laneId) !== "finished") throw new Error(`run 1: ${laneId} is ${laneStatus(env, laneId)}: ${h.out.join("\n")}`);
  return h;
}

/**
 * Make `branch` in the temp primary: one commit on top of `main` that sets each ticket in `statuses`
 * ({ T1: "done" }) and then runs `edit(primary)` for any other file change. The primary is back on `main`
 * afterwards with a clean tree. `origin: true` pushes the branch to a real bare repo registered as `origin`
 * (creating `refs/remotes/origin/<branch>`); `local: false` then deletes the local branch, leaving only the
 * remote-tracking ref. No `git fetch` is ever needed by the code under test.
 */
export function makeIntegBranch(env, { branch = INTEG, statuses = {}, edit, origin = false, local = true }) {
  gitOk(["checkout", "-q", "-b", branch, "main"], env.primary);
  for (const [id, status] of Object.entries(statuses)) writeStatus(env.primary, id, status);
  if (edit) edit(env.primary);
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "--allow-empty", "-m", `integration: ${JSON.stringify(statuses)}`], env.primary);
  gitOk(["checkout", "-q", "main"], env.primary);
  if (origin) {
    const bare = path.join(env.dir, "origin.git");
    if (!fs.existsSync(bare)) {
      gitOk(["init", "-q", "--bare", bare], env.dir);
      gitOk(["remote", "add", "origin", bare], env.primary);
    }
    gitOk(["push", "-q", "origin", `${branch}:${branch}`], env.primary);
    gitOk(["rev-parse", "--verify", `refs/remotes/origin/${branch}`], env.primary);
  }
  if (!local) gitOk(["branch", "-q", "-D", branch], env.primary);
}

/** Point the remote-tracking ref `origin/<branch>` at a commit whose tickets read `statuses`, keeping any local branch as it is. */
export function makeOriginOnly(env, { branch = INTEG, statuses }) {
  const tmp = `e518-tmp-${Math.random().toString(36).slice(2, 8)}`;
  makeIntegBranch(env, { branch: tmp, statuses });
  const sha = gitOk(["rev-parse", tmp], env.primary);
  gitOk(["update-ref", `refs/remotes/origin/${branch}`, sha], env.primary);
  gitOk(["branch", "-q", "-D", tmp], env.primary);
}

/** Drop the `integration branch:` part of the manifest's base line and commit it (before run 1). */
export function dropIntegrationLine(env) {
  const text = fs.readFileSync(env.manifest, "utf8");
  const next = text.replace(/[ \t]+integration branch: \S+/, "");
  if (next === text || /integration branch:/.test(next)) throw new Error("fixture: integration branch line not removed");
  fs.writeFileSync(env.manifest, next);
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", "manifest without integration branch"], env.primary);
}

/** Run 2: `--close-finished` over the same driver; every git argv the launcher runs is recorded in `gitCalls`. */
export async function closeFinished(L, env, driver) {
  const h = makeDeps(env, { driver });
  const gitCalls = [];
  const inner = h.deps.git;
  h.deps.git = (args, cwd) => {
    gitCalls.push(args);
    return inner(args, cwd);
  };
  const r = await runCli(L, [env.manifest, "--close-finished"], h.deps);
  return { ...h, r, gitCalls, said: [...h.out, ...h.err].join("\n") };
}

/** Lines a window received as submitted input (text with newline NO joined with the next newline YES write). */
export function submitted(writes) {
  const lines = [];
  let pending = "";
  for (const [text, newline] of writes) {
    if (!newline) {
      pending += text;
      continue;
    }
    lines.push(pending + text);
    pending = "";
  }
  return lines;
}
