export function stripRationale(text) {
    return text
        .replace(/<!-- rationale:start -->[\s\S]*?<!-- rationale:end -->\n?/g, "")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n");
}
export function stripOriginTags(text) {
    return text
        .replace(/<!-- origin:start -->[\s\S]*?<!-- origin:end -->/g, "")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n");
}
export function applyTextTransforms(text, opts) {
    const originClean = stripOriginTags(text);
    return opts.fullDetail ? originClean : stripRationale(originClean);
}
//# sourceMappingURL=text-transforms.js.map