export type Pos = { readonly x: number; readonly y: number };

export type Tile = "wall" | "floor" | "stairs";

/** 8 方向。斜めは縦と横をつないで書く */
export type Dir =
  | "up"
  | "down"
  | "left"
  | "right"
  | "up-left"
  | "up-right"
  | "down-left"
  | "down-right";

export type FloorMap = {
  readonly width: number;
  readonly height: number;
  /** y * width + x の 1 次元配列 */
  readonly tiles: readonly Tile[];
};

export type EnemyKind = "rat" | "goblin" | "orc" | "bat";

export type Actor = {
  readonly id: number;
  readonly pos: Pos;
  readonly hp: number;
  readonly maxHp: number;
  readonly atk: number;
  readonly def: number;
};

export type Enemy = Actor & {
  readonly kind: EnemyKind;
  /** 行動のためにためた力。毎ターン速さの分だけたまり、2 たまるごとに 1 回動く（domain/enemy） */
  readonly energy: number;
};

/** cleared は目標の階の階段を降りて冒険をやり遂げた */
/** 道具の種類。名前と効き目は domain/item の表に書く */
export type ItemKind =
  | "bread"
  | "big-bread"
  | "potion-heal"
  | "potion-life"
  | "potion-strength"
  | "tablet-blast"
  | "tablet-map"
  | "arrow"
  | "dagger"
  | "sword"
  | "axe"
  | "wood-shield"
  | "iron-shield";

export type Item = {
  readonly id: number;
  readonly kind: ItemKind;
  /** 束の本数（矢）。束にならない道具は 1 */
  readonly count: number;
  /** 武器・盾の強さの上乗せ（+1 など）。ほかの道具は 0 */
  readonly plus: number;
};

/** 床に落ちている道具。1 マスに 1 つまで */
export type FloorItem = { readonly pos: Pos; readonly item: Item };

/** 装備している持ち物の id */
export type Equipment = {
  readonly weapon?: number;
  readonly shield?: number;
};

export type Status = "playing" | "dead" | "cleared";

export type GameState = {
  /** 5 で道具・持ち物・装備・満腹度が入った。開発中は古い版のセーブを読まない（domain/save） */
  readonly version: 5;
  readonly seed: number;
  /** 乱数の内部状態。step のたびに進む */
  readonly rngState: number;
  readonly depth: number;
  readonly turn: number;
  readonly map: FloorMap;
  readonly player: Actor;
  /** プレイヤーの向き。最後に動いた・攻撃した・向き直った方向 */
  readonly facing: Dir;
  /** プレイヤーのレベル。1 から始まる */
  readonly level: number;
  /** 今のレベルになってからためた経験値 */
  readonly xp: number;
  readonly enemies: readonly Enemy[];
  /** 床に落ちている道具 */
  readonly items: readonly FloorItem[];
  /** 持ち物。並びは拾った順 */
  readonly inventory: readonly Item[];
  readonly equipment: Equipment;
  /** 満腹度。10 ターンごとに 1 減り、0 になると毎ターン体力が減る */
  readonly fullness: number;
  readonly maxFullness: number;
  /** 一度でも見えたマス（1 次元、map.tiles と同じ並び） */
  readonly explored: readonly boolean[];
  /** 今見えているマス */
  readonly visible: readonly boolean[];
  readonly log: readonly string[];
  readonly status: Status;
  readonly nextId: number;
};

export type Action =
  | { readonly type: "move"; readonly dir: Dir }
  /** 手番を使わずに向きだけ変える */
  | { readonly type: "face"; readonly dir: Dir }
  | { readonly type: "wait" }
  /** 持ち物を使う。食べる・飲む・読む・装備する（外す）・矢を撃つ */
  | { readonly type: "use"; readonly item: number }
  /** 持ち物を向いている方向へ投げる */
  | { readonly type: "throw"; readonly item: number }
  /** 持ち物を足元に置く */
  | { readonly type: "drop"; readonly item: number }
  | { readonly type: "descend" };
