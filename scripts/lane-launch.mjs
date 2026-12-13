#!/usr/bin/env node
// Coded by @sr-engineer
// Thin CLI wrapper (all logic in tools/lane-launch.ts): starts the batch lanes of
// the current wave of a fan-out manifest in iTerm2 windows. Usage / exit codes below.
// Usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished | --relaunch <lane> | --resume-ruled <lane> <ticket>]
// --wake-weekly wakes paused-weekly lanes, then runs as usual; --close-finished only sends /exit to finished lanes' windows (stopped ones are kept) and starts nothing.
// --relaunch <lane> gives a finished lane a new session in its worktree when the integrator's latest answer to its last report is a type: reply, or when its every stopped ticket is awaiting manual verification with a 人類 Decisions row whose 內容 begins 驗收 <id>, then runs as usual.
// --resume-ruled <lane> <ticket> gives a stopped ticket a new session in its lane's worktree when the manifest has a 人類 Decisions row whose 內容 begins 裁決 <ticket>：, then runs as usual.
// Exit: 0 = no lane of the current wave is running, 1 = refused (stderr), 2 = usage.
import { runLaneLaunchCli, createHostDeps } from "../dist/tools/lane-launch.js";
process.exitCode = await runLaneLaunchCli(process.argv.slice(2), createHostDeps());
