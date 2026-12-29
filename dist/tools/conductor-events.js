import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { withFileLock } from "../guards/file-lock.js";
import { loadConfig } from "./config.js";
export const CONDUCTOR_EVENTS_FILE = "agc-conductor-events.jsonl";
export const CONDUCTOR_EVENTS_PREV_FILE = "agc-conductor-events.prev.jsonl";
const EVENTS_VERSION = 1;
const PRIMARY_MARK = "<primary>";
const HOME_MARK = "~";
export const EVENTS_OUT = {
    notWritten: (why) => `conductor: event not written — ${why}`,
    runStarted: (record, target, by) => `run started — record ${record}, target ${target}${by === undefined ? "" : `, by ${by}`}`,
    waveClosed: (wave, manifest, prs) => `wave ${wave} closed — ${manifest}, pull request ${prs.map((pr) => `#${pr}`).join(", ")}`,
    alive: (step, wave) => `conductor alive — step ${step}, wave ${wave}`,
};
export const formatUtcSecond = (d) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
export function runStartedEvent(record, target, start) {
    return { type: "run-started", kind: "progress", text: EVENTS_OUT.runStarted(record, target, start?.by), record, target, ...start };
}
const isMissing = (e) => e?.code === "ENOENT";
const errorLine = (e) => (e instanceof Error ? e.message : String(e)).trim().split(/\r?\n/)[0];
function spellings(dir) {
    if (!path.isAbsolute(dir))
        return [];
    const plain = path.resolve(dir);
    let real = plain;
    try {
        real = fs.realpathSync(plain);
    }
    catch { }
    return [...new Set([plain, real])].filter((p) => p !== path.parse(p).root).sort((a, b) => b.length - a.length);
}
export function pathMarker(primary) {
    const marks = [[primary, PRIMARY_MARK], [os.homedir(), HOME_MARK]].flatMap(([dir, mark]) => spellings(dir).map((spelling) => ({
        found: new RegExp(`${spelling.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}(?![A-Za-z0-9_-])`, "g"), mark,
    })));
    return (text) => marks.reduce((marked, { found, mark }) => marked.replace(found, mark), text);
}
function setAside(file, kept) {
    try {
        fs.renameSync(file, kept);
    }
    catch (e) {
        if (!isMissing(e))
            throw e;
    }
}
function readIfThere(file) {
    try {
        return fs.readFileSync(file, "utf8");
    }
    catch (e) {
        if (isMissing(e))
            return "";
        throw e;
    }
}
function writtenLines(text) {
    return text.split("\n").flatMap((line) => {
        try {
            const parsed = JSON.parse(line);
            return typeof parsed === "object" && parsed !== null ? [parsed] : [];
        }
        catch {
            return [];
        }
    });
}
function appendEvents(file, events, primary, now) {
    const text = readIfThere(file);
    const written = writtenLines(text);
    const asked = new Set(written.filter((line) => line.type === "question").map((line) => line.mail));
    const fresh = events.filter((event) => event.type !== "question" || !asked.has(event.mail));
    if (fresh.length === 0)
        return;
    const last = written.reduce((max, { seq }) => (Number.isSafeInteger(seq) ? Math.max(max, seq) : max), 0);
    const at = formatUtcSecond(now());
    const mark = pathMarker(primary);
    const lines = fresh.map((event, i) => `${JSON.stringify({ v: EVENTS_VERSION, seq: last + 1 + i, at, ...event }, (_key, value) => (typeof value === "string" ? mark(value) : value))}\n`);
    fs.appendFileSync(file, (text === "" || text.endsWith("\n") ? "" : "\n") + lines.join(""));
}
export function readQuestion(gitCommonDir, mail) {
    const line = writtenLines(readIfThere(path.join(gitCommonDir, CONDUCTOR_EVENTS_FILE)))
        .find((written) => written.type === "question" && written.mail === mail);
    if (line === undefined)
        return undefined;
    const filled = (value) => (typeof value === "string" && value !== "" ? value : undefined);
    const time = (value) => {
        const text = filled(value);
        return text === undefined || Number.isNaN(Date.parse(text)) ? undefined : text;
    };
    return {
        mail, text: filled(line.text) ?? "", asked: time(line.asked), deadline: time(line.deadline),
        manifest: filled(line.manifest), ticket: filled(line.ticket), topic: filled(line.topic),
    };
}
export function openConductorEvents(ctx, deps) {
    if (loadConfig(ctx.primary).conductorEvents !== true)
        return undefined;
    const file = path.join(ctx.gitCommonDir, CONDUCTOR_EVENTS_FILE);
    const write = async (events, startsFile) => {
        try {
            await withFileLock(`${file}.lock`, () => {
                if (startsFile)
                    setAside(file, path.join(ctx.gitCommonDir, CONDUCTOR_EVENTS_PREV_FILE));
                appendEvents(file, events, ctx.primary, deps.now);
            });
        }
        catch (e) {
            deps.err(EVENTS_OUT.notWritten(errorLine(e)));
        }
    };
    return {
        begin: (first) => write([first], true),
        add: async (...events) => { if (events.length > 0)
            await write(events, false); },
    };
}
//# sourceMappingURL=conductor-events.js.map