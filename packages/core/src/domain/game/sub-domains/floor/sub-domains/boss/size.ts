import type { EnemyKind } from "#game/shared/actor/types.ts";
import { createRng, seedToState } from "#shared/rng/index.ts";

/** ボス（2 × 2 のマスを占め、討伐で大きさを測る敵） */
export type BossKind = Extract<
  EnemyKind,
  "horned-beast" | "moss-toad" | "frost-wolf" | "ash-dragon"
>;

/** ボスの大きさ。height は身長（cm）、weight は体重（kg） */
export type BossSize = { readonly height: number; readonly weight: number };

/**
 * ボスのふつうの大きさ。討伐のたびに身長はこの SIZE_PERCENT.min〜max %（真ん中ほど出やすい）になり、
 * 体重は身長の倍率の 3 乗で増える。大きさは見せるだけで、ボスの強さ（ENEMY_STATS）には効かない
 */
export const BOSS_SIZES: Readonly<Record<BossKind, BossSize>> = {
  "horned-beast": { height: 240, weight: 850 },
  "moss-toad": { height: 150, weight: 320 },
  "frost-wolf": { height: 280, weight: 540 },
  "ash-dragon": { height: 820, weight: 6400 },
};

/** 身長の倍率の幅（%）。2 つの目の和で決めるので、真ん中（102.5%）ほど出やすく、端はまれ */
export const SIZE_PERCENT = { min: 85, max: 120 } as const;

/** 目 1 つの幅。倍率は 0.01% 刻み */
const FACE = 1750;

/** 種類の名前から決まる 32 ビットの数（FNV-1a）。ボスごとに違う大きさを引く */
const saltOf = (kind: string): number =>
  [...kind].reduce(
    (h, c) => Math.imul(h ^ (c.codePointAt(0) ?? 0), 0x01000193),
    0x811c9dc5,
  );

/**
 * 冒険のシードとボスの種類から決まる身長の倍率（0.01% 単位、8500〜12000）。
 * ゲームの乱数を引かないので、大きさで冒険の流れは変わらず、前に倒した冒険の大きさも同じ式で出せる
 */
export const sizeFactor = (seed: number, kind: EnemyKind): number => {
  const rng = createRng(seedToState(seed ^ saltOf(kind)));
  return SIZE_PERCENT.min * 100 + rng.int(0, FACE) + rng.int(0, FACE);
};

/** 大きさを測る敵（ボス）か */
export const isBoss = (kind: EnemyKind): kind is BossKind => kind in BOSS_SIZES;

/** その冒険で倒したボスの大きさ。ボスでなければ undefined */
export const bossSize = (
  kind: EnemyKind,
  seed: number,
): BossSize | undefined => {
  if (!isBoss(kind)) return undefined;
  const base = BOSS_SIZES[kind];
  const f = sizeFactor(seed, kind) / 10000;
  return {
    height: Math.round(base.height * f),
    weight: Math.round(base.weight * f ** 3),
  };
};
