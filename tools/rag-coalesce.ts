const inflight = new Map<string, Promise<string>>();

export function getInflightKey(workspacePath: string, prdPath: string): string {
  return `${workspacePath}::${prdPath}`;
}

export function getInflight(key: string): Promise<string> | undefined {
  return inflight.get(key);
}

export function setInflight(key: string, p: Promise<string>): void {
  inflight.set(key, p);
}

export function deleteInflight(key: string): void {
  inflight.delete(key);
}

export async function awaitAllInflightFor(workspacePath: string): Promise<void> {
  const prefix = `${workspacePath}::`;
  const promises: Array<Promise<unknown>> = [];
  for (const [k, p] of inflight) {
    if (k.startsWith(prefix)) promises.push(p.catch(() => undefined));
  }
  if (promises.length > 0) await Promise.all(promises);
}
