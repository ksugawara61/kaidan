import type { RunResult } from "../run/run.ts";

export type Summary = {
  readonly runs: number;
  readonly cleared: number;
  readonly dead: number;
  readonly stuck: number;
  /** 倒れた・手詰まりになった階ごとの回数（踏破は数えない） */
  readonly endDepths: Readonly<Record<number, number>>;
  /** 死因（最後に攻撃してきた敵）ごとの回数 */
  readonly causes: Readonly<Record<string, number>>;
  readonly averageTurns: number;
  readonly averageLevel: number;
  /** 不変条件が破れたシード */
  readonly broken: readonly { seed: number; violations: readonly string[] }[];
};

const countBy = <T extends string | number>(values: readonly T[]) =>
  values.reduce<Record<T, number>>(
    (acc, v) => ({ ...acc, [v]: (acc[v] ?? 0) + 1 }),
    {} as Record<T, number>,
  );

const average = (values: readonly number[]): number =>
  values.length === 0
    ? 0
    : Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;

/** 何回分かの冒険の結果をまとめる */
export const summarize = (results: readonly RunResult[]): Summary => {
  const ended = results.filter((r) => r.outcome !== "cleared");
  return {
    runs: results.length,
    cleared: results.filter((r) => r.outcome === "cleared").length,
    dead: results.filter((r) => r.outcome === "dead").length,
    stuck: results.filter((r) => r.outcome === "stuck").length,
    endDepths: countBy(ended.map((r) => r.depth)),
    causes: countBy(results.flatMap((r) => (r.cause ? [r.cause] : []))),
    averageTurns: average(results.map((r) => r.turns)),
    averageLevel: average(results.map((r) => r.level)),
    broken: results
      .filter((r) => r.violations.length > 0)
      .map(({ seed, violations }) => ({ seed, violations })),
  };
};

const percent = (n: number, total: number): string =>
  total === 0 ? "0%" : `${Math.round((n / total) * 1000) / 10}%`;

/** PR に貼れる Markdown にする */
export const toMarkdown = (s: Summary): string => {
  const depthRows = Object.entries(s.endDepths)
    .toSorted(([a], [b]) => Number(a) - Number(b))
    .map(([depth, n]) => `| ${depth} | ${n} | ${percent(n, s.runs)} |`);
  const causeRows = Object.entries(s.causes)
    .toSorted(([, a], [, b]) => b - a)
    .map(([name, n]) => `| ${name} | ${n} |`);
  return [
    `ボット ${s.runs} 回: 踏破 ${s.cleared}（${percent(s.cleared, s.runs)}）・倒れた ${s.dead}・手詰まり ${s.stuck}`,
    `平均ターン ${s.averageTurns}・終わったときの平均レベル ${s.averageLevel}`,
    "",
    "| 終わった階 | 回数 | 割合 |",
    "| --- | --- | --- |",
    ...depthRows,
    "",
    "| 死因 | 回数 |",
    "| --- | --- |",
    ...causeRows,
    ...(s.broken.length > 0
      ? [
          "",
          `不変条件が破れたシード: ${s.broken.map((b) => b.seed).join(", ")}`,
        ]
      : []),
  ].join("\n");
};
