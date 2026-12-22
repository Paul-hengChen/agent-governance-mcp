export type SkillSegmentTag = "core" | "host:claude-code";

export interface SkillSegment {
  readonly file: string;
  readonly tag: SkillSegmentTag;
}

export const SKILL_SEGMENTS: Readonly<
  Record<string, readonly SkillSegment[]>
> = {
  "skill-coordinator.md": [
    { file: "coord-01-core-head.md",         tag: "core" },
    { file: "coord-02-host-dispatch.md",     tag: "host:claude-code" },
    { file: "coord-03-core-fallback.md",     tag: "core" },
    { file: "coord-04-host-watermark.md",    tag: "host:claude-code" },
    { file: "coord-05-core-visual-drift.md", tag: "core" },
    { file: "coord-06-host-token.md",        tag: "host:claude-code" },
    { file: "coord-07-core-sop.md",          tag: "core" },
  ],
};

export interface HostCapabilities {
  readonly taskTool: boolean;
}

export function hostCapabilitiesFor(host: string | undefined): HostCapabilities {
  return { taskTool: host === "claude-code" };
}

export function includeSkillSegment(
  tag: SkillSegmentTag,
  caps: HostCapabilities,
): boolean {
  switch (tag) {
    case "core":
      return true;
    case "host:claude-code":
      return caps.taskTool;
  }
}

export function composeSkill(
  skillFile: string,
  caps: HostCapabilities,
  load: (file: string) => string,
  hasOverride?: (file: string) => boolean,
): string {
  if (hasOverride?.(skillFile)) return load(skillFile);
  const segments: readonly SkillSegment[] | undefined = SKILL_SEGMENTS[skillFile];
  if (!segments) return load(skillFile);
  return segments
    .filter((s) => includeSkillSegment(s.tag, caps))
    .map((s) => load(s.file))
    .join("");
}
