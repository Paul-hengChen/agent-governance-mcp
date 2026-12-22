const inflight = new Map();
export function getInflightKey(workspacePath, prdPath) {
    return `${workspacePath}::${prdPath}`;
}
export function getInflight(key) {
    return inflight.get(key);
}
export function setInflight(key, p) {
    inflight.set(key, p);
}
export function deleteInflight(key) {
    inflight.delete(key);
}
export async function awaitAllInflightFor(workspacePath) {
    const prefix = `${workspacePath}::`;
    const promises = [];
    for (const [k, p] of inflight) {
        if (k.startsWith(prefix))
            promises.push(p.catch(() => undefined));
    }
    if (promises.length > 0)
        await Promise.all(promises);
}
//# sourceMappingURL=rag-coalesce.js.map