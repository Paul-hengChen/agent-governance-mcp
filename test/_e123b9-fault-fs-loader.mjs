export async function resolve(specifier, context, nextResolve) {
  if (specifier === "fs") {
    return {
      url: new URL("./_e123b9-fault-fs-shim.mjs", import.meta.url).href,
      shortCircuit: true,
    };
  }
  return nextResolve(specifier, context);
}
