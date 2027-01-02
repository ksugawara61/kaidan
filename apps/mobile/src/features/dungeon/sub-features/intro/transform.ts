import type { GameSummary, LastStep } from "@kaidan/core";

/** ボス階に着いたときの登場シーンに出す、ボスの名前（name）とダンジョンの名前（place） */
export type IntroView = { name: string; place: string };

/**
 * この 1 手（last）でボスのいる最下階に着いたなら、登場シーンに出す名前。
 * 着いた手のあとだけ流し、戦いの途中や「続きから」で戻ったとき（最後の 1 手がない）は流さない
 */
export const transformIntro = (
  summary: GameSummary,
  last: LastStep | undefined,
): IntroView | undefined =>
  summary.boss && last && last.previous.depth !== summary.depth
    ? { name: summary.boss.name, place: summary.dungeonName }
    : undefined;
