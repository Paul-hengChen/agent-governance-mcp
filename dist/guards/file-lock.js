import * as fs from "fs";
import * as path from "path";
const LOCK_RETRY_MS = 50;
const LOCK_MAX_WAIT_MS = 10_000;
const LOCK_STALE_MS = 30_000;
function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}
function isAlive(pid) {
    if (!Number.isFinite(pid) || pid <= 0)
        return false;
    try {
        process.kill(pid, 0);
        return true;
    }
    catch (err) {
        return err.code === "EPERM";
    }
}
export function isLockPayloadStale(lockPath) {
    try {
        const raw = fs.readFileSync(lockPath, "utf-8");
        const data = JSON.parse(raw);
        if (typeof data.acquiredAt === "number" && Date.now() - data.acquiredAt > LOCK_STALE_MS) {
            return true;
        }
        if (typeof data.pid === "number" && !isAlive(data.pid)) {
            return true;
        }
        return false;
    }
    catch {
        try {
            const stat = fs.statSync(lockPath);
            return Date.now() - stat.mtimeMs > LOCK_STALE_MS;
        }
        catch {
            return false;
        }
    }
}
export async function withFileLock(lockPath, fn) {
    fs.mkdirSync(path.dirname(lockPath), { recursive: true });
    const start = Date.now();
    let fd = null;
    while (true) {
        try {
            fd = fs.openSync(lockPath, "wx");
            const payload = { pid: process.pid, acquiredAt: Date.now() };
            fs.writeSync(fd, JSON.stringify(payload));
            try {
                fs.fsyncSync(fd);
            }
            catch {
            }
            break;
        }
        catch (err) {
            const code = err.code;
            if (code !== "EEXIST")
                throw err;
            if (isLockPayloadStale(lockPath)) {
                try {
                    fs.unlinkSync(lockPath);
                }
                catch {
                }
                continue;
            }
            if (Date.now() - start > LOCK_MAX_WAIT_MS) {
                throw new Error(`Could not acquire lock at ${lockPath} within ${LOCK_MAX_WAIT_MS}ms — ` +
                    `another process is holding it. If that process has crashed, delete the ` +
                    `lockfile manually.`);
            }
            await sleep(LOCK_RETRY_MS);
        }
    }
    try {
        return await fn();
    }
    finally {
        if (fd !== null) {
            try {
                fs.closeSync(fd);
            }
            catch {
            }
        }
        try {
            fs.unlinkSync(lockPath);
        }
        catch {
        }
    }
}
//# sourceMappingURL=file-lock.js.map