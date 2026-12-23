import { readHandoffState } from "../dist/tools/handoff-parse.js";
import { writeHandoffState } from "../dist/tools/handoff-write.js";

const [, , workspacePath, mode, startAtRaw] = process.argv;
const startAt = Number(startAtRaw);

while (Date.now() < startAt) {
}

try {
  if (mode === "r") {
    const state = JSON.parse(readHandoffState(workspacePath));
    console.log(state.exists ? "R-ok" : "R-missing");
  } else {
    readHandoffState(workspacePath);
    await writeHandoffState({
      workspacePath,
      activeFeature: "e123b9-mig3-fixture",
      status: "In_Progress",
      completedTasks: [],
      pendingNotes: [`worker-pid-${process.pid}`],
      lastAgent: "sr-engineer",
    });
    console.log("W-ok");
  }
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.log(`ERR ${mode} ${message.slice(0, 160)}`);
}
