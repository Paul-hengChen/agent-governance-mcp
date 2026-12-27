import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import * as os from "node:os";
import type { WindowDriver } from "./lane-launch.js";

export interface TmuxCallOptions { env: NodeJS.ProcessEnv; timeout: number }
export type TmuxRunner = (args: string[], options: TmuxCallOptions) => string;
export interface TmuxDriverOptions {
  socketName?: string;
  socketPath?: string;
  env?: NodeJS.ProcessEnv;
  run?: TmuxRunner;
}

export const TMUX_TIMEOUT_MS = 30000;
export const TMUX_SOCKET_NAME = "agc";
const CTRL_Z_LINE = "Ctrl+Z is off in an agc window";
const COLUMNS = "200";
const LINES = "50";
const WINDOW_ID = /^agc-[0-9a-f]{8}$/;
const PASSED_VARIABLES = ["HOME", "USER", "LOGNAME", "SHELL", "PATH", "TMPDIR", "LANG", "LC_ALL", "LC_CTYPE", "SSH_AUTH_SOCK"];
const PIECES = /[\s\S]{1,1000}/gu;

export const runTmux: TmuxRunner = (args, { env, timeout }) =>
  execFileSync("tmux", args, { encoding: "utf8", env, maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"], timeout });

function checkedId(windowId: string): string {
  if (!WINDOW_ID.test(windowId)) throw new Error(`not a tmux window id: ${windowId}`);
  return windowId;
}

const sessionTarget = (windowId: string): string => `=${checkedId(windowId)}`;
const paneTarget = (windowId: string): string => `${sessionTarget(windowId)}:`;

const keepLastSemicolon = (arg: string): string => arg.replace(/;$/, "\\;");

function account(): { shell: string | null; homedir: string } | undefined {
  try { return os.userInfo(); } catch { return undefined; }
}

function saysGone(err: unknown, windowId: string): boolean {
  if (!(err instanceof Error) || !("status" in err) || err.status !== 1 || !("stderr" in err)) return false;
  const line = String(err.stderr).trim();
  return line === `can't find session: ${windowId}` ||
    /^no server running on .+$/.test(line) ||
    /^error connecting to .+ \(No such file or directory\)$/.test(line);
}

export function createTmuxDriver(options: TmuxDriverOptions = {}): WindowDriver {
  const { socketName = TMUX_SOCKET_NAME, socketPath, env: caller = process.env, run = runTmux } = options;
  const socket = socketPath === undefined ? ["-L", socketName] : ["-S", socketPath];
  const env = Object.fromEntries(PASSED_VARIABLES.filter((name) => caller[name] !== undefined).map((name) => [name, caller[name]]));
  const tmux = (...args: string[]): string => run([...socket, "-f", "/dev/null", "-u", ...args], { env, timeout: TMUX_TIMEOUT_MS });
  const unlessGone = (windowId: string, ...args: string[]): boolean => {
    try {
      tmux(...args);
      return true;
    } catch (err) {
      if (saysGone(err, windowId)) return false;
      throw err;
    }
  };
  return {
    open: async (command) => {
      const id = `agc-${randomBytes(4).toString("hex")}`;
      const home = caller.HOME || account()?.homedir || "/";
      const shell = caller.SHELL || account()?.shell || "/bin/sh";
      tmux(
        "new-session", "-d", "-s", id, "-x", COLUMNS, "-y", LINES, "-c", home, shell, "-l", "-i", "-c", keepLastSemicolon(command), ";",
        "bind-key", "-T", "root", "C-z", "display-message", CTRL_Z_LINE,
      );
      return id;
    },
    contents: async (windowId) => tmux("capture-pane", "-p", "-t", paneTarget(windowId)).replace(/\n+$/, ""),
    writeText: async (windowId, text, newline) => {
      const pane = paneTarget(windowId);
      const keys = (text.match(PIECES) ?? []).map((piece) => ["-l", "--", keepLastSemicolon(piece)]);
      if (newline) keys.push(["Enter"]);
      for (const key of keys) tmux("copy-mode", "-q", "-t", pane, ";", "send-keys", "-t", pane, ...key);
    },
    exists: async (windowId) => unlessGone(windowId, "has-session", "-t", sessionTarget(windowId)),
    close: async (windowId) => { unlessGone(windowId, "kill-session", "-t", sessionTarget(windowId)); },
  };
}
