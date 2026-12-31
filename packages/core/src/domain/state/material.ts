/** 素材の種類。名前と、どの敵が落とすかは domain/material の表に書く */
export type MaterialKind =
  | "rock-horn"
  | "beast-hide"
  | "ash-scale"
  | "ash-fang"
  | "bone"
  | "scrap";

/** 素材ごとの数。0 の素材は省く。持ち物の枠は使わない */
export type Materials = Readonly<Partial<Record<MaterialKind, number>>>;
