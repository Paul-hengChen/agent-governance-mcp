export function stripRationale(text: string): string {
  return text
    .replace(/<!-- rationale:start -->[\s\S]*?<!-- rationale:end -->\n?/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
}

export function stripOriginTags(text: string): string {
  return text
    .replace(/<!-- origin:start -->[\s\S]*?<!-- origin:end -->/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
}

export function applyTextTransforms(
  text: string,
  opts: { fullDetail: boolean },
): string {
  const originClean = stripOriginTags(text);
  return opts.fullDetail ? originClean : stripRationale(originClean);
}
