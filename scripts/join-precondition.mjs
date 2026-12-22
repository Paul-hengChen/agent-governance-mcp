#!/usr/bin/env node
import {
  checkLaneAncestry,
  checkDeclaredVsActualLaneIdentity,
  renderJoinPreconditionReport,
} from "../dist/tools/join-precondition.js";

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node scripts/join-precondition.mjs <depends_on-branch...> [repo-root]");
  process.exit(1);
}

const lastArg = args[args.length - 1];
const hasRepoRoot = lastArg.startsWith("/");
const branches = hasRepoRoot ? args.slice(0, -1) : args;
const repoRoot = hasRepoRoot ? lastArg : process.cwd();

const ancestry = checkLaneAncestry(branches, repoRoot);
const identity = checkDeclaredVsActualLaneIdentity(repoRoot);
console.log(renderJoinPreconditionReport(ancestry, identity));
