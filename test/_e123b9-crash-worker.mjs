import { readHandoffState } from "../dist/tools/handoff-parse.js";

const [, , workspacePath] = process.argv;
readHandoffState(workspacePath);
console.log("CRASH-WORKER-DID-NOT-CRASH");
