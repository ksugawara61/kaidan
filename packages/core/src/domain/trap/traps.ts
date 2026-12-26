import type { TrapKind } from "../state/types.ts";

export type TrapDef = {
  readonly name: string;
  /** この深さから仕掛けられる */
  readonly minDepth: number;
};

/** 罠の名前と出る深さ */
export const TRAP_DEFS: Readonly<Record<TrapKind, TrapDef>> = {
  pit: { name: "落とし穴", minDepth: 1 },
  poison: { name: "毒矢の罠", minDepth: 1 },
  warp: { name: "ワープの罠", minDepth: 1 },
  hunger: { name: "腹ぺこの罠", minDepth: 2 },
  rust: { name: "錆びの罠", minDepth: 3 },
  sleep: { name: "眠りガスの罠", minDepth: 2 },
};

/** 毒矢の罠のダメージ */
export const POISON_TRAP_DAMAGE = 3;
/** 腹ぺこの罠で減る満腹度 */
export const HUNGER_TRAP_LOSS = 20;

/** 深さ depth の 1 つの階に仕掛ける罠の数の上限。3 階ごとに 1 つ増える */
export const trapsPerFloorAt = (depth: number): number =>
  2 + Math.floor(depth / 3);

/** 深さ depth に仕掛けられる罠の種類 */
export const trapKindsAt = (depth: number): TrapKind[] =>
  (Object.keys(TRAP_DEFS) as TrapKind[]).filter(
    (k) => TRAP_DEFS[k].minDepth <= depth,
  );
