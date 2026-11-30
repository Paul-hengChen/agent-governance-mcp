// Coded by @sr-engineer
// The agc install serving this module, and the fill that names it in served SOP text.
// Shared by both render paths (prompts/build.ts buildPromptForRole, tools/role.ts switchRole).
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Same derivation as CONTENT_DIR in prompts/build.ts (this module sits beside it).
const PROJECT_ROOT = path.resolve(__dirname, "..");
const CONTENT_DIR = fs.existsSync(path.join(PROJECT_ROOT, "content"))
    ? path.join(PROJECT_ROOT, "content")
    : path.join(PROJECT_ROOT, "..", "content");
// The directory holding content/, docs/ and scripts/ (the parent of the compiled dist/,
// not dist/ itself). A server running from a lane worktree names that worktree.
export const INSTALL_ROOT = path.dirname(CONTENT_DIR);
const INSTALL_PLACEHOLDER = "<agc install>";
/** Replace every `<agc install>` in `text` with INSTALL_ROOT. */
export function fillInstallRoot(text) {
    return text.split(INSTALL_PLACEHOLDER).join(INSTALL_ROOT);
}
//# sourceMappingURL=install-root.js.map