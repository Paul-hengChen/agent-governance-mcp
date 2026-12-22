export type SegmentTag = "core" | "design" | "chain" | "chain-design";

export interface ConstitutionSegment {
  readonly file: string;
  readonly tag: SegmentTag;
}

export const CONSTITUTION_SEGMENTS: readonly ConstitutionSegment[] = [
  { file: "const-01-core-head.md",          tag: "core" },
  { file: "const-02-design-mvp.md",         tag: "design" },
  { file: "const-03-core-surgical.md",      tag: "core" },
  { file: "const-04-design-surgical.md",    tag: "design" },
  { file: "const-05-core-standards.md",     tag: "core" },
  { file: "const-06-chain-31-head.md",      tag: "chain" },
  { file: "const-07-design-chain-gates.md", tag: "chain-design" },
  { file: "const-08-chain-31-mid.md",       tag: "chain" },
  { file: "const-09-design-chain-vround.md", tag: "chain-design" },
  { file: "const-10-chain-31-tail.md",      tag: "chain" },
  { file: "const-11-design-chain-32.md",    tag: "chain-design" },
  { file: "const-12-chain-r10-s4.md",       tag: "chain" },
  { file: "const-13-design-chain-s4.md",    tag: "chain-design" },
  { file: "const-14-chain-end.md",          tag: "chain" },
  { file: "const-15-core-tail.md",          tag: "core" },
];

export function includeSegment(
  tag: SegmentTag,
  opts: { chain: boolean; design: boolean },
): boolean {
  switch (tag) {
    case "core":
      return true;
    case "design":
      return opts.design;
    case "chain":
      return opts.chain;
    case "chain-design":
      return opts.chain && opts.design;
  }
}
