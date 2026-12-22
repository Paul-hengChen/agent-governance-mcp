#!/usr/bin/env node
import { runLaneStatusCli, runLaneWatch } from "../dist/tools/lane-status.js";

const argv = process.argv.slice(2);
if (argv.includes("--watch")) {
  process.exitCode = await runLaneWatch(argv);
} else {
  const { output, exitCode, stream } = runLaneStatusCli(argv);
  if (stream === "stderr") console.error(output);
  else console.log(output);
  process.exitCode = exitCode;
}
