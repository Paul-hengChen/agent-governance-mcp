import * as fs from "node:fs";
import * as path from "node:path";
import {
  makeDeps,
  runCore,
  runCli,
  laneReport,
  postMessage,
  setTicketStatus,
  historyRecord,
  gitOk,
  git,
  branchOf,
  POLL_MS,
} from "../e443b/harness.mjs";

export const lane = (id, ticket, wave = 1, deps = []) => ({ lane: id, tickets: [ticket], wave, deps });

export function commitInWorktree(env, laneId) {
  const wt = env.worktree(laneId);
  fs.mkdirSync(path.join(wt, "src"), { recursive: true });
  fs.writeFileSync(path.join(wt, "src", `${laneId}.ts`), `export const ${laneId} = 1;\n`);
  gitOk(["add", "-A"], wt);
  gitOk(["commit", "-q", "-m", `${laneId}: lane work`], wt);
  return gitOk(["rev-parse", "HEAD"], wt);
}

export async function runLaneToFinish(L, env, laneId) {
  let tip;
  let h;
  h = makeDeps(env, {
    onPoll: () => {
      if (tip === undefined && h.driver.opens.some((o) => o.lane === laneId)) {
        tip = commitInWorktree(env, laneId);
        laneReport(env, laneId);
      }
    },
  });
  const r = await runCore(L, env, h.deps);
  if (r.code !== 0) throw new Error(`wave-1 run ended with ${r.code}: ${h.out.join("\n")} ${h.err.join("\n")}`);
  if (tip === undefined) throw new Error(`wave-1 run never opened ${laneId}: ${h.out.join("\n")}`);
  return tip;
}

export function finishShipped(env, laneId) {
  gitOk(["worktree", "remove", "--force", env.worktree(laneId)], env.primary);
  gitOk(["branch", "-D", branchOf(laneId)], env.primary);
  historyRecord(env, laneId);
}

export function mergeIntoMain(env, sha, laneId) {
  gitOk(["merge", "-q", "--no-ff", "-m", `merge ${laneId}'s pull request`, sha], env.primary);
}

export function batchStop(env, laneId, ticketId, status) {
  setTicketStatus(env, laneId, ticketId, status);
  postMessage(env, laneId, { re: "batch stop", body: `batch stop: ${ticketId} ${status}` });
}

export const pollSleeps = (h) => h.clock.sleeps.filter((ms) => ms === POLL_MS).length;

export { makeDeps, runCore, runCli, laneReport, git, gitOk, branchOf };
