export interface DataBlockSpec {
  heading: string;
  notice?: string;
  label: string;
  body: string;
  lang: string;
}

export const MIN_FENCE_LENGTH = 3;

export function longestBacktickRun(text: string): number {
  let longest = 0;
  let run = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 96) {
      run++;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  }
  return longest;
}

export function fenceFor(body: string): string {
  return "`".repeat(Math.max(MIN_FENCE_LENGTH, longestBacktickRun(body) + 1));
}

const INVALID_LANG_RE = /[`\r\n]/;

export function renderDataBlock(spec: DataBlockSpec): string {
  if (INVALID_LANG_RE.test(spec.lang)) {
    throw new Error(
      `renderDataBlock: invalid fence info string ${JSON.stringify(spec.lang)} ` +
        `(must not contain a backtick or a line break)`,
    );
  }
  const fence = fenceFor(spec.body);
  const lines = [spec.heading];
  if (spec.notice !== undefined) lines.push(spec.notice);
  lines.push(spec.label, `${fence}${spec.lang}`, spec.body, fence);
  return lines.join("\n");
}
