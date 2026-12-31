import { createRng, seedToState } from "../rng/rng.ts";
import type { MaterialKind, Materials } from "../state/material.ts";
import type { EnemyKind } from "../state/types.ts";

export type MaterialDef = { readonly name: string };

/** 工房の画面・結果の画面に出す並び */
export const MATERIALS: readonly MaterialKind[] = [
  "rock-horn",
  "beast-hide",
  "ash-scale",
  "ash-fang",
  "bone",
  "scrap",
];

export const MATERIAL_DEFS: Readonly<Record<MaterialKind, MaterialDef>> = {
  "rock-horn": { name: "岩角" },
  "beast-hide": { name: "獣の毛皮" },
  "ash-scale": { name: "灰竜の鱗" },
  "ash-fang": { name: "灰竜の牙" },
  bone: { name: "獣の骨" },
  scrap: { name: "鉄くず" },
};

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
  "ash-dragon": { sure: { "ash-scale": 3, "ash-fang": 1 } },
};

/**
 * 道中の床に落ちている素材。1 階ごとに tries 回、percent % の確率で 1 つ置き、種類は kinds から選ぶ。
 * 最下階（ボスの大部屋）には置かない
 */
export const FLOOR_MATERIALS: {
  readonly tries: number;
  readonly percent: number;
  readonly kinds: readonly MaterialKind[];
} = { tries: 2, percent: 25, kinds: ["bone", "scrap"] };

/**
 * 冒険のシードと敵の id から決まる 0〜99 の数。ゲームの乱数を引かないので、
 * 素材が落ちるかどうかで冒険の流れ（マップ・敵の動き）は変わらない
 */
export const dropRoll = (seed: number, id: number): number =>
  createRng(seedToState(seed ^ Math.imul(id + 1, 0x9e3779b1))).int(0, 99);

/** 2 つの素材の数を足す */
export const addMaterials = (a: Materials, b: Materials): Materials => {
  const sum: Partial<Record<MaterialKind, number>> = { ...a };
  for (const kind of MATERIALS) {
    const n = (a[kind] ?? 0) + (b[kind] ?? 0);
    if (n > 0) sum[kind] = n;
  }
  return sum;
};

/** 倒れたときに持ち帰れる分。素材ごとに半分（切り捨て） */
export const halveMaterials = (materials: Materials): Materials => {
  const half: Partial<Record<MaterialKind, number>> = {};
  for (const kind of MATERIALS) {
    const n = Math.floor((materials[kind] ?? 0) / 2);
    if (n > 0) half[kind] = n;
  }
  return half;
};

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

/** 素材の名前と数の並び（MATERIALS の順、0 は省く） */
export type MaterialLine = {
  readonly kind: MaterialKind;
  readonly name: string;
  readonly count: number;
};

/** 素材を画面に出す並びにする */
export const summarizeMaterials = (materials: Materials): MaterialLine[] =>
  MATERIALS.filter((k) => (materials[k] ?? 0) > 0).map((kind) => ({
    kind,
    name: MATERIAL_DEFS[kind].name,
    count: materials[kind] ?? 0,
  }));

/** 「岩角 ×2、獣の骨 ×1」の形の文。何もなければ空文字 */
export const formatMaterials = (materials: Materials): string =>
  summarizeMaterials(materials)
    .map((m) => `${m.name} ×${m.count}`)
    .join("、");
