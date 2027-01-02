import type { EnemyKind } from "#game/shared/actor/types.ts";
import { addMaterials } from "#shared/material/index.ts";
import type { MaterialKind, Materials } from "#shared/material/types.ts";
import { createRng, seedToState } from "#shared/rng/index.ts";

/** 敵が倒れたときに落とす素材。sure は必ず落とす（ボス）、rare は RARE_DROP_PERCENT の確率で 1 つ落とす */
export type MaterialDrop = {
  readonly sure?: Materials;
  readonly rare?: MaterialKind;
};

/** 道中の敵がまれに素材を落とす確率（%） */
export const RARE_DROP_PERCENT = 12;

export const ENEMY_DROPS: Readonly<Partial<Record<EnemyKind, MaterialDrop>>> = {
  rat: { rare: "bone" },
  bat: { rare: "bone" },
  sleeper: { rare: "bone" },
  wraith: { rare: "bone" },
  goblin: { rare: "scrap" },
  orc: { rare: "scrap" },
  thief: { rare: "scrap" },
  rustbug: { rare: "scrap" },
  brute: { rare: "scrap" },
  berserker: { rare: "scrap" },
  knight: { rare: "scrap" },
  "horned-beast": { sure: { "rock-horn": 2, "beast-hide": 2 } },
  "moss-toad": { sure: { "moss-hide": 3, "toad-web": 1 } },
  "frost-wolf": { sure: { "frost-pelt": 3, "ice-fang": 1 } },
  "ash-dragon": { sure: { "ash-scale": 3, "ash-fang": 1 } },
};

/**
 * 冒険のシードと敵の id から決まる 0〜99 の数。ゲームの乱数を引かないので、
 * 素材が落ちるかどうかで冒険の流れ（マップ・敵の動き）は変わらない
 */
export const dropRoll = (seed: number, id: number): number =>
  createRng(seedToState(seed ^ Math.imul(id + 1, 0x9e3779b1))).int(0, 99);

/** id の敵（kind）が倒れたときに落とす素材。何も落とさなければ空 */
export const dropOf = (
  kind: EnemyKind,
  seed: number,
  id: number,
): Materials => {
  const drop = ENEMY_DROPS[kind];
  if (!drop) return {};
  const rare: Materials =
    drop.rare && dropRoll(seed, id) < RARE_DROP_PERCENT
      ? { [drop.rare]: 1 }
      : {};
  return addMaterials(drop.sure ?? {}, rare);
};
