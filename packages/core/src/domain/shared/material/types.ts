/** 素材の種類。名前は domain/material、どの敵が落とすかは domain/enemy の drops の表に書く */
export type MaterialKind =
  | "rock-horn"
  | "beast-hide"
  | "ash-scale"
  | "ash-fang"
  | "moss-hide"
  | "toad-web"
  | "frost-pelt"
  | "ice-fang"
  | "bone"
  | "scrap";

/** 素材ごとの数。0 の素材は省く。持ち物の枠は使わない */
export type Materials = Readonly<Partial<Record<MaterialKind, number>>>;

/** 工房で素材から作る武器・盾。冒険の中では道具（ItemKind）の 1 つとして持つ。名前・作る数・効果は domain/gear に書く */
export type GearKind =
  | "horn-sword"
  | "horn-shield"
  | "ash-sword"
  | "ash-shield"
  | "moss-sword"
  | "moss-shield"
  | "frost-sword"
  | "frost-shield";

/** 冒険に持ち込む工房の装備。武器と盾を 1 つずつまで */
export type Loadout = Readonly<Partial<Record<"weapon" | "shield", GearKind>>>;
