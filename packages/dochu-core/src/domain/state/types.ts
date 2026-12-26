/** 位置と大きさ（px）。x・y は左上 */
export type Box = { x: number; y: number; w: number; h: number };

/** 向き。1 が右、-1 が左 */
export type Facing = 1 | -1;

/** 1 フレームに押されているボタン */
export type Input = {
  left: boolean;
  right: boolean;
  jump: boolean;
  attack: boolean;
  throw: boolean;
};

/** 面の地形。tiles は横一列ずつ並べたタイルの番号（0 は何もない） */
export type TileMap = {
  width: number;
  height: number;
  tileSize: number;
  tiles: readonly number[];
};

/** Tiled のオブジェクト層から読んだ、置き物の種類と位置 */
export type Spawn = {
  kind: "player" | "tanuki" | "koban" | "goal";
  x: number;
  y: number;
};

/** 1 つの面。decor は当たりのない飾りのタイル（地形と同じ並び、描くだけ） */
export type Stage = {
  map: TileMap;
  decor: readonly number[];
  spawns: readonly Spawn[];
};

/** 動く物の共通の部分 */
export type Body = Box & { vx: number; vy: number; onGround: boolean };

/** 操作するキャラ。タイマーはフレーム数で、0 になると終わる */
export type Player = Body & {
  facing: Facing;
  hp: number;
  /** 被弾のあと、無敵でいる残り */
  invincible: number;
  /** 地面を離れてもまだ跳べる残り（崖から落ちた直後） */
  coyote: number;
  /** 着地の少し前に押した跳ぶを覚えておく残り */
  jumpBuffer: number;
  /** 刀を振っている残り */
  slash: number;
  /** 次に手裏剣を投げられるまでの残り */
  throwCooldown: number;
  /** 投げる構えを見せる残り */
  throwPose: number;
};

/** 敵（化け狸）。defeated が 0 より大きいと倒れて消えるところ */
export type Enemy = Body & {
  id: number;
  kind: "tanuki";
  facing: Facing;
  hp: number;
  /** 攻撃を受けてのけぞっている残り */
  hurt: number;
  defeated: number;
};

/** 飛んでいる手裏剣 */
export type Projectile = Box & { id: number; vx: number; life: number };

/** 小判（拾うと点が入る） */
export type Koban = Box & { id: number; taken: boolean };

export type Status = "playing" | "cleared" | "lost";

/** ゲームの状態。1 フレームごとに step で次の状態を作る */
export type GameState = {
  frame: number;
  status: Status;
  player: Player;
  enemies: readonly Enemy[];
  projectiles: readonly Projectile[];
  kobans: readonly Koban[];
  goal: Box;
  score: number;
  nextId: number;
  /** 1 フレーム前の入力（押した瞬間を見分ける） */
  previousInput: Input;
};
