export const LOCAL_PATH_ORIGIN = "local path";
function printable(s) {
    return s.replace(/[\x00-\x1f\x7f]/g, "?");
}
function originUrlHost(url) {
    const scheme = /^([A-Za-z][A-Za-z0-9+.-]*):\/\/([^/?#]*)/.exec(url);
    if (scheme !== null) {
        if (scheme[1].toLowerCase() === "file")
            return null;
        return bareHost(scheme[2]);
    }
    if (/^[A-Za-z]:[\\/]/.test(url))
        return null;
    const scp = /^([^/:]+):/.exec(url);
    return scp === null ? null : bareHost(scp[1]);
}
function bareHost(authority) {
    const noUser = authority.slice(authority.lastIndexOf("@") + 1);
    const host = noUser.startsWith("[") ? noUser.slice(0, noUser.indexOf("]") + 1) : noUser.split(":")[0];
    return host.length > 0 ? host.toLowerCase() : null;
}
export function prHostFromOriginUrl(url) {
    const h = originUrlHost(url.trim());
    if (h === null)
        return { host: "unknown", originHost: LOCAL_PATH_ORIGIN };
    const originHost = printable(h);
    if (h === "github.com")
        return { host: "github", originHost };
    if (h === "dev.azure.com" || h === "ssh.dev.azure.com" || h.endsWith(".visualstudio.com")) {
        return { host: "azure-devops", originHost };
    }
    return { host: "unknown", originHost };
}
export function resolvePrHost(primary, config, git) {
    if (config.prHost !== undefined)
        return { host: config.prHost, source: "config" };
    let url = "";
    try {
        const r = git(["remote", "get-url", "origin"], primary);
        if (r.status === 0)
            url = r.stdout.trim();
    }
    catch {
    }
    if (url === "")
        return { host: "none", source: "origin" };
    return { ...prHostFromOriginUrl(url), source: "origin" };
}
export function prHostNotSetHint(host, originHost) {
    return `prHost not set — detected ${host} from origin (${originHost}); run agc init --pr-host=${host} to record it`;
}
//# sourceMappingURL=pr-host.js.map