import type { MaterialKind, Materials } from "./types.ts";

export type MaterialDef = { readonly name: string };

/** 工房の画面・結果の画面に出す並び */
export const MATERIALS: readonly MaterialKind[] = [
  "rock-horn",
  "beast-hide",
  "ash-scale",
  "ash-fang",
  "moss-hide",
  "toad-web",
  "frost-pelt",
  "ice-fang",
  "bone",
  "scrap",
];

export const MATERIAL_DEFS: Readonly<Record<MaterialKind, MaterialDef>> = {
  "rock-horn": { name: "岩角" },
  "beast-hide": { name: "獣の毛皮" },
  "ash-scale": { name: "灰竜の鱗" },
  "ash-fang": { name: "灰竜の牙" },
  "moss-hide": { name: "苔むした皮" },
  "toad-web": { name: "大蛙の水かき" },
  "frost-pelt": { name: "霜狼の毛皮" },
  "ice-fang": { name: "氷の牙" },
  bone: { name: "獣の骨" },
  scrap: { name: "鉄くず" },
};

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
