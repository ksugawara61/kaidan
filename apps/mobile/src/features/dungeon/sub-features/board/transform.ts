import type { LastStep } from "@kaidan/core";

/** 研いでいる様子の表示。何手目か（研いでいる 3 / 5）か、手が止まった・研ぎ終えたこと。研いでいなければ undefined */
export const transformSharpen = (
  last: Pick<LastStep, "events"> | undefined,
): string | undefined => {
  const work = last?.events.findLast((e) => e.type === "sharpen");
  if (work?.type !== "sharpen") return undefined;
  if (work.result === "stopped") return "研ぐ手が止まった";
  if (work.result === "done") return "研ぎ終えた";
  return `研いでいる ${work.count} / ${work.total}`;
};
