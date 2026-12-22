export const WATERMARK_REGEX = /^—\s@[\w-]+\s\([\w-]+\)$/i;
export function buildWatermark(name, tier) {
    return `— @${name} (${tier})`;
}
export function validateWatermark(reply, name, tier) {
    const watermark = buildWatermark(name, tier);
    const lines = reply.split(/\r?\n/);
    let lastNonEmpty = null;
    for (let i = lines.length - 1; i >= 0; i--) {
        const trimmed = lines[i].trim();
        if (trimmed.length > 0) {
            lastNonEmpty = trimmed;
            break;
        }
    }
    if (lastNonEmpty === null) {
        return { present: false, corrected: watermark };
    }
    if (!WATERMARK_REGEX.test(lastNonEmpty)) {
        return { present: false, corrected: reply + "\n" + watermark };
    }
    const detailMatch = lastNonEmpty.match(/^—\s@([\w-]+)\s\(([\w-]+)\)$/i);
    if (!detailMatch) {
        return { present: false, corrected: reply + "\n" + watermark };
    }
    const [, actualName, actualTier] = detailMatch;
    if (actualName.toLowerCase() !== name.toLowerCase() ||
        actualTier.toLowerCase() !== tier.toLowerCase()) {
        const trimmedEnd = reply.replace(/\s+$/, "");
        const lastBreak = Math.max(trimmedEnd.lastIndexOf("\n"), trimmedEnd.lastIndexOf("\r"));
        const body = lastBreak === -1
            ? ""
            : trimmedEnd.slice(0, lastBreak).replace(/\s+$/, "");
        return {
            present: false,
            corrected: body.length > 0 ? body + "\n" + watermark : watermark,
        };
    }
    return { present: true, corrected: reply };
}
//# sourceMappingURL=watermark-check.js.map