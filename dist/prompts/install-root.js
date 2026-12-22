import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const CONTENT_DIR = fs.existsSync(path.join(PROJECT_ROOT, "content"))
    ? path.join(PROJECT_ROOT, "content")
    : path.join(PROJECT_ROOT, "..", "content");
export const INSTALL_ROOT = path.dirname(CONTENT_DIR);
const INSTALL_PLACEHOLDER = "<agc install>";
export function fillInstallRoot(text) {
    return text.split(INSTALL_PLACEHOLDER).join(INSTALL_ROOT);
}
//# sourceMappingURL=install-root.js.map