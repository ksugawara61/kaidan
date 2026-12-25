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
export type Status = "playing" | "dead" | "cleared";

export type GameState = {
  /** 4 で敵の速さ（energy）が入った。開発中は古い版のセーブを読まない（domain/save） */
  readonly version: 4;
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
  | { readonly type: "descend" };
