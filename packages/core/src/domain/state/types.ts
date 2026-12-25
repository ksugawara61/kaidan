export type Pos = { readonly x: number; readonly y: number };

export type Tile = "wall" | "floor" | "stairs";

export type Dir = "up" | "down" | "left" | "right";

export type FloorMap = {
  readonly width: number;
  readonly height: number;
  /** y * width + x の 1 次元配列 */
  readonly tiles: readonly Tile[];
};

export type EnemyKind = "rat" | "goblin" | "orc";

export type Actor = {
  readonly id: number;
  readonly pos: Pos;
  readonly hp: number;
  readonly maxHp: number;
  readonly atk: number;
  readonly def: number;
};

export type Enemy = Actor & { readonly kind: EnemyKind };

export type Status = "playing" | "dead";

export type GameState = {
  /** 2 でレベルと経験値が入った。1 のセーブは読むときに 2 に直す（domain/save） */
  readonly version: 2;
  readonly seed: number;
  /** 乱数の内部状態。step のたびに進む */
  readonly rngState: number;
  readonly depth: number;
  readonly turn: number;
  readonly map: FloorMap;
  readonly player: Actor;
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
  | { readonly type: "wait" }
  | { readonly type: "descend" };
