// Coded by @sr-engineer
// Pull-request host resolver: the `prHost` config key when set, else the host
// part of the `origin` remote's URL. One function so every caller (agc
// pr-host, the conductor) gives the same answer. Reads git through the
// caller's runner; writes nothing. Type-only imports: the compiled module
// loads no other dist/ file.

import type { PrHostSetting, WorkspaceConfig } from "./config.js";
import type { GitRunner } from "./lane-launch.js";

export type PrHost = PrHostSetting | "unknown";

export interface PrHostResolution {
  host: PrHost;
  source: "config" | "origin";
  // The origin URL's host part ("local path" for a path or file:// origin);
  // absent when there is no origin remote or the key decided.
  originHost?: string;
}

/** Printed in place of a host for an origin that is a local path or a file:// URL. */
export const LOCAL_PATH_ORIGIN = "local path";

// Control characters in a host read from git config are replaced so the
// printed line stays one line.
function printable(s: string): string {
  return s.replace(/[\x00-\x1f\x7f]/g, "?");
}

// Host part of an origin URL, lower-cased, without user-info or port; null
// for a local path, a file:// URL, or an empty host.
function originUrlHost(url: string): string | null {
  const scheme = /^([A-Za-z][A-Za-z0-9+.-]*):\/\/([^/?#]*)/.exec(url);
  if (scheme !== null) {
    if (scheme[1].toLowerCase() === "file") return null;
    return bareHost(scheme[2]);
  }
  // A Windows drive path ("C:\repo", "C:/repo") is local, not scp-like.
  if (/^[A-Za-z]:[\\/]/.test(url)) return null;
  // scp-like `[user@]host:path`: a colon before any slash.
  const scp = /^([^/:]+):/.exec(url);
  return scp === null ? null : bareHost(scp[1]);
}

function bareHost(authority: string): string | null {
  const noUser = authority.slice(authority.lastIndexOf("@") + 1);
  const host = noUser.startsWith("[") ? noUser.slice(0, noUser.indexOf("]") + 1) : noUser.split(":")[0];
  return host.length > 0 ? host.toLowerCase() : null;
}

/** The host table, for a caller that already holds the origin URL. */
export function prHostFromOriginUrl(url: string): { host: "github" | "azure-devops" | "unknown"; originHost: string } {
  const h = originUrlHost(url.trim());
  if (h === null) return { host: "unknown", originHost: LOCAL_PATH_ORIGIN };
  const originHost = printable(h);
  if (h === "github.com") return { host: "github", originHost };
  if (h === "dev.azure.com" || h === "ssh.dev.azure.com" || h.endsWith(".visualstudio.com")) {
    return { host: "azure-devops", originHost };
  }
  return { host: "unknown", originHost };
}

/**
 * The pull-request host for the checkout at `primary`: `config.prHost` when
 * set, else `git remote get-url origin` through `git` by the host table. No
 * origin, no repository, or a failing git resolve to "none". Never throws.
 */
export function resolvePrHost(primary: string, config: WorkspaceConfig, git: GitRunner): PrHostResolution {
  if (config.prHost !== undefined) return { host: config.prHost, source: "config" };
  let url = "";
  try {
    const r = git(["remote", "get-url", "origin"], primary);
    if (r.status === 0) url = r.stdout.trim();
  } catch {
    // A runner that throws (git not installed) reads as no origin.
  }
  if (url === "") return { host: "none", source: "origin" };
  return { ...prHostFromOriginUrl(url), source: "origin" };
}

/** The line a caller prints when the key is unset and the host came from origin. */
export function prHostNotSetHint(host: string, originHost: string): string {
  return `prHost not set — detected ${host} from origin (${originHost}); run agc init --pr-host=${host} to record it`;
}
