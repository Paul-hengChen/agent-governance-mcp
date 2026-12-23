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

export const INTEG = "integ/e443b-fixture";
export const WAITING_MANUAL = "stopped — awaiting manual verification";
export const NOT_STARTED = "not started";
export const KEPT = (l) => `kept ${l} — ticket stopped`;
export const CLOSED = (l, id) => `closed ${l} — window ${id}`;

export const laneOf = (id, tickets) => ({ lane: id, tickets, wave: 1, deps: [] });
const ticketFile = (root, id) => path.join(root, "docs", "tickets", `${id.toLowerCase()}.md`);

export function writeStatus(root, id, status) {
  const file = ticketFile(root, id);
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^status: .*$/m, `status: ${status}`));
}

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

export function makeOriginOnly(env, { branch = INTEG, statuses }) {
  const tmp = `e518-tmp-${Math.random().toString(36).slice(2, 8)}`;
  makeIntegBranch(env, { branch: tmp, statuses });
  const sha = gitOk(["rev-parse", tmp], env.primary);
  gitOk(["update-ref", `refs/remotes/origin/${branch}`, sha], env.primary);
  gitOk(["branch", "-q", "-D", tmp], env.primary);
}

export function dropIntegrationLine(env) {
  const text = fs.readFileSync(env.manifest, "utf8");
  const next = text.replace(/[ \t]+integration branch: \S+/, "");
  if (next === text || /integration branch:/.test(next)) throw new Error("fixture: integration branch line not removed");
  fs.writeFileSync(env.manifest, next);
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", "manifest without integration branch"], env.primary);
}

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
